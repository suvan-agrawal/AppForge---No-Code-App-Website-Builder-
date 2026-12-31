import { Component, computed, inject, signal } from '@angular/core';

import { IconComponent } from '../ui/icon.component';
import { BuilderStore } from './builder.store';
import { COMPONENTS } from './component-registry';

@Component({
  selector: 'app-palette',
  standalone: true,
  imports: [IconComponent],
  template: `
    <h3>Add elements</h3>
    <p class="hint">Drag onto the canvas, or click to add.</p>
    <input
      class="search"
      type="search"
      placeholder="Search elements…"
      aria-label="Search elements"
      [value]="query()"
      (input)="query.set($any($event.target).value)"
    />
    @if (filtered().length === 0) {
      <p class="hint none">No element matches “{{ query() }}”.</p>
    }
    @for (g of filtered(); track g.title) {
      <h4>{{ g.title }}</h4>
      <div class="items">
        @for (c of g.items; track c.type) {
          <button
            type="button"
            class="item"
            draggable="true"
            (dragstart)="onDragStart($event, c.type)"
            (dragend)="store.endDrag()"
            (click)="store.addToSelection(c.type)"
          >
            <span class="icon"><app-icon [name]="c.type" [size]="22" /></span>
            <span class="lbl">{{ c.label }}</span>
          </button>
        }
      </div>
    }
  `,
  styles: `
    h3 { margin: 0 0 4px; font-size: 1.05rem; font-weight: 700; }
    h4 { margin: 20px 0 8px; font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--muted); }
    .hint { margin: 0; font-size: 0.78rem; color: var(--muted); }
    .none { margin-top: 14px; }
    .search {
      width: 100%; box-sizing: border-box; margin-top: 12px;       padding: 8px 16px; font: inherit; font-size: 0.85rem; color: var(--ink);
            border: 1px solid var(--line); border-radius: 12px; background: rgba(0,0,0,.25); outline: none;
      transition: border-color 0.15s, background 0.15s, box-shadow 0.15s;
    }
          .search:focus { border-color: var(--brand); box-shadow: 0 0 0 3px var(--brand-soft); }
    .items { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .item {
      display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 12px 6px 10px;
      background: var(--glass); border: 1px solid var(--line); border-radius: 16px; box-shadow: var(--highlight);
      font: inherit; font-size: 0.78rem; font-weight: 600; color: var(--ink); cursor: grab;
      transition: transform 0.15s, box-shadow 0.15s, border-color 0.15s;
    }
    .item:hover { border-color: var(--brand); transform: translateY(-2px); box-shadow: var(--highlight), 0 8px 32px rgba(139, 107, 255, 0.35); }
    .item:hover .icon { background: var(--gradient); color: #fff; }
    .item:active { cursor: grabbing; }
    .icon {
      color: var(--brand); display: inline-grid; place-items: center; width: 40px; height: 40px;
      border-radius: 11px; background: var(--brand-soft); transition: background 0.15s, color 0.15s;
    }
  `,
})
export class PaletteComponent {
  readonly store = inject(BuilderStore);
  private readonly categories: [string, string[]][] = [
    ['Layout', ['container']],
    ['Content', ['navbar', 'text', 'image', 'button']],
    ['Sections', ['hero', 'features', 'pricing', 'testimonials', 'faq', 'gallery', 'video', 'contact', 'footer']],
    ['Data', ['form', 'list', 'table', 'chart', 'stat']],
  ];
  readonly groups = this.categories.map(([title, types]) => ({
    title,
    items: COMPONENTS.filter((c) => types.includes(c.type)),
  }));

  readonly query = signal('');
  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.groups;
    return this.groups
      .map((g) => ({ ...g, items: g.items.filter((c) => c.label.toLowerCase().includes(q)) }))
      .filter((g) => g.items.length > 0);
  });

  onDragStart(event: DragEvent, type: string): void {
    event.dataTransfer?.setData('text/plain', type); // Firefox needs some data to start a drag
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'copy';
    }
    this.store.startDrag({ kind: 'new', type });
  }
}
