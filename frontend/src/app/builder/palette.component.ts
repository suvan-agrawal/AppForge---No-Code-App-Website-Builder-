import { Component, inject } from '@angular/core';

import { BuilderStore } from './builder.store';
import { COMPONENTS } from './component-registry';

@Component({
  selector: 'app-palette',
  standalone: true,
  template: `
    <h3>Components</h3>
    <p class="hint">Drag onto the canvas, or click to add.</p>
    <div class="items">
      @for (c of components; track c.type) {
        <button
          type="button"
          class="item"
          draggable="true"
          (dragstart)="onDragStart($event, c.type)"
          (dragend)="store.endDrag()"
          (click)="store.addToSelection(c.type)"
        >
          <span class="icon">{{ c.icon }}</span>
          {{ c.label }}
        </button>
      }
    </div>
  `,
  styles: `
    h3 { margin: 0 0 4px; font-size: 0.95rem; }
    .hint { margin: 0 0 12px; font-size: 0.78rem; color: #64748b; }
    .items { display: grid; gap: 8px; }
    .item {
      display: flex; align-items: center; gap: 10px; padding: 10px 12px;
      background: #fff; border: 1px solid #cbd5e1; border-radius: 8px;
      font: inherit; cursor: grab; text-align: left;
    }
    .item:hover { border-color: #2563eb; background: #eff6ff; }
    .icon { font-size: 1.2rem; }
  `,
})
export class PaletteComponent {
  readonly store = inject(BuilderStore);
  readonly components = COMPONENTS;

  onDragStart(event: DragEvent, type: string): void {
    event.dataTransfer?.setData('text/plain', type); // Firefox needs some data to start a drag
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'copy';
    }
    this.store.startDrag({ kind: 'new', type });
  }
}
