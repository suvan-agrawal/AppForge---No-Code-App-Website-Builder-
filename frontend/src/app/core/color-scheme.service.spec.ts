import { TestBed } from '@angular/core/testing';

import { ColorSchemeService } from './color-scheme.service';

describe('ColorSchemeService', () => {
  beforeEach(() => {
    localStorage.removeItem('appforge.scheme');
    TestBed.resetTestingModule();
  });

  it('applies a saved scheme to <html>', () => {
    localStorage.setItem('appforge.scheme', 'light');
    TestBed.inject(ColorSchemeService);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('toggles and persists the choice', () => {
    localStorage.setItem('appforge.scheme', 'dark');
    const s = TestBed.inject(ColorSchemeService);
    s.toggle();
    expect(s.scheme()).toBe('light');
    expect(localStorage.getItem('appforge.scheme')).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    s.toggle();
    expect(s.scheme()).toBe('dark');
  });
});
