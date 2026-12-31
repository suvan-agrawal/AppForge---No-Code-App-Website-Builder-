import { COMPONENTS, PAGE_LINK_PREFIX, parseLinks, resolveHref } from './component-registry';

describe('component registry', () => {
  it('has unique types and a default for every field', () => {
    const types = COMPONENTS.map((c) => c.type);
    expect(new Set(types).size).toBe(types.length);
    for (const c of COMPONENTS) {
      const defaults = c.defaults();
      for (const f of c.fields) {
        expect(f.key in defaults).withContext(`${c.type}.${f.key}`).toBeTrue();
        if (f.kind === 'field') {
          expect(c.fields.some((o) => o.key === f.fieldOf && o.kind === 'collection')).withContext(`${c.type}.${f.key} fieldOf`).toBeTrue();
        }
      }
    }
  });

  it('includes the section blocks', () => {
    expect(COMPONENTS.map((c) => c.type)).toEqual(
      jasmine.arrayContaining(['hero', 'features', 'pricing', 'testimonials', 'faq', 'gallery', 'video', 'contact', 'footer']),
    );
  });

  it('includes the data-bound components', () => {
    expect(COMPONENTS.map((c) => c.type)).toEqual(jasmine.arrayContaining(['list', 'form', 'table', 'chart', 'stat']));
  });
});

describe('page links', () => {
  it('keeps normal URLs and neutralises page: links in the editor', () => {
    expect(resolveHref('https://example.com')).toBe('https://example.com');
    expect(resolveHref('/contact')).toBe('/contact');
    expect(resolveHref(`${PAGE_LINK_PREFIX}about`)).toBe('#page:about');
  });

  it('turns page: links into /site/<slug>/<path> on a published site', () => {
    expect(resolveHref(`${PAGE_LINK_PREFIX}about`, 'my-cafe')).toBe('/site/my-cafe/about');
    expect(resolveHref('https://example.com', 'my-cafe')).toBe('https://example.com');
  });

  it('parses page links in a navbar list', () => {
    const links = parseLinks('Home | page:home\nAbout | page:about');
    expect(links.map((l) => l.url)).toEqual(['page:home', 'page:about']);
  });
});
