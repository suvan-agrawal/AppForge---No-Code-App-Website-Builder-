import { Component, computed, inject } from '@angular/core';

import { BuilderStore } from './builder.store';
import { FieldDef, PAGE_LINK_PREFIX, getDef } from './component-registry';
import { DataStore } from './data.store';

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
            @case ('link') {
              <select [value]="pageValue(f)" (change)="pickPage(f, $event)" aria-label="Link target">
                <option value="" [selected]="pageValue(f) === ''">Custom URL…</option>
                @for (p of store.pages(); track p.id) {
                  <option [value]="prefix + p.path" [selected]="pageValue(f) === prefix + p.path">Page: {{ p.name }}</option>
                }
              </select>
              @if (pageValue(f) === '') {
                <input type="text" [value]="text(f)" placeholder="https://…" (input)="setText(f, $event)" />
              }
            }
            @case ('links') {
              <textarea rows="4" [value]="text(f)" (input)="setText(f, $event)"></textarea>
              <select (change)="addPageLink(f, $event)" aria-label="Add a link to a page">
                <option value="">+ Add link to a page…</option>
                @for (p of store.pages(); track p.id) {
                  <option [value]="p.id">{{ p.name }}</option>
                }
              </select>
            }
            @case ('select') {
              <select [value]="text(f)" (change)="setText(f, $event)">
                @for (o of f.options ?? []; track o) {
                  <option [value]="o" [selected]="o === text(f)">{{ o }}</option>
                }
              </select>
            }
            @case ('collection') {
              <select [value]="text(f)" (change)="setText(f, $event)">
                <option value="" [selected]="text(f) === ''">— choose —</option>
                @for (c of data.collections(); track c.id) {
                  <option [value]="c.name" [selected]="c.name === text(f)">{{ c.name }}</option>
                }
              </select>
            }
            @case ('field') {
              <select [value]="text(f)" (change)="setText(f, $event)">
                <option value="" [selected]="text(f) === ''">— none —</option>
                @for (name of fieldNames(f); track name) {
                  <option [value]="name" [selected]="name === text(f)">{{ name }}</option>
                }
              </select>
            }
            @case ('number') {
              <input type="number" [value]="text(f)" [min]="f.min ?? null" [max]="f.max ?? null" (input)="setNumber(f, $event)" />
            }
            @case ('color') {
              <input type="color" [value]="text(f)" (input)="setText(f, $event)" />
            }
            @case ('optcolor') {
              <div class="optcolor">
                <input type="color" [value]="text(f) || '#ffffff'" (input)="setText(f, $event)" />
                <button type="button" [disabled]="!text(f)" (click)="clear(f)">{{ text(f) ? 'Clear' : 'Not set' }}</button>
              </div>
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
    .optcolor { display: flex; gap: 8px; align-items: center; }
    .optcolor button { padding: 6px 10px; border: 1px solid #cbd5e1; background: #fff; border-radius: 6px; cursor: pointer; font: inherit; }
    .optcolor button:disabled { opacity: 0.5; cursor: default; }
    input[type='color'] { padding: 2px; height: 34px; }
    .actions { display: flex; gap: 8px; margin-top: 8px; }
    .actions button { flex: 1; padding: 8px; border: 1px solid #cbd5e1; background: #fff; border-radius: 6px; cursor: pointer; font: inherit; }
    .actions .danger { color: #b91c1c; border-color: #fecaca; }
    .actions .danger:hover { background: #fef2f2; }
  `,
})
export class PropertiesComponent {
  readonly store = inject(BuilderStore);
  readonly data = inject(DataStore);
  readonly node = this.store.selected;
  readonly def = computed(() => {
    const n = this.node();
    return n ? getDef(n.type) : undefined;
  });

  /** Field names of the collection chosen in the prop `f.fieldOf`, filtered by type if asked. */
  fieldNames(f: FieldDef): string[] {
    const collection = this.data.byName(String(this.node()?.props[f.fieldOf ?? ''] ?? ''));
    return (collection?.fields ?? []).filter((x) => !f.fieldType || x.type === f.fieldType).map((x) => x.name);
  }

  text(f: FieldDef): string {
    const v = this.node()?.props[f.key];
    return v == null ? '' : String(v);
  }

  readonly prefix = PAGE_LINK_PREFIX;

  /** The "page:<path>" value when the field points at a page, otherwise '' (custom URL). */
  pageValue(f: FieldDef): string {
    return this.text(f).startsWith(PAGE_LINK_PREFIX) ? this.text(f) : '';
  }

  pickPage(f: FieldDef, event: Event): void {
    const n = this.node();
    if (n) {
      this.store.updateProp(n.id, f.key, (event.target as HTMLSelectElement).value);
    }
  }

  addPageLink(f: FieldDef, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const page = this.store.pages().find((p) => String(p.id) === select.value);
    select.value = '';
    const n = this.node();
    if (!page || !n) {
      return;
    }
    const current = this.text(f).replace(/\s+$/, '');
    const line = `${page.name} | ${PAGE_LINK_PREFIX}${page.path}`;
    this.store.updateProp(n.id, f.key, current ? `${current}\n${line}` : line);
  }

  setText(f: FieldDef, event: Event): void {
    const n = this.node();
    if (n) {
      this.store.updateProp(n.id, f.key, (event.target as HTMLInputElement).value);
    }
  }

  clear(f: FieldDef): void {
    const n = this.node();
    if (n) {
      this.store.updateProp(n.id, f.key, '');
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
