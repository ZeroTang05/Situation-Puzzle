/**
 * 配乐与音效。
 * 配乐：Mixkit「Brainiac」（Alejandro Magaña，Mixkit Free License）。开场用低通滤波版本
 * 营造「水下」闷响，品牌亮相那一刻切到原声，像从海底浮出水面；结尾淡出。
 * 音效：各场景导出的提示点（场景内帧号）在这里换算到总时间线。
 */
import { Audio } from '@remotion/media';
import { interpolate, Sequence, staticFile } from 'remotion';
import type { Cue } from './cues';
import { DEMO_CUES } from './scenes/demo';
import { ENDING_CUES } from './scenes/ending';
import { FEATURES_CUES } from './scenes/features';
import { HOOK_CUES } from './scenes/hook';
import { LOGO_CUES } from './scenes/logo';
import { MULTI_CUES } from './scenes/multi';
import { RULES_CUES } from './scenes/rules';
import { SCENE_STARTS, TOTAL_FRAMES, type SceneId } from './timeline';

const SCENE_CUES: Record<SceneId, Cue[]> = {
  hook: HOOK_CUES,
  logo: LOGO_CUES,
  rules: RULES_CUES,
  demo: DEMO_CUES,
  multi: MULTI_CUES,
  features: FEATURES_CUES,
  ending: ENDING_CUES,
};

const MUSIC_VOLUME = 0.5;
/** 水下 → 出水的切换点：品牌场景开始时 */
const SURFACE_AT = SCENE_STARTS.logo;
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export function Soundtrack() {
  const cues = (Object.keys(SCENE_CUES) as SceneId[]).flatMap((id) => SCENE_CUES[id].map((cue) => ({ ...cue, at: SCENE_STARTS[id] + cue.at })));
  return (
    <>
      <Audio
        src={staticFile('audio/music-muffled.mp3')}
        volume={(f) => 0.55 * interpolate(f, [0, 24], [0, 1], clamp) * interpolate(f, [SURFACE_AT - 6, SURFACE_AT + 8], [1, 0], clamp)}
      />
      <Audio
        src={staticFile('audio/music.mp3')}
        volume={(f) => MUSIC_VOLUME * interpolate(f, [SURFACE_AT - 8, SURFACE_AT + 6], [0, 1], clamp) * interpolate(f, [TOTAL_FRAMES - 90, TOTAL_FRAMES - 4], [1, 0], clamp)}
      />
      {cues.map((cue, i) => (
        <Sequence key={i} from={cue.at} {...(cue.length === undefined ? {} : { durationInFrames: cue.length })} layout="none">
          <Audio src={staticFile(`audio/${cue.sfx}.mp3`)} volume={cue.volume} />
        </Sequence>
      ))}
    </>
  );
}
