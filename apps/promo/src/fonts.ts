/**
 * 字体：思源黑体（正文/标题）+ 思源宋体（开场汤面）。
 * fontsource 按 unicode-range 拆分子集、用到才下载；渲染前用 document.fonts.load
 * 把全片用到的字符一次性加载完，避免某一帧出现回退字体。
 */
import '@fontsource/noto-sans-sc/400.css';
import '@fontsource/noto-sans-sc/500.css';
import '@fontsource/noto-sans-sc/700.css';
import '@fontsource/noto-sans-sc/900.css';
import '@fontsource/noto-serif-sc/500.css';
import '@fontsource/noto-serif-sc/700.css';
import { useEffect, useState } from 'react';
import { cancelRender, continueRender, delayRender } from 'remotion';
import { displayVerdict, confidenceLabel } from '@jev/i18n';
import * as copy from './copy';

export const SANS = '"Noto Sans SC", sans-serif';
export const SERIF = '"Noto Serif SC", serif';

/** 递归收集 copy.ts 中所有字符串，再补上判定标签、置信度与数字 */
function collectText(value: unknown, out: string[]): void {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectText(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => collectText(v, out));
}

function allText(): string {
  const parts: string[] = [];
  collectText(copy, parts);
  copy.VERDICT_KEYS.forEach((key) => parts.push(displayVerdict(key, 'zh')));
  parts.push(confidenceLabel(0.5, 'zh'), '0123456789%·…—「」“”？！，。/ ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz');
  return [...new Set(parts.join(''))].join('');
}

const FACES = [
  `400 20px ${SANS}`, `500 20px ${SANS}`, `700 20px ${SANS}`, `900 20px ${SANS}`,
  `500 20px ${SERIF}`, `700 20px ${SERIF}`,
];

/** 在顶层组件里调用一次：字体全部就绪前挂起渲染，加载失败直接抛错 */
export function useFontsReady(): void {
  const [handle] = useState(() => delayRender('加载思源字体子集'));
  useEffect(() => {
    const text = allText();
    Promise.all(FACES.map((face) => document.fonts.load(face, text)))
      .then((results) => {
        const empty = FACES.filter((_, i) => results[i]?.length === 0);
        if (empty.length > 0) throw new Error(`字体未匹配：${empty.join(', ')}`);
        continueRender(handle);
      })
      .catch((err: unknown) => cancelRender(err));
  }, [handle]);
}
