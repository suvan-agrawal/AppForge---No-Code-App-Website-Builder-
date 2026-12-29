import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ApiService } from '../core/api.service';
import { Project } from '../core/models';
import { Template, buildPageContent } from './templates';

@Injectable({ providedIn: 'root' })
export class TemplateService {
  private readonly api = inject(ApiService);

  /**
   * Creates a project, its collections (with sample records) and pages from a template.
   * If anything fails half-way the partial project is deleted so users never see a broken site.
   */
  async createFrom(template: Template, name: string): Promise<Project> {
    const project = await firstValueFrom(this.api.createProject(name));
    try {
      for (const c of template.collections) {
        const created = await firstValueFrom(this.api.createCollection(project.id, c.name, c.fields));
        for (const data of c.records ?? []) {
          await firstValueFrom(this.api.createRecord(project.id, created.id, data));
        }
      }
      const pages = await firstValueFrom(this.api.listPages(project.id));
      const home = pages[0];
      for (const [i, tp] of template.pages.entries()) {
        const content = buildPageContent(tp, template.theme);
        if (i === 0) {
          await firstValueFrom(this.api.savePage(project.id, home.id, content));
        } else {
          const page = await firstValueFrom(this.api.createPage(project.id, tp.name, tp.path));
          await firstValueFrom(this.api.savePage(project.id, page.id, content));
        }
      }
      return project;
    } catch (e) {
      await firstValueFrom(this.api.deleteProject(project.id)).catch(() => undefined);
      throw e;
    }
  }
}
