/**
 * 导出关键帧：打包一次 Remotion 工程，按 timeline.ts 的 KEYFRAMES 逐张渲染 PNG，
 * 供确认画面使用。用法：pnpm --dir apps/promo still [关键帧名前缀...]
 */
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KEYFRAMES, SCENE_STARTS } from '../src/timeline.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.resolve(root, '../../assets/media/promo/stills');
mkdirSync(outDir, { recursive: true });

const filters = process.argv.slice(2);
const targets = KEYFRAMES.filter((k) => filters.length === 0 || filters.some((f) => k.name.startsWith(f)));
if (targets.length === 0) throw new Error(`没有匹配的关键帧：${filters.join(', ')}`);

const serveUrl = await bundle({ entryPoint: path.join(root, 'src', 'index.tsx') });
const composition = await selectComposition({ serveUrl, id: 'Promo' });

for (const k of targets) {
  const frame = SCENE_STARTS[k.scene] + k.at;
  const output = path.join(outDir, `${k.name}.png`);
  await renderStill({ serveUrl, composition, frame, output, imageFormat: 'png' });
  console.log(`${k.name}  帧 ${frame}  → ${output}`);
}
