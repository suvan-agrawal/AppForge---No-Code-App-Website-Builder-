import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/errors';
import { Project } from '../core/models';

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe],
  template: `
    <header class="top">
      <h1>AppForge</h1>
      <span class="spacer"></span>
      <span>{{ auth.user()?.displayName }}</span>
      <button type="button" (click)="auth.logout()">Log out</button>
    </header>

    <main>
      <h2>Your projects</h2>

      <form class="new" (ngSubmit)="create()">
        <input name="name" [(ngModel)]="name" placeholder="New project name" maxlength="100" required />
        <button type="submit" [disabled]="!name.trim() || busy()">Create</button>
      </form>

      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }

      @if (loading()) {
        <p class="muted">Loading…</p>
      } @else if (projects().length === 0) {
        <p class="muted">No projects yet. Create your first one above.</p>
      } @else {
        <ul class="list">
          @for (p of projects(); track p.id) {
            <li>
              <a [routerLink]="['/projects', p.id, 'builder']">
                <strong>{{ p.name }}</strong>
                <small>Updated {{ p.updatedAt | date: 'mediumDate' }}</small>
              </a>
              <button type="button" (click)="rename(p)">Rename</button>
              <button type="button" class="danger" (click)="remove(p)">Delete</button>
            </li>
          }
        </ul>
      }
    </main>
  `,
  styles: `
    .top { display: flex; align-items: center; gap: 12px; padding: 12px 24px; background: #fff; border-bottom: 1px solid #e2e8f0; }
    .top h1 { margin: 0; font-size: 1.2rem; }
    .spacer { flex: 1; }
    main { max-width: 720px; margin: 32px auto; padding: 0 16px; }
    .new { display: flex; gap: 8px; margin-bottom: 16px; }
    .new input { flex: 1; }
    input { font: inherit; padding: 9px 10px; border: 1px solid #cbd5e1; border-radius: 6px; }
    button { font: inherit; padding: 8px 14px; border: 1px solid #cbd5e1; background: #fff; border-radius: 6px; cursor: pointer; }
    .new button { background: #2563eb; color: #fff; border-color: #2563eb; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .list { list-style: none; padding: 0; display: grid; gap: 8px; }
    .list li { display: flex; align-items: center; gap: 8px; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; }
    .list a { flex: 1; display: grid; padding: 12px 16px; color: inherit; text-decoration: none; }
    .list li:hover { border-color: #2563eb; }
    small { color: #94a3b8; }
    .danger { color: #b91c1c; border-color: #fecaca; }
    .list li button:nth-last-child(2) { margin-right: 0; }
    .list li button:last-child { margin-right: 12px; }
    .error { color: #b91c1c; }
    .muted { color: #64748b; }
  `,
})
export class ProjectsComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);

  readonly projects = signal<Project[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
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

  create(): void {
    const name = this.name.trim();
    if (!name) {
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.api.createProject(name).subscribe({
      next: (p) => {
        this.projects.update((list) => [p, ...list]);
        this.name = '';
        this.busy.set(false);
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(errorMessage(e));
      },
    });
  }

  rename(p: Project): void {
    const name = prompt('New project name', p.name)?.trim();
    if (!name || name === p.name) {
      return;
    }
    this.api.renameProject(p.id, name).subscribe({
      next: (updated) => {
        this.projects.update((list) => list.map((x) => (x.id === p.id ? updated : x)));
        this.error.set(null);
      },
      error: (e) => this.error.set(errorMessage(e)),
    });
  }

  remove(p: Project): void {
    if (!confirm(`Delete "${p.name}" and all its pages? This cannot be undone.`)) {
      return;
    }
    this.api.deleteProject(p.id).subscribe({
      next: () => this.projects.update((list) => list.filter((x) => x.id !== p.id)),
      error: (e) => this.error.set(errorMessage(e)),
    });
  }
}
