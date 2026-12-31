import { Component, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { errorMessage } from '../core/errors';
import { DialogService } from '../core/dialog.service';
import { ToastService } from '../core/toast.service';
import { Collection, CollectionField, FieldType } from '../core/models';
import { cleanRecord, formatValue, inputType } from './data-utils';
import { DataStore } from './data.store';

const TYPES: FieldType[] = ['text', 'number', 'boolean', 'date'];

@Component({
  selector: 'app-data-manager',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="backdrop" (click)="closed.emit()"></div>
    <section class="panel" role="dialog" aria-label="Data" (click)="$event.stopPropagation()">
      <header>
        <h2>Data</h2>
        <button type="button" (click)="closed.emit()" aria-label="Close">✕</button>
      </header>
      <p class="hint">
        A <strong>collection</strong> is a table of your own data (e.g. <em>tasks</em> with a title and a done flag).
        Components such as lists, forms, tables and charts connect to a collection by name.
      </p>
      @if (error()) {
        <div class="err" role="alert">{{ error() }}</div>
      }

      <div class="body">
        <nav class="list">
          @for (c of store.collections(); track c.id) {
            <button type="button" [class.active]="selected()?.id === c.id" (click)="select(c)">
              {{ c.name }} <small>{{ c.recordCount }}</small>
            </button>
          }
          <button type="button" class="new" (click)="startNew()">+ New collection</button>
        </nav>

        <div class="detail">
          @if (editing()) {
            <h3>{{ editingId() === null ? 'New collection' : 'Edit collection' }}</h3>
            <label>Name
              <input name="cname" [(ngModel)]="draftName" maxlength="30" placeholder="e.g. tasks" />
            </label>
            <p class="hint">Letters, digits and underscores; must start with a letter.</p>
            @for (f of draftFields(); track $index; let i = $index) {
              <div class="frow">
                <input [name]="'f' + i" [attr.aria-label]="'Field name ' + (i + 1)" [ngModel]="f.name" (ngModelChange)="setField(i, { name: $event })" maxlength="30" placeholder="field name" />
                <select [ngModel]="f.type" (ngModelChange)="setField(i, { type: $event })" [name]="'t' + i" [attr.aria-label]="'Field type ' + (i + 1)">
                  @for (t of types; track t) {
                    <option [value]="t">{{ t }}</option>
                  }
                </select>
                <button type="button" (click)="removeField(i)" aria-label="Remove field">✕</button>
              </div>
            }
            <button type="button" (click)="addField()" [disabled]="draftFields().length >= 15">+ Field</button>
            <div class="actions">
              <button type="button" class="primary" (click)="saveCollection()">Save collection</button>
              <button type="button" (click)="editing.set(false)">Cancel</button>
            </div>
          } @else {
            @if (selected(); as c) {
            <div class="dhead">
              <h3>{{ c.name }}</h3>
              <button type="button" (click)="startEdit(c)">Edit fields</button>
              <button type="button" class="danger" (click)="removeCollection(c)">Delete</button>
            </div>
            <div class="scroll">
              <table>
                <thead>
                  <tr>
                    @for (f of c.fields; track f.name) {
                      <th>{{ f.name }} <small>{{ f.type }}</small></th>
                    }
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of rows(); track r.id) {
                    <tr>
                      @for (f of c.fields; track f.name) {
                        <td>{{ show(r.data[f.name]) }}</td>
                      }
                      <td><button type="button" (click)="removeRecord(c, r.id)" aria-label="Delete row">🗑</button></td>
                    </tr>
                  }
                  <tr class="add">
                    @for (f of c.fields; track f.name) {
                      <td>
                        @if (f.type === 'boolean') {
                          <input type="checkbox" [attr.aria-label]="'New ' + f.name" [name]="'n' + f.name" [ngModel]="newRow()[f.name] === true" (ngModelChange)="setCell(f.name, $event)" />
                        } @else {
                          <input [type]="type(f.type)" [attr.aria-label]="'New ' + f.name" [name]="'n' + f.name" [ngModel]="newRow()[f.name] ?? ''" (ngModelChange)="setCell(f.name, f.type === 'number' && $event !== '' && $event !== null ? +$event : $event)" (keydown.enter)="addRecord(c)" />
                        }
                      </td>
                    }
                    <td><button type="button" class="primary" (click)="addRecord(c)" [disabled]="c.fields.length === 0">Add</button></td>
                  </tr>
                </tbody>
              </table>
            </div>
            @if (c.fields.length === 0) {
              <p class="hint">This collection has no fields yet. Use “Edit fields” to add some.</p>
            }
            } @else {
              <p class="hint">Select a collection on the left, or create a new one.</p>
            }
          }
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      :host { position: fixed; inset: 0; z-index: 50; display: flex; align-items: center; justify-content: center; }
      .backdrop { position: absolute; inset: 0; background: rgba(4, 5, 14, 0.55); backdrop-filter: blur(8px); }
      .panel { position: relative; color: var(--ink); background: linear-gradient(145deg, rgba(255,255,255,.18), rgba(255,255,255,.06)), rgba(16,17,40,.72); border: 1px solid var(--line-strong); border-radius: 32px; width: min(904px, 94vw); height: min(624px, 88vh); display: flex; flex-direction: column; padding: 24px; box-shadow: var(--highlight), var(--shadow-lg); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); }
      button, input, select { font: inherit; color: var(--ink); border: 1px solid var(--line); border-radius: 8px; padding: 8px 16px; background: var(--glass); cursor: pointer; }
      input, select { cursor: text; background: rgba(0,0,0,.25); }
      button:hover:not(:disabled) { border-color: var(--brand); }
      input:focus, select:focus { outline: none; box-shadow: 0 0 0 3px var(--brand-soft); border-color: var(--brand); }
      header button { width: 32px; height: 32px; padding: 0; border-radius: 50%; }
      th { background: rgba(255,255,255,.08); }
      header { display: flex; justify-content: space-between; align-items: center; }
      h2, h3 { margin: 0; }
      .hint { color: var(--muted); font-size: 0.85rem; margin: 8px 0; }
      .err { background: rgba(255,107,122,.15); color: #ffc2c8; padding: 8px 16px; border-radius: 8px; margin-bottom: 8px; }
      .body { display: flex; gap: 1rem; flex: 1; min-height: 0; }
      .list { display: flex; flex-direction: column; gap: 0.3rem; width: 190px; overflow-y: auto; }
      .list button { text-align: left; display: flex; justify-content: space-between; }
      .list button.active { background: var(--brand-soft, #e9e4ff); border-color: var(--brand, #6d4aff); font-weight: 600; }
      .list .new { color: var(--brand, #6d4aff); border-style: dashed; }
      .detail { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.5rem; overflow-y: auto; }
      .dhead { display: flex; gap: 0.5rem; align-items: center; }
      .dhead h3 { flex: 1; }
      .scroll { overflow: auto; }
      table { border-collapse: collapse; width: 100%; }
      th, td { border-bottom: 1px solid var(--line); padding: 8px; text-align: left; font-size: 0.9rem; }
      th small { color: var(--muted); font-weight: normal; }
      td input[type='text'], td input[type='number'], td input[type='date'] { width: 100%; box-sizing: border-box; }
      label { display: flex; flex-direction: column; gap: 0.2rem; font-size: 0.85rem; }
      .frow { display: flex; gap: 0.4rem; }
      .frow input { flex: 1; }
      .actions { display: flex; gap: 0.5rem; margin-top: 0.5rem; }
      .danger { color: var(--danger); }
      .primary { background: var(--gradient); color: #fff; border-color: transparent; }
    `,
  ],
})
export class DataManagerComponent {
  readonly store = inject(DataStore);
  private readonly dialog = inject(DialogService);
  private readonly toast = inject(ToastService);
  readonly closed = output<void>();
  readonly types = TYPES;

  readonly error = signal<string | null>(null);
  readonly selectedId = signal<number | null>(null);
  readonly selected = computed(() => this.store.collections().find((c) => c.id === this.selectedId()) ?? null);
  readonly rows = computed(() => this.store.recordsOf(this.selectedId() ?? undefined));

  readonly editing = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly draftFields = signal<CollectionField[]>([]);
  draftName = '';

  readonly newRow = signal<Record<string, unknown>>({});

  show = formatValue;
  type = inputType;

  select(c: Collection): void {
    this.editing.set(false);
    this.error.set(null);
    this.selectedId.set(c.id);
    this.newRow.set({});
    this.store.ensureRecords(c.id);
  }

  startNew(): void {
    this.error.set(null);
    this.editingId.set(null);
    this.draftName = '';
    this.draftFields.set([{ name: '', type: 'text' }]);
    this.editing.set(true);
  }

  startEdit(c: Collection): void {
    this.error.set(null);
    this.editingId.set(c.id);
    this.draftName = c.name;
    this.draftFields.set(c.fields.map((f) => ({ ...f })));
    this.editing.set(true);
  }

  addField(): void {
    this.draftFields.update((l) => [...l, { name: '', type: 'text' }]);
  }

  removeField(i: number): void {
    this.draftFields.update((l) => l.filter((_, j) => j !== i));
  }

  setField(i: number, patch: Partial<CollectionField>): void {
    this.draftFields.update((l) => l.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  }

  saveCollection(): void {
    const name = this.draftName.trim();
    const fields = this.draftFields()
      .map((f) => ({ ...f, name: f.name.trim() }))
      .filter((f) => f.name);
    const id = this.editingId();
    const call = id === null ? this.store.createCollection(name, fields) : this.store.updateCollection(id, name, fields);
    call.subscribe({
      next: (c) => {
        this.error.set(null);
        this.editing.set(false);
        this.select(c);
      },
      error: (e) => this.error.set(errorMessage(e)),
    });
  }

  removeCollection(c: Collection): void {
    void this.dialog
      .confirm({
        title: `Delete "${c.name}"?`,
        message: `This removes all ${c.recordCount} of its records. Components using it will show nothing.`,
        confirmLabel: 'Delete collection',
        danger: true,
      })
      .then((ok) => {
        if (!ok) {
          return;
        }
        this.store.deleteCollection(c.id).subscribe({
          next: () => {
            this.selectedId.set(null);
            this.error.set(null);
            this.toast.success('Collection deleted');
          },
          error: (e) => this.error.set(errorMessage(e)),
        });
      });
  }

  setCell(field: string, value: unknown): void {
    this.newRow.update((r) => ({ ...r, [field]: value }));
  }

  addRecord(c: Collection): void {
    this.store.addRecord(c.id, cleanRecord(this.newRow())).subscribe({
      next: () => {
        this.newRow.set({});
        this.error.set(null);
      },
      error: (e) => this.error.set(errorMessage(e)),
    });
  }

  removeRecord(c: Collection, id: number): void {
    this.store.deleteRecord(c.id, id).subscribe({ error: (e) => this.error.set(errorMessage(e)) });
  }
}
