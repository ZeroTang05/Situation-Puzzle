/**
 * ⑦ 收尾（52–57s）：品牌图标 + 名称 + 口号，最后淡出到黑场。
 */
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { pop, progress, RGB } from '../anim';
import { Logo } from '../components/logo';
import { SeaBackground } from '../components/sea-background';
import { SANS, SERIF } from '../fonts';
import type { Cue } from '../cues';
import { SCENE_DURATIONS } from '../timeline';
import { usePromoCopy } from '../locale';

const ENDING_DURATION = SCENE_DURATIONS.ending;

export const ENDING_CUES: Cue[] = [{ at: 2, sfx: 'drop', volume: 0.6 }, { at: 40, sfx: 'sparkle', volume: 0.45 }];

export function EndingScene() {
  const { BRAND, ENDING_SLOGAN, language } = usePromoCopy();
  const frame = useCurrentFrame();
  const logo = pop(frame, 4);
  const title = progress(frame, 16, 20);
  const slogan = progress(frame, 40, 24);
  const out = progress(frame, ENDING_DURATION - 24, 24);
  const breathe = 1 + Math.sin(frame / 18) * 0.015;

  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <SeaBackground image={0.75} glow={0.8} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', gap: 0, opacity: 1 - out }}>
        <div style={{ transform: `scale(${logo * breathe})`, filter: `drop-shadow(0 0 40px rgba(${RGB.accent}, 0.4))` }}>
          <Logo size={150} />
        </div>
        <h1
          style={{
            margin: '30px 0 0',
            fontSize: 76,
            fontWeight: 900,
            letterSpacing: language === 'en' ? -1 : 8,
            color: 'var(--ink)',
            opacity: title,
            transform: `translateY(${(1 - title) * 20}px)`,
          }}
        >
          {BRAND}
        </h1>
        <p
          style={{
            margin: '18px 0 0',
            fontFamily: SERIF,
            fontSize: 36,
            fontWeight: 700,
            letterSpacing: language === 'en' ? 0 : 10,
            color: 'var(--gold)',
            opacity: slogan,
            filter: `blur(${(1 - slogan) * 6}px)`,
            textShadow: `0 0 24px rgba(${RGB.gold}, 0.4)`,
            transform: `translateY(${interpolate(slogan, [0, 1], [10, 0])}px)`,
          }}
        >
          {ENDING_SLOGAN}
        </p>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
