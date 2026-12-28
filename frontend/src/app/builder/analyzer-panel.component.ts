import { Component, computed, inject, input, output } from '@angular/core';

import { analyze } from '../analyzer/analyzer';
import { BuilderStore } from './builder.store';
import { DataStore } from './data.store';

@Component({
  selector: 'app-analyzer-panel',
  standalone: true,
  template: `
    <div class="backdrop" (click)="closed.emit()"></div>
    <aside class="panel" role="dialog" aria-label="Site check">
      <header>
        <h2>Site check</h2>
        <button type="button" class="x" (click)="closed.emit()" aria-label="Close">✕</button>
      </header>
      <div class="score" [class.good]="report().score >= 80" [class.mid]="report().score >= 50 && report().score < 80">
        <strong>{{ report().score }}</strong><span>/ 100</span>
      </div>
      @if (report().issues.length === 0) {
        <p class="ok">🎉 Nothing to fix on this page. Great work!</p>
      }
      <ul>
        @for (i of report().issues; track $index) {
          <li [class]="i.severity" [class.click]="!!i.nodeId" (click)="focus(i.nodeId)">
            <b>{{ label[i.severity] }}</b> {{ i.message }}
          </li>
        }
      </ul>
      <p class="hint">Checks run on the page you are editing and update live. Click a tip to select the component.</p>
    </aside>
  `,
  styles: `
    :host { position: fixed; inset: 0; z-index: 40; }
    .backdrop { position: absolute; inset: 0; background: rgba(20,20,43,.35); }
    .panel { position: absolute; right: 0; top: 0; bottom: 0; width: min(380px, 94vw); background: #fff; padding: 20px; overflow-y: auto; box-shadow: var(--shadow-lg); animation: fade-up .2s both; }
    header { display: flex; justify-content: space-between; align-items: center; }
    h2 { margin: 0; }
    .x { border: 0; background: none; font-size: 1.1rem; cursor: pointer; }
    .score { margin: 16px 0; display: flex; align-items: baseline; gap: 6px; color: #dc2626; }
    .score strong { font-size: 3rem; }
    .score.mid { color: #d97706; }
    .score.good { color: #059669; }
    ul { list-style: none; padding: 0; display: grid; gap: 8px; }
    li { padding: 10px 12px; border-radius: 10px; font-size: .88rem; border-left: 4px solid; }
    li.click { cursor: pointer; }
    li.click:hover { filter: brightness(.97); }
    li.error { background: #fef2f2; border-color: #dc2626; }
    li.warning { background: #fffbeb; border-color: #f59e0b; }
    li.tip { background: #eff6ff; border-color: #3b82f6; }
    .ok { color: #059669; font-weight: 600; }
    .hint { color: var(--muted); font-size: .78rem; }
  `,
})
export class AnalyzerPanelComponent {
  private readonly store = inject(BuilderStore);
  private readonly data = inject(DataStore);

  readonly published = input.required<boolean>();
  readonly closed = output<void>();
  readonly label = { error: 'Fix', warning: 'Improve', tip: 'Tip' };

  readonly report = computed(() => analyze(this.store.root(), this.data.collections(), this.published()));

  focus(id: string | undefined): void {
    if (id) {
      this.store.selectedId.set(id);
      this.closed.emit();
    }
  }
}
