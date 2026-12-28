import { pickPage } from './site.component';

describe('pickPage', () => {
  const pages = [{ path: 'about' }, { path: 'home' }, { path: 'menu' }];

  it('finds the requested path', () => {
    expect(pickPage(pages, 'menu')?.path).toBe('menu');
  });

  it('shows home when no path is given', () => {
    expect(pickPage(pages, null)?.path).toBe('home');
  });

  it('falls back to the first page when there is no home', () => {
    expect(pickPage([{ path: 'a' }, { path: 'b' }], null)?.path).toBe('a');
  });

  it('returns nothing for an unknown path', () => {
    expect(pickPage(pages, 'nope')).toBeUndefined();
  });
});
