/**
 * 'link' = pick a page or type a URL; 'links' = multi-line list of "Label | url" with a page picker;
 * 'collection' = pick one of the project's data collections; 'field' = pick a field of the collection
 * chosen in the prop named by `fieldOf`.
 */
export type FieldKind = 'text' | 'textarea' | 'number' | 'color' | 'select' | 'link' | 'links' | 'collection' | 'field';

export interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  options?: string[];
  min?: number;
  max?: number;
  hint?: string;
  /** For kind 'field': the key of the 'collection' prop whose fields are offered. */
  fieldOf?: string;
  /** For kind 'field': only offer fields of this type. */
  fieldType?: 'text' | 'number' | 'boolean' | 'date';
}

export interface ComponentDef {
  type: string;
  label: string;
  icon: string;
  /** Can other components be dropped inside it? */
  container: boolean;
  defaults: () => Record<string, unknown>;
  fields: FieldDef[];
}

const ALIGN = ['left', 'center', 'right'];

/**
 * Every component the builder knows. To add a new component later (form, list, chart...):
 * add one entry here and one case in node.component.html. Nothing else changes.
 */
export const COMPONENTS: ComponentDef[] = [
  {
    type: 'navbar',
    label: 'Navbar',
    icon: '🧭',
    container: false,
    defaults: () => ({ brand: 'My Site', links: 'Home\nAbout\nContact', background: '#1f2937', color: '#ffffff' }),
    fields: [
      { key: 'brand', label: 'Brand name', kind: 'text' },
      { key: 'links', label: 'Links', kind: 'links', hint: 'One per line: Label | url (or Label | page:path)' },
      { key: 'background', label: 'Background', kind: 'color' },
      { key: 'color', label: 'Text colour', kind: 'color' },
    ],
  },
  {
    type: 'text',
    label: 'Heading / Text',
    icon: '🔤',
    container: false,
    defaults: () => ({ value: 'Your heading here', tag: 'h2', align: 'left', color: '#111827' }),
    fields: [
      { key: 'value', label: 'Text', kind: 'textarea' },
      { key: 'tag', label: 'Style', kind: 'select', options: ['h1', 'h2', 'h3', 'p'] },
      { key: 'align', label: 'Alignment', kind: 'select', options: ALIGN },
      { key: 'color', label: 'Colour', kind: 'color' },
    ],
  },
  {
    type: 'image',
    label: 'Image',
    icon: '🖼️',
    container: false,
    defaults: () => ({ src: 'https://placehold.co/600x300', alt: 'Placeholder image',     width: 100, align: 'center', radius: 0 }),
    fields: [
          { key: 'radius', label: 'Rounded corners (px)', kind: 'number', min: 0, max: 200 },
      { key: 'src', label: 'Image URL', kind: 'text' },
      { key: 'alt', label: 'Alt text', kind: 'text', hint: 'Describe the image for screen readers and SEO' },
      { key: 'width', label: 'Width (%)', kind: 'number', min: 5, max: 100 },
      { key: 'align', label: 'Alignment', kind: 'select', options: ALIGN },
    ],
  },
  {
    type: 'button',
    label: 'Button',
    icon: '🔘',
    container: false,
    defaults: () => ({ label: 'Click me', link: '#', background: '#2563eb', color: '#ffffff', align: 'left' }),
    fields: [
      { key: 'label', label: 'Label', kind: 'text' },
      { key: 'link', label: 'Link', kind: 'link' },
      { key: 'background', label: 'Background', kind: 'color' },
      { key: 'color', label: 'Text colour', kind: 'color' },
      { key: 'align', label: 'Alignment', kind: 'select', options: ALIGN },
    ],
  },
  {
    type: 'container',
    label: 'Container',
    icon: '📦',
    container: true,
    defaults: () => ({ background: '#f3f4f6', padding: 16, direction: 'column', gap: 12, radius: 0, shadow: 'none', align: 'stretch' }),
    fields: [
      { key: 'background', label: 'Background', kind: 'color' },
      { key: 'padding', label: 'Padding (px)', kind: 'number', min: 0, max: 200 },
      { key: 'direction', label: 'Layout', kind: 'select', options: ['column', 'row'] },
      { key: 'gap', label: 'Gap (px)', kind: 'number', min: 0, max: 100 },
      { key: 'radius', label: 'Rounded corners (px)', kind: 'number', min: 0, max: 60 },
      { key: 'shadow', label: 'Shadow', kind: 'select', options: ['none', 'soft', 'strong'] },
      { key: 'align', label: 'Align items', kind: 'select', options: ['stretch', 'center'] },
    ],
  },
  {
    type: 'list',
    label: 'List',
    icon: '📋',
    container: false,
    defaults: () => ({ title: 'My list', collection: '', titleField: '', subtitleField: '', checkField: '', allowDelete: 'yes' }),
    fields: [
      { key: 'title', label: 'Heading', kind: 'text' },
      { key: 'collection', label: 'Collection', kind: 'collection' },
      { key: 'titleField', label: 'Main text field', kind: 'field', fieldOf: 'collection' },
      { key: 'subtitleField', label: 'Small text field', kind: 'field', fieldOf: 'collection' },
      { key: 'checkField', label: 'Checkbox field', kind: 'field', fieldOf: 'collection', fieldType: 'boolean', hint: 'A yes/no field, e.g. done' },
      { key: 'allowDelete', label: 'Delete button', kind: 'select', options: ['yes', 'no'] },
    ],
  },
  {
    type: 'form',
    label: 'Form',
    icon: '📝',
    container: false,
    defaults: () => ({ title: 'Add an item', collection: '', buttonLabel: 'Add' }),
    fields: [
      { key: 'title', label: 'Heading', kind: 'text' },
      { key: 'collection', label: 'Collection', kind: 'collection', hint: 'One input per field is created automatically' },
      { key: 'buttonLabel', label: 'Button label', kind: 'text' },
    ],
  },
  {
    type: 'table',
    label: 'Table',
    icon: '🗂️',
    container: false,
    defaults: () => ({ title: 'My table', collection: '', columns: '' }),
    fields: [
      { key: 'title', label: 'Heading', kind: 'text' },
      { key: 'collection', label: 'Collection', kind: 'collection' },
      { key: 'columns', label: 'Columns', kind: 'text', hint: 'Comma-separated field names; empty = all fields' },
    ],
  },
  {
    type: 'chart',
    label: 'Chart',
    icon: '📊',
    container: false,
    defaults: () => ({ title: 'My chart', collection: '', kind: 'bar', labelField: '', valueField: '', color: '#2563eb' }),
    fields: [
      { key: 'title', label: 'Heading', kind: 'text' },
      { key: 'collection', label: 'Collection', kind: 'collection' },
      { key: 'kind', label: 'Chart type', kind: 'select', options: ['bar', 'line'] },
      { key: 'labelField', label: 'Label field (x axis)', kind: 'field', fieldOf: 'collection' },
      { key: 'valueField', label: 'Value field (y axis)', kind: 'field', fieldOf: 'collection', fieldType: 'number', hint: 'Empty = count the rows per label' },
      { key: 'color', label: 'Colour', kind: 'color' },
    ],
  },
  {
    type: 'stat',
    label: 'Stat',
    icon: '🔢',
    container: false,
    defaults: () => ({ label: 'Total', collection: '', field: '', aggregate: 'count' }),
    fields: [
      { key: 'label', label: 'Label', kind: 'text' },
      { key: 'collection', label: 'Collection', kind: 'collection' },
      { key: 'aggregate', label: 'Calculation', kind: 'select', options: ['count', 'sum', 'avg', 'min', 'max'] },
      { key: 'field', label: 'Number field', kind: 'field', fieldOf: 'collection', fieldType: 'number', hint: 'Not needed for count' },
    ],
  },
];

export function getDef(type: string): ComponentDef | undefined {
  return COMPONENTS.find((c) => c.type === type);
}

export const PAGE_LINK_PREFIX = 'page:';

/**
 * Links to other pages are stored as "page:<path>" so they survive renames of the site URL.
 * The editor can't navigate, so they render as "#" there; on a published site they become /site/<slug>/<path>.
 */
export function resolveHref(url: string, siteSlug: string | null = null): string {
  if (!url.startsWith(PAGE_LINK_PREFIX)) {
    return url;
  }
  if (siteSlug === null) {
    return '#';
  }
  const path = url.slice(PAGE_LINK_PREFIX.length);
  return `/site/${encodeURIComponent(siteSlug)}/${encodeURIComponent(path)}`;
}

export interface NavLink {
  label: string;
  url: string;
}

/** "Home\nAbout | /about" -> [{label:'Home',url:'#'},{label:'About',url:'/about'}] */
export function parseLinks(text: string): NavLink[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const [label, url] = line.split('|').map((s) => s.trim());
      return { label, url: url || '#' };
    });
}
