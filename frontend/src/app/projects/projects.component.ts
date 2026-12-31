import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/errors';
import { DialogService } from '../core/dialog.service';
import { ToastService } from '../core/toast.service';
import { TourService } from '../core/tour.service';
import { Project } from '../core/models';
import { TemplateService } from '../templates/template.service';
import { TEMPLATES, Template } from '../templates/templates';

const GRADIENTS = [
  'linear-gradient(135deg,#6d4aff,#ff6b9d)',
  'linear-gradient(135deg,#0ea5e9,#6d4aff)',
  'linear-gradient(135deg,#34d399,#0ea5e9)',
  'linear-gradient(135deg,#f59e0b,#ef4444)',
  'linear-gradient(135deg,#1e293b,#6d4aff)',
];

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe],
  template: `
    <header class="top">
      <span class="logo"><span class="mark">A</span> AppForge</span>
      <span class="spacer"></span>
      <span class="avatar" aria-hidden="true">{{ initial() }}</span>
      <span class="who">{{ auth.user()?.displayName }}</span>
      <button type="button" class="btn-ghost" (click)="auth.logout()">Log out</button>
    </header>

    <section class="hero">
      <div class="orb o1"></div><div class="orb o2"></div>
      <span class="pill">✨ No code. No limits.</span>
      <h1>What will you <em>build</em> today?</h1>
      <p>Pick a template, drag &amp; drop, publish. Websites and apps in minutes.</p>
      <div class="cta">
        <button type="button" class="btn-primary big" (click)="startFrom(templates[0])">+ Start from blank</button>
        <button type="button" class="ghostbig" (click)="startFrom(templates[3])">Try a To-do app →</button>
      </div>
      <div class="stats">
        <div><b>{{ templateCount }}</b><span>Templates</span></div>
        <div><b>{{ projects().length }}</b><span>Your projects</span></div>
        <div><b>{{ liveCount() }}</b><span>Live sites</span></div>
      </div>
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
                <span class="use">Use template →</span>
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
      </div>

      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }

      @if (loading()) {
        <p class="muted">Loading…</p>
      } @else if (projects().length === 0) {
        <div class="empty">
          <span>🚀</span>
          <p>No projects yet. Choose a template above to get started.</p>
        </div>
      } @else {
        <div class="grid">
          @for (p of projects(); track p.id) {
            <article class="pcard">
              <a [routerLink]="['/projects', p.id, 'builder']" class="pthumb" [style.background]="gradientFor(p.id)">
                <span>{{ p.name.charAt(0).toUpperCase() }}</span>
                @if (p.published) {
                  <em class="live">● Live</em>
                }
              </a>
              <div class="pbody">
                <a [routerLink]="['/projects', p.id, 'builder']" class="pname">{{ p.name }}</a>
                <small>Updated {{ p.updatedAt | date: 'mediumDate' }}</small>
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
    .top { display: flex; align-items: center; gap: 16px; padding: 16px 32px; background: linear-gradient(180deg, rgba(255,255,255,.1), rgba(255,255,255,.04)); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); border-bottom: 1px solid var(--line); box-shadow: var(--highlight); position: sticky; top: 0; z-index: 5; }
    .logo { font-weight: 800; font-size: 1.15rem; display: flex; align-items: center; gap: 8px; }
    .mark { width: 30px; height: 30px; border-radius: 9px; background: var(--gradient); color: #fff; display: grid; place-items: center; font-weight: 800; }
    .spacer { flex: 1; }
    .who { color: var(--muted); font-size: 0.9rem; }
    .hero { position: relative; overflow: hidden; text-align: center; padding: 72px 32px 64px; margin: 32px auto 0; max-width: 1100px; border-radius: 32px; background: linear-gradient(145deg, rgba(255,255,255,.14), rgba(255,255,255,.03)); border: 1px solid var(--line-strong); box-shadow: var(--highlight), var(--shadow-lg); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); }
    .orb { position: absolute; border-radius: 50%; filter: blur(64px); opacity: .5; pointer-events: none; }
    .o1 { width: 320px; height: 320px; background: #8b6bff; left: -96px; top: -128px; }
    .o2 { width: 320px; height: 320px; background: #ff7ab6; right: -64px; bottom: -144px; }
    .pill { position: relative; display: inline-block; padding: 8px 16px; border-radius: 999px; background: rgba(255,255,255,.1); border: 1px solid var(--line-strong); box-shadow: var(--highlight); font-size: .82rem; font-weight: 600; margin-bottom: 16px; }
    .hero h1 { position: relative; margin: 0; font-size: clamp(2rem, 4.6vw, 3.2rem); font-weight: 800; letter-spacing: -0.03em; animation: fade-up .5s both; }
    .hero h1 em { font-style: normal; background: linear-gradient(90deg, #a5b4fc, #f9a8d4); -webkit-background-clip: text; background-clip: text; color: transparent; }
    .hero p { position: relative; margin: 12px 0 26px; opacity: .88; font-size: 1.08rem; animation: fade-up .5s .1s both; }
    .cta { position: relative; display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
    .big { padding: 16px 32px; font-size: 1rem; animation: fade-up .5s .2s both; }
    .ghostbig { font: inherit; font-weight: 600; color: #fff; padding: 16px 32px; border-radius: 12px; border: 1px solid var(--line-strong); background: rgba(255,255,255,.08); box-shadow: var(--highlight); cursor: pointer; transition: background .15s; }
    .ghostbig:hover { background: rgba(255,255,255,.18); }
    .stats { position: relative; display: flex; justify-content: center; gap: 16px; margin-top: 40px; flex-wrap: wrap; }
    .stats div { min-width: 128px; padding: 16px 24px; border-radius: 16px; background: rgba(255,255,255,.08); border: 1px solid var(--line); box-shadow: var(--highlight); backdrop-filter: blur(12px); display: grid; }
    .stats b { font-size: 1.6rem; line-height: 1.1; }
    .stats span { font-size: .78rem; opacity: .8; }
    .avatar { width: 32px; height: 32px; border-radius: 50%; background: var(--gradient); color: #fff; display: grid; place-items: center; font-weight: 700; font-size: .85rem; }
    main { max-width: 1100px; margin: 0 auto; padding: 32px 20px 64px; }
    .start { background: linear-gradient(145deg, rgba(255,255,255,.12), rgba(255,255,255,.04)); border: 1px solid var(--line); border-radius: 24px; padding: 24px; box-shadow: var(--highlight), var(--shadow-md); backdrop-filter: var(--blur); animation: fade-up .4s both; }
    .shead { display: flex; justify-content: space-between; margin-bottom: 8px; }
    .shead span { color: var(--muted); font-size: .85rem; }
    .bar { height: 8px; background: rgba(255,255,255,.1); border-radius: 8px; overflow: hidden; }
    .bar i { display: block; height: 100%; background: var(--gradient); transition: width .5s; }
    .start ul { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 8px; font-size: .92rem; }
    .start li { display: flex; gap: 10px; align-items: center; }
    .start li b { width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-size: .75rem; background: var(--brand-soft); color: var(--brand-dark); }
    .start li.done { color: var(--muted); text-decoration: line-through; }
    .start li.done b { background: rgba(74,222,128,.2); color: var(--ok); }
    .section-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin: 28px 0 16px; }
    .section-head h2 { margin: 0; font-size: 1.3rem; }
    .chips { display: flex; gap: 8px; flex-wrap: wrap; }
    .chip { font: inherit; font-size: .85rem; padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--glass); color: var(--ink); box-shadow: var(--highlight); backdrop-filter: blur(12px); cursor: pointer; transition: all .15s; }
    .chip:hover { border-color: var(--line-strong); background: var(--glass-strong); }
    .chip.on { background: var(--brand-soft); border-color: var(--brand); box-shadow: 0 0 24px rgba(139,107,255,.45), var(--highlight); }
    .gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(232px, 1fr)); gap: 24px; }
    .tcard { font: inherit; color: var(--ink); text-align: left; padding: 8px; border: 1px solid var(--line); border-radius: 24px; background: linear-gradient(145deg, rgba(255,255,255,.12), rgba(255,255,255,.04)); box-shadow: var(--highlight), var(--shadow-md); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); cursor: pointer; overflow: hidden; transition: transform .2s, box-shadow .2s, border-color .2s; animation: fade-up .4s both; }
    .tcard:hover { transform: translateY(-4px); border-color: var(--line-strong); box-shadow: var(--highlight), 0 24px 64px rgba(139,107,255,.35); }
    .thumb { border-radius: 16px; }
    .thumb { height: 150px; position: relative; display: grid; place-items: center; overflow: hidden; }
    .thumb img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform .4s; }
    .tcard:hover .thumb img { transform: scale(1.08); }
    .shade { position: absolute; inset: 0; background: linear-gradient(180deg, transparent 50%, rgba(15,12,40,.45)); }
    .use { position: absolute; right: 10px; bottom: 10px; font-size: .75rem; font-weight: 700; color: #fff; background: rgba(255,255,255,.22); border: 1px solid var(--line-strong); backdrop-filter: blur(12px); padding: 8px 16px; border-radius: 999px; opacity: 0; transform: translateY(6px); transition: all .2s; }
    .tcard:hover .use { opacity: 1; transform: none; }
    .emoji { font-size: 2.8rem; filter: drop-shadow(0 4px 8px rgba(0,0,0,.25)); transition: transform .25s; }
    .tcard:hover .emoji { transform: scale(1.15) rotate(-4deg); }
    .mock { position: absolute; left: 14px; right: 14px; bottom: 10px; display: flex; gap: 6px; }
    .mock i { flex: 1; height: 8px; border-radius: 4px; background: rgba(255,255,255,.55); }
    .meta { display: grid; gap: 8px; padding: 16px 8px 8px; }
    .meta small { color: var(--muted); line-height: 1.35; }
    .tag { justify-self: start; margin-top: 6px; font-size: .7rem; font-weight: 600;     padding: 4px 8px; border-radius: 999px; background: var(--brand-soft); border: 1px solid rgba(139,107,255,.35); color: var(--ink); }
        .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 24px; }
        .pcard { background: linear-gradient(145deg, rgba(255,255,255,.12), rgba(255,255,255,.04)); border: 1px solid var(--line); border-radius: 24px; padding: 8px; overflow: hidden; box-shadow: var(--highlight), var(--shadow-md); backdrop-filter: var(--blur); transition: box-shadow .2s, transform .2s; }
        .pcard:hover { box-shadow: var(--highlight), 0 24px 64px rgba(139,107,255,.3); transform: translateY(-4px); }
        .pthumb { border-radius: 16px; height: 112px; display: grid; place-items: center; position: relative; text-decoration: none; color: rgba(255,255,255,.9); font-size: 2.6rem; font-weight: 800; }
    .live { position: absolute; top: 10px; right: 10px; font-style: normal; font-size: .72rem; font-weight: 700; background: rgba(255,255,255,.95); color: #059669; padding: 3px 9px; border-radius: 999px; }
    .pbody { display: grid; gap: 8px; padding: 16px 8px 8px; }
    .pname { font-weight: 700; color: var(--ink); text-decoration: none; }
    .pbody small { color: var(--muted); }
    .pactions { display: flex; gap: 6px; margin-top: 8px; }
    .pactions button { font: inherit; font-size: .8rem; color: var(--ink); padding: 8px 16px; border-radius: 8px; border: 1px solid var(--line); background: var(--glass); box-shadow: var(--highlight); cursor: pointer; }
    .pactions button:hover { background: var(--glass-strong); }
    .danger { color: var(--danger) !important; }
    .empty { text-align: center; padding: 40px; background: var(--glass); border: 1px dashed var(--line-strong); border-radius: 24px; backdrop-filter: var(--blur); color: var(--muted); }
    .empty span { font-size: 2.2rem; }
    .error { color: var(--danger); }
    .muted { color: var(--muted); }
    .backdrop { position: fixed; inset: 0; background: rgba(4,5,14,.55); backdrop-filter: blur(8px); z-index: 20; animation: fade-up .2s both; }
    .modal { position: fixed; z-index: 21; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(432px, 92vw); background: linear-gradient(145deg, rgba(255,255,255,.18), rgba(255,255,255,.06)), rgba(16,17,40,.6); border: 1px solid var(--line-strong); border-radius: 32px; padding: 24px; box-shadow: var(--highlight), var(--shadow-lg); backdrop-filter: var(--blur); display: grid; gap: 16px; }
    .mthumb { height: 150px; border-radius: 12px; display: grid; place-items: center; font-size: 2.4rem; overflow: hidden; }
    .mthumb img { width: 100%; height: 100%; object-fit: cover; }
    .modal h3 { margin: 4px 0 0; }
    .modal p { margin: 0; }
    .modal label { display: grid; gap: 6px; font-weight: 600; font-size: .85rem; }
    .mactions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }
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
