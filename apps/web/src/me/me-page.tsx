/** 「我的」：账号卡片（头像 + 额度/会员数字）、多人历史列表；昵称 / 语言 / 退出登录在设置页。 */
import { useNavigate, Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { api, translateApiError } from '../api/client.js';
import { useLanguage } from '../state/language.js';
import { useBack } from '../back.js';
import { format } from '@jev/i18n';
import type { Language } from '@jev/i18n';
import type { MeResponse } from '@jev/contracts';
import type { Session } from '../session.js';
import { isTapH5, purchaseEntryVisible } from '../app-runtime.js';
import { creationCopy } from '../creations/copy.js';
import { SponsorPanel } from './sponsor-panel.js';
import { InviteCard } from './invite-card.js';
import { NotificationBell } from '../social/notification-bell.js';

/** 把服务端 round.status 翻译成用户文案；未识别值回退到原值便于排查。 */
function roundStatusLabel(status: string, language: Language, copy: { roundStatusActive: string; roundStatusSolved: string; roundStatusRevealed: string; roundStatusAbandoned: string; roundStatusAborted: string }) {
  switch (status) {
    case 'active': return copy.roundStatusActive;
    case 'solved': return copy.roundStatusSolved;
    case 'revealed': return copy.roundStatusRevealed;
    case 'abandoned': return copy.roundStatusAbandoned;
    case 'aborted': return copy.roundStatusAborted;
    default: return status;
  }
}

/** round.status → 局状态文字颜色（进行中蓝 / 解开绿 / 公布金 / 停止灰）。 */
function roundStatusClass(status: string) {
  switch (status) {
    case 'active': return 'st-active';
    case 'solved': return 'st-solved';
    case 'revealed': return 'st-revealed';
    case 'abandoned':
    case 'aborted': return 'st-stopped';
    default: return '';
  }
}

/** 短日期：同年只显示月日，跨年补年份，列表里更省空间。 */
function shortDate(iso: string, language: Language) {
  const date = new Date(iso);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(language === 'zh' ? 'zh-CN' : 'en-US', sameYear ? { month: 'short', day: 'numeric' } : { year: 'numeric', month: 'short', day: 'numeric' });
}

interface HistoryResponse {
  hasMore: boolean;
  rooms: Array<{
    roomId: string;
    roomStatus: string;
    createdAt: string;
    rounds: Array<{ roundId: string; roundNo: number; status: string; title: string | null }>;
  }>;
}

export function MePage({ session }: { session: Session | null }) {
  const { copy, language } = useLanguage();
  const navigate = useNavigate();
  const back = useBack('/');
  const [historyPage, setHistoryPage] = useState(1);
  const [playerIdCopy, setPlayerIdCopy] = useState<'copied' | 'failed' | null>(null);

  const me = useQuery({ queryKey: ['me'], queryFn: () => api<MeResponse>('/me'), enabled: session !== null, retry: false });
  const history = useQuery({ queryKey: ['me-history', session?.user.id, historyPage], queryFn: () => api<HistoryResponse>(`/me/history?page=${historyPage}&limit=5`), enabled: session !== null, retry: false });

  if (!session) {
    return (
      <main className="shell narrow">
        <button className="btn btn-ghost btn-sm" onClick={back}>{copy.back}</button>
        <p className="muted">{copy.meRequiresLogin}</p>
        <button className="btn btn-primary" onClick={() => navigate('/login?next=/me')}>{copy.login}</button>
      </main>
    );
  }

  const freeRooms = me.data?.freeRooms;
  const lifetime = !!me.data?.sponsorship.lifetime;
  const monthlyUntil = me.data?.sponsorship.monthlyUntil ?? null;
  const monthlyExpired = monthlyUntil !== null && new Date(monthlyUntil) < new Date();
  // 到期的月度会员不再给不限次数，展示成「已到期」
  const hasUnlimited = lifetime || (monthlyUntil !== null && !monthlyExpired);
  const betaOpen = me.data?.betaOpen ?? false;
  const remaining = freeRooms ? freeRooms.total - freeRooms.consumed - freeRooms.reserved : null;
  // 账号卡显示邮箱或平台名称，具体的平台标识放在设置页。
  const displayName = me.data?.nickname ?? null;
  const playerId = me.data?.playerId;
  const identity = me.data?.identity;
  const provider = identity?.platformAccounts[0]?.provider;
  const accountLabel = identity?.email
    ?? (provider === 'taptap-mini' ? copy.taptapAccountLabel : provider === 'wechat-mini' ? copy.wechatAccountLabel : null);
  const accountLoadFail = copy.accountLoadFail;

  return (
    <main className="shell narrow">
      <header className="topbar topbar-title">
        <button className="btn btn-ghost btn-sm" onClick={back}>{copy.back}</button>
        <h1 className="brand brand-sm">{copy.me}</h1>
        <div className="topbar-actions">
          <NotificationBell />
        </div>
      </header>

      {/* 账号卡片：头像 + 昵称 + 额度/会员两个关键数字 */}
      <section className="me-card">
        <div className="me-head">
          <div className="me-id">
            <h2 className="me-name">{displayName ?? <span className="me-skeleton-bar me-name-skeleton" aria-hidden />}</h2>
            {accountLabel && <p className="me-email muted" title={accountLabel}>{accountLabel}</p>}
            {me.isPending && <p className="me-email muted"><span className="me-skeleton-bar me-email-skeleton" aria-hidden /></p>}
            {playerId && (
              <div className="me-player-id">
                <span className="muted">{copy.playerId}</span>
                <code>{playerId}</code>
                <button className="btn btn-sm" type="button" onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(playerId);
                    setPlayerIdCopy('copied');
                  } catch {
                    setPlayerIdCopy('failed');
                  }
                }}>{playerIdCopy === 'copied' ? copy.playerIdCopied : copy.copyPlayerId}</button>
              </div>
            )}
            {playerIdCopy === 'failed' && <p className="error-text" role="alert">{copy.playerIdCopyFailed}</p>}
          </div>
        </div>

        <div className="me-stats">
          <div className="me-stat">
            <span className="me-stat-label">{copy.freeRooms}</span>
            <span className={`me-stat-value${betaOpen || hasUnlimited ? ' is-ok' : ''}`}>
              {betaOpen
                ? copy.betaBadge
                : hasUnlimited
                  ? copy.unlimited
                  : remaining === null
                    ? '—'
                    : <>{remaining}<span className="me-stat-sub"> / {freeRooms!.total}</span></>}
            </span>
          </div>
          {(hasUnlimited || (!isTapH5 && monthlyUntil !== null)) && (
            <div className="me-stat">
              <span className="me-stat-label">{copy.sponsorship}</span>
              <span className={`me-stat-value${lifetime || !monthlyExpired ? ' is-ok' : ' is-expired'}`}>
                {lifetime
                  ? copy.lifetime
                  : monthlyExpired
                    ? copy.expired
                    : `${language === 'zh' ? '至 ' : 'until '}${shortDate(monthlyUntil!, language)}`}
              </span>
            </div>
          )}
        </div>

        {betaOpen && <p className="muted beta-hint">{copy.betaHint}</p>}

        {me.isError && (
          <div className="me-load-error">
            <p className="error-text" role="alert">{translateApiError(me.error, language, accountLoadFail)}</p>
            <button className="btn btn-ghost btn-sm" onClick={() => void me.refetch()}>{copy.retry}</button>
          </div>
        )}

        <div className="me-card-actions">
          <button className="btn btn-primary" onClick={() => navigate('/creations')}>{creationCopy(language).works}</button>
        </div>
        <div className="me-card-actions">
          <button className="btn" onClick={() => navigate('/friends')}>{copy.friends}</button>
          <button className="btn" onClick={() => navigate('/settings')}>{copy.settings}</button>
        </div>
      </section>

      {/* 邀请好友：链接 + 复制 + 已邀人数（奖励发给邀请人，见 InviteCard） */}
      {me.data?.invite && <InviteCard invite={me.data.invite} />}

      {isTapH5 && me.data && !hasUnlimited && !betaOpen && <p className="muted">{copy.adUnavailable}</p>}

      {/* 会员购买仅在网页与 App 中开放。 */}
      {purchaseEntryVisible && <SponsorPanel />}

      {/* 房间历史：整行可点进房间，局状态用颜色区分 */}
      <section className="me-section">
        <div className="me-section-head">
          <h3 className="me-section-title">{copy.history}</h3>
          {(historyPage > 1 || history.data?.hasMore) && (
            <div className="me-pager">
              <button className="btn btn-ghost btn-sm" disabled={historyPage === 1 || history.isFetching} onClick={() => setHistoryPage((p) => p - 1)}>{copy.previousPage}</button>
              <span className="me-pager-page">{format(copy.pageNumber, { n: historyPage })}</span>
              <button className="btn btn-ghost btn-sm" disabled={!history.data?.hasMore || history.isFetching} onClick={() => setHistoryPage((p) => p + 1)}>{copy.nextPage}</button>
            </div>
          )}
        </div>

        {history.isPending && (
          <div className="me-skeleton" aria-hidden>
            {[0, 1, 2].map((row) => (
              <div key={row} className="me-skeleton-row">
                <span className="me-skeleton-bar" />
                <span className="me-skeleton-bar" />
              </div>
            ))}
          </div>
        )}
        {history.isError && <p className="error-text" role="alert">{copy.historyLoadFail}</p>}
        {history.data?.rooms.length === 0 && <p className="muted me-history-empty">{copy.noRoomHistory}</p>}

        <ul className="me-history">
          {history.data?.rooms.map((room) => {
            // v3 一房一题：rounds 永远只有 1 局；不再渲染局数 badge / 子列表，
            // 直接在主卡展示该局的题目标题与局状态。点击进入归档房间查看完整历史。
            const round = room.rounds[0];
            // 房间进行中 + 本局进行中时两个状态文案重复，只保留房间状态
            const showRoundStatus = round && !(room.roomStatus === 'playing' && round.status === 'active');
            return (
              <li key={room.roomId} className="me-history-item">
                <Link className="me-history-room" to={`/rooms/${room.roomId}`}>
                  <span className="me-history-date">{shortDate(room.createdAt, language)}</span>
                  <span className={`creation-status me-history-badge${room.roomStatus === 'closed' ? ' me-badge-closed' : ''}`}>
                    {room.roomStatus === 'closed' ? copy.roomStatusClosed : copy.roomStatusActive}
                  </span>
                  {showRoundStatus && <span className={`me-round-status ${roundStatusClass(round.status)}`}>{roundStatusLabel(round.status, language, copy)}</span>}
                  {round?.title && <span className="me-history-title">{round.title}</span>}
                  <span className="me-history-chevron" aria-hidden>›</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
