import { COMPONENTS } from '../builder/component-registry';
import { readTheme } from '../builder/theme';
import { ComponentNode } from '../core/models';
import { TEMPLATES, buildPageContent } from './templates';

function walk(node: ComponentNode, visit: (n: ComponentNode) => void): void {
  visit(node);
  node.children?.forEach((c) => walk(c, visit));
}

describe('templates', () => {
  it('have unique ids and at least a home page', () => {
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
    for (const t of TEMPLATES) {
      expect(t.pages[0].path).toBe('home');
    }
  });

  it('business templates carry a valid theme and use section blocks', () => {
    const business = TEMPLATES.filter((t) => t.category === 'Business');
    expect(business.length).toBeGreaterThanOrEqual(6);
    for (const t of business) {
      expect(t.theme).withContext(t.id).toBeDefined();
      const root = buildPageContent(t.pages[0], t.theme);
      expect(readTheme(root.props).primary).toBe(t.theme!.primary);
      expect(root.children!.some((c) => c.type === 'hero')).withContext(t.id).toBeTrue();
      expect(root.children!.some((c) => c.type === 'footer')).withContext(t.id).toBeTrue();
    }
  });

  it('stay within backend limits', () => {
    for (const t of TEMPLATES) {
      expect(t.collections.length).toBeLessThanOrEqual(10);
      for (const c of t.collections) {
        expect(c.fields.length).toBeLessThanOrEqual(15);
      }
    }
  });

  it('only use known components and existing collections/fields', () => {
    const known = new Set(COMPONENTS.map((c) => c.type));
    for (const t of TEMPLATES) {
      const cols = new Map(t.collections.map((c) => [c.name, new Set(c.fields.map((f) => f.name))]));
      for (const page of t.pages) {
        const root = buildPageContent(page);
        const ids = new Set<string>();
        walk(root, (node) => {
          expect(ids.has(node.id)).toBeFalse();
          ids.add(node.id);
          if (node.type === 'root') {
            return;
          }
          expect(known.has(node.type)).withContext(`${t.id}: ${node.type}`).toBeTrue();
          const p = node.props;
          if (typeof p['collection'] === 'string') {
            const fields = cols.get(p['collection']);
            expect(fields).withContext(`${t.id}: collection ${p['collection']}`).toBeDefined();
            for (const key of ['titleField', 'subtitleField', 'checkField', 'labelField', 'valueField', 'field']) {
              const v = p[key];
              if (typeof v === 'string' && v) {
                expect(fields?.has(v)).withContext(`${t.id}: ${key}=${v}`).toBeTrue();
              }
            }
            if (typeof p['columns'] === 'string') {
              for (const col of p['columns'].split(',').map((s) => s.trim())) {
                expect(fields?.has(col)).withContext(`${t.id}: column ${col}`).toBeTrue();
              }
            }
          }
        });
      }
      for (const c of t.collections) {
        for (const rec of c.records ?? []) {
          for (const key of Object.keys(rec)) {
            expect(cols.get(c.name)?.has(key)).withContext(`${t.id}: record key ${key}`).toBeTrue();
          }
        }
      }
    }
  });
});
