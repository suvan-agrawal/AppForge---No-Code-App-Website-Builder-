import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/errors';
import { DialogService } from '../core/dialog.service';
import { ThemeToggleComponent } from '../core/theme-toggle.component';
import { ToastService } from '../core/toast.service';
import { TourService } from '../core/tour.service';
import { Project } from '../core/models';
import { TemplateService } from '../templates/template.service';
import { TEMPLATES, Template } from '../templates/templates';

const GRADIENTS = [
  'linear-gradient(135deg,#2b2f6b,#3b3fd8)',
  'linear-gradient(135deg,#232748,#4a4fb8)',
  'linear-gradient(135deg,#1f2a44,#3a5a9a)',
  'linear-gradient(135deg,#2a2540,#5b4f9a)',
  'linear-gradient(135deg,#1c2030,#3b4468)',
];

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe, ThemeToggleComponent],
  template: `
    <header class="top">
      <span class="logo"><span class="mark">A</span> AppForge</span>
      <span class="spacer"></span>
      <span class="avatar" aria-hidden="true">{{ initial() }}</span>
      <span class="who">{{ auth.user()?.displayName }}</span>
      <app-theme-toggle />
      <button type="button" class="btn-ghost" (click)="auth.logout()">Log out</button>
    </header>

    <section class="hero">
      <h1>What will you build today?</h1>
      <p>Pick a template, drag &amp; drop, publish. Websites and apps in minutes.</p>
      <div class="cta">
        <button type="button" class="btn-primary big" (click)="startFrom(templates[0])">Start from blank</button>
        <button type="button" class="btn-ghost big" (click)="startFrom(templates[3])">Try a To-do app</button>
      </div>
      <dl class="stats">
        <div><dd>{{ templateCount }}</dd><dt>Templates</dt></div>
        <div><dd>{{ projects().length }}</dd><dt>Your projects</dt></div>
        <div><dd>{{ liveCount() }}</dd><dt>Live sites</dt></div>
      </dl>
    </section>

    <main>
      @if (!loading() && progress() < 3) {
        <section class="start" aria-label="Getting started">
          <div class="shead">
            <strong>Getting started</strong>
            <span>{{ progress() }} of 3 done</span>
          </div>
          <div class="bar"><i [style.width.%]="(progress() / 3) * 100"></i></div>
          <ul>
            <li [class.done]="projects().length > 0"><b>{{ projects().length > 0 ? '✓' : '1' }}</b> Create your first project from a template</li>
            <li [class.done]="tourDone"><b>{{ tourDone ? '✓' : '2' }}</b> Take the builder tour (opens automatically in your first project)</li>
            <li [class.done]="hasPublished()"><b>{{ hasPublished() ? '✓' : '3' }}</b> Publish a site and share the link</li>
          </ul>
        </section>
      }

      <div class="section-head">
        <h2>Start from a template</h2>
        <div class="chips" role="group" aria-label="Template category">
          @for (c of categories; track c) {
            <button type="button" class="chip" [class.on]="category() === c" (click)="category.set(c)">{{ c }}</button>
          }
        </div>
      </div>

      <div class="gallery">
        @for (t of visibleTemplates(); track t.id) {
          <button type="button" class="tcard" (click)="startFrom(t)" [attr.aria-label]="'Use template ' + t.name">
            <div class="thumb" [style.background]="t.gradient">
              @if (t.image) {
                <img [src]="t.image" [alt]="t.name + ' preview'" loading="lazy" />
                <span class="shade"></span>
                <span class="use">Use template</span>
              } @else {
                <span class="emoji">{{ t.emoji }}</span>
                <span class="mock"><i></i><i></i><i></i></span>
              }
            </div>
            <div class="meta">
              <strong>{{ t.name }}</strong>
              <small>{{ t.description }}</small>
              <span class="tag">{{ t.category }}</span>
            </div>
          </button>
        }
      </div>

      <div class="section-head">
        <h2>Your projects</h2>
        @if (projects().length > 1) {
          <div class="tools">
            <input type="search" class="field-input find" name="q" placeholder="Search projects" aria-label="Search projects" [ngModel]="query()" (ngModelChange)="query.set($event)" />
            <select class="field-input sort" name="sort" aria-label="Sort projects" [ngModel]="sort()" (ngModelChange)="sort.set($event)">
              <option value="recent">Recently edited</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        }
      </div>

      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }

      @if (loading()) {
        <div class="grid" aria-busy="true" aria-label="Loading projects">
          @for (n of [1, 2, 3]; track n) {
            <div class="pcard skeleton"><div class="pthumb"></div><div class="line a"></div><div class="line b"></div></div>
          }
        </div>
      } @else if (projects().length === 0) {
        <div class="empty">
          <p>You have no projects yet.</p>
          <button type="button" class="btn-primary" (click)="startFrom(templates[0])">Start from blank</button>
        </div>
      } @else if (shownProjects().length === 0) {
        <div class="empty"><p>No project matches "{{ query() }}".</p></div>
      } @else {
        <div class="grid">
          @for (p of shownProjects(); track p.id) {
            <article class="pcard">
              <a [routerLink]="['/projects', p.id, 'builder']" class="pthumb" [style.background]="gradientFor(p.id)">
                <span>{{ p.name.charAt(0).toUpperCase() }}</span>
                @if (p.published) {
                  <em class="live">Live</em>
                }
              </a>
              <div class="pbody">
                <a [routerLink]="['/projects', p.id, 'builder']" class="pname">{{ p.name }}</a>
                <small [title]="p.updatedAt | date: 'medium'">Edited {{ ago(p.updatedAt) }}</small>
                <div class="pactions">
                  <button type="button" (click)="rename(p)">Rename</button>
                  <button type="button" class="danger" (click)="remove(p)">Delete</button>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </main>

    @if (chosen(); as t) {
      <div class="backdrop" (click)="cancel()"></div>
      <form class="modal" (ngSubmit)="create()" role="dialog" aria-label="Create project">
        <div class="mthumb" [style.background]="t.gradient">
          @if (t.image) {
            <img [src]="t.image" [alt]="t.name + ' preview'" />
          } @else {
            <span>{{ t.emoji }}</span>
          }
        </div>
        <h3>{{ t.name }}</h3>
        <p class="muted">{{ t.description }}</p>
        <label>
          Project name
          <input name="name" class="field-input" [(ngModel)]="name" maxlength="100" required autofocus />
        </label>
        <div class="mactions">
          <button type="button" class="btn-ghost" (click)="cancel()">Cancel</button>
          <button type="submit" class="btn-primary" [disabled]="!name.trim() || busy()">
            {{ busy() ? 'Creating…' : 'Create project' }}
          </button>
        </div>
      </form>
    }
  `,
  styles: `
    :host { display: block; min-height: 100vh; }
    .top { display: flex; align-items: center; gap: 16px; padding: 16px 32px; background: var(--glass-deep); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); border-bottom: 1px solid var(--line); position: sticky; top: 0; z-index: 5; }
    .logo { font-weight: 600; font-size: 1rem; display: flex; align-items: center; gap: 8px; }
    .mark { width: 24px; height: 24px; border-radius: 8px; background: var(--brand); color: #fff; display: grid; place-items: center; font-weight: 600; font-size: .8rem; }
    .spacer { flex: 1; }
    .who { color: var(--muted); font-size: 0.875rem; }
    .hero { max-width: 1100px; margin: 0 auto; padding: 64px 32px 32px; }
    .hero h1 { margin: 0; font-size: 1.75rem; font-weight: 600; letter-spacing: -0.01em; line-height: 1.25; }
    .hero p { margin: 8px 0 24px; color: var(--muted); font-size: 1rem; }
    .cta { display: flex; gap: 8px; flex-wrap: wrap; }
    .big { padding: 8px 24px; }
    .stats { display: flex; gap: 32px; margin: 32px 0 0; padding: 0; flex-wrap: wrap; }
    .stats div { display: flex; flex-direction: column-reverse; }
    .stats dd { margin: 0; font-size: 1.25rem; font-weight: 600; }
    .stats dt { font-size: .75rem; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; }
    .avatar { width: 32px; height: 32px; border-radius: 50%; background: var(--brand-soft); border: 1px solid var(--line); color: var(--ink); display: grid; place-items: center; font-weight: 600; font-size: .875rem; }
    main { max-width: 1100px; margin: 0 auto; padding: 0 32px 64px; }
    .start { background: var(--glass); border: 1px solid var(--line); border-radius: 8px; padding: 24px; backdrop-filter: var(--blur); }
    .shead { display: flex; justify-content: space-between; margin-bottom: 8px; }
    .shead span { color: var(--muted); font-size: .875rem; }
    .bar { height: 8px; background: var(--line); border-radius: 8px; overflow: hidden; }
    .bar i { display: block; height: 100%; background: var(--brand); transition: width .3s; }
    .start ul { list-style: none; margin: 16px 0 0; padding: 0; display: grid; gap: 8px; font-size: .875rem; }
    .start li { display: flex; gap: 8px; align-items: center; }
    .start li b { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font-size: .75rem; background: var(--brand-soft); color: var(--ink); }
    .start li.done { color: var(--muted); text-decoration: line-through; }
    .start li.done b { background: rgba(74,222,128,.18); color: var(--ok); }
    .section-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin: 40px 0 16px; }
    .section-head h2 { margin: 0; font-size: 1.25rem; font-weight: 600; }
    .chips { display: flex; gap: 8px; flex-wrap: wrap; }
    .chip { font: inherit; font-size: .875rem; padding: 4px 16px; border-radius: 8px; border: 1px solid var(--line); background: transparent; color: var(--muted); cursor: pointer; transition: background .12s, color .12s; }
    .chip:hover { color: var(--ink); background: var(--glass); }
    .chip.on { background: var(--brand-soft); border-color: var(--brand); color: var(--ink); }
    .gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(232px, 1fr)); gap: 24px; }
    .tcard { font: inherit; color: var(--ink); text-align: left; padding: 8px; border: 1px solid var(--line); border-radius: 8px; background: var(--glass); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); cursor: pointer; overflow: hidden; transition: border-color .12s; }
    .tcard:hover { border-color: var(--line-strong); }
    .thumb { border-radius: 8px; height: 150px; position: relative; display: grid; place-items: center; overflow: hidden; }
    .thumb img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .shade { position: absolute; inset: 0; background: linear-gradient(180deg, transparent 60%, rgba(8,9,14,.5)); }
    .use { position: absolute; right: 8px; bottom: 8px; font-size: .75rem; font-weight: 600; color: #fff; background: var(--brand); padding: 4px 8px; border-radius: 8px; opacity: 0; transition: opacity .12s; }
    .tcard:hover .use, .tcard:focus-visible .use { opacity: 1; }
    .emoji { font-size: 2.5rem; }
    .mock { position: absolute; left: 16px; right: 16px; bottom: 8px; display: flex; gap: 8px; }
    .mock i { flex: 1; height: 8px; border-radius: 4px; background: rgba(255,255,255,.5); }
    .meta { display: grid; gap: 8px; padding: 16px 8px 8px; }
    .meta strong { font-weight: 600; }
    .meta small { color: var(--muted); line-height: 1.4; font-size: .8125rem; }
    .tag { justify-self: start; font-size: .75rem; font-weight: 500; padding: 0 8px; border-radius: 8px; background: var(--glass-strong); color: var(--muted); }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 24px; }
    .pcard { background: var(--glass); border: 1px solid var(--line); border-radius: 8px; padding: 8px; overflow: hidden; backdrop-filter: var(--blur); transition: border-color .12s; }
    .pcard:hover { border-color: var(--line-strong); }
    .pthumb { border-radius: 8px; height: 112px; display: grid; place-items: center; position: relative; text-decoration: none; color: rgba(255,255,255,.9); font-size: 2.5rem; font-weight: 600; }
    .live { position: absolute; top: 8px; right: 8px; font-style: normal; font-size: .75rem; font-weight: 600; background: var(--glass-strong); border: 1px solid var(--line); color: var(--ok); padding: 0 8px; border-radius: 8px; }
    .pbody { display: grid; gap: 8px; padding: 16px 8px 8px; }
    .pname { font-weight: 600; color: var(--ink); text-decoration: none; }
    .pbody small { color: var(--muted); }
    .pactions { display: flex; gap: 8px; margin-top: 8px; }
    .pactions button { font: inherit; font-size: .8125rem; color: var(--ink); padding: 4px 16px; border-radius: 8px; border: 1px solid var(--line); background: transparent; cursor: pointer; }
    .pactions button:hover { background: var(--glass-strong); }
    .danger { color: var(--danger) !important; }
    .empty { text-align: center; padding: 40px; background: var(--glass); border: 1px dashed var(--line-strong); border-radius: 8px; color: var(--muted); }
    .empty p { margin: 0 0 16px; }
    .tools { display: flex; gap: 8px; flex-wrap: wrap; }
    .find { min-width: 200px; padding: 8px 16px; }
    .sort { padding: 8px 16px; }
    .skeleton { pointer-events: none; }
    .skeleton .pthumb, .skeleton .line { background: var(--glass-strong); }
    .skeleton .line { height: 12px; border-radius: 4px; margin: 16px 8px 8px; width: 60%; }
    .skeleton .line.b { width: 35%; margin-top: 0; }
    @media (max-width: 640px) { .find { flex: 1; min-width: 0; } .top { padding: 8px 16px; } .who { display: none; } .stats { gap: 24px; } }
    @media (max-width: 640px) { .top, main, .hero { padding-left: 16px; padding-right: 16px; } .hero { padding-top: 32px; } }
    .error { color: var(--danger); }
    .muted { color: var(--muted); }
    .backdrop { position: fixed; inset: 0; background: var(--scrim); z-index: 20; }
    .modal { position: fixed; z-index: 21; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(432px, 92vw); background: var(--glass-deep); border: 1px solid var(--line-strong); border-radius: 16px; padding: 24px; box-shadow: var(--shadow-lg); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); display: grid; gap: 16px; }
    .mthumb { height: 150px; border-radius: 8px; display: grid; place-items: center; font-size: 2.4rem; overflow: hidden; }
    .mthumb img { width: 100%; height: 100%; object-fit: cover; }
    .modal h3 { margin: 0; font-size: 1.25rem; font-weight: 600; }
    .modal p { margin: 0; }
    .modal label { display: grid; gap: 8px; font-weight: 500; font-size: .875rem; }
    .mactions { display: flex; justify-content: flex-end; gap: 8px; }
    @media (max-width: 640px) { .top, main, .hero { padding-left: 16px; padding-right: 16px; } .hero { padding-top: 32px; } }
  `,
})
export class ProjectsComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly initial = computed(() => (this.auth.user()?.displayName ?? '?').trim().charAt(0).toUpperCase());
  readonly liveCount = computed(() => this.projects().filter((p) => p.published).length);
  private readonly api = inject(ApiService);
  private readonly templateService = inject(TemplateService);
  private readonly router = inject(Router);
  private readonly dialog = inject(DialogService);
  private readonly toast = inject(ToastService);

  readonly templates = TEMPLATES;
  readonly templateCount = TEMPLATES.filter((t) => t.id !== 'blank').length;
  readonly categories = ['All', 'Website', 'Business', 'App', 'Dashboard'];
  readonly category = signal('All');
  readonly visibleTemplates = computed(() =>
    this.templates.filter((t) => t.id !== 'blank' && (this.category() === 'All' || t.category === this.category())),
  );

  readonly projects = signal<Project[]>([]);
  readonly tourDone = inject(TourService).done;
  readonly hasPublished = computed(() => this.projects().some((p) => p.published));
  readonly progress = computed(
    () => Number(this.projects().length > 0) + Number(this.tourDone) + Number(this.hasPublished()),
  );
  readonly query = signal('');
  readonly sort = signal<'recent' | 'name'>('recent');
  readonly shownProjects = computed(() => {
    const q = this.query().trim().toLowerCase();
    const list = this.projects().filter((p) => !q || p.name.toLowerCase().includes(q));
    return [...list].sort((a, b) =>
      this.sort() === 'name' ? a.name.localeCompare(b.name) : b.updatedAt.localeCompare(a.updatedAt),
    );
  });
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly chosen = signal<Template | null>(null);
  name = '';

  ngOnInit(): void {
    this.api.listProjects().subscribe({
      next: (list) => {
        this.projects.set(list);
        this.loading.set(false);
      },
      error: (e) => {
        this.loading.set(false);
        this.error.set(errorMessage(e));
      },
    });
  }

  ago(iso: string): string {
    const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins} min ago`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `${hours} h ago`;
    const days = Math.round(hours / 24);
    return days < 30 ? `${days} d ago` : new Date(iso).toLocaleDateString();
  }

  gradientFor(id: number): string {
    return GRADIENTS[id % GRADIENTS.length];
  }

  startFrom(t: Template): void {
    this.name = t.id === 'blank' ? '' : t.name;
    this.chosen.set(t);
  }

  cancel(): void {
    if (!this.busy()) {
      this.chosen.set(null);
    }
  }

  async create(): Promise<void> {
    const t = this.chosen();
    const name = this.name.trim();
    if (!t || !name) {
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      const p = await this.templateService.createFrom(t, name);
      this.chosen.set(null);
      await this.router.navigate(['/projects', p.id, 'builder']);
    } catch (e) {
      this.chosen.set(null);
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }

  rename(p: Project): void {
    void this.dialog.prompt({ title: 'Rename project', value: p.name, confirmLabel: 'Rename' }).then((name) => {
      if (!name || name === p.name) {
        return;
      }
      this.api.renameProject(p.id, name).subscribe({
        next: (updated) => {
          this.projects.update((list) => list.map((x) => (x.id === p.id ? updated : x)));
          this.error.set(null);
          this.toast.success('Project renamed');
        },
        error: (e) => this.error.set(errorMessage(e)),
      });
    });
  }

  remove(p: Project): void {
    void this.dialog
      .confirm({
        title: `Delete "${p.name}"?`,
        message: 'The project and all its pages will be removed. This cannot be undone.',
        confirmLabel: 'Delete project',
        danger: true,
      })
      .then((ok) => {
        if (!ok) {
          return;
        }
        this.api.deleteProject(p.id).subscribe({
          next: () => {
            this.projects.update((list) => list.filter((x) => x.id !== p.id));
            this.toast.success('Project deleted');
          },
          error: (e) => this.error.set(errorMessage(e)),
        });
      });
  }
}
