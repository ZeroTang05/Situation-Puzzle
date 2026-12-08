/**
 * 时间线：各场景时长、转场长度与关键帧位置。
 * 纯数据、无依赖，Remotion 场景与导出脚本（Node 直接运行 .ts）共用这一份。
 */
export const FPS = 30;
export const TRANSITION = 15;

export const SCENE_DURATIONS = {
  hook: 270,
  logo: 135,
  rules: 210,
  demo: 510,
  multi: 285,
  features: 195,
  ending: 165,
} as const;

export type SceneId = keyof typeof SCENE_DURATIONS;
export const SCENE_ORDER = Object.keys(SCENE_DURATIONS) as SceneId[];

/** 每个场景在总时间线上的起始帧（扣除转场重叠） */
export const SCENE_STARTS = Object.fromEntries(
  SCENE_ORDER.map((id, i) => [id, SCENE_ORDER.slice(0, i).reduce((sum, p) => sum + SCENE_DURATIONS[p] - TRANSITION, 0)]),
) as Record<SceneId, number>;

export const TOTAL_FRAMES = SCENE_ORDER.reduce((sum, id) => sum + SCENE_DURATIONS[id], 0) - TRANSITION * (SCENE_ORDER.length - 1);

/** 给用户确认画面用的关键帧：场景 + 场景内帧号 */
export const KEYFRAMES: { name: string; scene: SceneId; at: number }[] = [
  { name: '01-hook', scene: 'hook', at: 190 },
  { name: '02-hook-question', scene: 'hook', at: 250 },
  { name: '03-logo', scene: 'logo', at: 120 },
  { name: '04-rules', scene: 'rules', at: 190 },
  { name: '05-demo-ask', scene: 'demo', at: 150 },
  { name: '06-demo-hint', scene: 'demo', at: 300 },
  { name: '07-demo-solved', scene: 'demo', at: 450 },
  { name: '08-multi', scene: 'multi', at: 130 },
  { name: '09-multi-tap', scene: 'multi', at: 219 },
  { name: '10-multi-host', scene: 'multi', at: 270 },
  { name: '11-features', scene: 'features', at: 170 },
  { name: '12-ending', scene: 'ending', at: 110 },
];
