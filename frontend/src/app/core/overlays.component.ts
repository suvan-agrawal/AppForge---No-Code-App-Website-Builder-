import { Component, inject } from '@angular/core';

import { DialogService } from './dialog.service';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-overlays',
  standalone: true,
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of toasts.toasts(); track t.id) {
        <div class="toast" [class]="'toast ' + t.kind" [attr.role]="t.kind === 'error' ? 'alert' : 'status'">
          <span class="dot"></span>
          <span class="msg">{{ t.message }}</span>
          <button type="button" aria-label="Dismiss" (click)="toasts.dismiss(t.id)">×</button>
        </div>
      }
    </div>

    @if (dialog.current(); as d) {
      <div class="backdrop" (click)="dialog.cancel()" (keydown.escape)="dialog.cancel()">
        <div class="dlg" role="dialog" aria-modal="true" [attr.aria-label]="d.title" (click)="$event.stopPropagation()">
          <h3>{{ d.title }}</h3>
          @if (d.message) {
            <p>{{ d.message }}</p>
          }
          @if (d.kind === 'prompt') {
            <input
              class="field-input"
              [value]="d.value"
              [placeholder]="d.placeholder ?? ''"
              maxlength="100"
              autofocus
              (input)="d.value = $any($event.target).value"
              (keydown.enter)="dialog.accept()"
              (keydown.escape)="dialog.cancel()"
            />
          }
          <div class="actions">
            <button type="button" class="btn-ghost" (click)="dialog.cancel()">Cancel</button>
            <button
              type="button"
              [class]="d.danger ? 'btn-primary danger' : 'btn-primary'"
              (click)="dialog.accept()"
            >
              {{ d.confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .toasts {
      position: fixed;
      right: 18px;
      bottom: 18px;
      z-index: 2000;
      display: flex;
      flex-direction: column;
      gap: 8px;
      pointer-events: none;
    }
    .toast {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 220px;
      max-width: 360px;
      padding: 16px;
      background: linear-gradient(145deg, rgba(255,255,255,.18), rgba(255,255,255,.06)), rgba(16,17,40,.8);
      border: 1px solid var(--line-strong);
      backdrop-filter: var(--blur);
      -webkit-backdrop-filter: var(--blur);
      color: #fff;
      border-radius: 16px;
      box-shadow: var(--highlight), var(--shadow-lg);
      font-size: 0.88rem;
      animation: fade-up 0.2s both;
    }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #7dd3fc;
      flex: none;
    }
    .success .dot { background: #4ade80; }
    .error .dot { background: #f87171; }
    .msg { flex: 1; }
    .toast button {
      background: none;
      border: 0;
      color: #cbd5e1;
      font-size: 1.1rem;
      cursor: pointer;
      line-height: 1;
    }
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 1900;
      display: grid;
      place-items: center;
      background: rgba(4, 5, 14, 0.55);
      backdrop-filter: blur(8px);
    }
    .dlg {
      width: min(432px, 92vw);
      padding: 24px;
      color: var(--ink);
      background: linear-gradient(145deg, rgba(255,255,255,.2), rgba(255,255,255,.06)), rgba(16,17,40,.75);
      border: 1px solid var(--line-strong);
      backdrop-filter: var(--blur);
      -webkit-backdrop-filter: var(--blur);
      border-radius: 24px;
      box-shadow: var(--highlight), var(--shadow-lg);
      animation: fade-up 0.18s both;
    }
    h3 { margin: 0 0 8px; }
    p { margin: 0 0 16px; color: var(--muted); font-size: 0.92rem; line-height: 1.5; }
    .field-input { width: 100%; box-sizing: border-box; margin-bottom: 16px; }
    .actions { display: flex; justify-content: flex-end; gap: 8px; }
    .danger { background: linear-gradient(135deg, #ff6b7a, #dc2626); }
  `,
})
export class AppOverlaysComponent {
  readonly toasts = inject(ToastService);
  readonly dialog = inject(DialogService);
}
