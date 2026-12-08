/** 左侧大字说明：主标题 + 副标题，切换时上移淡入。 */
import { useCurrentFrame } from 'remotion';
import { progress } from '../anim';
import { SANS } from '../fonts';

interface CaptionProps {
  title: string;
  sub: string;
  /** 本条说明出现的帧 */
  start: number;
  /** 本条说明消失的帧（不传则一直显示） */
  end?: number;
}

export function Caption({ title, sub, start, end }: CaptionProps) {
  const frame = useCurrentFrame();
  const enter = progress(frame, start, 16);
  const leave = end === undefined ? 0 : progress(frame, end - 10, 10);
  const subEnter = progress(frame, start + 6, 16);
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, opacity: enter * (1 - leave), fontFamily: SANS }}>
      <div style={{ width: 56 * enter, height: 4, borderRadius: 2, background: 'var(--accent)', marginBottom: 22 }} />
      <h2
        style={{
          margin: 0,
          fontSize: 54,
          lineHeight: 1.15,
          fontWeight: 900,
          color: 'var(--ink)',
          letterSpacing: 1,
          transform: `translateY(${(1 - enter) * 26 - leave * 14}px)`,
        }}
      >
        {title}
      </h2>
      <p
        style={{
          margin: '18px 0 0',
          fontSize: 24,
          lineHeight: 1.5,
          fontWeight: 500,
          color: 'var(--muted)',
          opacity: subEnter,
          transform: `translateY(${(1 - subEnter) * 18}px)`,
        }}
      >
        {sub}
      </p>
    </div>
  );
}
