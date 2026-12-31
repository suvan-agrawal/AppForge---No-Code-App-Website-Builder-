import { Component, HostListener, computed, effect, inject, signal } from '@angular/core';

import { TOUR_STEPS, TourService } from './tour.service';

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

@Component({
  selector: 'app-tour',
  standalone: true,
  template: `
    @if (tour.step(); as s) {
      <div class="shield"></div>
      @if (box(); as b) {
        <div class="spot" [style.top.px]="b.top - 6" [style.left.px]="b.left - 6" [style.width.px]="b.width + 12" [style.height.px]="b.height + 12"></div>
      }
      <div class="tip" role="dialog" aria-label="Guided tour" [style.top.px]="tipPos().top" [style.left.px]="tipPos().left">
        <div class="count">Step {{ (tour.index() ?? 0) + 1 }} of {{ total }}</div>
        <h4>{{ s.title }}</h4>
        <p>{{ s.text }}</p>
        <div class="dots">
          @for (d of dots; track d) {
            <i [class.on]="d === tour.index()"></i>
          }
        </div>
        <div class="row">
          <button type="button" class="skip" (click)="tour.finish()">Skip tour</button>
          <span class="sp"></span>
          @if ((tour.index() ?? 0) > 0) {
            <button type="button" class="btn-ghost" (click)="tour.back()">Back</button>
          }
          <button type="button" class="btn-primary" (click)="tour.next()">{{ last() ? 'Done' : 'Next' }}</button>
        </div>
      </div>
    }
  `,
  styles: `
    .shield { position: fixed; inset: 0; z-index: 1000; }
    .spot {
      position: fixed; z-index: 1001; border-radius: 12px; pointer-events: none;
      box-shadow: 0 0 0 9999px rgba(15, 23, 42, 0.62), 0 0 0 3px var(--brand);
      transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
      animation: pulse 1.8s ease-in-out infinite;
    }
    @keyframes pulse { 50% { outline: 6px solid rgba(109, 74, 255, 0.25); } }
    .tip {
      position: fixed; z-index: 1002; width: 304px; color: var(--ink); background: linear-gradient(145deg, rgba(255,255,255,.2), rgba(255,255,255,.06)), rgba(16,17,40,.8); border: 1px solid var(--line-strong); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); border-radius: 24px; padding: 24px;
      box-shadow: var(--highlight), var(--shadow-lg);
      transition: top 0.35s cubic-bezier(0.4, 0, 0.2, 1), left 0.35s cubic-bezier(0.4, 0, 0.2, 1);
      animation: pop 0.25s ease-out;
    }
    @keyframes pop { from { opacity: 0; transform: translateY(8px) scale(0.97); } }
    .count { font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--brand); }
    h4 { margin: 4px 0 6px; font-size: 1.05rem; }
    p { margin: 0 0 12px; font-size: 0.88rem; line-height: 1.45; color: var(--muted); }
    .dots { display: flex; gap: 5px; margin-bottom: 12px; }
    .dots i { width: 6px; height: 6px; border-radius: 50%; background: var(--line); transition: all 0.2s; }
    .dots i.on { background: var(--brand); width: 18px; border-radius: 4px; }
    .row { display: flex; align-items: center; gap: 8px; }
    .sp { flex: 1; }
    .skip { background: none; border: 0; color: var(--muted); font: inherit; font-size: 0.82rem; cursor: pointer; }
    .skip:hover { text-decoration: underline; }
  `,
})
export class TourComponent {
  readonly tour = inject(TourService);
  readonly total = TOUR_STEPS.length;
  readonly dots = TOUR_STEPS.map((_, i) => i);
  readonly last = computed(() => this.tour.index() === TOUR_STEPS.length - 1);
  readonly box = signal<Box | null>(null);
  readonly tipPos = signal({ top: 80, left: 80 });

  constructor() {
    effect(() => {
      const s = this.tour.step();
      if (s) {
        // wait a frame so the target has rendered
        requestAnimationFrame(() => this.measure(s.target));
      }
    });
  }

  @HostListener('window:resize')
  onResize(): void {
    const s = this.tour.step();
    if (s) {
      this.measure(s.target);
    }
  }

  @HostListener('window:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if (!this.tour.active()) {
      return;
    }
    if (e.key === 'Escape') {
      this.tour.finish();
    } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
      this.tour.next();
    } else if (e.key === 'ArrowLeft') {
      this.tour.back();
    }
  }

  private measure(target: string): void {
    const el = document.querySelector<HTMLElement>(`[data-tour="${target}"]`);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!el) {
      this.box.set(null);
      this.tipPos.set({ top: vh / 2 - 90, left: vw / 2 - 150 });
      return;
    }
    const r = el.getBoundingClientRect();
    this.box.set({ top: r.top, left: r.left, width: r.width, height: r.height });
    const w = 300;
    const h = 190;
    let top: number;
    let left: number;
    if (r.top + r.height + h + 20 < vh && r.height < vh * 0.5) {
      top = r.bottom + 14; // below small targets (toolbar buttons)
      left = r.left + r.width / 2 - w / 2;
    } else if (r.left > w + 30) {
      top = r.top + 20;
      left = r.left - w - 14; // left of tall right-hand panels
    } else {
      top = r.top + 20;
      left = r.right + 14; // right of tall left-hand panels
    }
    this.tipPos.set({
      top: Math.max(10, Math.min(top, vh - h - 10)),
      left: Math.max(10, Math.min(left, vw - w - 10)),
    });
  }
}
