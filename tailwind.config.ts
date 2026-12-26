import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

const token = (name: string) => `hsl(var(--${name}) / <alpha-value>)`;
const pair = (name: string) => ({ DEFAULT: token(name), foreground: token(`${name}-foreground`) });

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: token('background'),
        foreground: token('foreground'),
        border: token('border'),
        input: token('input'),
        ring: token('ring'),
        card: pair('card'),
        primary: { ...pair('primary'), hover: token('primary-hover') },
        secondary: pair('secondary'),
        muted: pair('muted'),
        accent: pair('accent'),
        destructive: pair('destructive'),
        success: pair('success'),
        warning: pair('warning'),
        sidebar: { DEFAULT: token('sidebar'), foreground: token('sidebar-foreground') },
      },
      borderRadius: { xl: '0.875rem', lg: '0.75rem', md: '0.5rem', sm: '0.375rem' },
      fontFamily: { display: ['"Source Serif 4 Variable"', '"Noto Serif Devanagari Variable"', 'Georgia', 'Cambria', 'serif'], sans: ['"Inter Variable"', '"Noto Sans Devanagari Variable"', 'Inter', '"Segoe UI"', 'system-ui', 'Arial', 'sans-serif'] },
      boxShadow: {
        card: '0 1px 2px rgb(52 24 18 / 0.04), 0 2px 8px -2px rgb(52 24 18 / 0.06)',
        raised: '0 4px 8px -2px rgb(52 24 18 / 0.08), 0 16px 32px -10px rgb(52 24 18 / 0.16)',
        overlay: '0 32px 64px -16px rgb(40 14 10 / 0.35)',
        button: '0 1px 2px rgb(52 24 18 / 0.18), inset 0 1px 0 rgb(255 255 255 / 0.16)',
      },
      // The `translate` property, not `transform`, so centred dialogs do not jump while they appear.
      keyframes: {
        rise: { from: { opacity: '0', translate: '0 8px' }, to: { opacity: '1', translate: '0 0' } },
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
        grow: { from: { scale: '0 1' }, to: { scale: '1 1' } },
        drawer: { from: { translate: '-100% 0' }, to: { translate: '0 0' } },
      },
      animation: {
        rise: 'rise .28s cubic-bezier(.2,.7,.2,1)',
        fade: 'fade .2s ease-out',
        grow: 'grow .5s cubic-bezier(.2,.7,.2,1)',
        drawer: 'drawer .24s cubic-bezier(.2,.7,.2,1)',
      },
    },
  },
  plugins: [animate],
} satisfies Config;
