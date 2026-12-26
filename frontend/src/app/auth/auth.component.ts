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
    <main class="auth">
      <h1>AppForge</h1>
      <p class="sub">{{ register ? 'Create your account' : 'Sign in to continue' }}</p>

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
  `,
  styles: `
    .auth { max-width: 360px; margin: 10vh auto; padding: 32px; background: #fff; border-radius: 12px; box-shadow: 0 2px 12px rgba(15,23,42,.1); }
    h1 { margin: 0; }
    .sub { color: #64748b; margin: 4px 0 20px; }
    label { display: grid; gap: 4px; margin-bottom: 14px; font-size: 0.9rem; font-weight: 600; color: #334155; }
    input { font: inherit; padding: 9px 10px; border: 1px solid #cbd5e1; border-radius: 6px; }
    small { font-weight: 400; color: #94a3b8; }
    button { width: 100%; padding: 10px; font: inherit; font-weight: 600; background: #2563eb; color: #fff; border: 0; border-radius: 6px; cursor: pointer; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .error { color: #b91c1c; font-size: 0.9rem; }
    .switch { text-align: center; margin: 16px 0 0; font-size: 0.9rem; }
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
