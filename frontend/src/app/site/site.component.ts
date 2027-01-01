import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { BuilderStore } from '../builder/builder.store';
import { DataStore } from '../builder/data.store';
import { NodeComponent } from '../builder/node.component';
import { readTheme, themeStyle } from '../builder/theme';
import { ROOT_ID } from '../builder/tree-utils';
import { ApiService } from '../core/api.service';
import { PublicSite } from '../core/models';

/** Pick which page to show: the requested path, else "home", else the first page. */
export function pickPage<T extends { path: string }>(pages: T[], path: string | null): T | undefined {
  return pages.find((p) => p.path === (path ?? 'home')) ?? (path === null ? pages[0] : undefined);
}

/**
 * The public, read-only view of a published project at /site/:slug[/:path].
 * It reuses the builder's NodeComponent in "preview" mode; the stores are provided here so
 * nothing from the owner's editor (or login) is needed.
 */
@Component({
  selector: 'app-site',
  standalone: true,
  imports: [NodeComponent],
  providers: [BuilderStore, DataStore],
  template: `
    @if (state() === 'loading') {
      <p class="msg">Loading…</p>
    } @else if (state() === 'notfound') {
      <div class="msg">
        <h1>Site not found</h1>
        <p>This site doesn't exist or hasn't been published.</p>
      </div>
    } @else if (state() === 'error') {
      <p class="msg">Something went wrong. Please try again later.</p>
    } @else {
      @if (pageMissing()) {
        <div class="msg">
          <h1>Page not found</h1>
          <p><a [href]="'/site/' + site()!.slug">Back to the home page</a></p>
        </div>
      } @else {
        <main class="page" [style]="themeStyle()">
          @for (child of store.root().children ?? []; track child.id; let i = $index; let isLast = $last) {
            <app-node [node]="child" [parentId]="rootId" [index]="i" [last]="isLast" axis="column" />
          }
        </main>
      }
    }
  `,
  styles: `
    .page { max-width: 1100px; margin: 0 auto; background: #fff; color: #14142b; min-height: 100vh; display: flex; flex-direction: column; }
    .msg { text-align: center; padding: 80px 16px; color: var(--ink); font-family: sans-serif; }
  `,
})
export class SiteComponent implements OnInit {
  readonly store = inject(BuilderStore);
  private readonly data = inject(DataStore);
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);

  readonly rootId = ROOT_ID;
  readonly themeStyle = computed(() => themeStyle(readTheme(this.store.root().props)));
  readonly site = signal<PublicSite | null>(null);
  readonly state = signal<'loading' | 'ready' | 'notfound' | 'error'>('loading');
  readonly pageMissing = signal(false);

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    const path = this.route.snapshot.paramMap.get('path');
    this.api.getPublicSite(slug).subscribe({
      next: (site) => {
        this.site.set(site);
        this.store.preview.set(true);
        this.store.siteSlug.set(site.slug);
        this.data.initPublic(site.slug, site.collections);
        const page = pickPage(site.pages, path);
        if (page) {
          this.store.load(page.content);
          document.title = `${page.name} – ${site.name}`;
        } else {
          this.pageMissing.set(true);
        }
        this.state.set('ready');
      },
      error: (e) => this.state.set(e?.status === 404 ? 'notfound' : 'error'),
    });
  }
}
