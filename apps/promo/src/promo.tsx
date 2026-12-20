/**
 * 宣传片主时间线：7 个场景用 TransitionSeries 串起来，场景之间交叉淡化。
 * 时长与转场长度定义在 timeline.ts。
 */
import type { Language } from '@jev/i18n';
import '@jev/ui/styles.css';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import type { ComponentType } from 'react';
import { AbsoluteFill } from 'remotion';
import { useFontsReady } from './fonts';
import { PromoLanguage } from './locale';
import { DemoScene } from './scenes/demo';
import { EndingScene } from './scenes/ending';
import { FeaturesScene } from './scenes/features';
import { HookScene } from './scenes/hook';
import { LogoScene } from './scenes/logo';
import { MultiScene } from './scenes/multi';
import { RulesScene } from './scenes/rules';
import { SCENE_DURATIONS, SCENE_ORDER, TRANSITION, type SceneId } from './timeline';
import { Soundtrack } from './soundtrack';

const COMPONENTS: Record<SceneId, ComponentType> = {
  hook: HookScene,
  logo: LogoScene,
  rules: RulesScene,
  demo: DemoScene,
  multi: MultiScene,
  features: FeaturesScene,
  ending: EndingScene,
};

export function Promo({ language }: { language: Language }) {
  useFontsReady(language);
  return (
    <PromoLanguage.Provider value={language}>
      <AbsoluteFill style={{ background: '#010b18' }}>
        <TransitionSeries>
          {SCENE_ORDER.flatMap((id, i) => {
            const Component = COMPONENTS[id];
            return [
              ...(i === 0 ? [] : [<TransitionSeries.Transition key={`${id}-t`} presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />]),
              <TransitionSeries.Sequence key={id} durationInFrames={SCENE_DURATIONS[id]}>
                <Component />
              </TransitionSeries.Sequence>,
            ];
          })}
        </TransitionSeries>
        <Soundtrack />
      </AbsoluteFill>
    </PromoLanguage.Provider>
  );
}
