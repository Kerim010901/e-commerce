import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Lang, LocalizedText, Unit } from '@/types';
import en from './en';
import tk from './tk';
import ru from './ru';
import { formatDate, formatMoney, formatNumber, formatUnit, pluralCategory, type DateStyle } from '@/utils/format';
import { readStorage, writeStorage } from '@/utils/misc';

type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
export type Dict = Widen<typeof en>;
type Paths<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${P}${K}` : Paths<T[K], `${P}${K}.`>;
}[keyof T & string];
export type TKey = Paths<typeof en>;
export type TParams = Record<string, string | number>;

const dictionaries: Record<Lang, Dict> = { tk, ru, en };
export const LANGS: { code: Lang; short: string; label: string }[] = [
  { code: 'tk', short: 'TM', label: 'Türkmençe' },
  { code: 'ru', short: 'RU', label: 'Русский' },
  { code: 'en', short: 'EN', label: 'English' },
];

function lookup(dict: unknown, key: string): string | undefined {
  let node: unknown = dict;
  for (const part of key.split('.')) {
    if (node && typeof node === 'object' && part in node) node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof node === 'string' ? node : undefined;
}

export function translate(lang: Lang, key: string, params?: TParams): string {
  const template = lookup(dictionaries[lang], key) ?? lookup(dictionaries.en, key) ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, name: string) => (params[name] !== undefined ? String(params[name]) : `{${name}}`));
}

interface I18nValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TKey, params?: TParams) => string;
  /** Translate a key that is only known at runtime (e.g. stored in a notification). */
  tx: (key: string, params?: TParams) => string;
  /** Picks the active language from a localized value. */
  l: (text: LocalizedText | undefined) => string;
  money: (value: number) => string;
  num: (value: number, digits?: number) => string;
  date: (value: string | Date, style?: DateStyle) => string;
  unit: (unit: Unit, size: number) => string;
  /** Picks `${base}_one|_few|_many` by count for correct Russian/English plurals. */
  plural: (base: string, count: number, params?: TParams) => string;
}

const I18nContext = createContext<I18nValue | null>(null);
const LANG_KEY = 'fresora.lang';

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const stored = readStorage<Lang | null>(LANG_KEY, null);
    return stored && stored in dictionaries ? stored : 'tk';
  });

  useEffect(() => {
    document.documentElement.lang = lang === 'tk' ? 'tk' : lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    writeStorage(LANG_KEY, next);
  }, []);

  const value = useMemo<I18nValue>(() => {
    const tx = (key: string, params?: TParams) => translate(lang, key, params);
    return {
      lang,
      setLang,
      t: tx,
      tx,
      l: (text) => (text ? text[lang] || text.en || '' : ''),
      money: (v) => formatMoney(v, lang),
      num: (v, d = 0) => formatNumber(v, lang, d),
      date: (v, style) => formatDate(v, lang, style),
      unit: (u, size) => formatUnit(u, size, lang),
      plural: (base, count, params) => tx(`${base}_${pluralCategory(count, lang)}`, { count, ...params }),
    };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
