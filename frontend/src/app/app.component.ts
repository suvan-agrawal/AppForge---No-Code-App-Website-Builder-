import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-root',
  standalone: true,
  template: `
    <main>
      <h1>AppForge</h1>
      <p>No-code app &amp; website builder</p>
      <p>Backend status: <strong>{{ status() }}</strong></p>
    </main>
  `,
  styles: [`main { font-family: sans-serif; text-align: center; margin-top: 4rem; }`],
})
export class AppComponent {
  private http = inject(HttpClient);
  status = signal('checking...');

  constructor() {
    this.http.get<{ status: string }>('/api/health').subscribe({
      next: (r) => this.status.set(r.status),
      error: () => this.status.set('DOWN'),
    });
  }
}
