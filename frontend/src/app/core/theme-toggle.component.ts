import { Component, inject } from '@angular/core';

import { ColorSchemeService } from './color-scheme.service';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  template: `
    <button
      type="button"
      class="toggle"
      (click)="scheme.toggle()"
      [attr.aria-label]="'Switch to ' + (scheme.scheme() === 'dark' ? 'light' : 'dark') + ' theme'"
      [title]="'Switch to ' + (scheme.scheme() === 'dark' ? 'light' : 'dark') + ' theme'"
    >
      @if (scheme.scheme() === 'dark') {
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      } @else {
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />
        </svg>
      }
    </button>
  `,
  styles: `
    .toggle { display: inline-grid; place-items: center; width: 32px; height: 32px; padding: 0; color: var(--ink); background: var(--glass); border: 1px solid var(--line); border-radius: 8px; cursor: pointer; transition: background .12s, border-color .12s; }
    .toggle:hover { background: var(--glass-strong); border-color: var(--line-strong); }
    .toggle:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
  `,
})
export class ThemeToggleComponent {
  readonly scheme = inject(ColorSchemeService);
}
