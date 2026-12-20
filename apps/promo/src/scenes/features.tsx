/**
 * ⑥ 特色（46–52s）：四张卡片依次弹出，题库数量从 0 滚动到 446。
 */
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { pop, progress, RGB } from '../anim';
import { SeaBackground } from '../components/sea-background';
import { SANS } from '../fonts';
import type { Cue } from '../cues';
import { scripts, usePromoCopy } from '../locale';

const CARD_START = 8;
const CARD_GAP = 12;

export const FEATURES_CUES: Cue[] = scripts.zh.FEATURES.map((_, i) => ({ at: CARD_START + i * CARD_GAP, sfx: 'card', volume: 0.5 }));

function FeatureIcon({ name }: { name: (typeof scripts.zh.FEATURES)[number]['icon'] }) {
  const common = { width: 46, height: 46, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (name) {
    case 'bowl':
      return (
        <svg {...common}>
          <path d="M3 11h18c-.6 5.4-4.2 9-9 9s-8.4-3.6-9-9Z" />
          <path d="M9 7.5c0-1.6 1.3-2.8 2.9-2.8 1.5 0 2.7 1 2.7 2.4 0 1.7-2.6 1.8-2.6 2.9" />
        </svg>
      );
    case 'solo':
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6" />
        </svg>
      );
    case 'globe':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" />
        </svg>
      );
    case 'pen':
      return (
        <svg {...common}>
          <path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" />
          <path d="M13.5 6.5l3 3" />
        </svg>
      );
  }
}

export function FeaturesScene() {
  const { FEATURES, language } = usePromoCopy();
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <SeaBackground glow={1} />
      <div style={{ position: 'absolute', left: 120, top: 92, right: 120, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 34 }}>
        {FEATURES.map((f, i) => {
          const start = CARD_START + i * CARD_GAP;
          const p = pop(frame, start);
          const color = i % 2 === 0 ? RGB.accent : RGB.gold;
          // 题库数量滚动计数，标题里的数字随之变化
          const title = 'count' in f ? f.title.replace(String(f.count), String(Math.round(interpolate(progress(frame, start + 4, 40), [0, 1], [0, f.count])))) : f.title;
          return (
            <div
              key={f.title}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 24,
                height: 236,
                padding: '0 32px',
                borderRadius: 16,
                border: `1px solid rgba(${color}, 0.35)`,
                background: `linear-gradient(135deg, rgba(${color}, 0.1), rgba(14, 30, 51, 0.92) 55%)`,
                boxShadow: `0 24px 60px rgba(0,0,0,.35)`,
                transform: `scale(${0.85 + 0.15 * p}) translateY(${(1 - p) * 30}px)`,
                opacity: Math.min(1, p),
              }}
            >
              <div
                style={{
                  flex: 'none',
                  width: 92,
                  height: 92,
                  borderRadius: 20,
                  display: 'grid',
                  placeItems: 'center',
                  color: `rgb(${color})`,
                  background: `rgba(${color}, 0.12)`,
                  border: `1px solid rgba(${color}, 0.4)`,
                }}
              >
                <FeatureIcon name={f.icon} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: language === 'en' ? 34 : 40, fontWeight: 900, color: 'var(--ink)', letterSpacing: language === 'en' ? 0 : 1, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{title}</h3>
                <p style={{ margin: '10px 0 0', fontSize: 23, fontWeight: 500, color: 'var(--muted)' }}>{f.sub}</p>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}
