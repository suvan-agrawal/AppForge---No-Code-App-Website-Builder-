import { Component, computed, inject } from '@angular/core';

import { BuilderStore } from './builder.store';
import { FieldDef, getDef } from './component-registry';

@Component({
  selector: 'app-properties',
  standalone: true,
  template: `
    <h3>Properties</h3>
    @if (node(); as n) {
      <p class="type">{{ def()?.icon }} {{ def()?.label ?? n.type }}</p>

      @for (f of def()?.fields ?? []; track f.key) {
        <label class="field">
          <span>{{ f.label }}</span>
          @switch (f.kind) {
            @case ('textarea') {
              <textarea rows="4" [value]="text(f)" (input)="setText(f, $event)"></textarea>
            }
            @case ('select') {
              <select [value]="text(f)" (change)="setText(f, $event)">
                @for (o of f.options ?? []; track o) {
                  <option [value]="o" [selected]="o === text(f)">{{ o }}</option>
                }
              </select>
            }
            @case ('number') {
              <input type="number" [value]="text(f)" [min]="f.min ?? null" [max]="f.max ?? null" (input)="setNumber(f, $event)" />
            }
            @case ('color') {
              <input type="color" [value]="text(f)" (input)="setText(f, $event)" />
            }
            @default {
              <input type="text" [value]="text(f)" (input)="setText(f, $event)" />
            }
          }
          @if (f.hint) {
            <small>{{ f.hint }}</small>
          }
        </label>
      }

      <div class="actions">
        <button type="button" (click)="store.duplicate(n.id)">Duplicate</button>
        <button type="button" class="danger" (click)="store.remove(n.id)">Delete</button>
      </div>
    } @else {
      <p class="hint">Select a component on the canvas to edit it.</p>
    }
  `,
  styles: `
    h3 { margin: 0 0 8px; font-size: 0.95rem; }
    .type { margin: 0 0 12px; font-weight: 600; }
    .hint { font-size: 0.85rem; color: #64748b; }
    .field { display: grid; gap: 4px; margin-bottom: 12px; font-size: 0.82rem; }
    .field span { color: #475569; font-weight: 600; }
    small { color: #94a3b8; }
    input, textarea, select {
      font: inherit; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 6px; width: 100%; box-sizing: border-box;
    }
    input[type='color'] { padding: 2px; height: 34px; }
    .actions { display: flex; gap: 8px; margin-top: 8px; }
    .actions button { flex: 1; padding: 8px; border: 1px solid #cbd5e1; background: #fff; border-radius: 6px; cursor: pointer; font: inherit; }
    .actions .danger { color: #b91c1c; border-color: #fecaca; }
    .actions .danger:hover { background: #fef2f2; }
  `,
})
export class PropertiesComponent {
  readonly store = inject(BuilderStore);
  readonly node = this.store.selected;
  readonly def = computed(() => {
    const n = this.node();
    return n ? getDef(n.type) : undefined;
  });

  text(f: FieldDef): string {
    const v = this.node()?.props[f.key];
    return v == null ? '' : String(v);
  }

  setText(f: FieldDef, event: Event): void {
    const n = this.node();
    if (n) {
      this.store.updateProp(n.id, f.key, (event.target as HTMLInputElement).value);
    }
  }

  setNumber(f: FieldDef, event: Event): void {
    const n = this.node();
    const raw = (event.target as HTMLInputElement).value;
    if (!n || raw === '' || Number.isNaN(Number(raw))) {
      return;
    }
    const v = Math.min(Math.max(Number(raw), f.min ?? -Infinity), f.max ?? Infinity);
    this.store.updateProp(n.id, f.key, v);
  }
}
