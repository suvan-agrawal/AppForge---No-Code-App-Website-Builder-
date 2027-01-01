import { Component, HostListener, OnDestroy, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { DialogService } from '../core/dialog.service';
import { ToastService } from '../core/toast.service';
import { Project } from '../core/models';
import { BuilderStore, DeviceWidth } from './builder.store';
import { IconComponent } from '../ui/icon.component';
import { TourComponent } from '../core/tour.component';
import { TourService } from '../core/tour.service';
import { DataManagerComponent } from './data-manager.component';
import { DataStore } from './data.store';
import { Debounce } from './debounce';
import { NodeComponent } from './node.component';
import { PaletteComponent } from './palette.component';
import { PropertiesComponent } from './properties.component';
import { ROOT_ID } from './tree-utils';
import { AnalyzerPanelComponent } from './analyzer-panel.component';
import { ThemePanelComponent } from './theme-panel.component';
import { ThemeToggleComponent } from '../core/theme-toggle.component';
import { readTheme, themeStyle } from './theme';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

const AUTOSAVE_DELAY_MS = 2500;

@Component({
  selector: 'app-builder',
  standalone: true,
  imports: [RouterLink, IconComponent, TourComponent, NodeComponent, PaletteComponent, PropertiesComponent, DataManagerComponent, AnalyzerPanelComponent, ThemePanelComponent, ThemeToggleComponent],
  providers: [BuilderStore, DataStore], // one store per open builder, destroyed with it
  templateUrl: './builder.component.html',
  styleUrl: './builder.component.scss',
})
export class BuilderComponent implements OnInit, OnDestroy {
  readonly store = inject(BuilderStore);
  readonly data = inject(DataStore);
  readonly showData = signal(false);
  readonly showCheck = signal(false);
  readonly showTheme = signal(false);
  readonly themeStyle = computed(() => themeStyle(readTheme(this.store.root().props)));
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(DialogService);
  private readonly toast = inject(ToastService);
  readonly tour = inject(TourService);
  private tourOffered = false;

  startTour(): void {
    this.store.preview.set(false);
    this.tour.start();
  }

  readonly project = signal<Project | null>(null);
  readonly pages = this.store.pages;
  readonly pageId = signal<number | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly publishing = signal(false);

  siteUrl(): string {
    return `${location.origin}/site/${this.project()?.slug ?? ''}`;
  }

  /** Publishing makes the SAVED pages public, so save pending edits first. */
  togglePublish(): void {
    const p = this.project();
    if (!p || this.publishing()) {
      return;
    }
    const publish = !p.published;
    if (!publish) {
      this.runPublish(p.id, false);
      return;
    }
    void this.dialog
      .confirm({
        title: 'Publish this site?',
        message: 'Anyone with the link will be able to view it and submit your forms.',
        confirmLabel: 'Publish',
      })
      .then((ok) => ok && this.runPublish(p.id, true));
  }

  private runPublish(projectId: number, publish: boolean): void {
    this.publishing.set(true);
    const go = () =>
      this.api.setPublished(projectId, publish).subscribe({
        next: (updated) => {
          this.project.set(updated);
          this.publishing.set(false);
          this.store.notice.set(null);
          this.toast.success(publish ? 'Site published 🎉' : 'Site unpublished');
        },
        error: (e) => {
          this.publishing.set(false);
          this.error.set(errorMessage(e));
        },
      });
    if (publish && this.store.dirty()) {
      this.save();
      setTimeout(go, 800);
    } else {
      go();
    }
  }
  readonly saveState = signal<SaveState>('idle');
  readonly rootId = ROOT_ID;
  readonly devices: DeviceWidth[] = ['desktop', 'tablet', 'mobile'];

  private projectId = 0;

  get projectIdValue(): number {
    return this.projectId;
  }
  private readonly autosave = new Debounce(AUTOSAVE_DELAY_MS, () => this.save());

  ngOnInit(): void {
    this.projectId = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(this.projectId) || this.projectId <= 0) {
      void this.router.navigate(['/projects']);
      return;
    }
    this.data.init(this.projectId);
    this.store.projectId.set(this.projectId);
    forkJoin({ project: this.api.getProject(this.projectId), pages: this.api.listPages(this.projectId) }).subscribe({
      next: ({ project, pages }) => {
        this.project.set(project);
        this.pages.set(pages);
        const first = pages.find((p) => p.path === 'home') ?? pages[0];
        if (first) {
          this.openPage(first.id);
        } else {
          this.loading.set(false);
          this.error.set('This project has no pages yet.');
        }
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(errorMessage(e));
      },
    });
  }

  ngOnDestroy(): void {
    this.autosave.cancel();
    window.removeEventListener('beforeunload', this.warnOnUnload);
  }

  get currentPage() {
    return this.pages().find((p) => p.id === this.pageId());
  }

  renamePage(): void {
    const page = this.currentPage;
    if (!page) {
      return;
    }
    void this.dialog.prompt({ title: 'Rename page', value: page.name, confirmLabel: 'Rename' }).then((name) => {
      if (!name || name === page.name) {
        return;
      }
      this.api.renamePage(this.projectId, page.id, name).subscribe({
        next: (updated) => {
          this.pages.update((list) => list.map((p) => (p.id === page.id ? { ...p, name: updated.name } : p)));
          this.error.set(null);
          this.toast.success('Page renamed');
        },
        error: (e) => this.error.set(errorMessage(e)),
      });
    });
  }

  deletePage(): void {
    const page = this.currentPage;
    if (!page || page.path === 'home') {
      return;
    }
    void this.dialog
      .confirm({
        title: `Delete "${page.name}"?`,
        message: 'This page and its content will be removed. This cannot be undone.',
        confirmLabel: 'Delete page',
        danger: true,
      })
      .then((ok) => {
        if (!ok) {
          return;
        }
        this.autosave.cancel();
        this.api.deletePage(this.projectId, page.id).subscribe({
          next: () => {
            const remaining = this.pages().filter((p) => p.id !== page.id);
            this.pages.set(remaining);
            const next = remaining.find((p) => p.path === 'home') ?? remaining[0];
            if (next) {
              this.openPage(next.id);
            }
            this.toast.success('Page deleted');
          },
          error: (e) => this.error.set(errorMessage(e)),
        });
      });
  }

  openPage(id: number): void {
    this.loading.set(true);
    this.api.getPage(this.projectId, id).subscribe({
      next: (page) => {
        this.pageId.set(page.id);
        this.store.load(page.content);
        this.saveState.set('idle');
        this.error.set(null);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(errorMessage(e));
      },
    });
  }

  /** Opens a page, saving the current one first so nothing is lost. */
  private navigateTo(id: number): void {
    const current = this.pageId();
    if (current !== null && this.store.dirty()) {
      this.autosave.cancel();
      this.api.savePage(this.projectId, current, this.store.root()).subscribe({
        next: () => {
          this.store.markSaved();
          this.openPage(id);
        },
        error: (e) => this.error.set(errorMessage(e)),
      });
    } else {
      this.openPage(id);
    }
  }

  /** Resolves true when it is safe to replace the current page content. */
  private confirmDiscard(message: string, confirmLabel: string): Promise<boolean> {
    if (!this.store.dirty()) {
      return Promise.resolve(true);
    }
    return this.dialog.confirm({ title: 'Unsaved changes', message, confirmLabel, danger: true });
  }

  onPageSelect(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const id = Number(select.value);
    void this.confirmDiscard('Your unsaved edits on this page will be lost.', 'Discard & switch').then((ok) => {
      if (ok) {
        this.openPage(id);
      } else {
        select.value = String(this.pageId()); // put the dropdown back
      }
    });
  }

  addPage(): void {
    void this.dialog
      .prompt({ title: 'New page', message: 'Give it a name, e.g. About or Menu.', placeholder: 'Page name', confirmLabel: 'Add page' })
      .then((name) => name && this.createPage(name));
  }

  private createPage(name: string): void {
    const path = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50);
    if (!path) {
      this.error.set('Use letters or digits in the page name.');
      return;
    }
    this.api.createPage(this.projectId, name, path).subscribe({
      next: (page) => {
        this.pages.update((list) => [...list, { id: page.id, name: page.name, path: page.path, updatedAt: page.updatedAt }]);
        void this.confirmDiscard('Your unsaved edits will be lost if you open the new page.', 'Discard & open').then((ok) => {
          if (ok) {
            this.openPage(page.id);
          } else {
            this.toast.info('Page added. Pick it from the Pages menu when ready.');
          }
        });
      },
      error: (e) => this.error.set(errorMessage(e)),
    });
  }

  save(): void {
    this.autosave.cancel();
    const id = this.pageId();
    if (id === null || this.saveState() === 'saving') {
      return;
    }
    this.saveState.set('saving');
    const snapshot = this.store.root();
    this.api.savePage(this.projectId, id, snapshot).subscribe({
      next: () => {
        // The user may have switched pages or kept editing while the request was in flight
        if (this.pageId() !== id) {
          return;
        }
        if (this.store.root() === snapshot) {
          this.store.markSaved();
        } else {
          this.autosave.schedule();
        }
        this.saveState.set('saved');
        this.error.set(null);
      },
      error: (e) => {
        this.saveState.set('error');
        this.error.set(errorMessage(e));
      },
    });
  }

  back(): void {
    void this.confirmDiscard('Your unsaved edits will be lost if you leave.', 'Leave anyway').then((ok) => {
      if (ok) {
        void this.router.navigate(['/projects']);
      }
    });
  }

  // ----- canvas drop zone for the empty space around the nodes (target = end of the page) -----

  onCanvasDragOver(event: DragEvent): void {
    if (!this.store.dragging() || this.store.preview()) {
      return;
    }
    const count = this.store.root().children?.length ?? 0;
    if (this.store.hover({ parentId: ROOT_ID, index: count })) {
      event.preventDefault();
    }
  }

  onCanvasDrop(event: DragEvent): void {
    if (!this.store.dragging()) {
      return;
    }
    event.preventDefault();
    this.store.drop();
  }

  onCanvasDragLeave(event: DragEvent): void {
    const el = event.currentTarget as HTMLElement;
    if (!el.contains(event.relatedTarget as Node | null)) {
      this.store.dropTarget.set(null);
    }
  }

  onCanvasClick(): void {
    this.store.select(null);
  }

  // ----- keyboard shortcuts and unsaved-changes guard -----

  @HostListener('window:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (mod && key === 's') {
      event.preventDefault();
      this.save();
      return;
    }
    if (this.isTyping(event.target)) {
      return; // let inputs keep their own undo and delete behaviour
    }
    if (mod && key === 'z') {
      event.preventDefault();
      if (event.shiftKey) {
        this.store.redo();
      } else {
        this.store.undo();
      }
    } else if (mod && key === 'y') {
      event.preventDefault();
      this.store.redo();
    } else if ((key === 'delete' || key === 'backspace') && this.store.selectedId() && !this.store.preview()) {
      event.preventDefault();
      this.store.remove(this.store.selectedId()!);
    }
  }

  private readonly warnOnUnload = (e: BeforeUnloadEvent): void => {
    if (this.store.dirty()) {
      e.preventDefault();
    }
  };

  constructor() {
    window.addEventListener('beforeunload', this.warnOnUnload);
    // Store notices (e.g. "can't nest here") and action errors surface as toasts
    effect(() => {
      const n = this.store.notice();
      if (n) {
        this.toast.info(n);
      }
    });
    effect(() => {
      const e = this.error();
      if (e && !this.loading() && this.pageId() !== null) {
        this.toast.error(e);
      }
    });
    // A link to another page was clicked in Preview: save pending edits, then open that page
    effect(() => {
      const req = this.store.navRequest();
      if (!req) {
        return;
      }
      untracked(() => {
        this.store.navRequest.set(null);
        const target = this.pages().find((p) => p.path === req.path);
        if (!target) {
          this.toast.info(`This link points to a page "${req.path}" that doesn't exist.`);
        } else if (target.id !== this.pageId()) {
          this.navigateTo(target.id);
        }
      });
    });
    // First-time visitors get the guided tour once the page has loaded
    effect(() => {
      if (!this.loading() && this.pageId() !== null && !this.tourOffered) {
        this.tourOffered = true;
        setTimeout(() => this.tour.startIfFirstTime(), 600);
      }
    });
    // Autosave: every edit restarts the countdown; loading a page (dirty = false) cancels it.
    // A failed save is not retried until the next edit, so errors never loop.
    effect(() => {
      this.store.root();
      const dirty = this.store.dirty();
      if (dirty && !this.loading()) {
        this.autosave.schedule();
      } else {
        this.autosave.cancel();
      }
    });
  }

  private isTyping(target: EventTarget | null): boolean {
    const el = target as HTMLElement | null;
    return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
  }
}
