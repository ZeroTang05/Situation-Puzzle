/** 当前账号：身份、赞助有效期、免费开房余量、邀请信息、多人历史。 */
import { Body, Controller, Get, Inject, Patch, Post, Query } from '@nestjs/common';
import { and, desc, eq, inArray, ne } from 'drizzle-orm';
import {
  account,
  freeRoomAccounts,
  orders,
  profiles,
  roomMembers,
  rooms,
  rounds,
  platformEmailBindings,
  productVersions,
  puzzleVersions,
  puzzles,
} from '@jev/database';
import { freeRoomsRemaining, hasActiveSponsorship, hasLifetimeGrant } from '@jev/domain';
import { app } from '../context.js';
import { CurrentUser, type SessionUser, ZodValidationPipe } from '../common/http.js';
import { type MeResponse, formatPlayerId, nicknameUpdateRequestSchema, roomHistoryQuerySchema } from '@jev/contracts';
import { RoomBonusService } from '../billing/room-bonus.service.js';
import { z } from 'zod';
import { bindEmailRequestSchema, verifyBoundEmailRequestSchema } from '@jev/contracts';
import { roomSponsorGrants, sendBindingCode, verifyBindingCode } from '../auth/platform-email.js';
import { otpRequestContext } from '../auth/otp-request-context.js';
import { RateLimit } from '../common/rate-limit.js';
import { adRoomMode, roomCredits } from '../rooms/room-credit-mode.js';

@Controller('me')
export class MeController {
  // tsx(esbuild) 不生成参数类型元数据：显式 @Inject 声明依赖令牌
  constructor(@Inject(RoomBonusService) private readonly roomBonusService: RoomBonusService) {}

  @Get()
  async me(@CurrentUser() user: SessionUser): Promise<MeResponse> {
    const context = app();
    const now = new Date();
    const [grants, freeRows, invitedCount, inviteCode, platformRows, [binding], [profile]] = await Promise.all([
      roomSponsorGrants(context.db.db, user),
      context.db.db.select().from(freeRoomAccounts).where(eq(freeRoomAccounts.userId, user.userId)).limit(1),
      this.roomBonusService.invitedCount(user.userId),
      // 邀请码首次读取时懒生成，之后一直用同一个
      this.roomBonusService.ensureInviteCode(user.userId),
      context.db.db.select({ provider: account.providerId, accountId: account.accountId })
        .from(account)
        .where(and(eq(account.userId, user.userId), inArray(account.providerId, ['taptap-mini', 'wechat-mini'])))
        .orderBy(account.providerId, account.accountId),
      context.db.db.select({ email: platformEmailBindings.email }).from(platformEmailBindings).where(eq(platformEmailBindings.userId, user.userId)),
      context.db.db.select({ playerNumber: profiles.playerNumber }).from(profiles).where(eq(profiles.userId, user.userId)),
    ]);
    if (!profile) throw new Error('找不到当前账号的玩家档案');
    // 有期限授权（月度/注册礼）中最晚的到期日：过期也返回，前端显示「已到期」
    const termUntil = grants
      .filter((g) => g.type !== 'lifetime' && g.status === 'active' && g.effectiveUntil)
      .map((g) => g.effectiveUntil!)
      .sort((a, b) => (a.getTime() > b.getTime() ? -1 : 1))[0];
    const mode = adRoomMode(user);
    const free = roomCredits(freeRows[0], mode);
    const platformAccounts: MeResponse['identity']['platformAccounts'] = [];
    for (const { provider, accountId } of platformRows) {
      // TapTap 的内部账号键包含应用编号，资料页只展示平台返回的 OpenID。
      if (provider === 'taptap-mini') platformAccounts.push({ provider, openId: accountId.slice(accountId.indexOf(':') + 1) });
      if (provider === 'wechat-mini') platformAccounts.push({ provider, openId: accountId });
    }

    return {
      userId: user.userId,
      playerId: formatPlayerId(profile.playerNumber),
      nickname: user.nickname,
      email: user.email,
      emailVerified: user.emailVerified,
      identity: {
        email: binding?.email ?? (user.email.endsWith('.invalid') ? null : user.email),
        platformAccounts,
      },
      roles: user.roles,
      sponsorship: {
        monthlyUntil: termUntil?.toISOString() ?? null,
        lifetime: hasLifetimeGrant(grants) && hasActiveSponsorship(grants, now),
      },
      boundEmail: binding?.email ?? null,
      adRooms: mode,
      wechatRewardedAdUnitId: mode ? context.env.WECHAT_AD_UNIT_ID ?? null : null,
      freeRooms: {
        total: free.total,
        consumed: free.consumed,
        reserved: free.reserved,
      },
      invite: { code: inviteCode, invitedCount },
      betaOpen: context.env.BETA_OPEN_ROOM,
    };
  }

  @Post('email-binding/send')
  async sendEmailBinding(@CurrentUser() user: SessionUser, @Body(new ZodValidationPipe(bindEmailRequestSchema)) body: z.infer<typeof bindEmailRequestSchema>) {
    const request = otpRequestContext.getStore();
    if (!request) throw new Error('绑定邮箱请求缺少验证码上下文');
    return sendBindingCode(user, body.email, request.ip, request.language ?? 'zh');
  }

  @RateLimit({ scope: 'email-binding.verify', limit: 10, windowSeconds: 3600, keyBy: 'user' })
  @Post('email-binding/verify')
  async verifyEmailBinding(@CurrentUser() user: SessionUser, @Body(new ZodValidationPipe(verifyBoundEmailRequestSchema)) body: z.infer<typeof verifyBoundEmailRequestSchema>) {
    return verifyBindingCode(user, body.email, body.code);
  }

  /** 免费余量（便于前端直接展示） */
  @Get('free-rooms')
  async freeRooms(@CurrentUser() user: SessionUser) {
    const rows = await app().db.db
      .select()
      .from(freeRoomAccounts)
      .where(eq(freeRoomAccounts.userId, user.userId))
      .limit(1);
    const free = roomCredits(rows[0], adRoomMode(user));
    return { remaining: freeRoomsRemaining(free), total: free.total };
  }

  /** 修改昵称：允许与其他玩家重名，仅约束 1～30 字符（去首尾空格） */
  @Patch('nickname')
  async updateNickname(
    @CurrentUser() user: SessionUser,
    @Body(new ZodValidationPipe(nicknameUpdateRequestSchema)) body: z.infer<typeof nicknameUpdateRequestSchema>,
  ): Promise<{ nickname: string }> {
    await app().db.db
      .update(profiles)
      .set({ nickname: body.nickname, updatedAt: new Date() })
      .where(eq(profiles.userId, user.userId));
    return { nickname: body.nickname };
  }

  /** 当前可进入的房间：成员资格逐房间查询，不受历史分页限制。 */
  @Get('active-rooms')
  async activeRooms(@CurrentUser() user: SessionUser) {
    const rows = await app().db.db
      .select({ roomId: rooms.id, createdAt: rooms.createdAt, title: puzzleVersions.title })
      .from(roomMembers)
      .innerJoin(rooms, eq(rooms.id, roomMembers.roomId))
      .leftJoin(rounds, and(eq(rounds.roomId, rooms.id), eq(rounds.status, 'active')))
      .leftJoin(puzzleVersions, eq(puzzleVersions.id, rounds.puzzleVersionId))
      .where(and(eq(roomMembers.userId, user.userId), eq(roomMembers.status, 'joined'), ne(rooms.status, 'closed')))
      .orderBy(desc(rooms.createdAt));
    return { rooms: rows };
  }

  /** 多人历史：按成员关系查房间，含每局的题目与结局 */
  @Get('history')
  async history(@CurrentUser() user: SessionUser, @Query(new ZodValidationPipe(roomHistoryQuerySchema)) query: z.infer<typeof roomHistoryQuerySchema>) {
    const context = app();
    const memberRows = await context.db.db
      .select({
        roomId: rooms.id,
        roomStatus: rooms.status,
        createdAt: rooms.createdAt,
        closedAt: rooms.closedAt,
        myStatus: roomMembers.status,
        joinedAt: roomMembers.joinedAt,
      })
      .from(roomMembers)
      .innerJoin(rooms, eq(rooms.id, roomMembers.roomId))
      .where(eq(roomMembers.userId, user.userId))
      .orderBy(desc(rooms.createdAt), desc(rooms.id))
      .limit(query.limit + 1)
      .offset((query.page - 1) * query.limit);

    const pageRooms = memberRows.slice(0, query.limit);
    const roomIds = pageRooms.map((r) => r.roomId);
    const roundsRows = roomIds.length
      ? await context.db.db.select().from(rounds).where(inArray(rounds.roomId, roomIds))
      : [];

    // 每局的题目标题（固定版本）
    const versionIds = [...new Set(roundsRows.map((r) => r.puzzleVersionId))];
    const versions = versionIds.length
      ? await context.db.db
          .select({ versionId: puzzleVersions.id, title: puzzleVersions.title, puzzleId: puzzles.id })
          .from(puzzleVersions)
          .innerJoin(puzzles, eq(puzzles.id, puzzleVersions.puzzleId))
          .where(inArray(puzzleVersions.id, versionIds))
      : [];
    const titleById = new Map(versions.map((v) => [v.versionId, v.title]));

    return {
      hasMore: memberRows.length > query.limit,
      rooms: pageRooms.map((room) => ({
        ...room,
        rounds: roundsRows
          .filter((r) => r.roomId === room.roomId)
          .map((r) => ({
            roundId: r.id,
            roundNo: r.roundNo,
            status: r.status,
            title: titleById.get(r.puzzleVersionId) ?? null,
            endedAt: r.endedAt?.toISOString() ?? null,
          })),
      })),
    };
  }

  /** 我的订单（仅本人可见） */
  @Get('orders')
  async myOrders(@CurrentUser() user: SessionUser) {
    const context = app();
    const rows = await context.db.db
      .select({
        orderId: orders.id,
        status: orders.status,
        amountMinor: orders.amountMinor,
        currency: orders.currency,
        title: productVersions.title,
        createdAt: orders.createdAt,
        paidAt: orders.paidAt,
      })
      .from(orders)
      .innerJoin(productVersions, eq(productVersions.id, orders.productVersionId))
      .where(eq(orders.userId, user.userId))
      .orderBy(desc(orders.createdAt))
      .limit(50);
    return { items: rows };
  }
}
