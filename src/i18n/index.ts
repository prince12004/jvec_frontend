// English is the key: `t('Sign in')`. Hindi is looked up in hi.json, which also covers the
// labels and messages the server sends in English. Anything people typed is never listed there.
import { useSyncExternalStore } from 'react';
import hi from './hi.json';

export type Language = 'en' | 'hi';
const KEY = 'jv.language';
const dictionary: Record<string, string> = hi;

/** Entries with {0}, {1}… match sentences the server builds around numbers and names. */
const patterns = Object.keys(dictionary)
  .filter((key) => /\{\d\}/.test(key))
  // The most specific sentence first.
  .sort((a, b) => b.replace(/\{\d\}/g, '').length - a.replace(/\{\d\}/g, '').length)
  .map((key) => ({
    key,
    // A sentence with hardly any words of its own would also match names people typed,
    // so it only applies to figures.
    numbersOnly: !key.includes('·') && key.replace(/\{\d\}|[^A-Za-z]/g, '').length < 8,
    order: [...key.matchAll(/\{(\d)\}/g)].map((m) => Number(m[1])),
    match: new RegExp(`^${key.split(/\{\d\}/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('([\\s\\S]+?)')}$`),
  }));

const read = (): Language => {
  try {
    return localStorage.getItem(KEY) === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
};
let language = read();
const listeners = new Set<() => void>();
document.documentElement.lang = language;

export const getLanguage = () => language;

export function setLanguage(next: Language) {
  if (next === language) return;
  language = next;
  document.documentElement.lang = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Private browsing: the choice lasts until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

let chosen: Language | null = null;

/** A choice made while signed out. */
export function chooseLanguage(next: Language) {
  chosen = next;
  setLanguage(next);
}

export function takeChosenLanguage() {
  const next = chosen;
  chosen = null;
  return next;
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const useLanguage = () => useSyncExternalStore(subscribe, getLanguage);

// "Gate pass GO/2026-27/00001", and "Vendor V1 — Name".
const NUMBERED = /^(.+?) ([A-Z]{2,5}\/\d{4}-\d{2}\/\d+)$/;
const CODED = /^([A-Za-z ]+?) (\S+ — .+)$/;

/** Words the server puts in lower case inside a sentence: "…: release hold". */
const lowered = new Map(Object.keys(dictionary).map((key) => [key.toLowerCase(), dictionary[key]]));
const word = (text: string) => dictionary[text] ?? (text === text.toLowerCase() ? lowered.get(text) : undefined);

function toHindi(text: string, depth: number): string {
  const direct = word(text);
  if (direct !== undefined) return direct;
  if (depth > 2) return text;
  const named = NUMBERED.exec(text) ?? CODED.exec(text);
  if (named && word(named[1]) !== undefined) return `${word(named[1])} ${named[2]}`;
  const decided = /^(.+): ([a-z][a-z ]+)$/.exec(text);
  if (decided && word(decided[2]) !== undefined) return `${toHindi(decided[1], depth + 1)}: ${word(decided[2])}`;
  for (const { key, order, match, numbersOnly } of patterns) {
    const found = match.exec(text);
    if (!found || (numbersOnly && !/^\d/.test(found[1]))) continue;
    const parts: string[] = [];
    order.forEach((slot, i) => (parts[slot] = toHindi(found[i + 1], depth + 1)));
    return dictionary[key].replace(/\{(\d)\}/g, (_, slot) => parts[Number(slot)] ?? '');
  }
  return text;
}

/** Lower case for use inside an English sentence; other languages keep names such as GRN as they are. */
export const lower = (text: string) => (language === 'en' ? text.toLowerCase() : text);

/** The text in the current language; `{name}` places are filled from `values`. */
export function t(text: string, values?: Record<string, string | number | null | undefined>): string {
  const out = language === 'hi' && text ? toHindi(text, 0) : text;
  return values ? out.replace(/\{([a-zA-Z]\w*)\}/g, (whole, name) => (name in values ? String(values[name] ?? '') : whole)) : out;
}
