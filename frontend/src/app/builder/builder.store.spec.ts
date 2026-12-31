import { BuilderStore, MAX_DEPTH } from './builder.store';
import { ROOT_ID } from './tree-utils';

describe('BuilderStore', () => {
  let store: BuilderStore;
  const kids = (id: string = ROOT_ID) => {
    const find = (n: any): any => (n.id === id ? n : (n.children ?? []).map(find).find(Boolean));
    return (find(store.root())?.children ?? []).map((c: any) => c.id);
  };

  beforeEach(() => {
    store = new BuilderStore();
    store.load(null);
  });

  it('adds components with defaults and selects them', () => {
    const id = store.add('text', ROOT_ID)!;
    expect(kids()).toEqual([id]);
    expect(store.selectedId()).toBe(id);
    expect(store.root().children![0].props['tag']).toBe('h2');
    expect(store.dirty()).toBeTrue();
  });

  it('resize merges a drag gesture into one undo step', () => {
    const id = store.add('image', ROOT_ID)!;
    store.resize(id, { boxW: 200 });
    store.resize(id, { boxW: 260, boxH: 120 });
    const props = () => store.root().children![0].props;
    expect(props()['boxW']).toBe(260);
    expect(props()['boxH']).toBe(120);
    store.undo();
    expect(props()['boxW']).toBeUndefined();
  });

  it('ignores unknown component types', () => {
    expect(store.add('nope', ROOT_ID)).toBeNull();
    expect(kids()).toEqual([]);
  });

  it('only containers can hold children', () => {
    const text = store.add('text', ROOT_ID)!;
    expect(store.add('button', text)).toBeNull();
    const box = store.add('container', ROOT_ID)!;
    const inner = store.add('button', box)!;
    expect(kids(box)).toEqual([inner]);
  });

  it('keeps the footer last when content is appended after it', () => {
    const footer = store.add('footer', ROOT_ID)!;
    const text = store.add('text', ROOT_ID)!;
    const btn = store.addToSelection('button')!;
    expect(kids()).toEqual([text, btn, footer]);
  });

  it('still honours an explicit index next to the footer', () => {
    const footer = store.add('footer', ROOT_ID)!;
    const text = store.add('text', ROOT_ID, 1)!;
    expect(kids()).toEqual([footer, text]);
  });

  it('inserts at a given index', () => {
    const a = store.add('text', ROOT_ID)!;
    const b = store.add('text', ROOT_ID)!;
    const c = store.add('text', ROOT_ID, 1)!;
    expect(kids()).toEqual([a, c, b]);
  });

  describe('move', () => {
    let a: string, b: string, c: string;
    beforeEach(() => {
      a = store.add('text', ROOT_ID)!;
      b = store.add('text', ROOT_ID)!;
      c = store.add('text', ROOT_ID)!;
    });

    it('moves earlier (insert before index)', () => {
      store.move(c, ROOT_ID, 0);
      expect(kids()).toEqual([c, a, b]);
    });

    it('moves later: index counts positions in the current list', () => {
      store.move(a, ROOT_ID, 3); // "after c"
      expect(kids()).toEqual([b, c, a]);
      store.move(b, ROOT_ID, 2); // "before a"
      expect(kids()).toEqual([c, b, a]);
    });

    it('is a no-op when dropped where it already is', () => {
      const before = store.root();
      expect(store.move(b, ROOT_ID, 1)).toBeFalse();
      expect(store.move(b, ROOT_ID, 2)).toBeFalse();
      expect(store.root()).toBe(before);
    });

    it('moves into a container', () => {
      const box = store.add('container', ROOT_ID)!;
      store.move(a, box, 0);
      expect(kids(box)).toEqual([a]);
      expect(kids()).toEqual([b, c, box]);
    });

    it('refuses to move a container into itself or its descendants', () => {
      const outer = store.add('container', ROOT_ID)!;
      const inner = store.add('container', outer)!;
      expect(store.move(outer, outer, 0)).toBeFalse();
      expect(store.move(outer, inner, 0)).toBeFalse();
      expect(kids(outer)).toEqual([inner]);
    });

    it('cannot move the root', () => {
      expect(store.move(ROOT_ID, ROOT_ID, 0)).toBeFalse();
    });
  });

  it('removes and clears selection', () => {
    const a = store.add('text', ROOT_ID)!;
    expect(store.remove(a)).toBeTrue();
    expect(kids()).toEqual([]);
    expect(store.selectedId()).toBeNull();
    expect(store.remove(ROOT_ID)).toBeFalse();
  });

  it('duplicates with fresh ids right after the original', () => {
    const box = store.add('container', ROOT_ID)!;
    store.add('text', box);
    const copy = store.duplicate(box)!;
    expect(copy).not.toBe(box);
    expect(kids()).toEqual([box, copy]);
    expect(kids(copy).length).toBe(1);
    expect(kids(copy)[0]).not.toBe(kids(box)[0]);
  });

  describe('undo/redo', () => {
    it('undoes and redoes structural edits', () => {
      const a = store.add('text', ROOT_ID)!;
      store.add('button', ROOT_ID);
      store.undo();
      expect(kids()).toEqual([a]);
      expect(store.canRedo()).toBeTrue();
      store.redo();
      expect(kids().length).toBe(2);
      expect(store.canRedo()).toBeFalse();
    });

    it('a new edit clears the redo stack', () => {
      store.add('text', ROOT_ID);
      store.undo();
      store.add('button', ROOT_ID);
      expect(store.canRedo()).toBeFalse();
    });

    it('coalesces rapid edits of the same field into one undo step', () => {
      const a = store.add('text', ROOT_ID)!;
      store.updateProp(a, 'value', 'H');
      store.updateProp(a, 'value', 'He');
      store.updateProp(a, 'value', 'Hel');
      expect(store.root().children![0].props['value']).toBe('Hel');
      store.undo(); // back to the default text, not to "He"
      expect(store.root().children![0].props['value']).toBe('Your heading here');
    });

    it('load() resets history and dirty flag', () => {
      store.add('text', ROOT_ID);
      store.load(null);
      expect(store.canUndo()).toBeFalse();
      expect(store.dirty()).toBeFalse();
    });
  });

  it('enforces the maximum nesting depth', () => {
    let parent = ROOT_ID;
    for (let i = 0; i < MAX_DEPTH - 1; i++) {
      parent = store.add('container', parent)!;
      expect(parent).toBeTruthy();
    }
    expect(store.add('container', parent)).toBeNull();
    expect(store.notice()).toContain('nested');
  });

  describe('drag and drop', () => {
    it('drops a new component at the hovered position', () => {
      const a = store.add('text', ROOT_ID)!;
      store.startDrag({ kind: 'new', type: 'button' });
      expect(store.hover({ parentId: ROOT_ID, index: 0 })).toBeTrue();
      store.drop();
      expect(kids()[1]).toBe(a);
      expect(store.root().children![0].type).toBe('button');
      expect(store.dragging()).toBeNull();
      expect(store.dropTarget()).toBeNull();
    });

    it('rejects drops into non-containers and into the dragged node itself', () => {
      const text = store.add('text', ROOT_ID)!;
      const box = store.add('container', ROOT_ID)!;
      store.startDrag({ kind: 'new', type: 'text' });
      expect(store.hover({ parentId: text, index: 0 })).toBeFalse();
      store.endDrag();
      store.startDrag({ kind: 'move', id: box });
      expect(store.hover({ parentId: box, index: 0 })).toBeFalse();
      store.drop();
      expect(kids(box)).toEqual([]);
    });
  });
});
