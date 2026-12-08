/**
 * 环境配置：启动时一次性校验，缺失必需项立即失败（docs/rebuild/03-SPEC.md §8）。
 * 密钥不进镜像与仓库；.env.example 是唯一模板来源。
 */
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(8080),
  DATABASE_URL: z.string().min(1, '缺少数据库地址'),

  /** 会话与令牌签名密钥（32 字节以上随机串） */
  AUTH_SECRET: z.string().min(16, '缺少 AUTH_SECRET'),
  /** 单人凭证签名密钥 */
  SOLO_TOKEN_SECRET: z.string().min(16, '缺少 SOLO_TOKEN_SECRET'),
  PUBLIC_BASE_URL: z.string().default('http://localhost:5173'),
  /** App 壳（Capacitor WebView）等额外允许的跨站来源，逗号分隔；CORS 与 trustedOrigins 共用 */
  APP_EXTRA_ORIGINS: z.string().default(''),
  /** 仅信任列出的代理地址/CIDR；留空表示 API 直接接受浏览器连接。 */
  TRUSTED_PROXY_CIDRS: z.string().default(''),
  /** 多人房间与会客厅的座位容量（含房主），2–50；网页端不选人数，服务端以此值为准（重开会客厅时按新值更新） */
  ROOM_CAPACITY: z.coerce.number().int().min(2).max(50).default(8),
  /** 判题附带的最近问答轮数（0=关闭），单人/多人共用；单人客户端最多发 10 条，服务端按此值裁剪 */
  JEV_RECENT_QA_LIMIT: z.coerce.number().int().min(0).max(10).default(3),
  /** 内测期开关：true 时所有人开房以 beta 来源放行，不占免费次数也不看赞助（拉新期畅玩） */
  BETA_OPEN_ROOM: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),

  // 邮件（Email OTP 必需）：通道由 MAIL_TRANSPORT 显式选择，配置缺失启动失败
  MAIL_TRANSPORT: z.enum(['resend', 'smtp']).default('resend'),
  // Resend 通道（生产）：与内部其他项目共用同一 Resend 账号
  RESEND_API_KEY: z.string().optional(),
  // SMTP 通道（本地联调，投递给 dev-mailsink 收信台）
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().default(465),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().min(1, '缺少 MAIL_FROM（发件地址）'),

  // Google OAuth：可选配置——未配置时 Google 按钮隐藏、调用直接报错
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  // LINUX DO OAuth（connect.linux.do）：可选配置——未配置时 LINUX DO 按钮隐藏
  LINUXDO_OAUTH_CLIENT_ID: z.string().optional(),
  LINUXDO_OAUTH_CLIENT_SECRET: z.string().optional(),
  // 境内服务器出站中继：与内部 oauth-relay 部署成对使用（专用路径 + 共享密钥），
  // Google 与 LINUX DO 的服务端出站请求共用同一个中继
  GOOGLE_OAUTH_PROXY_BASE_URL: z.string().optional(),
  GOOGLE_OAUTH_PROXY_SHARED_SECRET: z.string().optional(),

  // Jev
  OPENCODE_API_KEY: z.string().default(''),
  JEV_BASE_URL: z.string().optional(),
  JEV_MODEL: z.string().optional(),
  JEV_THRESHOLD: z.string().optional(),
  JEV_PROMPT_VERSION: z.string().optional(),
  MINIMAX_API_KEY: z.string().min(1, '缺少 MINIMAX_API_KEY'),
  MINIMAX_BASE_URL: z.url().optional(),
  MINIMAX_MODEL: z.string().min(1).optional(),

  // 支付：未配置时对应通道不可用（收费入口保持关闭）
  // 微信支付 v3（Native 扫码）
  WECHAT_PAY_MCHID: z.string().optional(),
  WECHAT_PAY_APPID: z.string().optional(),
  WECHAT_PAY_SERIAL: z.string().optional(),
  WECHAT_PAY_PRIVATE_KEY_PATH: z.string().optional(),
  WECHAT_PAY_API_V3_KEY: z.string().optional(),
  WECHAT_PAY_NOTIFY_URL: z.string().optional(),
  /** 微信支付平台公钥 PEM：用于回调验签（商户平台下载） */
  WECHAT_PAY_PLATFORM_PUBLIC_KEY_PATH: z.string().optional(),
  /** 微信激励视频广告服务端验证密钥（流量主后台配置）；未配置时小程序看广告入口不发放奖励 */
  WECHAT_AD_CALLBACK_SECRET: z.string().optional(),
  WECHAT_AD_UNIT_ID: z.string().regex(/^adunit-[a-z0-9]+$/).optional(),
  WECHAT_AD_ROOMS: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
  /** 小程序登录凭据（mp.weixin.qq.com 开发管理 → 开发设置）；两项配齐才注册微信登录插件 */
  WECHAT_MINI_APPID: z.string().optional(),
  WECHAT_MINI_SECRET: z.string().optional(),
  /** TapTap 小游戏登录（H5 复用同一条 code2Session 链路）；MiniApp ID 与服务端密钥必须同时配置 */
  TAPTAP_MINI_APPID: z.string().regex(/^tap[a-z0-9]+$/).optional(),
  TAPTAP_MINI_SECRET: z.string().min(1).optional(),

  // 支付宝开放平台（当面付扫码 / 电脑网站支付跳转）
  ALIPAY_APP_ID: z.string().optional(),
  /** 应用私钥 PEM（RSA2） */
  ALIPAY_PRIVATE_KEY_PATH: z.string().optional(),
  /** 支付宝公钥 PEM；证书模式下填支付宝公钥证书 PEM 也可 */
  ALIPAY_PUBLIC_KEY_PATH: z.string().optional(),
  ALIPAY_NOTIFY_URL: z.string().optional(),
  /** 网关地址：生产默认 openapi.alipay.com，沙箱用 openapi.alipaydev.com */
  ALIPAY_GATEWAY: z.string().optional(),
  /** 产品：precreate=当面付扫码（默认），page=电脑网站支付跳转 */
  ALIPAY_PRODUCT: z.enum(['precreate', 'page']).optional(),
  /** 业务产品码，缺省按产品自动取 */
  ALIPAY_PRODUCT_CODE: z.string().optional(),
  /** 商户 PID（seller_id），通知里校验收款方 */
  ALIPAY_SELLER_ID: z.string().optional(),
  /** 证书模式：支付宝公钥证书 / 应用公钥证书 / 根证书的序列号 */
  ALIPAY_CERT_SN: z.string().optional(),
  ALIPAY_APP_CERT_SN: z.string().optional(),
  ALIPAY_ROOT_CERT_SN: z.string().optional(),

  /** 实时连接票据签名密钥（默认派生自 AUTH_SECRET） */
  REALTIME_TICKET_SECRET: z.string().optional(),
  /** 每进程单人 Jev 并发上限（按服务器与 Jev 真实容量调整，默认 2） */
  SOLO_JEV_CONCURRENCY: z.coerce.number().int().default(2),
  /** 同一用户同时保持的实时连接数上限（每进程计数，默认 5；多开标签页会被拒） */
  WS_MAX_CONNECTIONS_PER_USER: z.coerce.number().int().min(1).max(50).default(5),

  // 对象存储（项目备份）：S3 兼容服务。
  // 未配 S3_BUCKET → 备份功能整体关闭（后台只显示「未接入」，不做任何写操作）。
  // 配了 S3_BUCKET → 下面整套接入参数必须一次配齐，值一律来自环境变量，代码里不留默认值：
  //   S3_BUCKET             纯桶名（不含路径；桶内路径写 S3_BACKUP_PREFIX）
  //   S3_REGION             区域（Cloudflare R2 填 auto，AWS 填实际区域）
  //   S3_BACKUP_PREFIX      桶内前缀，以 / 结尾（如 backup/海龟汤/）
  //   S3_ACCESS_KEY_ID / S3_SECRET_ACCESS_KEY   访问凭据
  //   S3_FORCE_PATH_STYLE   寻址方式（MinIO / R2 等自建服务填 true，AWS 官方填 false）
  /** 兼容 S3 的服务地址（MinIO / 阿里云 OSS S3 兼容等）；留空 = 走 AWS 官方 endpoint */
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  /** 临时凭据（STS）的会话令牌 */
  S3_SESSION_TOKEN: z.string().optional(),
  /** path style 寻址：MinIO / R2 等自建服务填 true，AWS 官方填 false */
  S3_FORCE_PATH_STYLE: z.enum(['true', 'false']).optional(),
  /** 备份文件在桶内的前缀，以 / 结尾 */
  S3_BACKUP_PREFIX: z.string().optional(),
  /** 自动备份间隔（小时）；0 = 关闭定时备份 */
  BACKUP_INTERVAL_HOURS: z.coerce.number().int().min(0).default(0),
  /** 保留最近多少份自动备份；0 = 不启用轮转 */
  BACKUP_SCHEDULED_KEEP: z.coerce.number().int().min(0).default(0),

  /** Bootstrap admin：启动时若 user 不存在则创建（按 better-auth 标准 hash 存 account.password）；
   *  写完 user 后插入 role_assignments.role='admin'。已存在则跳过建账号，仅补 admin 角色。
   *  该变量仍可保留作"兜底授角色"，与 BOOTSTRAP_ADMIN/EMAIL+PASSWORD 独立使用。 */
  BOOTSTRAP_ADMIN_EMAIL: z.string().email().optional(),
  BOOTSTRAP_ADMIN_PASSWORD: z.string().min(8).optional(),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`环境配置校验失败 → ${issues}`);
  }
  const env = parsed.data;
  if (Boolean(env.TAPTAP_MINI_APPID) !== Boolean(env.TAPTAP_MINI_SECRET)) {
    throw new Error('环境配置校验失败 → TAPTAP_MINI_APPID / TAPTAP_MINI_SECRET 必须同时配置');
  }
  if (env.WECHAT_AD_ROOMS && (!env.WECHAT_AD_UNIT_ID || !env.WECHAT_AD_CALLBACK_SECRET)) {
    throw new Error('环境配置校验失败 → WECHAT_AD_ROOMS 需要广告位与回调密钥');
  }
  // 邮件通道跨字段校验：所选通道的必需配置缺失就立即失败
  if (env.MAIL_TRANSPORT === 'resend' && !env.RESEND_API_KEY) {
    throw new Error('环境配置校验失败 → MAIL_TRANSPORT=resend 需要配置 RESEND_API_KEY');
  }
  if (env.MAIL_TRANSPORT === 'smtp' && (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS)) {
    throw new Error('环境配置校验失败 → MAIL_TRANSPORT=smtp 需要配置 SMTP_HOST / SMTP_USER / SMTP_PASS');
  }
  if (env.GOOGLE_OAUTH_PROXY_BASE_URL && !env.GOOGLE_OAUTH_PROXY_SHARED_SECRET) {
    throw new Error('环境配置校验失败 → 配置了 GOOGLE_OAUTH_PROXY_BASE_URL 就必须配置 GOOGLE_OAUTH_PROXY_SHARED_SECRET');
  }
  // 对象存储跨字段校验：配了桶就必须把整套接入参数配齐，且值要合法。
  // 这些参数没有代码默认值——缺一个就地失败，不让备份功能带病运行到请求时才炸。
  //
  // S3_BUCKET 写成空字符串是「配了但没填对」：当未配置处理会让整套接入参数免于校验，
  // 备份功能静默关闭，管理员只在点备份时才发现。当成误配置直接失败。
  if (env.S3_BUCKET !== undefined) {
    if (!env.S3_BUCKET.trim()) {
      throw new Error('环境配置校验失败 → S3_BUCKET 配了但是空的：不接入对象存储请把这一行删掉或注释掉');
    }
    const required = ['S3_REGION', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY', 'S3_FORCE_PATH_STYLE', 'S3_BACKUP_PREFIX'] as const;
    const missing = required.filter((key) => !env[key]);
    if (missing.length > 0) {
      throw new Error(`环境配置校验失败 → 配置了 S3_BUCKET 就必须同时配置：${missing.join(' / ')}`);
    }
    // 桶名合法性：SDK 客户端侧只挡「含 /」，其余非法名要等服务端才回 InvalidBucketName——
    // 那时又变成「只有请求期才暴露的误配置」。这里按 S3 的桶名规则一次校验干净。
    // 桶内路径写 S3_BACKUP_PREFIX，不要拼进 S3_BUCKET。
    if (!isValidBucketName(env.S3_BUCKET)) {
      throw new Error(
        `环境配置校验失败 → S3_BUCKET 不是合法的桶名（须为 3–63 位小写字母/数字/连字符/点，首尾为字母或数字；桶内路径请写进 S3_BACKUP_PREFIX）：${env.S3_BUCKET}`,
      );
    }
    // 前缀是桶内的一段路径：必须以 / 结尾，避免和同前缀下的其它 key 撞名
    const prefix = env.S3_BACKUP_PREFIX;
    if (!prefix || !prefix.endsWith('/')) {
      throw new Error(`环境配置校验失败 → S3_BACKUP_PREFIX 必须以 / 结尾：${prefix ?? ''}`);
    }
  }
  parseExtraOrigins(env.APP_EXTRA_ORIGINS);
  if (env.NODE_ENV === 'production') {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
      // 生产环境允许第三方登录暂不开放（邮箱/密码登录兜底），但要明确记录
      console.warn('[env] 未配置 Google OAuth：生产环境将没有 Google 登录');
    }
    if (!env.LINUXDO_OAUTH_CLIENT_ID || !env.LINUXDO_OAUTH_CLIENT_SECRET) {
      console.warn('[env] 未配置 LinuxDo OAuth：生产环境将没有 LINUX DO 登录');
    }
  }
  return env;
}

/**
 * 桶名是否合法：3–63 位，只含小写字母、数字、连字符与点，首尾必须是字母或数字。
 *
 * AWS 与 Cloudflare R2 的桶名规则一致（点号开头/结尾的虚拟主机式桶名不算常规桶名）。
 * SDK 客户端侧只挡「含 /」，其余非法名要等服务端才回 InvalidBucketName——
 * 启动期自己校验一遍，配置错就别拖到第一次打桶才炸。
 */
function isValidBucketName(name: string): boolean {
  return /^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(name);
}

/** 解析 APP_EXTRA_ORIGINS：只接受 http(s) 纯 origin（不带路径/结尾斜杠），非法值就地失败。 */
function parseExtraOrigins(raw: string): string[] {
  const values = raw.split(',').map((value) => value.trim()).filter(Boolean);
  for (const value of values) {
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      throw new Error(`环境配置校验失败 → APP_EXTRA_ORIGINS 含非法来源：${value}`);
    }
    if (!/^https?:$/.test(url.protocol) || url.origin !== value) {
      throw new Error(`环境配置校验失败 → APP_EXTRA_ORIGINS 只接受 http(s) origin（不带路径）：${value}`);
    }
  }
  return values;
}

/** 全部允许的浏览器来源：网页主站 + 额外来源（CORS 与 better-auth trustedOrigins 共用）。 */
export function allowedOrigins(env: Env): string[] {
  return [...new Set([env.PUBLIC_BASE_URL, ...parseExtraOrigins(env.APP_EXTRA_ORIGINS)])];
}
