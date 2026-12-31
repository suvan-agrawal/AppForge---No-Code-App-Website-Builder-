import { Component, computed, inject, input, output, signal } from '@angular/core';
import { forkJoin, switchMap } from 'rxjs';

import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { BuilderStore } from './builder.store';
import { FONTS } from './component-registry';
import { THEME_PRESETS, Theme, readTheme, themeToProps } from './theme';
import { ROOT_ID } from './tree-utils';

@Component({
  selector: 'app-theme-panel',
  standalone: true,
  template: `
    <div class="backdrop" (click)="closed.emit()"></div>
    <aside class="panel" role="dialog" aria-label="Site theme">
      <header>
        <h2>Site theme</h2>
        <button type="button" class="x" (click)="closed.emit()" aria-label="Close">✕</button>
      </header>
      <p class="hint">Pick a look for the whole site. New blocks use the accent colour; the page background, text colour and font apply everywhere.</p>

      <h3>Presets</h3>
      <div class="presets">
        @for (p of presets; track p.name) {
          <button type="button" class="preset" [attr.aria-label]="'Use ' + p.name + ' theme'" (click)="setAll(p.theme)">
            <span class="swatch" [style.background]="p.theme.background">
              <i [style.background]="p.theme.primary"></i>
            </span>
            {{ p.name }}
          </button>
        }
      </div>

      <h3>Custom</h3>
      <label class="field"><span>Accent colour</span>
        <input type="color" [value]="theme().primary" (input)="set('primary', $event)" />
      </label>
      <label class="field"><span>Page background</span>
        <input type="color" [value]="theme().background" (input)="set('background', $event)" />
      </label>
      <label class="field"><span>Text colour</span>
        <input type="color" [value]="theme().text" (input)="set('text', $event)" />
      </label>
      <label class="field"><span>Font</span>
        <select [value]="theme().font" (change)="set('font', $event)">
          @for (f of fonts; track f) {
            <option [value]="f" [selected]="f === theme().font">{{ f }}</option>
          }
        </select>
      </label>

      <button type="button" class="btn-primary all" [disabled]="busy() || otherPages().length === 0" (click)="applyToAll()">
        {{ busy() ? 'Applying…' : 'Apply to all pages' }}
      </button>
      @if (message()) {
        <p class="msg" [class.err]="isError()">{{ message() }}</p>
      }
      <p class="hint">Changes are saved with this page. Use "Apply to all pages" to give your other pages the same look.</p>
    </aside>
  `,
  styles: `
    :host { position: fixed; inset: 0; z-index: 40; }
    .backdrop { position: absolute; inset: 0; background: rgba(4,5,14,.5); backdrop-filter: blur(6px); }
    .panel { position: absolute; right: 16px; top: 16px; bottom: 16px; width: min(384px, 94vw); box-sizing: border-box; border-radius: 24px; background: linear-gradient(145deg, rgba(255,255,255,.18), rgba(255,255,255,.06)), rgba(16,17,40,.7); border: 1px solid var(--line-strong); padding: 24px; overflow-y: auto; box-shadow: var(--highlight), var(--shadow-lg); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); color: var(--ink); animation: fade-up .2s both; }
    header { display: flex; justify-content: space-between; align-items: center; }
    h2 { margin: 0; }
    h3 { margin: 18px 0 8px; font-size: .72rem; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); }
    .x { border: 0; background: none; color: var(--ink); font-size: 1.1rem; cursor: pointer; }
    .hint { color: var(--muted); font-size: .8rem; }
    .presets { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
    .preset { display: grid; gap: 6px; justify-items: center; padding: 8px; background: var(--glass); color: var(--ink); border: 1px solid var(--line); border-radius: 12px; font: inherit; font-size: .8rem; cursor: pointer; transition: transform .15s, border-color .15s; }
    .preset:hover { transform: translateY(-2px); border-color: var(--brand); }
    .swatch { width: 100%; height: 36px; border-radius: 8px; border: 1px solid var(--line); display: grid; place-items: center; }
    .swatch i { width: 40%; height: 10px; border-radius: 99px; }
    .field { display: grid; gap: 4px; margin-bottom: 12px; font-size: .82rem; }
    .field span { color: var(--muted); font-weight: 600; }
    input[type='color'] { padding: 2px; height: 32px; width: 100%; box-sizing: border-box; border: 1px solid var(--line); border-radius: 8px; background: rgba(0,0,0,.25); }
    select { font: inherit; padding: 8px; color: var(--ink); border: 1px solid var(--line); background: rgba(0,0,0,.25); border-radius: 8px; }
    .all { width: 100%; margin-top: 8px; }
    .msg { color: var(--ok); font-weight: 600; font-size: .85rem; }
    .msg.err { color: var(--danger); }
  `,
})
export class ThemePanelComponent {
  private readonly store = inject(BuilderStore);
  private readonly api = inject(ApiService);

  readonly projectId = input.required<number>();
  readonly currentPageId = input<number | null>(null);
  readonly closed = output<void>();

  readonly presets = THEME_PRESETS;
  readonly fonts = FONTS;
  readonly theme = computed(() => readTheme(this.store.root().props));
  readonly otherPages = computed(() => this.store.pages().filter((p) => p.id !== this.currentPageId()));

  readonly busy = signal(false);
  readonly message = signal('');
  readonly isError = signal(false);

  setAll(theme: Theme): void {
    this.store.updateProps(ROOT_ID, themeToProps(theme));
  }

  set(key: keyof Theme, event: Event): void {
    this.setAll({ ...this.theme(), [key]: (event.target as HTMLInputElement | HTMLSelectElement).value });
  }

  applyToAll(): void {
    const props = themeToProps(this.theme());
    const pages = this.otherPages();
    this.busy.set(true);
    this.message.set('');
    forkJoin(
      pages.map((p) =>
        this.api.getPage(this.projectId(), p.id).pipe(
          switchMap((detail) =>
            this.api.savePage(this.projectId(), p.id, { ...detail.content, props: { ...detail.content.props, ...props } }),
          ),
        ),
      ),
    ).subscribe({
      next: () => {
        this.busy.set(false);
        this.isError.set(false);
        this.message.set(`Theme applied to ${pages.length} other page${pages.length === 1 ? '' : 's'}.`);
      },
      error: (e) => {
        this.busy.set(false);
        this.isError.set(true);
        this.message.set(errorMessage(e));
      },
    });
  }
}
