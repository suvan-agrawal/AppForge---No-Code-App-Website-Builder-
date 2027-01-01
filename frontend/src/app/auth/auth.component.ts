import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/errors';
import { ThemeToggleComponent } from '../core/theme-toggle.component';

/** One component for both /login and /register; the route's data.mode decides which. */
@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [FormsModule, RouterLink, ThemeToggleComponent],
  template: `
    <app-theme-toggle class="tt" />
    <div class="split">
      <aside class="brand">
        <div class="logo"><span class="mark">A</span> AppForge</div>
        <h2>Build a website or app without writing code</h2>
        <p class="lead">Drag blocks onto a canvas, connect your own data, and publish a live site with one click.</p>

        <div class="mock" aria-hidden="true">
          <div class="bar"><i></i><i></i><i></i><span>appforge.app / builder</span></div>
          <div class="body">
            <div class="m-left">
              <b></b><b></b><b></b><b></b>
            </div>
            <div class="m-canvas">
              <div class="m-nav"></div>
              <div class="m-hero">
                <span class="l1"></span><span class="l2"></span><span class="pill"></span>
              </div>
              <div class="m-cards"><em></em><em></em><em></em></div>
            </div>
            <div class="m-right"><b></b><b></b><b class="s"></b><i></i></div>
          </div>
        </div>

        <ol class="steps">
          <li><strong>Pick</strong> a template</li>
          <li><strong>Customise</strong> by dragging</li>
          <li><strong>Publish</strong> and share</li>
        </ol>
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
    .tt { position: fixed; top: 16px; right: 16px; z-index: 5; }
    .split { min-height: 100vh; display: grid; grid-template-columns: 1fr 1fr; }
    .brand { padding: 48px 56px; margin: 24px 0 24px 24px; border-radius: 16px; display: flex; flex-direction: column; justify-content: center; gap: 16px; background: var(--glass); border: 1px solid var(--line); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); }
    .logo { font-weight: 600; font-size: 1.125rem; display: flex; align-items: center; gap: 8px; }
    .mark { width: 32px; height: 32px; border-radius: 8px; background: var(--brand); color: #fff; font-size: .9rem; display: grid; place-items: center; }
    .brand h2 { font-size: 1.75rem; font-weight: 600; line-height: 1.25; margin: 16px 0 0; letter-spacing: -0.01em; max-width: 480px; }
    .lead { margin: 0; max-width: 460px; color: var(--muted); line-height: 1.6; }
    .mock { margin: 16px 0 8px; max-width: 520px; border-radius: 8px;     background: var(--field-bg); border: 1px solid var(--line); }
    .bar { display: flex; align-items: center; gap: 8px; padding: 8px 16px; border-bottom: 1px solid var(--line); }
    .bar i { width: 8px; height: 8px; border-radius: 50%; background: var(--line-strong); }
    .bar span { margin-left: 8px; font-size: .75rem; color: var(--muted); }
    .body { display: grid; grid-template-columns: 56px 1fr 72px; gap: 8px; padding: 8px; }
    .m-left, .m-right { display: grid; gap: 8px; align-content: start; }
    .m-left b { height: 32px; border-radius: 8px; background: var(--brand-soft); border: 1px solid rgba(110,115,255,.35); }
    .m-right b { height: 8px; border-radius: 4px;     background: var(--line); }
    .m-right b.s { width: 60%; }
    .m-right i { height: 24px; border-radius: 8px; background: var(--brand); }
    .m-canvas { background: #fff; border-radius: 8px; overflow: hidden; min-height: 192px; }
    .m-nav { height: 16px; background: #15162b; }
    .m-hero { height: 88px; padding: 16px; display: grid; gap: 8px; align-content: center; background: #3b3fd8; }
    .m-hero span { display: block; height: 8px; border-radius: 4px; background: rgba(255,255,255,.85); }
    .m-hero .l1 { width: 62%; } .m-hero .l2 { width: 40%; opacity: .6; } .m-hero .pill { width: 32px; height: 8px; background: #fff; }
    .m-cards { display: grid; grid-template-columns: repeat(3,1fr); gap: 8px; padding: 8px; }
    .m-cards em { height: 48px; border-radius: 8px; background: #f1f2f6; border: 1px solid #e4e6ee; }
    .steps { list-style: none; counter-reset: s; display: flex; gap: 24px; margin: 8px 0 0; padding: 0; color: var(--muted); font-size: .875rem; flex-wrap: wrap; }
    .steps li { counter-increment: s; display: flex; align-items: center; gap: 8px; }
    .steps li::before { content: counter(s); display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; font-size: .75rem; font-weight: 600; color: var(--ink); background: var(--brand-soft); }
    .steps strong { color: var(--ink); font-weight: 600; }
    .auth { align-self: center; justify-self: center; width: min(432px, 90%); padding: 40px; margin: 24px 0; border-radius: 16px; background: var(--glass-deep); border: 1px solid var(--line-strong); box-shadow: var(--shadow-lg); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); }
    h1 { margin: 0; font-size: 1.75rem; font-weight: 600; letter-spacing: -0.01em; }
    .sub { color: var(--muted); margin: 8px 0 24px; }
    label { display: grid; gap: 8px; margin-bottom: 16px; font-size: 0.875rem; font-weight: 500; }
    input { font: inherit; color: var(--ink); padding: 8px 16px; min-height: 40px; border: 1px solid var(--line); border-radius: 8px;     background: var(--field-bg); transition: border-color .12s; }
    input:focus { outline: 2px solid var(--brand); outline-offset: 1px; border-color: var(--brand); }
    small { font-weight: 400; color: var(--muted); }
    button { width: 100%; padding: 8px 16px; min-height: 40px; font: inherit; font-weight: 600; background: var(--brand); color: #fff; border: 1px solid transparent; border-radius: 8px; cursor: pointer; transition: background .12s; }
    button:hover:not(:disabled) { background: var(--brand-dark); }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .error { color: var(--danger); font-size: 0.875rem; }
    .switch { text-align: center; margin: 24px 0 0; font-size: 0.875rem; color: var(--muted); }
    .switch a { color: var(--ink); font-weight: 600; text-decoration: underline; text-underline-offset: 2px; }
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
