/**
 * 'link' = pick a page or type a URL; 'links' = multi-line list of "Label | url" with a page picker;
 * 'collection' = pick one of the project's data collections; 'field' = pick a field of the collection
 * chosen in the prop named by `fieldOf`.
 */
export type FieldKind = 'text' | 'textarea' | 'number' | 'color' | 'optcolor' | 'select' | 'link' | 'links' | 'collection' | 'field' | 'image' | 'images';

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

/** Font presets (system font stacks, so nothing is downloaded from a third party). */
export const FONTS = ['default', 'serif', 'rounded', 'mono'];
export const FONT_STACKS: Record<string, string> = {
  default: 'inherit',
  serif: 'Georgia, "Times New Roman", serif',
  rounded: '"Trebuchet MS", "Segoe UI", system-ui, sans-serif',
  mono: 'ui-monospace, "Cascadia Code", Consolas, monospace',
};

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
    defaults: () => ({ value: 'Your heading here', tag: 'h2', align: 'left', color: '#111827', font: 'default' }),
    fields: [
      { key: 'value', label: 'Text', kind: 'textarea' },
      { key: 'tag', label: 'Style', kind: 'select', options: ['h1', 'h2', 'h3', 'p'] },
      { key: 'font', label: 'Font', kind: 'select', options: FONTS },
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
      { key: 'src', label: 'Image', kind: 'image', hint: 'Upload from your device, paste a screenshot (Ctrl+V), or type a link' },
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
    defaults: () => ({ background: '#f3f4f6', background2: '', padding: 16, direction: 'column', gap: 12, radius: 0, shadow: 'none', align: 'stretch' }),
    fields: [
      { key: 'background', label: 'Background', kind: 'color' },
      { key: 'background2', label: 'Gradient to', kind: 'optcolor', hint: 'Optional second colour for a gradient' },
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
  {
    type: 'hero',
    label: 'Hero',
    icon: '🚀',
    container: false,
    defaults: () => ({
      heading: 'Build something people love',
      subheading: 'A short sentence that explains what you offer and why it matters.',
      buttonLabel: 'Get started',
      buttonLink: '#',
      background: '#4f46e5',
      background2: '#7c3aed',
      color: '#ffffff',
      align: 'center',
      image: '',
    }),
    fields: [
      { key: 'heading', label: 'Heading', kind: 'text' },
      { key: 'subheading', label: 'Subheading', kind: 'textarea' },
      { key: 'buttonLabel', label: 'Button label', kind: 'text', hint: 'Leave empty to hide the button' },
      { key: 'buttonLink', label: 'Button link', kind: 'link' },
      { key: 'image', label: 'Picture', kind: 'image', hint: 'Optional picture shown beside or under the text' },
      { key: 'background', label: 'Background', kind: 'color' },
      { key: 'background2', label: 'Gradient to', kind: 'optcolor' },
      { key: 'color', label: 'Text colour', kind: 'color' },
      { key: 'align', label: 'Alignment', kind: 'select', options: ['left', 'center'] },
    ],
  },
  {
    type: 'features',
    label: 'Features',
    icon: '✨',
    container: false,
    defaults: () => ({
      title: 'Why choose us',
      items: '⚡ | Fast | Loads in a blink on any device.\n🔒 | Secure | Your data stays safe with us.\n💬 | Friendly | Real people ready to help.',
      columns: 3,
      background: '#ffffff',
      color: '#111827',
    }),
    fields: [
      { key: 'title', label: 'Heading', kind: 'text' },
      { key: 'items', label: 'Features', kind: 'textarea', hint: 'One per line: Icon | Title | Description' },
      { key: 'columns', label: 'Columns', kind: 'number', min: 1, max: 4 },
      { key: 'background', label: 'Background', kind: 'color' },
      { key: 'color', label: 'Text colour', kind: 'color' },
    ],
  },
  {
    type: 'pricing',
    label: 'Pricing',
    icon: '💳',
    container: false,
    defaults: () => ({
      title: 'Simple pricing',
      items: 'Starter | $9 | 1 project; Basic support\nPro | $29 | 10 projects; Priority support; Analytics\nTeam | $79 | Unlimited projects; Dedicated manager',
      highlight: 2,
      buttonLabel: 'Choose plan',
      buttonLink: '#',
      background: '#f8fafc',
      color: '#111827',
    }),
    fields: [
      { key: 'title', label: 'Heading', kind: 'text' },
      { key: 'items', label: 'Plans', kind: 'textarea', hint: 'One per line: Name | Price | Feature; Feature; Feature' },
      { key: 'highlight', label: 'Highlight plan #', kind: 'number', min: 0, max: 6, hint: '0 = none' },
      { key: 'buttonLabel', label: 'Button label', kind: 'text' },
      { key: 'buttonLink', label: 'Button link', kind: 'link' },
      { key: 'background', label: 'Background', kind: 'color' },
      { key: 'color', label: 'Text colour', kind: 'color' },
    ],
  },
  {
    type: 'testimonials',
    label: 'Testimonials',
    icon: '💬',
    container: false,
    defaults: () => ({
      title: 'What people say',
      items: 'Absolutely loved it. Set up in minutes! | Priya S. | Cafe owner\nOur bookings doubled in a month. | Marco R. | Photographer\nSimple, clean and fast. | Aisha K. | Teacher',
      background: '#ffffff',
      color: '#111827',
    }),
    fields: [
      { key: 'title', label: 'Heading', kind: 'text' },
      { key: 'items', label: 'Quotes', kind: 'textarea', hint: 'One per line: Quote | Name | Role' },
      { key: 'background', label: 'Background', kind: 'color' },
      { key: 'color', label: 'Text colour', kind: 'color' },
    ],
  },
  {
    type: 'faq',
    label: 'FAQ',
    icon: '❓',
    container: false,
    defaults: () => ({
      title: 'Frequently asked questions',
      items: 'How do I get started? | Create an account, pick a template and start editing.\nIs it free? | Yes, you can build and publish your first site for free.\nCan I use my own images? | Yes, paste any image link.',
      background: '#ffffff',
      color: '#111827',
    }),
    fields: [
      { key: 'title', label: 'Heading', kind: 'text' },
      { key: 'items', label: 'Questions', kind: 'textarea', hint: 'One per line: Question | Answer' },
      { key: 'background', label: 'Background', kind: 'color' },
      { key: 'color', label: 'Text colour', kind: 'color' },
    ],
  },
  {
    type: 'gallery',
    label: 'Gallery',
    icon: '🖼️',
    container: false,
    defaults: () => ({
      title: 'Gallery',
      images: 'https://placehold.co/600x400?text=One\nhttps://placehold.co/600x400?text=Two\nhttps://placehold.co/600x400?text=Three\nhttps://placehold.co/600x400?text=Four',
      columns: 2,
      radius: 12,
      background: '#ffffff',
      color: '#111827',
    }),
    fields: [
      { key: 'title', label: 'Heading', kind: 'text' },
      { key: 'images', label: 'Images', kind: 'images', hint: 'One image link per line; use Upload to add pictures from your device' },
      { key: 'columns', label: 'Columns', kind: 'number', min: 1, max: 4 },
      { key: 'radius', label: 'Rounded corners (px)', kind: 'number', min: 0, max: 60 },
      { key: 'background', label: 'Background', kind: 'color' },
      { key: 'color', label: 'Text colour', kind: 'color' },
    ],
  },
  {
    type: 'video',
    label: 'Video',
    icon: '🎬',
    container: false,
    defaults: () => ({ title: 'Watch our story', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }),
    fields: [
      { key: 'title', label: 'Heading', kind: 'text' },
      { key: 'url', label: 'YouTube or Vimeo link', kind: 'text', hint: 'Other websites are not allowed, for safety' },
    ],
  },
  {
    type: 'contact',
    label: 'Contact',
    icon: '📞',
    container: false,
    defaults: () => ({
      title: 'Get in touch',
      text: 'We would love to hear from you.',
      email: 'hello@example.com',
      phone: '+1 555 123 4567',
      address: '12 Main Street, Your City',
      buttonLabel: 'Email us',
      background: '#f8fafc',
      color: '#111827',
    }),
    fields: [
      { key: 'title', label: 'Heading', kind: 'text' },
      { key: 'text', label: 'Intro text', kind: 'textarea' },
      { key: 'email', label: 'Email', kind: 'text' },
      { key: 'phone', label: 'Phone', kind: 'text' },
      { key: 'address', label: 'Address', kind: 'text' },
      { key: 'buttonLabel', label: 'Button label', kind: 'text', hint: 'Opens the visitor\'s email app' },
      { key: 'background', label: 'Background', kind: 'color' },
      { key: 'color', label: 'Text colour', kind: 'color' },
    ],
  },
  {
    type: 'footer',
    label: 'Footer',
    icon: '🦶',
    container: false,
    defaults: () => ({
      brand: 'My Site',
      text: '© 2026 My Site. All rights reserved.',
      links: 'Home\nPrivacy\nTerms',
      background: '#111827',
      color: '#e5e7eb',
    }),
    fields: [
      { key: 'brand', label: 'Brand name', kind: 'text' },
      { key: 'text', label: 'Small print', kind: 'text' },
      { key: 'links', label: 'Links', kind: 'links', hint: 'One per line: Label | url (or Label | page:path)' },
      { key: 'background', label: 'Background', kind: 'color' },
      { key: 'color', label: 'Text colour', kind: 'color' },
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
    // Keep the target in the hash so Preview can still switch to that page
    return `#${url}`;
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
