/** 每个合成独立选择语言，共用场景、时间线和音轨。 */
import { createContext, useContext } from 'react';
import type { Language } from '@jev/i18n';
import * as zh from './copy';
import * as en from './copy.en';

export const PromoLanguage = createContext<Language>('zh');
export const scripts = { zh: { ...zh, language: 'zh' }, en: { ...en, language: 'en' } } as const;

export function usePromoCopy() {
  return scripts[useContext(PromoLanguage)];
}
