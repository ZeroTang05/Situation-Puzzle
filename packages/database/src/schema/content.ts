/**
 * 内容域：用户档案、题库作品与版本、商业授权、投稿审核、举报与评价。
 *
 * 题目内容发布后不可变（puzzle_versions 提交后不再修改）；修改产生新版本，
 * 进行中的游戏固定使用开局时的版本。用户投稿由 Jev 初审后发布，后台后审。
 */
import {
  pgEnum,
  pgTable,
  text,
  uuid,
  integer,
  serial,
  boolean,
  jsonb,
  timestamp,
  index,
  uniqueIndex,
  type AnyPgColumn,
} from 'drizzle-orm/pg-core';
import { user } from './auth';

// ---------- 枚举 ----------

export const profileStatusEnum = pgEnum('profile_status', ['active', 'suspended', 'deletion_pending']);

export const staffRoleEnum = pgEnum('staff_role', ['admin', 'moderator', 'support', 'finance']);

export const puzzleSourceEnum = pgEnum('puzzle_source', ['official', 'community', 'imported']);

export const moderationStatusEnum = pgEnum('moderation_status', [
  'draft',
  'submitted',
  'checking',
  'pending_review',
  'published',
  'changes_requested',
  'taken_down',
]);

export const rightsStatusEnum = pgEnum('rights_status', ['pending', 'approved', 'rejected']);

export const reportObjectEnum = pgEnum('report_object', ['turn', 'puzzle', 'room', 'discussion', 'user']);

export const reportStatusEnum = pgEnum('report_status', ['open', 'processing', 'resolved', 'rejected']);

export const voteValueEnum = pgEnum('vote_value', ['up', 'down']);

export const authorDisplayModeEnum = pgEnum('author_display_mode', ['anonymous', 'signature']);

/** 题目难度：题库题入库时直接指定；玩家草稿无难度（保持 null）。 */
export const puzzleDifficultyEnum = pgEnum('puzzle_difficulty', ['easy', 'medium', 'hard']);

/** 题目类别：honkaku=本格（汤底须现实合理），henkaku=变格（允许超自然设定）。存量内容无类别（null）。 */
export const puzzleCategoryEnum = pgEnum('puzzle_category', ['honkaku', 'henkaku']);

// ---------- 身份扩展 ----------

/** 业务档案：与 Better Auth 的 user 一对一；单人游玩完全不经过这里。 */
export const profiles = pgTable(
  'profiles',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** 对外玩家 ID 的序号，每个游戏档案分配一次。 */
    playerNumber: serial('player_number'),
    nickname: text('nickname').notNull(),
    /** 邀请码：每人一个，注册时生成，存量用户在首次读取时懒生成回填 */
    inviteCode: text('invite_code'),
    status: profileStatusEnum('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('profiles_invite_code_uq').on(t.inviteCode), uniqueIndex('profiles_player_number_uq').on(t.playerNumber)],
);

/** 后台角色：普通玩家没有任何行；权限在 API 服务端逐项校验。 */
export const roleAssignments = pgTable(
  'role_assignments',
  {
    userId: text('user_id')
      .primaryKey()
      .references(() => user.id, { onDelete: 'cascade' }),
    role: staffRoleEnum('role').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [index('role_assignments_role_idx').on(t.role)],
);

// ---------- 题库 ----------

/** 作品：逻辑上的「一道题」，当前发布版本指针指到某个已发布版本。 */
export const puzzles = pgTable(
  'puzzles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    authorUserId: text('author_user_id').references(() => user.id),
    /** official=平台内容 community=玩家投稿 imported=旧库迁移 */
    source: puzzleSourceEnum('source').notNull(),
    /** 旧系统/导入来源里的稳定 ID（如 seed-classic-albatross），用于幂等导入与旧分享链接兼容 */
    legacyId: text('legacy_id'),
    currentPublishedVersionId: uuid('current_published_version_id').references(
      (): AnyPgColumn => puzzleVersions.id,
    ),
    /** 紧急停用： true 时任何接口不得返回内容或开局 */
    unavailable: boolean('unavailable').notNull().default(false),
    /**
     * 公开署名（docs/rebuild/11-VOTES-AND-AUTHORSHIP.md §4）：作者按作品选择匿名或署名。
     * 展示名经审核后生效（pendingName 待审）；匿名时公共投影不含任何作者身份。
     */
    authorDisplayMode: authorDisplayModeEnum('author_display_mode').notNull().default('anonymous'),
    authorDisplayName: text('author_display_name'),
    authorPendingName: text('author_pending_name'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('puzzles_source_legacy_uq').on(t.source, t.legacyId),
    index('puzzles_author_idx').on(t.authorUserId),
  ],
);

/** 版本：不可变的内容单元；同一作品的中文/英文是不同语言行。 */
export const puzzleVersions = pgTable(
  'puzzle_versions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    puzzleId: uuid('puzzle_id')
      .notNull()
      .references(() => puzzles.id, { onDelete: 'cascade' }),
    versionNo: integer('version_no').notNull(),
    language: text('language').notNull(),
    title: text('title').notNull(),
    /** 汤面（公开） */
    surface: text('surface').notNull(),
    /** 汤底：只有揭晓/破解/作者/审核权限可读 */
    answer: text('answer').notNull(),
    /** 三条递进提示 */
    hints: jsonb('hints').$type<string[]>().notNull(),
    /** 核心事实清单（评测与审核共用） */
    coreFacts: jsonb('core_facts').$type<string[]>().notNull().default([]),
    /** 因果链描述 */
    causalChain: text('causal_chain'),
    difficulty: puzzleDifficultyEnum('difficulty'),
    /** 题目类别（本格/变格）：判题提示词与题库筛选用；旧内容与未分类草稿为 null */
    category: puzzleCategoryEnum('category'),
    durationMinutes: integer('duration_minutes'),
    contentWarnings: jsonb('content_warnings').$type<string[]>().notNull().default([]),
    moderationStatus: moderationStatusEnum('moderation_status').notNull().default('draft'),
    /** 导入内容散列：幂等键的一部分，内容变了视为新版本 */
    sourceHash: text('source_hash'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('puzzle_versions_uq').on(t.puzzleId, t.versionNo, t.language),
    index('puzzle_versions_status_idx').on(t.moderationStatus),
  ],
);

/** 作品来源与后台权利核验；用户投稿不要求提交授权协议。 */
export const puzzleRights = pgTable(
  'puzzle_rights',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    puzzleId: uuid('puzzle_id')
      .notNull()
      .references(() => puzzles.id, { onDelete: 'cascade' }),
    status: rightsStatusEnum('status').notNull().default('pending'),
    /** original=自制，repost=转载；转载需要原作者链接。 */
    origin: text('origin').$type<'original' | 'repost'>().notNull().default('original'),
    sourceUrl: text('source_url'),
    /** 授权依据说明（原创声明 / 授权链接 / 平台自有） */
    licenseBasis: text('license_basis').notNull(),
    /** 作者同意的授权文本版本与时间 */
    agreementVersion: text('agreement_version').notNull(),
    agreedAt: timestamp('agreed_at', { withTimezone: true, mode: 'date' }),
    confirmedBy: text('confirmed_by').references(() => user.id),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [index('puzzle_rights_puzzle_idx').on(t.puzzleId)],
);

/** 标准测试用例：Jev 评测与人工审核共用同一批预期。 */
export const puzzleTestCases = pgTable(
  'puzzle_test_cases',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    versionId: uuid('version_id')
      .notNull()
      .references(() => puzzleVersions.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    input: text('input').notNull(),
    expected: text('expected').notNull(),
    reason: text('reason'),
    /** critical=明确事实用例，参与 ≥95% 准确率门槛 */
    criticality: text('criticality').notNull().default('normal'),
    confirmedBy: text('confirmed_by').references(() => user.id),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [index('puzzle_test_cases_version_idx').on(t.versionId)],
);

/** 审核记录：机器与人工每一步结论都留痕，迟到审核不能发布新内容。 */
export const moderationReviews = pgTable(
  'moderation_reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    versionId: uuid('version_id')
      .notNull()
      .references(() => puzzleVersions.id, { onDelete: 'cascade' }),
    stage: text('stage').notNull(),
    conclusion: text('conclusion').notNull(),
    reason: text('reason'),
    operatorUserId: text('operator_user_id').references(() => user.id),
    modelVersion: text('model_version'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [index('moderation_reviews_version_idx').on(t.versionId)],
);

// ---------- 治理 ----------

/** 举报：对象类型 + ID，处理状态留痕。 */
export const reports = pgTable(
  'reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reporterUserId: text('reporter_user_id')
      .notNull()
      .references(() => user.id),
    objectType: reportObjectEnum('object_type').notNull(),
    objectId: uuid('object_id').notNull(),
    reason: text('reason').notNull(),
    detail: text('detail'),
    status: reportStatusEnum('status').notNull().default('open'),
    resolution: text('resolution'),
    handledBy: text('handled_by').references(() => user.id),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [index('reports_object_idx').on(t.objectType, t.objectId), index('reports_status_idx').on(t.status)],
);

/**
 * 题目投票（docs/rebuild/11-VOTES-AND-AUTHORSHIP.md §6）：每账号每题一票，up=赞 / down=踩。
 * 可切换（PUT 覆盖）或取消（DELETE 删除行）；不要求游玩记录；作者自投由服务端校验拒绝。
 * votedVersionId 记录投票时的已发布版本，改版继续累计原作品投票。
 */
export const ratings = pgTable(
  'ratings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id),
    puzzleId: uuid('puzzle_id')
      .notNull()
      .references(() => puzzles.id, { onDelete: 'cascade' }),
    value: voteValueEnum('value').notNull(),
    /** 投票时作品的已发布版本编号（后台可按版本分析反馈） */
    votedVersionId: uuid('voted_version_id').references((): AnyPgColumn => puzzleVersions.id),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('ratings_user_puzzle_uq').on(t.userId, t.puzzleId)],
);

/** 审计日志：追加写，任何后台操作都留痕，禁止级联删除。 */
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    operatorUserId: text('operator_user_id').references(() => user.id),
    action: text('action').notNull(),
    objectType: text('object_type').notNull(),
    objectId: text('object_id'),
    reason: text('reason'),
    beforeSummary: jsonb('before_summary').$type<Record<string, unknown>>(),
    afterSummary: jsonb('after_summary').$type<Record<string, unknown>>(),
    relatedRequestId: text('related_request_id'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (t) => [
    index('audit_logs_object_idx').on(t.objectType, t.objectId),
    index('audit_logs_created_idx').on(t.createdAt),
  ],
);

/** 导入幂等性校验用的常量（避免循环依赖 domain）：source 标记 */
/** 旧库导入内容的来源标记（与 puzzleSourceEnum.imported 一致） */
export const IMPORT_SOURCE = 'imported' as const;
