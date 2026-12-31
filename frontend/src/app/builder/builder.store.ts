import { Injectable, computed, signal } from '@angular/core';

import { ComponentNode, PageSummary } from '../core/models';
import { getDef } from './component-registry';
import {
  ROOT_ID,
  cloneWithNewIds,
  countNodes,
  depthOf,
  emptyRoot,
  findNode,
  findParent,
  isInSubtree,
  newId,
  normalize,
} from './tree-utils';

// Same limits the backend enforces, so a save never fails because of them
export const MAX_DEPTH = 20;
export const MAX_NODES = 2000;
const MAX_HISTORY = 100;
const COALESCE_MS = 1000;

export type DragPayload = { kind: 'new'; type: string } | { kind: 'move'; id: string };
export interface DropTarget {
  parentId: string;
  index: number;
}
export type DeviceWidth = 'desktop' | 'tablet' | 'mobile';

/**
 * All editor state for one open page: the component tree, selection, undo/redo and drag state.
 * The tree is never mutated in place: every change clones it, edits the clone and swaps it in,
 * which makes undo trivial (keep the old trees) and lets Angular signals detect changes.
 */
@Injectable()
export class BuilderStore {
  readonly root = signal<ComponentNode>(emptyRoot());
  readonly selectedId = signal<string | null>(null);
  readonly dirty = signal(false);
  readonly preview = signal(false);
  /** Set only when rendering a published site; makes page links real and lets links navigate. */
  readonly siteSlug = signal<string | null>(null);
  readonly device = signal<DeviceWidth>('desktop');
  readonly notice = signal<string | null>(null);
  /** Pages of the open project; the properties panel uses them for link pickers. */
  readonly pages = signal<PageSummary[]>([]);
  /** Open project id; needed for uploading images. */
  readonly projectId = signal(0);

  /** Path of the page a visitor clicked a link to in Preview; the builder page reacts by opening it. */
  readonly navRequest = signal<{ path: string } | null>(null);

  readonly dragging = signal<DragPayload | null>(null);
  readonly dropTarget = signal<DropTarget | null>(null);

  readonly canUndo = signal(false);
  readonly canRedo = signal(false);

  readonly selected = computed(() => {
    const id = this.selectedId();
    return id ? findNode(this.root(), id) : null;
  });

  private past: ComponentNode[] = [];
  private future: ComponentNode[] = [];
  private lastEdit: { id: string; key: string; at: number } | null = null;

  // ---------- loading / saving ----------

  load(content: unknown): void {
    this.root.set(normalize(content));
    this.selectedId.set(null);
    this.past = [];
    this.future = [];
    this.lastEdit = null;
    this.dirty.set(false);
    this.syncHistoryFlags();
  }

  markSaved(): void {
    this.dirty.set(false);
  }

  // ---------- editing ----------

  add(type: string, parentId: string, index?: number): string | null {
    if (!getDef(type)) {
      return null;
    }
    const node: ComponentNode = { id: newId(), type, props: getDef(type)!.defaults() };
    if (getDef(type)!.container) {
      node.children = [];
    }
    const ok = this.commit((draft) => {
      const parent = findNode(draft, parentId);
      if (!parent || !this.canHaveChildren(parent)) {
        return false;
      }
      parent.children ??= [];
      let end = parent.children.length;
      // appended content goes above a page footer so the footer stays last
      if (index === undefined && parentId === ROOT_ID && type !== 'footer' && parent.children[end - 1]?.type === 'footer') {
        end--;
      }
      const i = clamp(index ?? end, 0, parent.children.length);
      parent.children.splice(i, 0, node);
      return true;
    });
    if (ok) {
      this.selectedId.set(node.id);
    }
    return ok ? node.id : null;
  }

  /** Adds below the selected container, or at the end of the page when nothing suitable is selected. */
  addToSelection(type: string): string | null {
    const sel = this.selected();
    const target = sel && this.canHaveChildren(sel) ? sel.id : ROOT_ID;
    return this.add(type, target);
  }

  /** `index` is the position in the target's CURRENT children list where the node should be inserted before. */
  move(id: string, parentId: string, index: number): boolean {
    if (id === ROOT_ID) {
      return false;
    }
    return this.commit((draft) => {
      const from = findParent(draft, id);
      const target = findNode(draft, parentId);
      if (!from || !target || !this.canHaveChildren(target)) {
        return false;
      }
      const node = from.parent.children![from.index];
      if (isInSubtree(node, parentId)) {
        return false; // can't put a component inside itself
      }
      from.parent.children!.splice(from.index, 1);
      target.children ??= [];
      let i = index;
      if (from.parent === target && from.index < index) {
        i -= 1; // removing the node shifted everything after it up by one
      }
      i = clamp(i, 0, target.children.length);
      if (from.parent === target && i === from.index) {
        return false; // dropped where it already was
      }
      target.children.splice(i, 0, node);
      return true;
    });
  }

  remove(id: string): boolean {
    if (id === ROOT_ID) {
      return false;
    }
    const ok = this.commit((draft) => {
      const hit = findParent(draft, id);
      if (!hit) {
        return false;
      }
      hit.parent.children!.splice(hit.index, 1);
      return true;
    });
    if (ok) {
      this.dropSelectionIfGone();
    }
    return ok;
  }

  duplicate(id: string): string | null {
    if (id === ROOT_ID) {
      return null;
    }
    let newNodeId: string | null = null;
    const ok = this.commit((draft) => {
      const hit = findParent(draft, id);
      if (!hit) {
        return false;
      }
      const copy = cloneWithNewIds(hit.parent.children![hit.index]);
      hit.parent.children!.splice(hit.index + 1, 0, copy);
      newNodeId = copy.id;
      return true;
    });
    if (ok && newNodeId) {
      this.selectedId.set(newNodeId);
    }
    return ok ? newNodeId : null;
  }

  updateProp(id: string, key: string, value: unknown): void {
    const now = Date.now();
    const sameField = this.lastEdit && this.lastEdit.id === id && this.lastEdit.key === key;
    const coalesce = !!sameField && now - this.lastEdit!.at < COALESCE_MS;
    const ok = this.commit((draft) => {
      const node = findNode(draft, id);
      if (!node) {
        return false;
      }
      node.props = { ...node.props, [key]: value };
      return true;
    }, coalesce);
    if (ok) {
      this.lastEdit = { id, key, at: now };
    }
  }

  /** Sets several props in one undo step (used by theme presets). */
  updateProps(id: string, patch: Record<string, unknown>): void {
    this.commit((draft) => {
      const node = findNode(draft, id);
      if (!node) {
        return false;
      }
      node.props = { ...node.props, ...patch };
      return true;
    });
    this.lastEdit = null;
  }

  /** Live resize while dragging a handle: one undo step per gesture (edits within 1s merge). */
  resize(id: string, patch: Record<string, unknown>): void {
    const now = Date.now();
    const same = this.lastEdit && this.lastEdit.id === id && this.lastEdit.key === '@resize';
    const coalesce = !!same && now - this.lastEdit!.at < COALESCE_MS;
    const ok = this.commit((draft) => {
      const node = findNode(draft, id);
      if (!node) {
        return false;
      }
      node.props = { ...node.props, ...patch };
      return true;
    }, coalesce);
    if (ok) {
      this.lastEdit = { id, key: '@resize', at: now };
    }
  }

  // ---------- undo / redo ----------

  undo(): void {
    const previous = this.past.pop();
    if (!previous) {
      return;
    }
    this.future.push(this.root());
    this.root.set(previous);
    this.afterHistoryMove();
  }

  redo(): void {
    const next = this.future.pop();
    if (!next) {
      return;
    }
    this.past.push(this.root());
    this.root.set(next);
    this.afterHistoryMove();
  }

  // ---------- selection ----------

  select(id: string | null): void {
    this.selectedId.set(id && id !== ROOT_ID ? id : null);
  }

  // ---------- drag and drop ----------

  startDrag(payload: DragPayload): void {
    this.dragging.set(payload);
    this.dropTarget.set(null);
  }

  endDrag(): void {
    this.dragging.set(null);
    this.dropTarget.set(null);
  }

  /** Is the current drag allowed to land inside `parentId`? */
  canDrop(parentId: string): boolean {
    const payload = this.dragging();
    const parent = findNode(this.root(), parentId);
    if (!payload || !parent || !this.canHaveChildren(parent)) {
      return false;
    }
    if (payload.kind === 'move') {
      const moving = findNode(this.root(), payload.id);
      return !!moving && !isInSubtree(moving, parentId);
    }
    return true;
  }

  /** Called while dragging over the canvas. Returns whether dropping here is allowed. */
  hover(target: DropTarget): boolean {
    if (!this.canDrop(target.parentId)) {
      this.dropTarget.set(null);
      return false;
    }
    const current = this.dropTarget();
    if (!current || current.parentId !== target.parentId || current.index !== target.index) {
      this.dropTarget.set(target);
    }
    return true;
  }

  drop(): void {
    const payload = this.dragging();
    const target = this.dropTarget();
    this.endDrag();
    if (!payload || !target) {
      return;
    }
    if (payload.kind === 'new') {
      this.add(payload.type, target.parentId, target.index);
    } else {
      this.move(payload.id, target.parentId, target.index);
    }
  }

  // ---------- internals ----------

  canHaveChildren(node: ComponentNode): boolean {
    return node.id === ROOT_ID || !!getDef(node.type)?.container;
  }

  private commit(mutate: (draft: ComponentNode) => boolean, coalesce = false): boolean {
    const draft = structuredClone(this.root());
    if (!mutate(draft)) {
      return false;
    }
    if (depthOf(draft) > MAX_DEPTH) {
      this.notify(`Components can be nested at most ${MAX_DEPTH} levels deep.`);
      return false;
    }
    if (countNodes(draft) > MAX_NODES) {
      this.notify(`A page can have at most ${MAX_NODES} components.`);
      return false;
    }
    if (!coalesce) {
      this.past.push(this.root());
      if (this.past.length > MAX_HISTORY) {
        this.past.shift();
      }
    }
    this.future = [];
    this.root.set(draft);
    this.dirty.set(true);
    this.syncHistoryFlags();
    return true;
  }

  private afterHistoryMove(): void {
    this.lastEdit = null;
    this.dirty.set(true);
    this.dropSelectionIfGone();
    this.syncHistoryFlags();
  }

  private dropSelectionIfGone(): void {
    const id = this.selectedId();
    if (id && !findNode(this.root(), id)) {
      this.selectedId.set(null);
    }
  }

  private syncHistoryFlags(): void {
    this.canUndo.set(this.past.length > 0);
    this.canRedo.set(this.future.length > 0);
  }

  private notify(message: string): void {
    this.notice.set(message);
    setTimeout(() => {
      if (this.notice() === message) {
        this.notice.set(null);
      }
    }, 4000);
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(n, min), max);
}
