/** Remotion 入口：注册宣传片合成（16:9，1280×720，30fps）。 */
import { Composition, registerRoot, Still } from 'remotion';
import { EnglishCover } from './cover';
import { Promo } from './promo';
import { FPS, TOTAL_FRAMES } from './timeline';

function Root() {
  return (
    <>
      <Composition id="Promo" component={Promo} defaultProps={{ language: 'zh' }} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1280} height={720} />
      <Composition id="Promo-EN" component={Promo} defaultProps={{ language: 'en' }} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1280} height={720} />
      <Still id="Cover-EN" component={EnglishCover} width={1280} height={720} />
    </>
  );
}

registerRoot(Root);
