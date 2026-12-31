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
    .backdrop { position: absolute; inset: 0; background: rgba(4,5,14,.5); backdrop-filter: blur(6px); }
    .panel { position: absolute; right: 16px; top: 16px; bottom: 16px; width: min(384px, 94vw); box-sizing: border-box; border-radius: 24px; background: linear-gradient(145deg, rgba(255,255,255,.18), rgba(255,255,255,.06)), rgba(16,17,40,.7); border: 1px solid var(--line-strong); padding: 24px; overflow-y: auto; box-shadow: var(--highlight), var(--shadow-lg); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); color: var(--ink); animation: fade-up .2s both; }
    header { display: flex; justify-content: space-between; align-items: center; }
    h2 { margin: 0; }
    .x { border: 0; background: none; color: var(--ink); font-size: 1.1rem; cursor: pointer; }
    .score { margin: 16px 0; display: flex; align-items: baseline; gap: 8px; color: var(--danger); }
    .score strong { font-size: 3rem; }
    .score.mid { color: #fbbf24; }
    .score.good { color: var(--ok); }
    ul { list-style: none; padding: 0; display: grid; gap: 8px; }
    li { padding: 10px 12px; border-radius: 10px; font-size: .88rem; border-left: 4px solid; }
    li.click { cursor: pointer; }
    li.click:hover { filter: brightness(.97); }
    li.error { background: rgba(255,107,122,.14); border-color: #ff6b7a; }
    li.warning { background: rgba(251,191,36,.14); border-color: #fbbf24; }
    li.tip { background: rgba(56,189,248,.14); border-color: #38bdf8; }
    .ok { color: var(--ok); font-weight: 600; }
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
