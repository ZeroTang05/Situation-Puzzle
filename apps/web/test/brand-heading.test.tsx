/** 验证中英文品牌标题的标识引用和可访问名称，以及两端共享同一素材目录。 */
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { resolveConfig } from 'vite';
import { BrandHeading } from '../src/brand-heading.js';
import { BRAND_NAME, BRAND_NAME_EN, t } from '@jev/i18n';

describe('统一品牌标识', () => {
  it.each([['zh', BRAND_NAME], ['en', BRAND_NAME_EN]] as const)('%s 界面使用对应语言的品牌名，图标不重复朗读', (language, brand) => {
    const title = t(language).brand;
    expect(title).toBe(brand);
    const html = renderToStaticMarkup(<BrandHeading>{title}</BrandHeading>);
    expect(html).toContain(`<span>${title}</span>`);
    expect(html).toContain('src="/icon.svg"');
    expect(html).toContain('alt=""');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('width="28" height="28"');
  });
  it('玩家端和管理端从同一个目录发布图标', async () => {
    const web = await resolveConfig({ configFile: fileURLToPath(new URL('../vite.config.ts', import.meta.url)) }, 'build');
    const admin = await resolveConfig({ configFile: fileURLToPath(new URL('../../admin/vite.config.ts', import.meta.url)) }, 'build');
    expect(resolve(web.publicDir)).toBe(fileURLToPath(new URL('../../../assets/public', import.meta.url)));
    expect(admin.publicDir).toBe(web.publicDir);
  });
});
