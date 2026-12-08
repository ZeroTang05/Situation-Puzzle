/**
 * 准备宣传片音频：下载 Mixkit 配乐与音效（Mixkit Free License，可免费商用、不要求署名；
 * 许可不允许把素材单独再分发，所以音频不入库，渲染前运行本脚本生成到 public/audio）。
 *   music.mp3          原曲 Brainiac（Alejandro Magaña）
 *   music-muffled.mp3  低通滤波版，开场「水下」效果
 *   其余音效           峰值统一到 -1 dB，场景提示点里的 volume 只负责相对音量
 * 依赖系统 ffmpeg / ffprobe。用法：pnpm --dir apps/promo audio
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = path.join(root, 'public', 'audio');
const sfx = (id: number) => `https://assets.mixkit.co/active_storage/sfx/${id}/${id}-preview.mp3`;

/** 文件名 → 下载地址（编号与标题已按 Mixkit 页面核对） */
const SOURCES: Record<string, string> = {
  'music.mp3': 'https://assets.mixkit.co/music/167/167.mp3', // Brainiac
  'bubbles.mp3': sfx(1321), // Deep water bubbles
  'impact.mp3': sfx(2903), // Movie whoosh impact presentation
  'whoosh.mp3': sfx(1492), // Cinematic whoosh fast transition
  'sparkle.mp3': sfx(2350), // Magic sparkle whoosh
  'drop.mp3': sfx(1317), // Water bubble
  'pop.mp3': sfx(2356), // Dry pop up notification alert
  'pop-soft.mp3': sfx(2357), // Bubble pop up alert notification
  'card.mp3': sfx(3005), // Explainer video pops whoosh light pop
  'send.mp3': sfx(2573), // Interface option select
  'tap.mp3': sfx(2580), // Light button
  'hint.mp3': sfx(911), // Interface hint notification
  'solved.mp3': sfx(952), // Correct answer reward
  'typing.mp3': sfx(1393), // Smartphone typing
};

/** 执行 ffmpeg，出错时 execFileSync 直接抛出（stderr 原样输出到终端） */
function ffmpeg(args: string[]): void {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'inherit', 'inherit'] });
}

/** volumedetect 的结果写在 stderr，用 spawnSync 取回 */
function peakDb(file: string): number {
  const run = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' });
  if (run.status !== 0) throw new Error(`ffmpeg 测峰值失败：${file}\n${run.stderr}`);
  const match = /max_volume: (-?[\d.]+) dB/.exec(run.stderr);
  if (!match?.[1]) throw new Error(`读不到峰值：${file}`);
  return Number(match[1]);
}

mkdirSync(target, { recursive: true });
const raw = mkdtempSync(path.join(tmpdir(), 'promo-audio-'));
try {
  for (const [name, url] of Object.entries(SOURCES)) {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) throw new Error(`下载失败 ${res.status}：${name} ${url}`);
    const file = path.join(raw, name);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));

    if (name === 'music.mp3') {
      ffmpeg(['-i', file, '-c', 'copy', path.join(target, name)]);
      ffmpeg(['-i', file, '-af', 'lowpass=f=420,lowpass=f=420,volume=4dB', '-b:a', '192k', path.join(target, 'music-muffled.mp3')]);
      console.log(`${name}  原曲 + 低通版`);
      continue;
    }
    const gain = -1 - peakDb(file);
    ffmpeg(['-i', file, '-af', `volume=${gain.toFixed(1)}dB`, '-b:a', '192k', path.join(target, name)]);
    console.log(`${name}  增益 ${gain.toFixed(1)} dB`);
  }
} finally {
  rmSync(raw, { recursive: true, force: true });
}
