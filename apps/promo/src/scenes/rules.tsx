/**
 * ③ 规则（13–20s）：汤面 vs 汤底两张卡片，再弹出 Jev 的三种回答。
 */
import type { ReactNode } from 'react';
import { AbsoluteFill, Img, useCurrentFrame } from 'remotion';
import { pop, progress, riseIn, RGB } from '../anim';
import { SeaBackground } from '../components/sea-background';
import { VerdictBadge } from '../components/verdict-badge';
import { SANS } from '../fonts';
import type { Cue } from '../cues';
import { usePromoCopy } from '../locale';
import { storySeaUrl } from '../visual-assets';

const BADGES = ['yes', 'no', 'irrelevant'] as const;
const LOCK_AT = 44;
const BADGE_START = 112;
const BADGE_GAP = 12;

export const RULES_CUES: Cue[] = [
  { at: 10, sfx: 'whoosh', volume: 0.45 },
  { at: LOCK_AT, sfx: 'tap', volume: 0.6 },
  ...BADGES.map((_, i): Cue => ({ at: BADGE_START + i * BADGE_GAP, sfx: 'pop', volume: 0.6 })),
];

function Card({ label, note, children, accent, appear, image }: { label: string; note: string; children: ReactNode; accent: string; appear: number; image?: boolean }) {
  return (
    <div
      style={{
        position: 'relative',
        width: 470,
        height: 230,
        padding: '26px 30px',
        border: `1px solid rgba(${accent}, 0.45)`,
        borderRadius: 14,
        overflow: 'hidden',
        background: 'var(--panel)',
        opacity: appear,
        transform: `translateY(${(1 - appear) * 40}px)`,
        boxShadow: `0 20px 60px rgba(0,0,0,.4), 0 0 40px rgba(${accent}, 0.08)`,
      }}
    >
      {image && <Img src={storySeaUrl} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.85 }} />}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'baseline', gap: 14, marginBottom: 16 }}>
        <span style={{ fontSize: 34, fontWeight: 900, color: `rgb(${accent})` }}>{label}</span>
        <span style={{ fontSize: 18, color: 'var(--muted)', fontWeight: 500 }}>{note}</span>
      </div>
      {children}
    </div>
  );
}

function LockIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="10.5" width="16" height="10.5" rx="2" />
      <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
    </svg>
  );
}

export function RulesScene() {
  const { RULES } = usePromoCopy();
  const frame = useCurrentFrame();
  const left = progress(frame, 12, 22);
  const right = progress(frame, 26, 22);
  const lock = pop(frame, LOCK_AT);
  const askLine = riseIn(frame, 92, 20);

  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <SeaBackground glow={0.8} />
      <div style={{ position: 'absolute', top: 64, width: '100%', textAlign: 'center', ...riseIn(frame, 0, 20) }}>
        <h2 style={{ margin: 0, fontSize: 50, fontWeight: 900, letterSpacing: 4 }}>{RULES.heading}</h2>
      </div>

      <div style={{ position: 'absolute', top: 168, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 60 }}>
        <Card label={RULES.surfaceLabel} note={RULES.surfaceNote} accent={RGB.accent} appear={left} image>
          <p style={{ position: 'relative', margin: 0, fontSize: 24, lineHeight: 1.6, color: 'var(--ink)' }}>{RULES.surfaceText}</p>
        </Card>
        <Card label={RULES.bottomLabel} note={RULES.bottomNote} accent={RGB.gold} appear={right}>
          <p style={{ margin: 0, fontSize: 24, lineHeight: 1.6, color: 'var(--ink)', filter: 'blur(9px)', opacity: 0.7 }}>{RULES.bottomText}</p>
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '58%',
              color: 'var(--gold)',
              transform: `translate(-50%, -50%) scale(${lock})`,
              filter: `drop-shadow(0 0 16px rgba(${RGB.gold}, .6))`,
            }}
          >
            <LockIcon size={68} />
          </div>
        </Card>
      </div>

      <div style={{ position: 'absolute', top: 470, width: '100%', textAlign: 'center', ...askLine }}>
        <p style={{ margin: 0, fontSize: 32, fontWeight: 700, color: 'var(--ink)', letterSpacing: 2 }}>{RULES.askLine}</p>
      </div>
      <div style={{ position: 'absolute', top: 548, width: '100%', display: 'flex', justifyContent: 'center', gap: 36 }}>
        {BADGES.map((v, i) => {
          const p = pop(frame, BADGE_START + i * BADGE_GAP);
          return (
            <div key={v} style={{ transform: `scale(${p})`, opacity: Math.min(1, p) }}>
              <VerdictBadge verdict={v} scale={3} style={{ background: 'rgba(10, 21, 34, .85)', boxShadow: '0 0 22px -4px currentColor', letterSpacing: 4 }} />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
