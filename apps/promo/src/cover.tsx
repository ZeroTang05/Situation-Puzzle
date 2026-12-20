/** 英文 README 的视频封面复用演示镜头，片长跟随主时间线。 */
import { BRAND, COVER } from './copy.en';
import { SANS, useFontsReady } from './fonts';
import { PromoLanguage } from './locale';
import { DemoScene } from './scenes/demo';
import { FPS, TOTAL_FRAMES } from './timeline';

const seconds = Math.round(TOTAL_FRAMES / FPS);
const duration = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const lastWord = BRAND.lastIndexOf(' ');

function CoverTitle() {
  return (
    <div style={{ position: 'absolute', left: 96, top: 160, fontFamily: SANS, color: 'var(--ink)' }}>
      <h1 style={{ fontSize: 94, fontWeight: 900, lineHeight: 1.08, letterSpacing: -3, margin: 0 }}>
        {BRAND.slice(0, lastWord)}<br />
        <span style={{ color: 'var(--accent)' }}>{BRAND.slice(lastWord + 1)}</span>
      </h1>
      <p style={{ margin: '28px 0 42px', fontSize: 35, fontWeight: 500 }}>{COVER.tagline}</p>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 18, padding: '15px 30px', borderRadius: 44, background: 'var(--gold)', color: '#071624', fontSize: 28, fontWeight: 700 }}>
        <svg width="24" height="28" viewBox="0 0 24 28"><path fill="currentColor" d="M2 1L23 14L2 27Z" /></svg>
        {COVER.action}
        <span style={{ fontSize: 24, opacity: 0.75 }}>{duration}</span>
      </div>
    </div>
  );
}

export function EnglishCover() {
  useFontsReady('en');
  return (
    <PromoLanguage.Provider value="en">
      <DemoScene cover={<CoverTitle />} />
    </PromoLanguage.Provider>
  );
}
