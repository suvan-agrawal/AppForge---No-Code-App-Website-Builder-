import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

import { AuthResponse, UserInfo } from './models';

interface Session {
  token: string;
  expiresAt: number;
  user: UserInfo;
}

const STORAGE_KEY = 'appforge.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly session = signal<Session | null>(this.restore());
  readonly user = computed(() => this.session()?.user ?? null);

  isLoggedIn(): boolean {
    return this.token() !== null;
  }

  token(): string | null {
    const s = this.session();
    if (!s) {
      return null;
    }
    if (Date.now() >= s.expiresAt) {
      this.clear();
      return null;
    }
    return s.token;
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', { email, password }).pipe(tap((r) => this.save(r)));
  }

  register(email: string, password: string, displayName: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>('/api/auth/register', { email, password, displayName })
      .pipe(tap((r) => this.save(r)));
  }

  logout(): void {
    this.clear();
    void this.router.navigate(['/login']);
  }

  private save(r: AuthResponse): void {
    const s: Session = { token: r.token, expiresAt: Date.now() + r.expiresInSeconds * 1000, user: r.user };
    this.session.set(s);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  }

  private clear(): void {
    this.session.set(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  private restore(): Session | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const s = JSON.parse(raw) as Session;
      return typeof s.token === 'string' && typeof s.expiresAt === 'number' && s.user ? s : null;
    } catch {
      return null;
    }
  }
}
