import { afterEach, describe, expect, it } from 'vitest';
import { parseText, showText } from '@/components/shared/date-text';
import { setLanguage, t } from '@/i18n';
import en from '@/i18n/en.json';
import hi from '@/i18n/hi.json';

const english: Record<string, string> = en;
const hindi: Record<string, string> = hi;
const sources = import.meta.glob<string>(['../**/*.ts', '../**/*.tsx', '!../test/**'], { query: '?raw', import: 'default', eager: true });
const places = (text: string) => [...text.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();

describe('translations', () => {
  afterEach(() => setLanguage('en'));

  it('lists the same sentences in both files, with the same places to fill', () => {
    expect(Object.keys(hindi).sort()).toEqual(Object.keys(english).sort());
    expect(Object.keys(hindi).filter((key) => places(hindi[key]).join() !== places(key).join())).toEqual([]);
  });

  it('has Hindi for every sentence written in a t() call', () => {
    const missing = Object.entries(sources).flatMap(([file, code]) =>
      [...code.matchAll(/\bt\(\s*(?:'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)")/g)]
        .map((m) => (m[1] ?? m[2]).replace(/\\(.)/g, '$1'))
        .filter((text) => /[A-Za-z]{2}/.test(text) && !(text in hindi))
        .map((text) => `${file}: ${text}`),
    );
    expect(missing).toEqual([]);
  });

  it('translates sentences the server builds, and leaves typed names alone', () => {
    setLanguage('hi');
    expect(t('Sign in')).toBe('साइन इन करें');
    expect(t('Only 40 is approved and available in this lot')).toBe('इस लॉट में केवल 40 अनुमोदित और उपलब्ध है');
    expect(t('Gate pass GO/2026-27/00001')).toBe('गेट पास GO/2026-27/00001');
    expect(t('Ministry of Steel')).toBe('Ministry of Steel');
    expect(t('Welcome, {name}', { name: 'Asha' })).toBe('स्वागत है, Asha');
  });

  it('returns English unchanged', () => {
    expect(t('{from}–{to} of {total}', { from: 1, to: 20, total: 45 })).toBe('1–20 of 45');
  });
});

describe('typed dates and times', () => {
  it('reads what people type and keeps the stored form', () => {
    expect(parseText('date', '11/12/2026')).toBe('2026-12-11');
    expect(parseText('date', '2026-12-11')).toBe('2026-12-11');
    expect(parseText('time', '2:05 pm')).toBe('14:05');
    expect(parseText('time', '12:00 am')).toBe('00:00');
    expect(parseText('datetime', '11/12/2026 09:30 AM')).toBe('2026-12-11T09:30');
    expect(showText('datetime', '2026-12-11T14:30')).toBe('11/12/2026 02:30 PM');
  });

  it('refuses dates and times that do not exist', () => {
    expect(parseText('date', '31/02/2026')).toBeNull();
    expect(parseText('time', '25:00')).toBeNull();
    expect(parseText('time', '13:00 pm')).toBeNull();
    expect(parseText('datetime', '11/12/2026')).toBeNull();
  });
});
