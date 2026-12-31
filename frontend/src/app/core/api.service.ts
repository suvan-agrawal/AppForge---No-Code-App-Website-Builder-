import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Collection, CollectionField, ComponentNode, DataRecord, PageDetail, PageSummary, Project, PublicSite } from './models';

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

  /** Uploads a picture from the user's device; resolves to a URL like /api/assets/<id>. */
  uploadAsset(projectId: number, file: File): Observable<{ url: string }> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post<{ url: string }>(`/api/projects/${projectId}/assets`, form);
  }

  renamePage(projectId: number, pageId: number, name: string): Observable<PageDetail> {
    return this.http.put<PageDetail>(`/api/projects/${projectId}/pages/${pageId}`, { name });
  }

  deletePage(projectId: number, pageId: number): Observable<void> {
    return this.http.delete<void>(`/api/projects/${projectId}/pages/${pageId}`);
  }

  // ----- data collections -----

  listCollections(projectId: number): Observable<Collection[]> {
    return this.http.get<Collection[]>(`/api/projects/${projectId}/collections`);
  }

  createCollection(projectId: number, name: string, fields: CollectionField[]): Observable<Collection> {
    return this.http.post<Collection>(`/api/projects/${projectId}/collections`, { name, fields });
  }

  updateCollection(projectId: number, id: number, name: string, fields: CollectionField[]): Observable<Collection> {
    return this.http.put<Collection>(`/api/projects/${projectId}/collections/${id}`, { name, fields });
  }

  deleteCollection(projectId: number, id: number): Observable<void> {
    return this.http.delete<void>(`/api/projects/${projectId}/collections/${id}`);
  }

  listRecords(projectId: number, collectionId: number): Observable<DataRecord[]> {
    return this.http.get<DataRecord[]>(`/api/projects/${projectId}/collections/${collectionId}/records`);
  }

  createRecord(projectId: number, collectionId: number, data: Record<string, unknown>): Observable<DataRecord> {
    return this.http.post<DataRecord>(`/api/projects/${projectId}/collections/${collectionId}/records`, { data });
  }

  updateRecord(projectId: number, collectionId: number, id: number, data: Record<string, unknown>): Observable<DataRecord> {
    return this.http.put<DataRecord>(`/api/projects/${projectId}/collections/${collectionId}/records/${id}`, { data });
  }

  deleteRecord(projectId: number, collectionId: number, id: number): Observable<void> {
    return this.http.delete<void>(`/api/projects/${projectId}/collections/${collectionId}/records/${id}`);
  }

  setPublished(id: number, published: boolean): Observable<Project> {
    return this.http.put<Project>(`/api/projects/${id}/published`, { published });
  }

  // ----- public (no login) -----

  getPublicSite(slug: string): Observable<PublicSite> {
    return this.http.get<PublicSite>(`/api/public/sites/${encodeURIComponent(slug)}`);
  }

  listPublicRecords(slug: string, collection: string): Observable<DataRecord[]> {
    return this.http.get<DataRecord[]>(this.publicRecordsUrl(slug, collection));
  }

  createPublicRecord(slug: string, collection: string, data: Record<string, unknown>): Observable<DataRecord> {
    return this.http.post<DataRecord>(this.publicRecordsUrl(slug, collection), { data });
  }

  private publicRecordsUrl(slug: string, collection: string): string {
    return `/api/public/sites/${encodeURIComponent(slug)}/collections/${encodeURIComponent(collection)}/records`;
  }
}
