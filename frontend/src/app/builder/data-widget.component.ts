import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { errorMessage } from '../core/errors';
import { ComponentNode, DataRecord } from '../core/models';
import { BuilderStore } from './builder.store';
import { AGGREGATES, Aggregate, aggregate, chartSeries, cleanRecord, formatValue, inputType } from './data-utils';
import { DataStore } from './data.store';

/**
 * The data-bound components (list, form, table, chart, stat) in one place.
 * They find their collection by the `collection` prop and re-render whenever the DataStore changes.
 * In the editor they only display data; in Preview they are live (add, tick, delete).
 */
@Component({
  selector: 'app-data-widget',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="widget" [class.live]="live()">
      @if (str('title') && node().type !== 'stat') {
        <h3>{{ str('title') }}</h3>
      }
      @if (!collection()) {
        <p class="empty">Choose a collection in the properties panel.</p>
      } @else {
        @switch (node().type) {
          @case ('list') {
            <ul class="list">
              @for (r of rows(); track r.id) {
                <li>
                  @if (str('checkField')) {
                    <input type="checkbox" [checked]="r.data[str('checkField')] === true" [disabled]="!live() || !canModify" (change)="toggle(r)" [attr.aria-label]="'Toggle'" />
                  }
                  <span class="text" [class.done]="str('checkField') && r.data[str('checkField')] === true">
                    <span>{{ show(r.data[str('titleField')]) }}</span>
                    @if (str('subtitleField')) {
                      <small>{{ show(r.data[str('subtitleField')]) }}</small>
                    }
                  </span>
                  @if (str('allowDelete') !== 'no' && live() && canModify) {
                    <button type="button" class="x" (click)="remove(r)" aria-label="Delete">✕</button>
                  }
                </li>
              } @empty {
                <li class="empty">Nothing here yet.</li>
              }
            </ul>
          }
          @case ('form') {
            <form (submit)="submit($event)">
              @for (f of collection()!.fields; track f.name) {
                <label>
                  <span>{{ f.name }}</span>
                  @if (f.type === 'boolean') {
                    <input type="checkbox" [attr.aria-label]="f.name" [name]="f.name" [disabled]="!live()" [ngModel]="values()[f.name] === true" (ngModelChange)="setValue(f.name, $event)" />
                  } @else {
                    <input [type]="inputType(f.type)" [attr.aria-label]="f.name" [name]="f.name" [disabled]="!live()" [ngModel]="values()[f.name] ?? ''" (ngModelChange)="setValue(f.name, f.type === 'number' && $event !== '' && $event !== null ? +$event : $event)" />
                  }
                </label>
              }
              <button type="submit" class="submit" [disabled]="!live()">{{ str('buttonLabel') || 'Add' }}</button>
              @if (formError()) {
                <p class="error" role="alert">{{ formError() }}</p>
              }
            </form>
          }
          @case ('table') {
            <div class="scroll">
              <table>
                <thead>
                  <tr>
                    @for (c of columns(); track c) {
                      <th>{{ c }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (r of rows(); track r.id) {
                    <tr>
                      @for (c of columns(); track c) {
                        <td>{{ show(r.data[c]) }}</td>
                      }
                    </tr>
                  } @empty {
                    <tr><td class="empty" [attr.colspan]="columns().length || 1">No rows yet.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          }
          @case ('chart') {
            @if (!str('labelField')) {
              <p class="empty">Choose a label field.</p>
            } @else if (points().length === 0) {
              <p class="empty">No data to chart yet.</p>
            } @else {
              <svg viewBox="0 0 320 180" class="chart" role="img" [attr.aria-label]="str('title') || 'Chart'">
                <line x1="30" y1="140" x2="310" y2="140" stroke="#cbd5e1" />
                @if (str('kind') === 'line') {
                  <polyline [attr.points]="linePoints()" fill="none" [attr.stroke]="str('color', '#2563eb')" stroke-width="2.5" />
                }
                @for (b of bars(); track b.label) {
                  @if (str('kind') === 'line') {
                    <circle [attr.cx]="b.cx" [attr.cy]="b.y" r="3.5" [attr.fill]="str('color', '#2563eb')" />
                  } @else {
                    <rect [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" [attr.fill]="str('color', '#2563eb')" rx="2" />
                  }
                  <text [attr.x]="b.cx" [attr.y]="b.y - 5" text-anchor="middle" font-size="9" fill="#475569">{{ show(b.value) }}</text>
                  <text [attr.x]="b.cx" y="155" text-anchor="middle" font-size="9" fill="#475569">{{ short(b.label) }}</text>
                }
              </svg>
            }
          }
          @case ('stat') {
            <div class="stat">
              <strong>{{ show(statValue()) }}</strong>
              <span>{{ str('label') }}</span>
            </div>
          }
        }
      }
    </section>
  `,
  styles: `
    .widget { padding: 12px 16px; background: #fff; border: 1px solid #e5e7eb; border-radius: 8px; color: #111827; }
    h3 { margin: 0 0 8px; font-size: 1.05rem; }
    .empty { color: #94a3b8; font-size: 0.9rem; margin: 4px 0; }
    .list { list-style: none; margin: 0; padding: 0; }
    .list li { display: flex; align-items: center; gap: 8px; padding: 6px 0; border-bottom: 1px solid #f1f5f9; }
    .text { flex: 1; display: grid; }
    .text small { color: #64748b; }
    .done { text-decoration: line-through; color: #94a3b8; }
    .x { border: none; background: none; cursor: pointer; color: #b91c1c; }
    form { display: grid; gap: 8px; }
    label { display: grid; gap: 2px; font-size: 0.85rem; }
    label span { color: #475569; font-weight: 600; }
    input[type='text'], input[type='number'], input[type='date'] { font: inherit; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 6px; }
    .submit { padding: 8px; border: none; border-radius: 6px; background: #2563eb; color: #fff; font: inherit; cursor: pointer; }
    .submit:disabled { opacity: 0.6; cursor: default; }
    .error { color: #b91c1c; font-size: 0.85rem; margin: 0; }
    .scroll { overflow-x: auto; }
    table { border-collapse: collapse; width: 100%; }
    th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #e5e7eb; font-size: 0.9rem; }
    th { background: #f8fafc; }
    .chart { width: 100%; height: auto; max-height: 260px; }
    input[type='checkbox'] { justify-self: start; }
    .stat { display: grid; text-align: center; }
    .stat strong { font-size: 2rem; }
    .stat span { color: #64748b; }
  `,
})
export class DataWidgetComponent {
  readonly node = input.required<ComponentNode>();
  private readonly store = inject(BuilderStore);
  private readonly data = inject(DataStore);

  readonly live = computed(() => this.store.preview());
  /** false on published sites: visitors can't change or delete existing records. */
  readonly canModify = this.data.canModify;
  readonly values = signal<Record<string, unknown>>({});
  readonly formError = signal<string | null>(null);

  readonly collection = computed(() => this.data.byName(this.str('collection')));
  readonly rows = computed<DataRecord[]>(() => {
    const c = this.collection();
    if (!c) {
      return [];
    }
    this.data.ensureRecords(c.id);
    return this.data.recordsOf(c.id);
  });

  readonly columns = computed(() => {
    const wanted = this.str('columns')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const known = (this.collection()?.fields ?? []).map((f) => f.name);
    return wanted.length ? wanted.filter((w) => known.includes(w)) : known;
  });

  readonly points = computed(() => chartSeries(this.rows(), this.str('labelField'), this.str('valueField')));

  readonly bars = computed(() => {
    const pts = this.points();
    const max = Math.max(...pts.map((p) => p.value), 0) || 1;
    const slot = 280 / pts.length;
    return pts.map((p, i) => {
      const h = Math.max((Math.max(p.value, 0) / max) * 100, 1);
      const w = Math.min(slot * 0.6, 50);
      const cx = 30 + slot * i + slot / 2;
      return { label: p.label, value: p.value, x: cx - w / 2, w, h, y: 140 - h, cx };
    });
  });

  readonly linePoints = computed(() => this.bars().map((b) => `${b.cx},${b.y}`).join(' '));

  readonly statValue = computed(() => {
    const op = this.str('aggregate', 'count') as Aggregate;
    return aggregate(this.rows(), this.str('field'), AGGREGATES.includes(op) ? op : 'count');
  });

  show = formatValue;
  inputType = inputType;

  str(key: string, fallback = ''): string {
    const v = this.node().props[key];
    return v == null || v === '' ? fallback : String(v);
  }

  short(label: string): string {
    return label.length > 8 ? label.slice(0, 7) + '…' : label;
  }

  setValue(field: string, value: unknown): void {
    this.values.update((v) => ({ ...v, [field]: value }));
  }

  submit(event: Event): void {
    event.preventDefault();
    const c = this.collection();
    if (!c || !this.live()) {
      return;
    }
    this.data.addRecord(c.id, cleanRecord(this.values())).subscribe({
      next: () => {
        this.values.set({});
        this.formError.set(null);
      },
      error: (e) => this.formError.set(errorMessage(e)),
    });
  }

  toggle(r: DataRecord): void {
    const c = this.collection();
    const field = this.str('checkField');
    if (c && field && this.live()) {
      this.data.updateRecord(c.id, r.id, { ...r.data, [field]: r.data[field] !== true }).subscribe();
    }
  }

  remove(r: DataRecord): void {
    const c = this.collection();
    if (c && this.live()) {
      this.data.deleteRecord(c.id, r.id).subscribe();
    }
  }
}
