/**
 * ① 开场钩子（0–9s）：汤面逐句浮现，最后定格金色问号，抛出悬念。
 */
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { progress, RGB } from '../anim';
import { SeaBackground } from '../components/sea-background';
import { SANS, SERIF } from '../fonts';
import type { Cue } from '../cues';
import { usePromoCopy } from '../locale';

const LINE_STARTS = [12, 62, 112, 162];
const QUESTION_AT = 205;

export const HOOK_CUES: Cue[] = [
  { at: 0, sfx: 'bubbles', volume: 0.4 },
  { at: QUESTION_AT - 6, sfx: 'impact', volume: 0.55 },
];

export function HookScene() {
  const { HOOK_LINES, HOOK_QUESTION, language } = usePromoCopy();
  const frame = useCurrentFrame();
  const linesOut = progress(frame, QUESTION_AT - 8, 18);
  const q = progress(frame, QUESTION_AT, 24);
  const qText = progress(frame, QUESTION_AT + 16, 18);
  const pulse = 1 + Math.sin((frame - QUESTION_AT) / 7) * 0.02 * q;

  return (
    <AbsoluteFill>
      <SeaBackground image={0.9} glow={0.6} />
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: 1 - linesOut, transform: `scale(${1 + linesOut * 0.06})`, filter: `blur(${linesOut * 6}px)` }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, alignItems: 'center' }}>
          {HOOK_LINES.map((line, i) => {
            const start = LINE_STARTS[i] ?? 0;
            const p = progress(frame, start, 26);
            const isLast = i === HOOK_LINES.length - 1;
            // 新句子出现后，前面的句子稍微压暗，视线跟着最新一句走
            const next = LINE_STARTS[i + 1];
            const dim = next === undefined ? 0 : progress(frame, next, 20) * 0.45;
            return (
              <p
                key={line}
                style={{
                  margin: 0,
                  fontFamily: SERIF,
                  fontWeight: isLast ? 700 : 500,
                  fontSize: isLast ? 44 : 36,
                  letterSpacing: language === 'en' ? 0 : 3,
                  color: isLast ? 'var(--gold)' : 'var(--ink)',
                  opacity: p * (1 - dim),
                  filter: `blur(${(1 - p) * 8}px)`,
                  transform: `translateY(${(1 - p) * 14}px)`,
                  textShadow: isLast ? `0 0 28px rgba(${RGB.gold}, 0.45)` : '0 2px 18px rgba(0,0,0,.6)',
                }}
              >
                {line}
              </p>
            );
          })}
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: q }}>
        <div
          style={{
            fontFamily: SERIF,
            fontWeight: 700,
            fontSize: 260,
            lineHeight: 1,
            color: 'var(--gold)',
            transform: `scale(${interpolate(q, [0, 1], [2.2, 1]) * pulse})`,
            textShadow: `0 0 60px rgba(${RGB.gold}, 0.6), 0 0 140px rgba(${RGB.gold}, 0.25)`,
          }}
        >
          {language === 'en' ? '?' : '？'}
        </div>
        <p
          style={{
            margin: '18px 0 0',
            fontFamily: SANS,
            fontWeight: 700,
            fontSize: 38,
            letterSpacing: language === 'en' ? 1 : 4,
            color: 'var(--ink)',
            opacity: qText,
            transform: `translateY(${(1 - qText) * 16}px)`,
          }}
        >
          {HOOK_QUESTION}
        </p>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
