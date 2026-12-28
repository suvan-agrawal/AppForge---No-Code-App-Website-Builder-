import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/errors';

/** One component for both /login and /register; the route's data.mode decides which. */
@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="split">
      <aside class="brand">
        <div class="logo"><span class="mark">A</span> AppForge</div>
        <h2>Build websites &amp; apps.<br />No code. Just drag, drop, publish.</h2>
        <ul>
          <li>🎨 Ready-made templates</li>
          <li>🧩 Forms, lists, charts &amp; dashboards</li>
          <li>🚀 One-click publishing</li>
        </ul>
      </aside>
    <main class="auth">
      <h1>{{ register ? 'Create your account' : 'Welcome back' }}</h1>
      <p class="sub">{{ register ? 'Start building in under a minute' : 'Sign in to continue' }}</p>

      <form (ngSubmit)="submit()" #f="ngForm">
        @if (register) {
          <label>
            Display name
            <input name="displayName" [(ngModel)]="displayName" required maxlength="100" />
          </label>
        }
        <label>
          Email
          <input name="email" type="email" [(ngModel)]="email" required autocomplete="email" />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            [(ngModel)]="password"
            required
            [minlength]="register ? 8 : 1"
            [autocomplete]="register ? 'new-password' : 'current-password'"
          />
          @if (register) {
            <small>At least 8 characters</small>
          }
        </label>

        @if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
        }
        <button type="submit" [disabled]="f.invalid || busy()">{{ register ? 'Register' : 'Sign in' }}</button>
      </form>

      <p class="switch">
        @if (register) {
          Already have an account? <a routerLink="/login">Sign in</a>
        } @else {
          New here? <a routerLink="/register">Create an account</a>
        }
      </p>
    </main>
    </div>
  `,
  styles: `
    .split { min-height: 100vh; display: grid; grid-template-columns: 1fr 1fr; }
    .brand { color: #fff; padding: 56px; display: flex; flex-direction: column; justify-content: center; gap: 18px; background: radial-gradient(circle at 20% 15%, #8b6bff, transparent 55%), radial-gradient(circle at 85% 85%, #ff6b9d, transparent 55%), #4a2fd0; }
    .logo { font-weight: 800; font-size: 1.3rem; display: flex; align-items: center; gap: 10px; }
    .mark { width: 36px; height: 36px; border-radius: 10px; background: rgba(255,255,255,.2); display: grid; place-items: center; }
    .brand h2 { font-size: clamp(1.6rem, 3vw, 2.4rem); line-height: 1.2; margin: 12px 0; letter-spacing: -0.02em; }
    .brand ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; font-size: 1.05rem; opacity: .95; }
    .auth { align-self: center; justify-self: center; width: min(380px, 90%); padding: 24px 0; animation: fade-up .4s both; }
    h1 { margin: 0; font-size: 1.7rem; letter-spacing: -0.02em; }
    .sub { color: var(--muted); margin: 6px 0 24px; }
    label { display: grid; gap: 6px; margin-bottom: 16px; font-size: 0.85rem; font-weight: 600; }
    input { font: inherit; padding: 11px 13px; border: 1px solid var(--line); border-radius: 10px; background: #fff; transition: border-color .15s, box-shadow .15s; }
    input:focus { outline: none; border-color: var(--brand); box-shadow: 0 0 0 3px rgba(109,74,255,.18); }
    small { font-weight: 400; color: var(--muted); }
    button { width: 100%; padding: 12px; font: inherit; font-weight: 700; background: var(--brand); color: #fff; border: 0; border-radius: 10px; cursor: pointer; box-shadow: 0 6px 18px rgba(109,74,255,.35); transition: transform .15s, background .15s; }
    button:hover:not(:disabled) { background: var(--brand-dark); transform: translateY(-1px); }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .error { color: var(--danger); font-size: 0.9rem; }
    .switch { text-align: center; margin: 18px 0 0; font-size: 0.9rem; color: var(--muted); }
    .switch a { color: var(--brand); font-weight: 600; text-decoration: none; }
    @media (max-width: 800px) { .split { grid-template-columns: 1fr; } .brand { display: none; } .auth { margin: 10vh 0; } }
  `,
})
export class AuthComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly register = inject(ActivatedRoute).snapshot.data['mode'] === 'register';

  email = '';
  password = '';
  displayName = '';
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  submit(): void {
    this.busy.set(true);
    this.error.set(null);
    const call = this.register
      ? this.auth.register(this.email, this.password, this.displayName)
      : this.auth.login(this.email, this.password);
    call.subscribe({
      next: () => void this.router.navigate(['/projects']),
      error: (e) => {
        this.busy.set(false);
        this.error.set(errorMessage(e));
      },
    });
  }
}
