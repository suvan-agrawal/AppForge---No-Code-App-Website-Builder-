import { Injectable, signal } from '@angular/core';

export type Scheme = 'dark' | 'light';

const KEY = 'appforge.scheme';

/** Dark/light UI scheme for the app chrome (not the published site's own theme). */
@Injectable({ providedIn: 'root' })
export class ColorSchemeService {
  readonly scheme = signal<Scheme>(this.initial());

  constructor() {
    this.apply(this.scheme());
  }

  toggle(): void {
    const next: Scheme = this.scheme() === 'dark' ? 'light' : 'dark';
    this.scheme.set(next);
    this.apply(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // storage may be unavailable (private mode); the choice just won't persist
    }
  }

  private initial(): Scheme {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    } catch {
      // ignore
    }
    return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  private apply(s: Scheme): void {
    document.documentElement.setAttribute('data-theme', s);
  }
}
