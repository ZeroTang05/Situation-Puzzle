/** 防止 H5 包漏掉分享模板，退化成只能复制网页链接。 */
import { fileURLToPath } from 'node:url';
import { loadEnv, resolveConfig } from 'vite';
import { expect, it } from 'vitest';
import taptap from '../../taptap/h5.config.json';

it.each(['taptap', 'taptap-debug'])('%s 构建包含房间邀请模板', async (mode) => {
  const configFile = fileURLToPath(new URL('../vite.config.ts', import.meta.url));
  const config = await resolveConfig({ configFile, mode }, 'build');
  const env = loadEnv(mode, process.cwd());
  const template = env.VITE_TAPTAP_SHARE_TEMPLATE_ID?.trim() || taptap.shareTemplateId;
  expect(template).toBeTruthy();
  expect(config.define?.['import.meta.env.VITE_TAPTAP_SHARE_TEMPLATE_ID']).toBe(JSON.stringify(template));
});
