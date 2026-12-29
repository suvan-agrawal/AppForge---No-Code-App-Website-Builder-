import { Collection, ComponentNode } from '../core/models';
import { analyze } from './analyzer';

const node = (type: string, props: Record<string, unknown> = {}, children?: ComponentNode[]): ComponentNode => ({
  id: type + Math.random().toString(36).slice(2, 7),
  type,
  props,
  ...(children ? { children } : {}),
});
const root = (children: ComponentNode[]): ComponentNode => ({ id: 'root', type: 'root', props: {}, children });
const col = (name: string, recordCount = 1): Collection => ({
  id: 1, projectId: 1, name, fields: [{ name: 'title', type: 'text' }], recordCount, updatedAt: '',
});

describe('analyze', () => {
  it('counts a hero as the main heading and checks section blocks', () => {
    const page = root([
      node('navbar'),
      node('hero', { heading: 'Welcome', buttonLabel: 'Go', buttonLink: '#' }),
      node('features', { items: '' }),
      node('video', { url: 'https://evil.example/x' }),
      node('contact', { email: 'nope' }),
    ]);
    const messages = analyze(page, [], true).issues.map((i) => i.message).join('|');
    expect(messages).not.toContain('main heading');
    expect(messages).toContain('hero button');
    expect(messages).toContain('no items');
    expect(messages).toContain('YouTube or Vimeo');
    expect(messages).toContain('valid email');
  });

  it('flags an empty page with score 0', () => {
    const r = analyze(root([]), [], true);
    expect(r.score).toBe(0);
    expect(r.issues[0].severity).toBe('error');
  });

  it('gives a clean page a perfect score', () => {
    const page = root([node('navbar'), node('text', { value: 'Hi', tag: 'h1' })]);
    expect(analyze(page, [], true)).toEqual({ score: 100, issues: [] });
  });

  it('finds missing navbar, h1 and an unpublished site', () => {
    const r = analyze(root([node('text', { value: 'x', tag: 'p' })]), [], false);
    expect(r.issues.map((i) => i.message).join('|')).toContain('navbar');
    expect(r.issues.map((i) => i.message).join('|')).toContain('main heading');
    expect(r.issues.map((i) => i.message).join('|')).toContain('not published');
  });

  it('flags duplicate h1, images without alt and buttons without link', () => {
    const img = node('image', { src: 'https://placehold.co/1', alt: '' });
    const btn = node('button', { label: 'Go', link: '#' });
    const page = root([node('navbar'), node('text', { value: 'a', tag: 'h1' }), node('text', { value: 'b', tag: 'h1' }), img, btn]);
    const ids = analyze(page, [], true).issues.map((i) => i.nodeId);
    expect(ids).toContain(img.id);
    expect(ids).toContain(btn.id);
    expect(analyze(page, [], true).issues.filter((i) => i.message.includes('one h1')).length).toBe(1);
  });

  it('checks data bindings against collections', () => {
    const missing = node('form', { collection: 'nope' });
    const badField = node('list', { collection: 'tasks', titleField: 'ghost' });
    const empty = node('table', { collection: 'empty' });
    const page = root([node('navbar'), node('text', { value: 'h', tag: 'h1' }), missing, badField, empty]);
    const issues = analyze(page, [col('tasks'), col('empty', 0)], true).issues;
    expect(issues.find((i) => i.nodeId === missing.id)?.severity).toBe('error');
    expect(issues.find((i) => i.nodeId === badField.id)?.message).toContain('ghost');
    expect(issues.find((i) => i.nodeId === empty.id)?.severity).toBe('tip');
  });
});
