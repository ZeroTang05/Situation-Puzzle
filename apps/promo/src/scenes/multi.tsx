/**
 * ⑤ 多人房间与用户主持（37–46s）：邀请链接拉人入座、大家的提问实时共享；
 * 随后一位成员接过主持权，亲手给出「是 / 否 / 无关」。
 */
import type { CSSProperties } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { pop, progress, RGB } from '../anim';
import { Caption } from '../components/caption';
import { Turn } from '../components/phone';
import { SeaBackground } from '../components/sea-background';
import { SANS } from '../fonts';
import type { Cue } from '../cues';
import { displayVerdict } from '@jev/i18n';
import { usePromoCopy } from '../locale';

const BEAT_B = 146;
const SEAT_START = 18;
const CHAT_STARTS = [70, 100];
const PENDING_AT = 168;
const TAP_AT = 222;
const AVATAR_COLORS = [RGB.accent, RGB.coral, RGB.gold, '142, 166, 186', RGB.accent, RGB.gold, RGB.coral, '142, 166, 186'];
const UI_SCALE = 1.3;
const INVITE_AT = 6;
const SEAT_GAP = 5;
const CHAT_JUDGE = 16;

export const MULTI_CUES: Cue[] = [
  { at: INVITE_AT, sfx: 'send', volume: 0.55 },
  ...AVATAR_COLORS.map((_, i): Cue => ({ at: SEAT_START + i * SEAT_GAP, sfx: 'pop-soft', volume: 0.32 })),
  ...CHAT_STARTS.flatMap((at): Cue[] => [
    { at, sfx: 'send', volume: 0.4 },
    { at: at + CHAT_JUDGE, sfx: 'pop', volume: 0.5 },
  ]),
  { at: BEAT_B + 8, sfx: 'sparkle', volume: 0.55 },
  { at: PENDING_AT, sfx: 'send', volume: 0.4 },
  { at: TAP_AT, sfx: 'tap', volume: 0.7 },
  { at: TAP_AT + 2, sfx: 'pop', volume: 0.55 },
];

function Avatar({ name, color, appear, host }: { name: string; color: string; appear: number; host: number }) {
  const { MULTI } = usePromoCopy();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, width: 104, transform: `scale(${appear})`, opacity: Math.min(1, appear) }}>
      <div style={{ position: 'relative' }}>
        <div
          style={{
            width: 66,
            height: 66,
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            fontSize: 28,
            fontWeight: 900,
            color: `rgb(${color})`,
            background: `rgba(${color}, 0.14)`,
            border: `2px solid rgba(${color}, ${0.5 + host * 0.5})`,
            boxShadow: host > 0 ? `0 0 ${28 * host}px rgba(${RGB.gold}, 0.7)` : 'none',
          }}
        >
          {[...name][0]}
        </div>
        {host > 0 && (
          <span
            className="verdict-badge"
            style={{
              position: 'absolute',
              left: '50%',
              top: -16,
              transform: `translateX(-50%) scale(${host})`,
              color: 'var(--gold)',
              background: '#0e1e33',
              fontSize: 13,
              padding: '0 6px',
              whiteSpace: 'nowrap',
            }}
          >
            {MULTI.hostTag}
          </span>
        )}
      </div>
      <span style={{ fontSize: 18, fontWeight: 600, color: 'var(--ink)' }}>{name}</span>
    </div>
  );
}

function HostButtons({ tapped }: { tapped: number }) {
  const { language } = usePromoCopy();
  const base: CSSProperties = { flex: 1, textAlign: 'center', padding: '3px 0', borderRadius: 5, fontSize: 13, fontWeight: 700, border: '1px solid currentColor' };
  return (
    <div style={{ display: 'flex', gap: 6, marginTop: 2, width: language === 'en' ? 235 : 180 }}>
      <span style={{ ...base, color: 'var(--ok)', background: `rgba(${RGB.accent}, ${0.12 + tapped * 0.4})` }}>{displayVerdict('yes', language)}</span>
      <span style={{ ...base, color: 'var(--coral)' }}>{displayVerdict('no', language)}</span>
      <span style={{ ...base, color: 'var(--muted)' }}>{displayVerdict('irrelevant', language)}</span>
    </div>
  );
}

export function MultiScene() {
  const { MULTI, PHONE, language } = usePromoCopy();
  const frame = useCurrentFrame();
  const invite = pop(frame, INVITE_AT);
  const inviteOut = progress(frame, 60, 14);
  const host = pop(frame, BEAT_B + 8);
  const panel = progress(frame, 52, 20);

  // 模拟点击：指针从右下移动到「是」并按下
  const cursorMove = progress(frame, PENDING_AT + 14, 30);
  const press = interpolate(frame, [TAP_AT - 4, TAP_AT, TAP_AT + 6], [1, 0.82, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const cursorOpacity = progress(frame, PENDING_AT + 10, 8) * (1 - progress(frame, TAP_AT + 20, 10));

  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <SeaBackground glow={1} />
      <div style={{ position: 'absolute', left: 104, top: 250, width: 500 }}>
        <Caption title={MULTI.captionA.title} sub={MULTI.captionA.sub} start={4} end={BEAT_B} />
        <Caption title={MULTI.captionB.title} sub={MULTI.captionB.sub} start={BEAT_B} />
      </div>

      {/* 邀请链接提示条 */}
      <div
        style={{
          position: 'absolute',
          left: 712,
          top: 40,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 18px',
          borderRadius: 8,
          border: `1px solid rgba(${RGB.accent}, .5)`,
          background: 'rgba(14, 30, 51, .95)',
          color: 'var(--accent)',
          fontSize: 20,
          fontWeight: 700,
          transform: `scale(${invite}) translateY(${-inviteOut * 20}px)`,
          opacity: Math.min(1, invite) * (1 - inviteOut),
        }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
        </svg>
        {MULTI.invite}
      </div>

      {/* 8 个座位 */}
      <div style={{ position: 'absolute', left: 676, top: 96, width: 440, display: 'flex', flexWrap: 'wrap', rowGap: 18, justifyContent: 'space-between' }}>
        {MULTI.players.map((name, i) => (
          <Avatar key={name} name={name} color={AVATAR_COLORS[i] ?? RGB.accent} appear={pop(frame, SEAT_START + i * SEAT_GAP)} host={i === 0 ? host : 0} />
        ))}
      </div>

      {/* 共享对话：所有人的提问与判定在同一个流里 */}
      <div
        style={{
          position: 'absolute',
          left: 676,
          top: 346,
          width: 440,
          height: 300,
          borderRadius: 12,
          border: '1px solid var(--line)',
          background: 'rgba(10, 21, 34, .82)',
          overflow: 'hidden',
          maskImage: 'linear-gradient(to bottom, transparent 0, #000 56px)',
          opacity: panel,
          transform: `translateY(${(1 - panel) * 30}px)`,
        }}
      >
        <div
          style={{
            width: 440 / UI_SCALE,
            height: 300 / UI_SCALE,
            transform: `scale(${UI_SCALE})`,
            transformOrigin: '0 0',
            padding: '0 10px 10px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            fontSize: 16,
            lineHeight: 1.6,
          }}
        >
          {MULTI.chat.map((c, i) => {
            const at = CHAT_STARTS[i] ?? 0;
            return (
              <Turn
                key={c.text}
                kind="ask"
                name={c.name}
                text={c.text}
                appear={progress(frame, at, 10)}
                verdictIn={pop(frame, at + CHAT_JUDGE)}
                verdict={c.verdict}
                confidence={c.confidence}
                pendingText={PHONE.judging}
              />
            );
          })}
          <Turn
            kind="ask"
            name={MULTI.pending.name}
            text={MULTI.pending.text}
            appear={progress(frame, PENDING_AT, 10)}
            verdictIn={pop(frame, TAP_AT + 2)}
            verdict="yes"
            pendingText={MULTI.waiting}
            pendingExtra={<HostButtons tapped={progress(frame, TAP_AT - 4, 4)} />}
            extra={<small style={{ color: 'var(--gold)', fontSize: 12, fontWeight: 600 }}>{MULTI.hostBy}</small>}
          />
        </div>
      </div>

      {/* 主持人的指针 */}
      <div
        style={{
          position: 'absolute',
          left: interpolate(cursorMove, [0, 1], [1180, language === 'en' ? 835 : 806]),
          top: interpolate(cursorMove, [0, 1], [720, 600]),
          opacity: cursorOpacity,
          transform: `scale(${press})`,
          filter: 'drop-shadow(0 4px 10px rgba(0,0,0,.5))',
        }}
      >
        <svg width="34" height="34" viewBox="0 0 24 24">
          <path d="M5 3l14 8-6 1.6L10 19z" fill="#e9eff5" stroke="#0a1522" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      </div>
    </AbsoluteFill>
  );
}
