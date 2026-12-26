import { ComponentNode } from '../core/models';
import {
  ROOT_ID,
  cloneWithNewIds,
  countNodes,
  depthOf,
  emptyRoot,
  findNode,
  findParent,
  isInSubtree,
  normalize,
} from './tree-utils';

const leaf = (id: string): ComponentNode => ({ id, type: 'text', props: {} });

describe('tree-utils', () => {
  const tree: ComponentNode = {
    id: ROOT_ID,
    type: 'root',
    props: {},
    children: [leaf('a'), { id: 'box', type: 'container', props: {}, children: [leaf('b'), leaf('c')] }],
  };

  it('finds nodes and their parents', () => {
    expect(findNode(tree, 'c')?.id).toBe('c');
    expect(findNode(tree, 'zzz')).toBeNull();
    expect(findParent(tree, 'c')).toEqual({ parent: findNode(tree, 'box')!, index: 1 });
    expect(findParent(tree, ROOT_ID)).toBeNull();
  });

  it('knows subtrees', () => {
    expect(isInSubtree(findNode(tree, 'box')!, 'c')).toBeTrue();
    expect(isInSubtree(findNode(tree, 'box')!, 'box')).toBeTrue();
    expect(isInSubtree(findNode(tree, 'box')!, 'a')).toBeFalse();
  });

  it('counts nodes and depth', () => {
    expect(countNodes(tree)).toBe(5);
    expect(depthOf(tree)).toBe(3);
  });

  it('cloneWithNewIds gives fresh ids but keeps the shape', () => {
    const copy = cloneWithNewIds(findNode(tree, 'box')!);
    expect(copy.id).not.toBe('box');
    expect(copy.children!.map((c) => c.id)).not.toContain('b');
    expect(copy.children!.length).toBe(2);
  });

  describe('normalize', () => {
    it('turns garbage into an empty root', () => {
      expect(normalize(null)).toEqual(emptyRoot());
      expect(normalize('nope')).toEqual(emptyRoot());
    });

    it('keeps the tree but forces id root and fixes duplicate ids', () => {
      const result = normalize({
        id: 'something',
        type: 'whatever',
        children: [
          { id: 'x', type: 'text', props: { value: 'hi' } },
          { id: 'x', type: 'text' },
          { type: 'button', props: [] },
        ],
      });
      expect(result.id).toBe(ROOT_ID);
      expect(result.type).toBe('root');
      const ids = result.children!.map((c) => c.id);
      expect(new Set(ids).size).toBe(3);
      expect(ids[0]).toBe('x');
      expect(result.children![2].props).toEqual({});
    });
  });
});
