import { DataRecord, FieldType } from '../core/models';

export type Aggregate = 'count' | 'sum' | 'avg' | 'min' | 'max';
export const AGGREGATES: Aggregate[] = ['count', 'sum', 'avg', 'min', 'max'];

export interface Point {
  label: string;
  value: number;
}

function numbers(rows: DataRecord[], field: string): number[] {
  return rows.map((r) => r.data[field]).filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
}

/** count ignores the field; the others work on its numeric values and give 0 when there are none. */
export function aggregate(rows: DataRecord[], field: string, op: Aggregate): number {
  if (op === 'count') {
    return rows.length;
  }
  const values = numbers(rows, field);
  if (values.length === 0) {
    return 0;
  }
  switch (op) {
    case 'sum':
      return values.reduce((a, b) => a + b, 0);
    case 'avg':
      return values.reduce((a, b) => a + b, 0) / values.length;
    case 'min':
      return Math.min(...values);
    case 'max':
      return Math.max(...values);
  }
}

/**
 * Turns rows into chart points: rows sharing a label are added together (or counted when there is no
 * value field). Dates sort oldest-first; other labels keep the order they first appear in.
 */
export function chartSeries(rows: DataRecord[], labelField: string, valueField: string): Point[] {
  const totals = new Map<string, number>();
  for (const r of rows) {
    const raw = r.data[labelField];
    if (raw == null || raw === '') {
      continue;
    }
    const label = String(raw);
    let add = 1;
    if (valueField) {
      const v = r.data[valueField];
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        continue;
      }
      add = v;
    }
    totals.set(label, (totals.get(label) ?? 0) + add);
  }
  const points = [...totals].map(([label, value]) => ({ label, value }));
  if (points.length > 0 && points.every((p) => /^\d{4}-\d{2}-\d{2}$/.test(p.label))) {
    points.sort((a, b) => a.label.localeCompare(b.label));
  }
  return points;
}

export function formatValue(v: unknown): string {
  if (v == null) {
    return '';
  }
  if (typeof v === 'boolean') {
    return v ? '✓' : '—';
  }
  if (typeof v === 'number') {
    return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
  }
  return String(v);
}

/** Empty inputs are dropped so the backend never sees '' for a number or date field. */
export function cleanRecord(values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(values)) {
    if (v !== '' && v != null) {
      out[k] = v;
    }
  }
  return out;
}

export function inputType(t: FieldType): string {
  return t === 'number' ? 'number' : t === 'date' ? 'date' : 'text';
}
