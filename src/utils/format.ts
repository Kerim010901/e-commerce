import type { Lang, Unit } from '@/types';

const NBSP = ' ';

/** Formats an amount in Turkmen manat, e.g. `1 250,50 TMT` (tk/ru) or `1,250.50 TMT` (en). */
export function formatMoney(value: number, lang: Lang): string {
  const negative = value < 0;
  const [int, dec] = Math.abs(value).toFixed(2).split('.');
  const group = lang === 'en' ? ',' : NBSP;
  const decimal = lang === 'en' ? '.' : ',';
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, group);
  return `${negative ? '−' : ''}${grouped}${decimal}${dec}${NBSP}TMT`;
}

export function formatNumber(value: number, lang: Lang, digits = 0): string {
  const [int, dec] = value.toFixed(digits).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'en' ? ',' : NBSP);
  return dec ? `${grouped}${lang === 'en' ? '.' : ','}${dec}` : grouped;
}

const UNIT_LABELS: Record<Unit, Record<Lang, string>> = {
  kg: { tk: 'kg', ru: 'кг', en: 'kg' },
  g: { tk: 'g', ru: 'г', en: 'g' },
  l: { tk: 'l', ru: 'л', en: 'L' },
  ml: { tk: 'ml', ru: 'мл', en: 'ml' },
  pcs: { tk: 'sany', ru: 'шт', en: 'pcs' },
};

export function unitLabel(unit: Unit, lang: Lang): string {
  return UNIT_LABELS[unit][lang];
}

/** `500 g`, `1 kg`, `4 sany` */
export function formatUnit(unit: Unit, size: number, lang: Lang): string {
  const n = Number.isInteger(size) ? String(size) : formatNumber(size, lang, 1);
  return `${n}${NBSP}${unitLabel(unit, lang)}`;
}

/** Price normalised to 1 kg / 1 L, used for "price per kg" hints. */
export function pricePerBaseUnit(price: number, unit: Unit, size: number): { value: number; unit: Unit } | null {
  if (unit === 'g') return { value: (price / size) * 1000, unit: 'kg' };
  if (unit === 'ml') return { value: (price / size) * 1000, unit: 'l' };
  if ((unit === 'kg' || unit === 'l') && size !== 1) return { value: price / size, unit };
  return null;
}

const MONTHS: Record<Lang, string[]> = {
  tk: ['ýanwar', 'fewral', 'mart', 'aprel', 'maý', 'iýun', 'iýul', 'awgust', 'sentýabr', 'oktýabr', 'noýabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const MONTHS_SHORT: Record<Lang, string[]> = {
  tk: ['ýan', 'few', 'mar', 'apr', 'maý', 'iýun', 'iýul', 'awg', 'sen', 'okt', 'noý', 'dek'],
  ru: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};
// Monday-first
const WEEKDAYS: Record<Lang, string[]> = {
  tk: ['Duşenbe', 'Sişenbe', 'Çarşenbe', 'Penşenbe', 'Anna', 'Şenbe', 'Ýekşenbe'],
  ru: ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'],
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
};
const WEEKDAYS_SHORT: Record<Lang, string[]> = {
  tk: ['Duş', 'Siş', 'Çar', 'Pen', 'Ann', 'Şen', 'Ýek'],
  ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};

/** Parses `YYYY-MM-DD` as a local date (not UTC) or any ISO timestamp. */
export function parseDate(value: string | Date): Date {
  if (value instanceof Date) return value;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(value);
}

const weekdayIndex = (d: Date) => (d.getDay() + 6) % 7;
const pad = (n: number) => String(n).padStart(2, '0');

export type DateStyle = 'long' | 'short' | 'dayMonth' | 'weekdayDay' | 'dateTime' | 'numeric';

export function formatDate(value: string | Date, lang: Lang, style: DateStyle = 'long'): string {
  const d = parseDate(value);
  if (Number.isNaN(d.getTime())) return '—';
  const day = d.getDate();
  const year = d.getFullYear();
  const m = d.getMonth();
  switch (style) {
    case 'numeric':
      return `${pad(day)}.${pad(m + 1)}.${year}`;
    case 'short':
      return lang === 'en' ? `${MONTHS_SHORT.en[m]} ${day}, ${year}` : `${day} ${MONTHS_SHORT[lang][m]} ${year}`;
    case 'dayMonth':
      return lang === 'en' ? `${MONTHS.en[m]} ${day}` : `${day} ${MONTHS[lang][m]}`;
    case 'weekdayDay':
      return lang === 'en'
        ? `${WEEKDAYS_SHORT.en[weekdayIndex(d)]}, ${MONTHS_SHORT.en[m]} ${day}`
        : `${WEEKDAYS_SHORT[lang][weekdayIndex(d)]}, ${day} ${MONTHS_SHORT[lang][m]}`;
    case 'dateTime': {
      const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
      return lang === 'en' ? `${MONTHS_SHORT.en[m]} ${day}, ${time}` : `${day} ${MONTHS_SHORT[lang][m]}, ${time}`;
    }
    default:
      return lang === 'en' ? `${MONTHS.en[m]} ${day}, ${year}` : `${day} ${MONTHS[lang][m]} ${year}`;
  }
}

export function weekdayName(value: string | Date, lang: Lang): string {
  return WEEKDAYS[lang][weekdayIndex(parseDate(value))];
}

export function monthShort(index: number, lang: Lang): string {
  return MONTHS_SHORT[lang][index];
}

/** Local `YYYY-MM-DD`. */
export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDays(d: Date, days: number): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function daysBetween(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86_400_000);
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** Plural category for the three supported languages. Turkmen nouns do not inflect after numerals. */
export function pluralCategory(n: number, lang: Lang): 'one' | 'few' | 'many' {
  if (lang === 'en') return n === 1 ? 'one' : 'many';
  if (lang === 'tk') return 'many';
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'one';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'few';
  return 'many';
}
