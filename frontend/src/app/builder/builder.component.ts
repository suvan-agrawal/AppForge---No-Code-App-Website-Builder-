import { Component, HostListener, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { PageSummary, Project } from '../core/models';
import { BuilderStore, DeviceWidth } from './builder.store';
import { NodeComponent } from './node.component';
import { PaletteComponent } from './palette.component';
import { PropertiesComponent } from './properties.component';
import { ROOT_ID } from './tree-utils';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

@Component({
  selector: 'app-builder',
  standalone: true,
  imports: [RouterLink, NodeComponent, PaletteComponent, PropertiesComponent],
  providers: [BuilderStore], // one store per open builder, destroyed with it
  templateUrl: './builder.component.html',
  styleUrl: './builder.component.scss',
})
export class BuilderComponent implements OnInit, OnDestroy {
  readonly store = inject(BuilderStore);
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly project = signal<Project | null>(null);
  readonly pages = signal<PageSummary[]>([]);
  readonly pageId = signal<number | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly saveState = signal<SaveState>('idle');
  readonly rootId = ROOT_ID;
  readonly devices: DeviceWidth[] = ['desktop', 'tablet', 'mobile'];

  private projectId = 0;

  ngOnInit(): void {
    this.projectId = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(this.projectId) || this.projectId <= 0) {
      void this.router.navigate(['/projects']);
      return;
    }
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
    window.removeEventListener('beforeunload', this.warnOnUnload);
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

  onPageSelect(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const id = Number(select.value);
    if (this.store.dirty() && !confirm('You have unsaved changes. Discard them?')) {
      select.value = String(this.pageId()); // put the dropdown back
      return;
    }
    this.openPage(id);
  }

  addPage(): void {
    const name = prompt('Name of the new page (e.g. About)')?.trim();
    if (!name) {
      return;
    }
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
        if (this.store.dirty() && !confirm('You have unsaved changes. Discard them and open the new page?')) {
          this.pageId.set(this.pageId()); // stay; the new page is in the dropdown
          return;
        }
        this.openPage(page.id);
      },
      error: (e) => this.error.set(errorMessage(e)),
    });
  }

  save(): void {
    const id = this.pageId();
    if (id === null || this.saveState() === 'saving') {
      return;
    }
    this.saveState.set('saving');
    const snapshot = this.store.root();
    this.api.savePage(this.projectId, id, snapshot).subscribe({
      next: () => {
        // If the user kept editing while the request was in flight, stay dirty
        if (this.store.root() === snapshot) {
          this.store.markSaved();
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
    if (this.store.dirty() && !confirm('You have unsaved changes. Leave anyway?')) {
      return;
    }
    void this.router.navigate(['/projects']);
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
  }

  private isTyping(target: EventTarget | null): boolean {
    const el = target as HTMLElement | null;
    return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
  }
}
