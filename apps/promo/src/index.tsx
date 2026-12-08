/** Remotion 入口：注册宣传片合成（16:9，1280×720，30fps）。 */
import { Composition, registerRoot } from 'remotion';
import { Promo } from './promo';
import { FPS, TOTAL_FRAMES } from './timeline';

function Root() {
  return <Composition id="Promo" component={Promo} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1280} height={720} />;
}

registerRoot(Root);
