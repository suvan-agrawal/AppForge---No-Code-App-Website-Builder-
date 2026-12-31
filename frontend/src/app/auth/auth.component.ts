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
        <h2>Build a website or app <span class="hl">without writing code</span></h2>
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
              <svg class="cursor" viewBox="0 0 24 24" width="26" height="26"><path d="M4 3l16 7-7 2-2 7z" fill="#fff" stroke="#15162b" stroke-width="1.5" stroke-linejoin="round" /></svg>
            </div>
            <div class="m-right"><b></b><b></b><b class="s"></b><i></i></div>
          </div>
          <div class="float f1">🧩 Drag &amp; drop</div>
          <div class="float f2">🚀 Published</div>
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
    .split { min-height: 100vh; display: grid; grid-template-columns: 1fr 1fr; }
    .brand { position: relative; overflow: hidden; color: #fff; padding: 48px 56px; margin: 24px 0 24px 24px; border-radius: 32px; display: flex; flex-direction: column; justify-content: center; gap: 16px; background: linear-gradient(145deg, rgba(255,255,255,.12), rgba(255,255,255,.03)); border: 1px solid var(--line); box-shadow: var(--highlight), var(--shadow-lg); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); }
    .brand::before { display: none; }
    .brand > * { position: relative; }
    .logo { font-weight: 800; font-size: 1.3rem; display: flex; align-items: center; gap: 10px; }
    .mark { width: 36px; height: 36px; border-radius: 10px; background: linear-gradient(135deg,#8b6bff,#ff6b9d); display: grid; place-items: center; }
    .brand h2 { font-size: clamp(1.7rem, 2.8vw, 2.5rem); line-height: 1.12; margin: 10px 0 0; letter-spacing: -0.03em; }
    .hl { background: linear-gradient(90deg,#a78bfa,#38bdf8); -webkit-background-clip: text; background-clip: text; color: transparent; }
    .lead { margin: 0; max-width: 460px; color: #b9bbd9; line-height: 1.55; }
    .mock { position: relative; margin: 14px 0 6px; max-width: 520px; border-radius: 16px; background: #181a36; border: 1px solid rgba(255,255,255,.12); box-shadow: 0 30px 70px rgba(0,0,0,.5); }
    .bar { display: flex; align-items: center; gap: 6px; padding: 10px 14px; border-bottom: 1px solid rgba(255,255,255,.08); }
    .bar i { width: 9px; height: 9px; border-radius: 50%; background: #475075; }
    .bar i:nth-child(1) { background: #ff6b6b; } .bar i:nth-child(2) { background: #fbbf24; } .bar i:nth-child(3) { background: #34d399; }
    .bar span { margin-left: 10px; font-size: .7rem; color: #8b8fb5; }
    .body { display: grid; grid-template-columns: 54px 1fr 70px; gap: 10px; padding: 12px; }
    .m-left, .m-right { display: grid; gap: 8px; align-content: start; }
    .m-left b { height: 34px; border-radius: 8px; background: rgba(139,107,255,.25); border: 1px solid rgba(139,107,255,.4); }
    .m-right b { height: 10px; border-radius: 4px; background: rgba(255,255,255,.14); }
    .m-right b.s { width: 60%; }
    .m-right i { height: 26px; border-radius: 6px; background: #6d4aff; }
    .m-canvas { position: relative; background: #fff; border-radius: 10px; overflow: hidden; min-height: 190px; }
    .m-nav { height: 16px; background: #15162b; }
    .m-hero { height: 86px; padding: 14px; display: grid; gap: 7px; align-content: center; background: linear-gradient(120deg,#6d4aff,#0ea5e9); }
    .m-hero span { display: block; height: 8px; border-radius: 4px; background: rgba(255,255,255,.85); }
    .m-hero .l1 { width: 62%; height: 11px; } .m-hero .l2 { width: 40%; opacity: .6; } .m-hero .pill { width: 34px; height: 12px; border-radius: 99px; background: #fff; }
    .m-cards { display: grid; grid-template-columns: repeat(3,1fr); gap: 8px; padding: 10px; }
    .m-cards em { height: 48px; border-radius: 8px; background: #f1f2fb; border: 1px solid #e4e6f5; }
    .cursor { position: absolute; right: 36px; bottom: 28px; filter: drop-shadow(0 4px 6px rgba(0,0,0,.35)); animation: nudge 3.2s ease-in-out infinite; }
    .float { position: absolute; padding: 7px 12px; font-size: .78rem; font-weight: 700; border-radius: 99px; color: #15162b; background: #fff; box-shadow: 0 12px 30px rgba(0,0,0,.35); animation: bob 4s ease-in-out infinite; }
    .f1 { top: 52px; left: -18px; } .f2 { bottom: 22px; right: -14px; animation-delay: -2s; }
    @keyframes bob { 50% { transform: translateY(-8px); } }
    @keyframes nudge { 50% { transform: translate(-26px, -22px); } }
    .steps { list-style: none; counter-reset: s; display: flex; gap: 22px; margin: 8px 0 0; padding: 0; color: #b9bbd9; font-size: .9rem; flex-wrap: wrap; }
    .steps li { counter-increment: s; display: flex; align-items: center; gap: 8px; }
    .steps li::before { content: counter(s); display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; font-size: .75rem; font-weight: 700; color: #fff; background: rgba(139,107,255,.45); }
    .steps strong { color: #fff; }
    @media (prefers-reduced-motion: reduce) { .cursor, .float { animation: none; } }
    .auth { align-self: center; justify-self: center; width: min(432px, 90%); padding: 40px; margin: 24px 0; border-radius: 32px; background: linear-gradient(145deg, rgba(255,255,255,.16), rgba(255,255,255,.05)); border: 1px solid var(--line-strong); box-shadow: var(--highlight), var(--shadow-lg); backdrop-filter: var(--blur); -webkit-backdrop-filter: var(--blur); animation: fade-up .4s both; }
    h1 { margin: 0; font-size: 1.7rem; letter-spacing: -0.02em; }
    .sub { color: var(--muted); margin: 8px 0 24px; }
    label { display: grid; gap: 8px; margin-bottom: 16px; font-size: 0.85rem; font-weight: 600; }
    input { font: inherit; color: var(--ink); padding: 16px; border: 1px solid var(--line); border-radius: 12px; background: rgba(0,0,0,.25); box-shadow: inset 0 1px 3px rgba(0,0,0,.3); transition: border-color .15s, box-shadow .15s; }
    input:focus { outline: none; border-color: var(--brand); box-shadow: 0 0 0 3px rgba(139,107,255,.3); }
    small { font-weight: 400; color: var(--muted); }
    button { width: 100%; padding: 16px; font: inherit; font-weight: 700; background: var(--gradient); color: #fff; border: 1px solid rgba(255,255,255,.25); border-radius: 12px; cursor: pointer; box-shadow: var(--highlight), 0 8px 32px rgba(139,107,255,.45); transition: transform .15s, filter .15s; }
    button:hover:not(:disabled) { filter: brightness(1.12); transform: translateY(-1px); }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .error { color: var(--danger); font-size: 0.9rem; }
    .switch { text-align: center; margin: 24px 0 0; font-size: 0.9rem; color: var(--muted); }
    .switch a { color: #b9a6ff; font-weight: 600; text-decoration: none; }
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
