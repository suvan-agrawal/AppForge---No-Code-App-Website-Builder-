import { ComponentNode, CollectionField } from '../core/models';
import { ROOT_ID, cloneWithNewIds } from '../builder/tree-utils';
import { Theme, themeToProps } from '../builder/theme';
import { BUSINESS_TEMPLATES } from './business-templates';

export interface TemplatePage {
  name: string;
  path: string;
  /** Children of the page root; ids are generated when the template is used. */
  content: ComponentNode[];
}

export interface TemplateCollection {
  name: string;
  fields: CollectionField[];
  records?: Record<string, unknown>[];
}

export interface Template {
  id: string;
  name: string;
  description: string;
  category: 'Start' | 'Website' | 'Business' | 'App' | 'Dashboard';
  emoji: string;
  /** Optional cover image (relative to the site root). */
  image?: string;
  /** CSS gradient used for the card thumbnail. */
  gradient: string;
  collections: TemplateCollection[];
  pages: TemplatePage[];
  /** Site-wide look applied to every page of the template. */
  theme?: Theme;
}

const n = (type: string, props: Record<string, unknown>, children?: ComponentNode[]): ComponentNode => ({
  id: '',
  type,
  props,
  ...(children ? { children } : {}),
});

const heading = (value: string, tag = 'h2', align = 'left', color = '#14142b') => n('text', { value, tag, align, color });
const para = (value: string, align = 'left', color = '#475569') => n('text', { value, tag: 'p', align, color });
const hero = (bg: string, kids: ComponentNode[]) =>
  n('container', { background: bg, padding: 56, direction: 'column', gap: 14, radius: 0, shadow: 'none', align: 'center' }, kids);
const card = (kids: ComponentNode[], bg = '#ffffff') =>
  n('container', { background: bg, padding: 20, direction: 'column', gap: 8, radius: 16, shadow: 'soft', align: 'stretch' }, kids);
const row = (kids: ComponentNode[], bg = '#ffffff', padding = 24) =>
  n('container', { background: bg, padding, direction: 'row', gap: 16, radius: 0, shadow: 'none', align: 'stretch' }, kids);
const section = (kids: ComponentNode[], bg = '#ffffff') =>
  n('container', { background: bg, padding: 28, direction: 'column', gap: 12, radius: 0, shadow: 'none', align: 'stretch' }, kids);

const statRow = (collection: string, stats: [string, string, string?][]) =>
  row(
    stats.map(([label, aggregate, field]) => card([n('stat', { label, collection, aggregate, field: field ?? '' })])),
    '#f6f7fb',
  );

const CORE_TEMPLATES: Template[] = [
  {
    id: 'blank',
    name: 'Blank canvas',
    description: 'Start from scratch with an empty page.',
    category: 'Start',
    emoji: '✨',
    gradient: 'linear-gradient(135deg,#e0e7ff,#f5f3ff)',
    collections: [],
    pages: [{ name: 'Home', path: 'home', content: [] }],
  },
  {
    id: 'portfolio',
    name: 'Personal portfolio',
    description: 'Hero, projects and a contact form that saves messages.',
    category: 'Website',
    emoji: '🎨',
    gradient: 'linear-gradient(135deg,#6d4aff,#ff6b9d)',
    collections: [
      { name: 'messages', fields: [{ name: 'name', type: 'text' }, { name: 'email', type: 'text' }, { name: 'message', type: 'text' }] },
    ],
    pages: [
      {
        name: 'Home',
        path: 'home',
        content: [
          n('navbar', { brand: 'Alex Rivera', links: 'Work | #\nContact | #', background: '#14142b', color: '#ffffff' }),
          hero('#efeaff', [
            heading('Hi, I\u2019m Alex \u2014 a designer & developer', 'h1', 'center'),
            para('I build friendly, fast products for the web.', 'center'),
            n('button', { label: 'See my work', link: '#', background: '#6d4aff', color: '#ffffff', align: 'center' }),
          ]),
          section([
            heading('Selected work'),
            row(
              [
                card([n('image', { src: 'https://placehold.co/400x240/6d4aff/ffffff?text=Project+1', alt: 'Project 1', width: 100, align: 'center', radius: 12 }), heading('Project One', 'h3'), para('A short description of what you built.')]),
                card([n('image', { src: 'https://placehold.co/400x240/ff6b9d/ffffff?text=Project+2', alt: 'Project 2', width: 100, align: 'center', radius: 12 }), heading('Project Two', 'h3'), para('Tell visitors what problem it solved.')]),
                card([n('image', { src: 'https://placehold.co/400x240/14142b/ffffff?text=Project+3', alt: 'Project 3', width: 100, align: 'center', radius: 12 }), heading('Project Three', 'h3'), para('Add a link or screenshot.')]),
              ],
              '#ffffff',
              0,
            ),
          ]),
          section([heading('Get in touch'), n('form', { title: 'Send me a message', collection: 'messages', buttonLabel: 'Send' })], '#f6f7fb'),
        ],
      },
    ],
  },
  {
    id: 'cafe-site',
    name: 'Cafe landing page',
    description: 'A warm landing page with a menu and opening hours.',
    category: 'Website',
    emoji: '☕',
    gradient: 'linear-gradient(135deg,#f59e0b,#b45309)',
    collections: [{ name: 'reservations', fields: [{ name: 'name', type: 'text' }, { name: 'guests', type: 'number' }, { name: 'date', type: 'date' }] }],
    pages: [
      {
        name: 'Home',
        path: 'home',
        content: [
          n('navbar', { brand: 'Bean & Leaf', links: 'Menu | #\nVisit | #', background: '#3b1f0b', color: '#fff7ed' }),
          hero('#fef3c7', [
            heading('Coffee worth waking up for', 'h1', 'center', '#3b1f0b'),
            para('Fresh roasts, warm pastries, good company.', 'center', '#78350f'),
            n('button', { label: 'Reserve a table', link: '#', background: '#b45309', color: '#ffffff', align: 'center' }),
          ]),
          section([
            heading('Our menu'),
            row(
              [
                card([heading('Espresso', 'h3'), para('Rich and bold \u2014 $3')]),
                card([heading('Flat white', 'h3'), para('Silky microfoam \u2014 $4')]),
                card([heading('Croissant', 'h3'), para('Baked every morning \u2014 $3.50')]),
              ],
              '#ffffff',
              0,
            ),
          ]),
          section([heading('Book a table'), n('form', { title: 'Reservation', collection: 'reservations', buttonLabel: 'Reserve' })], '#fffbeb'),
        ],
      },
    ],
  },
  {
    id: 'todo',
    name: 'To-do app',
    description: 'Add tasks, tick them off and see progress.',
    category: 'App',
    emoji: '✅',
    gradient: 'linear-gradient(135deg,#34d399,#0ea5e9)',
    collections: [
      {
        name: 'tasks',
        fields: [{ name: 'title', type: 'text' }, { name: 'notes', type: 'text' }, { name: 'done', type: 'boolean' }],
        records: [
          { title: 'Try AppForge', notes: 'Drag a component onto the canvas', done: true },
          { title: 'Publish my first site', notes: 'Use the Publish button', done: false },
        ],
      },
    ],
    pages: [
      {
        name: 'Home',
        path: 'home',
        content: [
          n('navbar', { brand: 'My Tasks', links: '', background: '#0f766e', color: '#ffffff' }),
          section([
            heading('Today\u2019s plan'),
            statRow('tasks', [['Total tasks', 'count']]),
            n('form', { title: 'Add a task', collection: 'tasks', buttonLabel: 'Add' }),
            n('list', { title: 'Tasks', collection: 'tasks', titleField: 'title', subtitleField: 'notes', checkField: 'done', allowDelete: 'yes' }),
          ], '#f0fdfa'),
        ],
      },
    ],
  },
  {
    id: 'health',
    name: 'Health tracker',
    description: 'Log steps, water and sleep with charts and averages.',
    category: 'App',
    emoji: '💪',
    gradient: 'linear-gradient(135deg,#fb7185,#f97316)',
    collections: [
      {
        name: 'logs',
        fields: [{ name: 'date', type: 'date' }, { name: 'steps', type: 'number' }, { name: 'water', type: 'number' }, { name: 'sleep', type: 'number' }],
        records: [
          { date: '2025-01-01', steps: 6200, water: 6, sleep: 7 },
          { date: '2025-01-02', steps: 8400, water: 8, sleep: 6.5 },
          { date: '2025-01-03', steps: 10300, water: 7, sleep: 8 },
          { date: '2025-01-04', steps: 7100, water: 5, sleep: 7.5 },
        ],
      },
    ],
    pages: [
      {
        name: 'Home',
        path: 'home',
        content: [
          n('navbar', { brand: 'FitLog', links: '', background: '#be123c', color: '#ffffff' }),
          statRow('logs', [['Days logged', 'count'], ['Avg steps', 'avg', 'steps'], ['Avg sleep (h)', 'avg', 'sleep']]),
          section([
            n('chart', { title: 'Steps per day', collection: 'logs', kind: 'line', labelField: 'date', valueField: 'steps', color: '#f43f5e' }),
            n('form', { title: 'Log today', collection: 'logs', buttonLabel: 'Save entry' }),
            n('table', { title: 'History', collection: 'logs', columns: 'date, steps, water, sleep' }),
          ], '#fff1f2'),
        ],
      },
    ],
  },
  {
    id: 'stocks',
    name: 'Stock dashboard',
    description: 'Track holdings, total value and price charts.',
    category: 'Dashboard',
    emoji: '📈',
    gradient: 'linear-gradient(135deg,#1e293b,#6d4aff)',
    collections: [
      {
        name: 'holdings',
        fields: [{ name: 'symbol', type: 'text' }, { name: 'shares', type: 'number' }, { name: 'price', type: 'number' }],
        records: [
          { symbol: 'AAPL', shares: 10, price: 190 },
          { symbol: 'MSFT', shares: 5, price: 410 },
          { symbol: 'TSLA', shares: 8, price: 250 },
          { symbol: 'NVDA', shares: 3, price: 880 },
        ],
      },
    ],
    pages: [
      {
        name: 'Home',
        path: 'home',
        content: [
          n('navbar', { brand: 'MarketWatch', links: '', background: '#0f172a', color: '#e2e8f0' }),
          statRow('holdings', [['Positions', 'count'], ['Highest price', 'max', 'price'], ['Avg price', 'avg', 'price']]),
          section([
            n('chart', { title: 'Price by symbol', collection: 'holdings', kind: 'bar', labelField: 'symbol', valueField: 'price', color: '#6d4aff' }),
            n('table', { title: 'Holdings', collection: 'holdings', columns: 'symbol, shares, price' }),
            n('form', { title: 'Add a holding', collection: 'holdings', buttonLabel: 'Add' }),
          ], '#f1f5f9'),
        ],
      },
    ],
  },
  {
    id: 'cafe-manager',
    name: 'Cafe manager',
    description: 'Take orders, mark them served and watch sales.',
    category: 'App',
    emoji: '🧾',
    gradient: 'linear-gradient(135deg,#a16207,#f59e0b)',
    collections: [
      {
        name: 'orders',
        fields: [{ name: 'item', type: 'text' }, { name: 'qty', type: 'number' }, { name: 'total', type: 'number' }, { name: 'served', type: 'boolean' }],
        records: [
          { item: 'Espresso', qty: 2, total: 6, served: true },
          { item: 'Flat white', qty: 1, total: 4, served: false },
          { item: 'Croissant', qty: 3, total: 10.5, served: false },
        ],
      },
    ],
    pages: [
      {
        name: 'Home',
        path: 'home',
        content: [
          n('navbar', { brand: 'Cafe Manager', links: '', background: '#78350f', color: '#fffbeb' }),
          statRow('orders', [['Orders', 'count'], ['Revenue', 'sum', 'total'], ['Items sold', 'sum', 'qty']]),
          section([
            n('form', { title: 'New order', collection: 'orders', buttonLabel: 'Add order' }),
            n('list', { title: 'Order queue', collection: 'orders', titleField: 'item', subtitleField: 'total', checkField: 'served', allowDelete: 'yes' }),
            n('chart', { title: 'Revenue by item', collection: 'orders', kind: 'bar', labelField: 'item', valueField: 'total', color: '#d97706' }),
          ], '#fffbeb'),
        ],
      },
    ],
  },
];

/** Builds a page root (with fresh unique ids) from a template page. */
/** Cover illustration per template id (files live in public/templates). */
const COVER: Record<string, string> = {
  portfolio: 'portfolio', 'cafe-site': 'cafe', todo: 'todo', health: 'health', stocks: 'stocks',
  'cafe-manager': 'cafe', restaurant: 'restaurant', gym: 'gym', salon: 'salon', photographer: 'photographer',
  agency: 'agency', event: 'event', course: 'course', realestate: 'realestate',
};

export const TEMPLATES: Template[] = [...CORE_TEMPLATES, ...BUSINESS_TEMPLATES].map((t) =>
  COVER[t.id] ? { ...t, image: `/templates/${COVER[t.id]}.svg` } : t,
);

export function buildPageContent(page: TemplatePage, theme?: Theme): ComponentNode {
  return { id: ROOT_ID, type: 'root', props: theme ? themeToProps(theme) : {}, children: page.content.map(cloneWithNewIds) };
}
