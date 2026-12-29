import { mailtoHref, parseItems, parseLines, videoEmbedUrl } from '../builder/blocks';
import { Collection, ComponentNode } from '../core/models';

export type Severity = 'error' | 'warning' | 'tip';

export interface Issue {
  severity: Severity;
  message: string;
  /** Node to select in the builder, when the issue is about one component. */
  nodeId?: string;
}

export interface Report {
  score: number;
  issues: Issue[];
}

const PENALTY: Record<Severity, number> = { error: 15, warning: 7, tip: 3 };
const MAX_COMPONENTS = 60;

function walk(node: ComponentNode, visit: (n: ComponentNode) => void): void {
  visit(node);
  node.children?.forEach((c) => walk(c, visit));
}

const s = (n: ComponentNode, key: string): string => {
  const v = n.props[key];
  return v == null ? '' : String(v).trim();
};

/** Pure function: inspects one page tree plus the project's collections and returns a score and tips. */
export function analyze(root: ComponentNode, collections: Collection[], published: boolean): Report {
  const issues: Issue[] = [];
  const nodes: ComponentNode[] = [];
  walk(root, (n) => n.type !== 'root' && nodes.push(n));
  const add = (severity: Severity, message: string, node?: ComponentNode) =>
    issues.push({ severity, message, nodeId: node?.id });

  if (nodes.length === 0) {
    add('error', 'The page is empty. Add a heading and some content.');
    return { score: 0, issues };
  }

  if (!nodes.some((n) => n.type === 'navbar')) {
    add('warning', 'Add a navbar so visitors can find their way around.');
  }

  const h1s = nodes.filter((n) => (n.type === 'text' && s(n, 'tag') === 'h1') || (n.type === 'hero' && s(n, 'heading')));
  if (h1s.length === 0) {
    add('warning', 'Add one main heading (Heading / Text set to h1, or a Hero) so visitors and search engines know what the page is about.');
  } else if (h1s.length > 1) {
    h1s.slice(1).forEach((n) => add('warning', 'Use only one h1 per page (a Hero counts as one); make this an h2.', n));
  }

  for (const n of nodes) {
    switch (n.type) {
      case 'image':
        if (!s(n, 'alt')) {
          add('warning', 'This image has no alt text. Describe it for screen readers.', n);
        }
        if (s(n, 'src').includes('placehold.co')) {
          add('tip', 'This image is still a placeholder. Replace it with your own picture URL.', n);
        }
        break;
      case 'button': {
        const link = s(n, 'link');
        if (!link || link === '#') {
          add('warning', `Button "${s(n, 'label') || 'Button'}" does not link anywhere yet.`, n);
        }
        break;
      }
      case 'hero': {
        const link = s(n, 'buttonLink');
        if (s(n, 'buttonLabel') && (!link || link === '#')) {
          add('warning', `The hero button "${s(n, 'buttonLabel')}" does not link anywhere yet.`, n);
        }
        break;
      }
      case 'features':
      case 'pricing':
      case 'testimonials':
      case 'faq':
        if (parseItems(s(n, 'items')).length === 0) {
          add('tip', `This ${n.type} block has no items yet. Add one per line in Properties.`, n);
        }
        break;
      case 'gallery':
        if (parseLines(s(n, 'images')).length === 0) {
          add('tip', 'This gallery has no images yet.', n);
        }
        break;
      case 'video':
        if (!videoEmbedUrl(s(n, 'url'))) {
          add('error', 'The video link is not a valid YouTube or Vimeo link.', n);
        }
        break;
      case 'contact':
        if (!mailtoHref(s(n, 'email'))) {
          add('warning', 'The contact block has no valid email address, so visitors cannot reach you.', n);
        }
        break;
      case 'text':
        if (!s(n, 'value')) {
          add('tip', 'This text block is empty.', n);
        }
        break;
      case 'form':
      case 'list':
      case 'table':
      case 'chart':
      case 'stat': {
        const name = s(n, 'collection');
        const col = collections.find((c) => c.name === name);
        if (!name) {
          add('error', `A ${n.type} is not connected to a collection. Choose one in Properties.`, n);
        } else if (!col) {
          add('error', `The ${n.type} uses collection "${name}", which does not exist.`, n);
        } else {
          const fields = new Set(col.fields.map((f) => f.name));
          for (const key of ['titleField', 'labelField', 'valueField', 'field']) {
            const v = s(n, key);
            if (v && !fields.has(v)) {
              add('error', `The ${n.type} uses field "${v}", which is not in "${name}".`, n);
            }
          }
          if ((n.type === 'list' || n.type === 'table' || n.type === 'chart') && col.recordCount === 0) {
            add('tip', `Collection "${name}" has no records yet, so this ${n.type} will look empty.`, n);
          }
        }
        break;
      }
    }
  }

  if (nodes.length > MAX_COMPONENTS) {
    add('tip', `This page has ${nodes.length} components. Consider splitting it into several pages so it loads and reads faster.`);
  }
  if (!published) {
    add('tip', 'Your site is not published yet. Click Publish to share it.');
  }

  const score = Math.max(0, 100 - issues.reduce((sum, i) => sum + PENALTY[i.severity], 0));
  return { score, issues };
}
