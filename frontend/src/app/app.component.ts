import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { AppOverlaysComponent } from './core/overlays.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, AppOverlaysComponent],
  template: `<router-outlet /><app-overlays />`,
})
export class AppComponent {}
