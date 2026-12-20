/**
 * ② 品牌亮相（9–13s）：汤碗升起 → 问号一笔写出 → 点落进汤里激起涟漪 → 标题与口号。
 */
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { pop, progress, RGB } from '../anim';
import { Logo } from '../components/logo';
import { SeaBackground } from '../components/sea-background';
import { SANS } from '../fonts';
import type { Cue } from '../cues';
import { usePromoCopy } from '../locale';

const DOT_LAND = 44;
const TITLE_AT = 60;

export const LOGO_CUES: Cue[] = [
  { at: DOT_LAND - 2, sfx: 'drop', volume: 0.8 },
  { at: TITLE_AT, sfx: 'sparkle', volume: 0.55 },
];

export function LogoScene() {
  const { BRAND, LOGO_TAGLINE, language } = usePromoCopy();
  const english = language === 'en';
  const frame = useCurrentFrame();
  const bowl = pop(frame, 2);
  const stroke = progress(frame, 12, 26);
  const dot = progress(frame, 34, 10);
  const lift = progress(frame, 56, 22);
  const tagline = progress(frame, 88, 18);
  // 英文按单词入场，保留完整字距和词间空隙。
  const parts = english ? BRAND.split(' ') : [...BRAND];
  const accentFrom = parts.length - (english ? 1 : 3);

  return (
    <AbsoluteFill>
      <SeaBackground glow={1} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'relative', transform: `translateY(${-lift * 96}px) scale(${1 - lift * 0.2})` }}>
          {/* 点落进汤碗时的两圈涟漪 */}
          {[0, 8].map((delay) => {
            const r = progress(frame, DOT_LAND + delay, 30);
            return (
              <div
                key={delay}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '62%',
                  width: 320,
                  height: 120,
                  marginLeft: -160,
                  marginTop: -60,
                  borderRadius: '50%',
                  border: `3px solid rgba(${RGB.accent}, ${(1 - r) * 0.7})`,
                  transform: `scale(${0.2 + r * 1.1})`,
                  opacity: r > 0 ? 1 : 0,
                }}
              />
            );
          })}
          <div style={{ filter: `drop-shadow(0 0 ${30 + lift * 10}px rgba(${RGB.accent}, 0.35))` }}>
            <Logo size={230} bowl={bowl} stroke={stroke} dot={dot} plate={false} />
          </div>
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingTop: 210, fontFamily: SANS }}>
        <h1 style={{ margin: 0, display: 'flex', gap: english ? 20 : 0, fontSize: english ? 84 : 92, fontWeight: 900, letterSpacing: english ? -2 : 8, color: 'var(--ink)' }}>
          {parts.map((ch, i) => {
            const p = pop(frame, TITLE_AT + i * (english ? 9 : 4));
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  opacity: Math.min(1, p),
                  transform: `translateY(${(1 - p) * 40}px)`,
                  color: i >= accentFrom ? 'var(--accent)' : 'var(--ink)',
                  textShadow: i >= accentFrom ? `0 0 30px rgba(${RGB.accent}, 0.4)` : 'none',
                }}
              >
                {ch}
              </span>
            );
          })}
        </h1>
        <p
          style={{
            margin: '14px 0 0',
            fontSize: 30,
            fontWeight: 500,
            letterSpacing: english ? 0 : 2,
            color: 'var(--muted)',
            opacity: tagline,
            transform: `translateY(${interpolate(tagline, [0, 1], [14, 0])}px)`,
          }}
        >
          {LOGO_TAGLINE}
        </p>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
