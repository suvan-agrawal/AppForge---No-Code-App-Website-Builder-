import { Injectable, computed, signal } from '@angular/core';

export interface TourStep {
  target: string; // value of the data-tour attribute
  title: string;
  text: string;
}

export const TOUR_STEPS: TourStep[] = [
  { target: 'palette', title: 'Pick a block', text: 'These are your building blocks. Drag one onto the page, or just click it to add.' },
  { target: 'canvas', title: 'Your canvas', text: 'This is your page. Click any block to select it, drag to reorder, and use Undo if you slip.' },
  { target: 'properties', title: 'Edit the details', text: 'With a block selected, change its text, colours and links here.' },
  { target: 'data', title: 'Add real data', text: 'Create collections (like tasks or products) and connect forms, lists and charts to them.' },
  { target: 'preview', title: 'Try it out', text: 'Preview shows the page as visitors see it, with working forms and live data.' },
  { target: 'check', title: 'Get tips', text: 'Check scans your page and suggests improvements for accessibility and SEO.' },
  { target: 'publish', title: 'Go live', text: 'Publish gives you a public link to share. Your work is saved with Save or Ctrl+S.' },
];

const KEY = 'appforge.tour.done';

/** Drives the guided tour; completion is remembered in localStorage. */
@Injectable({ providedIn: 'root' })
export class TourService {
  readonly index = signal<number | null>(null);
  readonly active = computed(() => this.index() !== null);
  readonly step = computed(() => (this.index() === null ? null : TOUR_STEPS[this.index()!]));

  get done(): boolean {
    try {
      return localStorage.getItem(KEY) === '1';
    } catch {
      return false;
    }
  }

  start(): void {
    this.index.set(0);
  }

  /** Starts only for first-time users. */
  startIfFirstTime(): void {
    if (!this.done) {
      this.start();
    }
  }

  next(): void {
    const i = this.index();
    if (i === null) {
      return;
    }
    i + 1 >= TOUR_STEPS.length ? this.finish() : this.index.set(i + 1);
  }

  back(): void {
    const i = this.index();
    if (i !== null && i > 0) {
      this.index.set(i - 1);
    }
  }

  finish(): void {
    this.index.set(null);
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* private mode: tour may show again, which is harmless */
    }
  }
}
