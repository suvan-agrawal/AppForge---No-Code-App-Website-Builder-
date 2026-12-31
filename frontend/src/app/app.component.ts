import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { ColorSchemeService } from './core/color-scheme.service';
import { AppOverlaysComponent } from './core/overlays.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, AppOverlaysComponent],
  template: `<router-outlet /><app-overlays />`,
})
export class AppComponent {
  // instantiated at startup so the saved colour scheme applies before first paint of any page
  private readonly scheme = inject(ColorSchemeService);
}
