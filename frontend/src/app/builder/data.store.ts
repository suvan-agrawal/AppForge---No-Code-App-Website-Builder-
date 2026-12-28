import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { ApiService } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Collection, CollectionField, DataRecord } from '../core/models';

/**
 * Collections and records of the open project. Provided per builder (like BuilderStore).
 * Records are loaded lazily the first time a component or the Data screen needs them.
 */
@Injectable()
export class DataStore {
  private readonly api = inject(ApiService);

  readonly collections = signal<Collection[]>([]);
  private readonly recordMap = signal<Record<number, DataRecord[]>>({});
  readonly error = signal<string | null>(null);

  private projectId = 0;
  private publicSlug: string | null = null;
  private readonly requested = new Set<number>();

  /** On a published site visitors may read and add records, but never edit or delete. */
  get canModify(): boolean {
    return this.publicSlug === null;
  }

  init(projectId: number): void {
    this.projectId = projectId;
    this.api.listCollections(projectId).subscribe({
      next: (list) => this.collections.set(list),
      error: (e) => this.error.set(errorMessage(e)),
    });
  }

  /** Public sites get collections in the site payload; ids are made up (the public API uses names). */
  initPublic(slug: string, collections: { name: string; fields: CollectionField[] }[]): void {
    this.publicSlug = slug;
    this.collections.set(
      collections.map((c, i) => ({
        id: i + 1,
        projectId: 0,
        name: c.name,
        fields: c.fields,
        recordCount: 0,
        updatedAt: '',
      })),
    );
  }

  byName(name: string): Collection | undefined {
    return this.collections().find((c) => c.name === name);
  }

  /** Reactive: reading this inside computed() or a template re-runs when the records change. */
  recordsOf(collectionId: number | undefined): DataRecord[] {
    return collectionId === undefined ? [] : (this.recordMap()[collectionId] ?? []);
  }

  ensureRecords(collectionId: number): void {
    if (this.requested.has(collectionId)) {
      return;
    }
    this.requested.add(collectionId);
    const rows$ = this.publicSlug
      ? this.api.listPublicRecords(this.publicSlug, this.nameOf(collectionId))
      : this.api.listRecords(this.projectId, collectionId);
    rows$.subscribe({
      next: (rows) => this.setRecords(collectionId, rows),
      error: (e) => {
        this.requested.delete(collectionId);
        this.error.set(errorMessage(e));
      },
    });
  }

  // ----- collections -----

  createCollection(name: string, fields: CollectionField[]): Observable<Collection> {
    return this.api.createCollection(this.projectId, name, fields).pipe(
      tap((c) => {
        this.collections.update((list) => [...list, c]);
        this.setRecords(c.id, []);
        this.requested.add(c.id);
      }),
    );
  }

  updateCollection(id: number, name: string, fields: CollectionField[]): Observable<Collection> {
    return this.api
      .updateCollection(this.projectId, id, name, fields)
      .pipe(tap((c) => this.collections.update((list) => list.map((x) => (x.id === id ? c : x)))));
  }

  deleteCollection(id: number): Observable<void> {
    return this.api.deleteCollection(this.projectId, id).pipe(
      tap(() => {
        this.collections.update((list) => list.filter((c) => c.id !== id));
        this.recordMap.update((m) => {
          const { [id]: _removed, ...rest } = m;
          return rest;
        });
        this.requested.delete(id);
      }),
    );
  }

  // ----- records -----

  addRecord(collectionId: number, data: Record<string, unknown>): Observable<DataRecord> {
    const created$ = this.publicSlug
      ? this.api.createPublicRecord(this.publicSlug, this.nameOf(collectionId), data)
      : this.api.createRecord(this.projectId, collectionId, data);
    return created$.pipe(tap((r) => this.setRecords(collectionId, [...this.recordsOf(collectionId), r])));
  }

  updateRecord(collectionId: number, id: number, data: Record<string, unknown>): Observable<DataRecord> {
    return this.api.updateRecord(this.projectId, collectionId, id, data).pipe(
      tap((r) =>
        this.setRecords(
          collectionId,
          this.recordsOf(collectionId).map((x) => (x.id === id ? r : x)),
        ),
      ),
    );
  }

  deleteRecord(collectionId: number, id: number): Observable<void> {
    return this.api.deleteRecord(this.projectId, collectionId, id).pipe(
      tap(() =>
        this.setRecords(
          collectionId,
          this.recordsOf(collectionId).filter((x) => x.id !== id),
        ),
      ),
    );
  }

  private nameOf(collectionId: number): string {
    return this.collections().find((c) => c.id === collectionId)?.name ?? '';
  }

  private setRecords(collectionId: number, rows: DataRecord[]): void {
    this.recordMap.update((m) => ({ ...m, [collectionId]: rows }));
    this.collections.update((list) =>
      list.map((c) => (c.id === collectionId ? { ...c, recordCount: rows.length } : c)),
    );
  }
}
