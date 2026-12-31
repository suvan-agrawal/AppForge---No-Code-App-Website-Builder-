import { Component, inject } from '@angular/core';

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
    @for (g of groups; track g.title) {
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
    h3 { margin: 0 0 4px; font-size: 1rem; }
    h4 { margin: 18px 0 8px; font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
    .hint { margin: 0; font-size: 0.78rem; color: var(--muted); }
    .items { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .item {
      display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 12px 6px;
      background: #fff; border: 1px solid var(--line); border-radius: 12px;
      font: inherit; font-size: 0.8rem; font-weight: 500; cursor: grab;
      transition: transform 0.15s, box-shadow 0.15s, border-color 0.15s;
    }
    .item:hover { border-color: var(--brand); background: var(--brand-soft); transform: translateY(-2px); box-shadow: var(--shadow-sm); }
    .item:active { cursor: grabbing; }
    .icon { color: var(--brand); display: inline-flex; }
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

  onDragStart(event: DragEvent, type: string): void {
    event.dataTransfer?.setData('text/plain', type); // Firefox needs some data to start a drag
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'copy';
    }
    this.store.startDrag({ kind: 'new', type });
  }
}
