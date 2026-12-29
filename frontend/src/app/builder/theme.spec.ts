import { DEFAULT_THEME, THEME_PRESETS, readTheme, themeStyle, themeToProps } from './theme';

describe('theme', () => {
  it('falls back to the default for a page without a theme', () => {
    expect(readTheme({})).toEqual(DEFAULT_THEME);
  });

  it('round-trips through props', () => {
    for (const p of THEME_PRESETS) {
      expect(readTheme(themeToProps(p.theme))).toEqual(p.theme);
    }
  });

  it('ignores invalid colours and fonts', () => {
    const t = readTheme({ themePrimary: 'red; background:url(x)', themeFont: 'Comic', themeText: 42 });
    expect(t.primary).toBe(DEFAULT_THEME.primary);
    expect(t.font).toBe('default');
    expect(t.text).toBe(DEFAULT_THEME.text);
  });

  it('exposes the accent as a CSS variable', () => {
    expect(themeStyle({ ...DEFAULT_THEME, primary: '#ff0000' })['--af-primary']).toBe('#ff0000');
  });
});
