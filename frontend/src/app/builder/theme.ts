import { FONT_STACKS } from './component-registry';

/**
 * A site-wide look: accent colour, page background, base text colour and font.
 * It is stored as plain props on each page's root node, so it needs no backend change and is saved with the page.
 */
export interface Theme {
  primary: string;
  background: string;
  text: string;
  font: string;
}

export const DEFAULT_THEME: Theme = { primary: '#4f46e5', background: '#ffffff', text: '#111827', font: 'default' };

const KEYS: Record<keyof Theme, string> = {
  primary: 'themePrimary',
  background: 'themeBackground',
  text: 'themeText',
  font: 'themeFont',
};

export const THEME_PROP_KEYS = Object.values(KEYS);

export interface ThemePreset {
  name: string;
  theme: Theme;
}

export const THEME_PRESETS: ThemePreset[] = [
  { name: 'Indigo', theme: { primary: '#4f46e5', background: '#ffffff', text: '#111827', font: 'default' } },
  { name: 'Ocean', theme: { primary: '#0284c7', background: '#f0f9ff', text: '#0c4a6e', font: 'rounded' } },
  { name: 'Forest', theme: { primary: '#15803d', background: '#f7fee7', text: '#14532d', font: 'serif' } },
  { name: 'Sunset', theme: { primary: '#ea580c', background: '#fff7ed', text: '#431407', font: 'rounded' } },
  { name: 'Rose', theme: { primary: '#e11d48', background: '#fff1f2', text: '#4c0519', font: 'serif' } },
  { name: 'Mono', theme: { primary: '#111827', background: '#fafafa', text: '#111827', font: 'mono' } },
];

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Reads the theme from a root node's props, falling back to the default for anything missing or invalid. */
export function readTheme(props: Record<string, unknown>): Theme {
  const color = (key: keyof Theme): string => {
    const v = props[KEYS[key]];
    return typeof v === 'string' && HEX.test(v) ? v : DEFAULT_THEME[key];
  };
  const font = props[KEYS.font];
  return {
    primary: color('primary'),
    background: color('background'),
    text: color('text'),
    font: typeof font === 'string' && font in FONT_STACKS ? font : DEFAULT_THEME.font,
  };
}

export function themeToProps(theme: Theme): Record<string, string> {
  return {
    [KEYS.primary]: theme.primary,
    [KEYS.background]: theme.background,
    [KEYS.text]: theme.text,
    [KEYS.font]: theme.font,
  };
}

/** Inline styles for the page wrapper; blocks read --af-primary for their accent colour. */
export function themeStyle(theme: Theme): Record<string, string> {
  return {
    '--af-primary': theme.primary,
    background: theme.background,
    color: theme.text,
    'font-family': theme.font === 'default' ? 'inherit' : FONT_STACKS[theme.font],
  };
}
