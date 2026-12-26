import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { ComponentNode, PageDetail, PageSummary, Project } from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  listProjects(): Observable<Project[]> {
    return this.http.get<Project[]>('/api/projects');
  }

  getProject(id: number): Observable<Project> {
    return this.http.get<Project>(`/api/projects/${id}`);
  }

  createProject(name: string): Observable<Project> {
    return this.http.post<Project>('/api/projects', { name });
  }

  renameProject(id: number, name: string): Observable<Project> {
    return this.http.put<Project>(`/api/projects/${id}`, { name });
  }

  deleteProject(id: number): Observable<void> {
    return this.http.delete<void>(`/api/projects/${id}`);
  }

  listPages(projectId: number): Observable<PageSummary[]> {
    return this.http.get<PageSummary[]>(`/api/projects/${projectId}/pages`);
  }

  createPage(projectId: number, name: string, path: string): Observable<PageDetail> {
    return this.http.post<PageDetail>(`/api/projects/${projectId}/pages`, { name, path });
  }

  getPage(projectId: number, pageId: number): Observable<PageDetail> {
    return this.http.get<PageDetail>(`/api/projects/${projectId}/pages/${pageId}`);
  }

  savePage(projectId: number, pageId: number, content: ComponentNode): Observable<PageDetail> {
    return this.http.put<PageDetail>(`/api/projects/${projectId}/pages/${pageId}`, { content });
  }

  renamePage(projectId: number, pageId: number, name: string): Observable<PageDetail> {
    return this.http.put<PageDetail>(`/api/projects/${projectId}/pages/${pageId}`, { name });
  }

  deletePage(projectId: number, pageId: number): Observable<void> {
    return this.http.delete<void>(`/api/projects/${projectId}/pages/${pageId}`);
  }
}
