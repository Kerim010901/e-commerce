import type { TKey } from '@/i18n';

export interface FieldError {
  key: TKey;
  params?: Record<string, string | number>;
}

export type Rule = (value: string, values: Record<string, string>) => FieldError | null;
export type Errors<T> = Partial<Record<keyof T, FieldError>>;

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

/** Normalises Turkmen numbers (+993 6X XXXXXX, 8 6X XXXXXX, 6XXXXXXX) to 8 local digits. */
export function normalizePhone(value: string): string | null {
  const d = value.replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('993')) return d.slice(3);
  if (d.length === 9 && d.startsWith('8')) return d.slice(1);
  if (d.length === 8) return d;
  return null;
}

export function formatPhone(value: string): string {
  const n = normalizePhone(value);
  if (!n) return value;
  return `+993 ${n.slice(0, 2)} ${n.slice(2, 4)}-${n.slice(4, 6)}-${n.slice(6)}`;
}

export function luhn(num: string): boolean {
  const digits = num.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export function cardBrand(num: string): string {
  const d = num.replace(/\D/g, '');
  if (/^4/.test(d)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'Mastercard';
  if (/^9934/.test(d)) return 'Altyn Asyr';
  return 'Card';
}

export const rules = {
  required: ((v) => (v.trim() ? null : { key: 'validation.required' })) as Rule,
  email: ((v) => (!v.trim() || isEmail(v) ? null : { key: 'validation.email' })) as Rule,
  phone: ((v) => (!v.trim() || normalizePhone(v) ? null : { key: 'validation.phone' })) as Rule,
  minLength: (n: number): Rule => (v) => (!v || v.trim().length >= n ? null : { key: 'validation.minLength', params: { n } }),
  number: ((v) => (v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0) ? null : { key: 'validation.number' })) as Rule,
  matches: (field: string): Rule => (v, all) => (v === all[field] ? null : { key: 'validation.passwordMatch' }),
  card: ((v) => (luhn(v) ? null : { key: 'validation.cardNumber' })) as Rule,
  expiry: ((v) => {
    const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(v.trim());
    if (!m) return { key: 'validation.cardExpiry' };
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    const now = new Date();
    if (month < 1 || month > 12) return { key: 'validation.cardExpiry' };
    if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
      return { key: 'validation.cardExpired' };
    }
    return null;
  }) as Rule,
  cvc: ((v) => (/^\d{3,4}$/.test(v.trim()) ? null : { key: 'validation.cvc' })) as Rule,
};

export function validate<T extends Record<string, string>>(
  values: T,
  schema: Partial<Record<keyof T, Rule[]>>,
): Errors<T> {
  const errors: Errors<T> = {};
  for (const field of Object.keys(schema) as (keyof T)[]) {
    for (const rule of schema[field] ?? []) {
      const err = rule(values[field] ?? '', values);
      if (err) {
        errors[field] = err;
        break;
      }
    }
  }
  return errors;
}

export const hasErrors = (errors: object) => Object.keys(errors).length > 0;
