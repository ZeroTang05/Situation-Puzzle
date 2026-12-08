/** 动画小工具：统一缓动曲线与「从某帧开始出现」的写法。 */
import { Easing, interpolate, spring } from 'remotion';

import { FPS } from './timeline';

/** 品牌色（与 packages/ui theme.css 的 rgb 分量一致），用于需要透明度插值的场合 */
export const RGB = {
  accent: '125, 216, 198',
  coral: '255, 155, 120',
  gold: '230, 192, 125',
  ink: '233, 239, 245',
  deep: '1, 11, 24',
} as const;

const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

/** 从 start 帧开始、持续 duration 帧的 0→1 进度（缓出） */
export function progress(frame: number, start: number, duration: number): number {
  return interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: easeOut,
  });
}

/** 弹簧入场：用于徽标、头像等「弹出来」的元素 */
export function pop(frame: number, start: number, fps = FPS): number {
  return spring({ frame: frame - start, fps, config: { damping: 12, stiffness: 180, mass: 0.6 } });
}

/** 淡入上移的通用样式 */
export function riseIn(frame: number, start: number, distance = 24, duration = 18): React.CSSProperties {
  const p = progress(frame, start, duration);
  return { opacity: p, transform: `translateY(${(1 - p) * distance}px)` };
}

/** 场景末尾淡出：返回透明度 */
export function fadeOutAt(frame: number, start: number, duration = 12): number {
  return 1 - progress(frame, start, duration);
}

/** 逐字打出：返回当前应显示的字符数 */
export function typed(frame: number, start: number, text: string, charsPerFrame = 0.6): string {
  const count = Math.max(0, Math.floor((frame - start) * charsPerFrame));
  return [...text].slice(0, count).join('');
}
