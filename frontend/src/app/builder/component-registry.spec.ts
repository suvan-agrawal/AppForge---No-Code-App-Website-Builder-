import { PAGE_LINK_PREFIX, parseLinks, resolveHref } from './component-registry';

describe('page links', () => {
  it('keeps normal URLs and neutralises page: links in the editor', () => {
    expect(resolveHref('https://example.com')).toBe('https://example.com');
    expect(resolveHref('/contact')).toBe('/contact');
    expect(resolveHref(`${PAGE_LINK_PREFIX}about`)).toBe('#');
  });

  it('parses page links in a navbar list', () => {
    const links = parseLinks('Home | page:home\nAbout | page:about');
    expect(links.map((l) => l.url)).toEqual(['page:home', 'page:about']);
  });
});
