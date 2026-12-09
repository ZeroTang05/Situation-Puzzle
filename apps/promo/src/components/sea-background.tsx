/**
 * 深海背景：底色与光晕取自站点 body 背景（theme.css），
 * 可叠加站内汤面同款海底图，并有缓慢上浮的气泡粒子。
 */
import { AbsoluteFill, Img, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { RGB } from '../anim';
import { storySeaUrl } from '../visual-assets';

const BUBBLES = Array.from({ length: 34 }, (_, i) => ({
  x: random(`bx-${i}`) * 1280,
  size: 2 + random(`bs-${i}`) * 5,
  speed: 0.25 + random(`bv-${i}`) * 0.6,
  offset: random(`bo-${i}`) * 900,
  sway: 8 + random(`bw-${i}`) * 18,
  alpha: 0.15 + random(`ba-${i}`) * 0.35,
}));

export function SeaBackground({ image = 0, glow = 1 }: { image?: number; glow?: number }) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const zoom = interpolate(frame, [0, durationInFrames], [1.04, 1.12]);
  return (
    <AbsoluteFill style={{ background: '#010b18', overflow: 'hidden' }}>
      {image > 0 && (
        <Img
          src={storySeaUrl}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: image, transform: `scale(${zoom})` }}
        />
      )}
      <AbsoluteFill
        style={{
          opacity: glow,
          background: 'radial-gradient(circle at 70% 0, rgba(23, 71, 110, 0.95) 0, transparent 560px)',
        }}
      />
      {BUBBLES.map((b, i) => {
        const y = 760 - ((frame * b.speed + b.offset) % 900);
        const x = b.x + Math.sin((frame + b.offset) / 40) * b.sway;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: b.size,
              height: b.size,
              borderRadius: '50%',
              background: `rgba(${RGB.accent}, ${b.alpha})`,
              boxShadow: `0 0 ${b.size * 2}px rgba(${RGB.accent}, ${b.alpha * 0.8})`,
            }}
          />
        );
      })}
      {/* 四周暗角，让视线集中在画面中央 */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(1, 6, 14, 0.75) 100%)' }} />
    </AbsoluteFill>
  );
}
