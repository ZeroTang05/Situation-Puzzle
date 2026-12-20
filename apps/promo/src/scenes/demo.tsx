/**
 * ④ 对局演示（20–37s）：手机里真实还原一局单人推理——
 * 提问得到是/否、Jev 坦白「无法确定」、解锁提示、提交还原并破解成功。
 */
import type { ReactElement } from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame } from 'remotion';
import { pop, progress, RGB } from '../anim';
import { Caption } from '../components/caption';
import { Composer, HintCapsule, Phone, PhoneTopbar, StoryCard, Turn } from '../components/phone';
import { SeaBackground } from '../components/sea-background';
import { SANS } from '../fonts';
import type { Cue } from '../cues';
import { usePromoCopy } from '../locale';

const JUDGE_FRAMES = 18; // 「判定中」停留时长

/** 两种语言共用原片的发送和音效时刻，英文打字按各句长度调整速度。 */
const ASKS = [
  { typeStart: 28, send: 49 },
  { typeStart: 84, send: 103 },
  { typeStart: 176, send: 194 },
].map((ask) => ({ ...ask, judged: ask.send + JUDGE_FRAMES }));
const CAPTION_STARTS = [0, 166, 256, 346];
const HINT_IN = 262;
const HINT_OUT = 340;
const SOLVE_TAB = 350;
const SOLVE_TYPE = 356;

const SOLVE_SEND = 387;
const SOLVE_JUDGED = SOLVE_SEND + 26;

export const DEMO_CUES: Cue[] = [
  { at: 0, sfx: 'whoosh', volume: 0.5 },
  ...ASKS.flatMap((a): Cue[] => [
    { at: a.typeStart, sfx: 'typing', volume: 0.35, length: a.send - a.typeStart - 2 },
    { at: a.send, sfx: 'send', volume: 0.5 },
    { at: a.judged, sfx: 'pop', volume: 0.6 },
  ]),
  { at: HINT_IN, sfx: 'hint', volume: 0.6 },
  { at: SOLVE_TYPE, sfx: 'typing', volume: 0.35, length: SOLVE_SEND - SOLVE_TYPE - 2 },
  { at: SOLVE_SEND, sfx: 'send', volume: 0.5 },
  { at: SOLVE_JUDGED, sfx: 'solved', volume: 0.75 },
];

/** 还原文本：可见部分照常显示，后半句模糊打码 */
function SolveText({ count }: { count: number }) {
  const { DEMO_SOLVE } = usePromoCopy();
  const visibleLen = [...DEMO_SOLVE.visible].length;
  const hidden = [...DEMO_SOLVE.hidden].slice(0, Math.max(0, count - visibleLen)).join('');
  return (
    <>
      {[...DEMO_SOLVE.visible].slice(0, count).join('')}
      <span style={{ filter: 'blur(4.5px)', opacity: 0.85 }}>{hidden}</span>
    </>
  );
}

const CONFETTI = Array.from({ length: 46 }, (_, i) => ({
  angle: random(`ca-${i}`) * Math.PI * 2,
  dist: 180 + random(`cd-${i}`) * 420,
  size: 5 + random(`cs-${i}`) * 9,
  gold: random(`cg-${i}`) > 0.55,
  spin: random(`cr-${i}`) * 720,
}));

export function DemoScene({ cover }: { cover?: ReactElement }) {
  const { DEMO_CAPTIONS, DEMO_HINT, DEMO_QUESTIONS, DEMO_SOLVE, DEMO_SOLVED, PHONE, PUZZLE_STORY, PUZZLE_TITLE, RULES, language } = usePromoCopy();
  const currentFrame = useCurrentFrame();
  // 封面定格在第一条提示展开后，与片中对局共用同一套界面。
  const frame = cover ? HINT_IN + 38 : currentFrame;
  const phoneIn = progress(frame, 0, 26);
  const questions = DEMO_QUESTIONS.map((question, i) => ({ ...question, ...ASKS[i]! }));

  // 输入框当前内容：按时间线判断谁在打字
  let composerText = '';
  let composerSolve = false;
  for (const a of questions) {
    const speed = language === 'en' ? a.text.length / (a.send - a.typeStart - 4) : 0.6;
    if (frame >= a.typeStart && frame < a.send) composerText = [...a.text].slice(0, Math.floor((frame - a.typeStart) * speed)).join('');
  }
  const solveLength = [...DEMO_SOLVE.visible, ...DEMO_SOLVE.hidden].length;
  const solveCount = Math.floor((frame - SOLVE_TYPE) * solveLength / (SOLVE_SEND - SOLVE_TYPE - 4));
  if (frame >= SOLVE_TYPE && frame < SOLVE_SEND) composerSolve = true;

  const hint = progress(frame, HINT_IN, 12) * (1 - progress(frame, HINT_OUT, 10));
  const solved = progress(frame, SOLVE_JUDGED, 16);
  const flash = interpolate(frame, [SOLVE_JUDGED, SOLVE_JUDGED + 6, SOLVE_JUDGED + 40], [0, 0.55, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const stamp = pop(frame, SOLVE_JUDGED + 4);
  const burst = progress(frame, SOLVE_JUDGED + 2, 40);

  return (
    <AbsoluteFill style={{ fontFamily: SANS }}>
      <SeaBackground image={cover ? 0.8 : 0} glow={1} />

      {cover ?? (
        <div style={{ position: 'absolute', left: 104, top: 250, width: 520 }}>
          {DEMO_CAPTIONS.map((c, i) => {
            const start = CAPTION_STARTS[i] ?? 0;
            const end = CAPTION_STARTS[i + 1];
            return <Caption key={c.title} title={c.title} sub={c.sub} start={start + 6} {...(end === undefined ? {} : { end: end + 6 })} />;
          })}
        </div>
      )}

      <Phone scale={1.25} style={{ left: 712, top: 16, opacity: phoneIn, transform: `translateY(${(1 - phoneIn) * 80}px) rotate(${(1 - phoneIn) * 4}deg)` }}>
        <PhoneTopbar title={PUZZLE_TITLE} left={PHONE.back} right={PHONE.players} />
        <StoryCard label={`${RULES.surfaceLabel} · ${PUZZLE_TITLE}`} text={PUZZLE_STORY} />
        <div style={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', overflow: 'hidden', padding: '8px 0 4px' }}>
          {questions.map((a) => (
            <Turn
              key={a.text}
              kind="ask"
              text={a.text}
              appear={progress(frame, a.send, 10)}
              verdictIn={pop(frame, a.judged)}
              verdict={a.verdict}
              confidence={a.confidence}
              pendingText={PHONE.judging}
            />
          ))}
          <Turn
            kind="solve"
            text={<SolveText count={solveLength} />}
            appear={progress(frame, SOLVE_SEND, 12)}
            verdictIn={pop(frame, SOLVE_JUDGED)}
            verdict="solved"
            confidence={0.86}
            pendingText={PHONE.judging}
          />
          <HintCapsule label={DEMO_HINT.label} text={DEMO_HINT.text} appear={hint} />
        </div>
        <Composer
          tab={frame >= SOLVE_TAB ? 'solve' : 'ask'}
          content={composerSolve ? <SolveText count={solveCount} /> : composerText}
          placeholder={PHONE.placeholder}
          labels={{ ask: PHONE.ask, solve: PHONE.solve }}
        />
      </Phone>

      {/* 破解成功：全屏青绿闪光 + 印章 + 彩屑 */}
      <AbsoluteFill style={{ background: `radial-gradient(circle at 72% 55%, rgba(${RGB.accent}, ${flash}) 0, transparent 70%)`, pointerEvents: 'none' }} />
      {burst > 0 &&
        CONFETTI.map((c, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 935 + Math.cos(c.angle) * c.dist * burst,
              top: 380 + Math.sin(c.angle) * c.dist * burst + burst * burst * 120,
              width: c.size,
              height: c.size * 0.45,
              borderRadius: 2,
              background: c.gold ? 'var(--gold)' : 'var(--accent)',
              opacity: 1 - progress(frame, SOLVE_JUDGED + 26, 24),
              transform: `rotate(${c.spin * burst}deg)`,
            }}
          />
        ))}
      <div
        style={{
          position: 'absolute',
          left: 935,
          top: 330,
          transform: `translate(-50%, -50%) rotate(-8deg) scale(${interpolate(stamp, [0, 1], [2.4, 1])})`,
          opacity: Math.min(1, stamp) * solved,
          padding: '14px 34px',
          border: '5px solid var(--accent)',
          borderRadius: 14,
          background: 'rgba(6, 35, 29, 0.88)',
          color: 'var(--accent)',
          fontSize: 64,
          fontWeight: 900,
          letterSpacing: 6,
          whiteSpace: 'nowrap',
          boxShadow: `0 0 60px rgba(${RGB.accent}, 0.55)`,
        }}
      >
        {DEMO_SOLVED}
      </div>
    </AbsoluteFill>
  );
}
