import type { UiLang } from '../types/cv';

export function tBi(lang: UiLang, ar: string, en: string): string {
  return lang === 'ar' ? ar : en;
}
