import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => {
    ctrl.verify();
    localStorage.clear();
  });

  const login = () => {
    auth.login('a@b.co', 'password1').subscribe();
    ctrl.expectOne('/api/auth/login').flush({
      token: 'tok123',
      tokenType: 'Bearer',
      expiresInSeconds: 3600,
      user: { id: 1, email: 'a@b.co', displayName: 'A' },
    });
  };

  it('sends no token when logged out', () => {
    http.get('/api/projects').subscribe();
    expect(ctrl.expectOne('/api/projects').request.headers.has('Authorization')).toBeFalse();
  });

  it('adds the bearer token to API calls after login', () => {
    login();
    expect(auth.isLoggedIn()).toBeTrue();
    http.get('/api/projects').subscribe();
    expect(ctrl.expectOne('/api/projects').request.headers.get('Authorization')).toBe('Bearer tok123');
  });

  it('does not leak the token to other hosts', () => {
    login();
    http.get('https://example.com/x').subscribe();
    expect(ctrl.expectOne('https://example.com/x').request.headers.has('Authorization')).toBeFalse();
  });

  it('logs out on a 401 from the API but not from the login endpoint', () => {
    login();
    http.get('/api/projects').subscribe({ error: () => undefined });
    ctrl.expectOne('/api/projects').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBeFalse();
  });

  it('stays logged in when a bad password gets a 401', () => {
    login();
    auth.login('a@b.co', 'wrong').subscribe({ error: () => undefined });
    ctrl.expectOne('/api/auth/login').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isLoggedIn()).toBeTrue();
  });
});
