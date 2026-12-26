import { ComponentNode } from '../core/models';

export const ROOT_ID = 'root';

export function newId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  const raw = c?.randomUUID
    ? c.randomUUID().replace(/-/g, '')
    : Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  return raw.slice(0, 12);
}

export function emptyRoot(): ComponentNode {
  return { id: ROOT_ID, type: 'root', props: {}, children: [] };
}

export function findNode(root: ComponentNode, id: string): ComponentNode | null {
  if (root.id === id) {
    return root;
  }
  for (const child of root.children ?? []) {
    const hit = findNode(child, id);
    if (hit) {
      return hit;
    }
  }
  return null;
}

export function findParent(root: ComponentNode, id: string): { parent: ComponentNode; index: number } | null {
  const kids = root.children ?? [];
  for (let i = 0; i < kids.length; i++) {
    if (kids[i].id === id) {
      return { parent: root, index: i };
    }
    const hit = findParent(kids[i], id);
    if (hit) {
      return hit;
    }
  }
  return null;
}

/** True when `id` is `ancestor` itself or anywhere inside its subtree. */
export function isInSubtree(ancestor: ComponentNode, id: string): boolean {
  return findNode(ancestor, id) !== null;
}

export function countNodes(node: ComponentNode): number {
  return 1 + (node.children ?? []).reduce((sum, c) => sum + countNodes(c), 0);
}

export function depthOf(node: ComponentNode): number {
  return 1 + Math.max(0, ...(node.children ?? []).map(depthOf));
}

export function cloneWithNewIds(node: ComponentNode): ComponentNode {
  const copy: ComponentNode = { id: newId(), type: node.type, props: structuredClone(node.props) };
  if (node.children) {
    copy.children = node.children.map(cloneWithNewIds);
  }
  return copy;
}

/**
 * Turns whatever JSON came from the server into a well-formed tree:
 * guarantees a root, gives every node a unique id, and makes sure props is an object.
 */
export function normalize(raw: unknown): ComponentNode {
  const seen = new Set<string>([ROOT_ID]);

  const walk = (value: unknown, isRoot: boolean): ComponentNode => {
    const n = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
    const wanted = typeof n['id'] === 'string' ? n['id'] : '';
    const id = isRoot ? ROOT_ID : wanted && !seen.has(wanted) ? wanted : newId();
    seen.add(id);
    const props = n['props'];
    const node: ComponentNode = {
      id,
      type: typeof n['type'] === 'string' && n['type'] ? n['type'] : 'unknown',
      props: typeof props === 'object' && props !== null && !Array.isArray(props) ? { ...props } : {},
    };
    if (Array.isArray(n['children'])) {
      node.children = n['children'].map((c) => walk(c, false));
    }
    return node;
  };

  const root = walk(raw, true);
  root.type = 'root';
  root.children ??= [];
  return root;
}
