/**
 * 全片文案集中在这里：场景只引用本文件，字体预加载也从这里收集全部字符，
 * 保证渲染任意一帧时用到的字形都已加载完毕。
 */
import { copy as uiCopy } from '@jev/i18n';

export const BRAND = uiCopy.zh.brand;

/** 示范题「终点线」的汤面（题库第一题，片中只露汤面，不露汤底） */
export const HOOK_LINES = [
  '7 年时间，我一直没有碰过那个东西。',
  '原来这个世界，真的有幽灵存在。',
  '我每天都在拉近我们之间的距离，',
  '但这一次，我还是输了。',
] as const;

export const HOOK_QUESTION = '「我」输给了谁？';

export const LOGO_TAGLINE = '我是 Jev，这碗汤的主持人。';

export const RULES = {
  heading: '海龟汤怎么玩？',
  surfaceLabel: '汤面',
  surfaceNote: '所有人可见',
  surfaceText: '7 年时间，我一直没有碰过那个东西……但这一次，我还是输了。',
  bottomLabel: '汤底',
  bottomNote: '只有 Jev 知道',
  bottomText: '真相藏在这碗汤的最底下，只有一问一答，才能把它捞上来。',
  askLine: '你只管提问，Jev 只回答',
} as const;

export const PUZZLE_TITLE = '终点线';
export const PUZZLE_STORY = '7年时间，我一直没有碰过那个东西。一个偶然的机会，我重新打开了它。原来这个世界真的有幽灵存在……';

export const DEMO_CAPTIONS = [
  { title: '大胆提问', sub: '任何能用「是 / 否」回答的问题' },
  { title: '拿不准，就直说', sub: '把握不够时，Jev 会回答「无法确定」' },
  { title: '卡住了？解锁提示', sub: '每题三条提示，逐条解锁' },
  { title: '想通了？还原真相', sub: 'Jev 对照汤底判定你的推理' },
] as const;

export const DEMO_QUESTIONS = [
  { text: '那个东西是游戏机吗？', verdict: 'yes', confidence: 0.92 },
  { text: '幽灵是真的鬼魂吗？', verdict: 'no', confidence: 0.97 },
  { text: '幽灵能看见我吗？', verdict: 'uncertain', confidence: 0.51 },
] as const;

export const DEMO_HINT = { label: '提示 1/3', text: '这里的“幽灵”来自一款赛车游戏。' } as const;

/** 还原文本：前半句可见，后半句在画面里打码，不剧透汤底 */
export const DEMO_SOLVE = { visible: '幽灵其实是', hidden: '爸爸留下的最快一圈记录，我在终点线前停了下来' } as const;
export const DEMO_SOLVED = '破解成功！';

export const PHONE = { back: '返回', players: '玩家 1/8', ask: '提问', solve: '还原真相', placeholder: '输入你的问题…', judging: '判定中…' } as const;

export const MULTI = {
  captionA: { title: '叫上朋友，一起破案', sub: '一个邀请链接，最多 8 人同房实时推理' },
  captionB: { title: '换你来当主持人', sub: '成员申请、房主同意，由你亲自判定' },
  invite: '邀请链接已复制',
  players: ['阿青', '小满', '老周', '七七', '木木', '大熊', '橙子', 'Leo'],
  chat: [
    { name: '小满', text: '幽灵一直跑同一条路线吗？', verdict: 'yes', confidence: 0.88 },
    { name: '七七', text: '那台机器以前有别人用过吗？', verdict: 'yes', confidence: 0.81 },
  ],
  pending: { name: '老周', text: '幽灵的路线是别人留下的吗？' },
  waiting: '等待主持人判定…',
  hostTag: '主持人',
  hostBy: '主持人判定',
} as const;

export const FEATURES = [
  { title: '446 道精选好汤', sub: '本格、变格，逐题署名来源', icon: 'bowl', count: 446 },
  { title: '单人模式', sub: '免登录，永久免费', icon: 'solo' },
  { title: '中英双语', sub: '题目、提示、汤底全套双语', icon: 'globe' },
  { title: '出题投稿', sub: '你的题，让全站来挑战', icon: 'pen' },
] as const;

export const ENDING_SLOGAN = '汤底，等你来喝。';

/** 判定标签文案取自产品 i18n，与站内显示完全一致 */
export const VERDICT_KEYS = ['yes', 'no', 'irrelevant', 'uncertain', 'solved', 'close', 'not_yet'] as const;
