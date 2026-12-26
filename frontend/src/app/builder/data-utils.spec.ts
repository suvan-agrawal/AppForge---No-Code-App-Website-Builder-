import { DataRecord } from '../core/models';
import { aggregate, chartSeries, cleanRecord, formatValue } from './data-utils';

const rows = (...data: Record<string, unknown>[]): DataRecord[] =>
  data.map((d, i) => ({ id: i + 1, data: d, createdAt: '' }));

describe('data-utils', () => {
  const sample = rows({ hours: 2 }, { hours: 4 }, { hours: 'x' }, {});

  it('aggregates numeric values and ignores the rest', () => {
    expect(aggregate(sample, 'hours', 'count')).toBe(4);
    expect(aggregate(sample, 'hours', 'sum')).toBe(6);
    expect(aggregate(sample, 'hours', 'avg')).toBe(3);
    expect(aggregate(sample, 'hours', 'min')).toBe(2);
    expect(aggregate(sample, 'hours', 'max')).toBe(4);
  });

  it('gives 0 when there is nothing to aggregate', () => {
    expect(aggregate([], 'hours', 'sum')).toBe(0);
    expect(aggregate(rows({ a: 'x' }), 'hours', 'max')).toBe(0);
  });

  it('adds values per label and counts when no value field is given', () => {
    const r = rows({ cat: 'a', n: 1 }, { cat: 'b', n: 5 }, { cat: 'a', n: 2 }, { n: 9 });
    expect(chartSeries(r, 'cat', 'n')).toEqual([
      { label: 'a', value: 3 },
      { label: 'b', value: 5 },
    ]);
    expect(chartSeries(r, 'cat', '')).toEqual([
      { label: 'a', value: 2 },
      { label: 'b', value: 1 },
    ]);
  });

  it('sorts date labels oldest first', () => {
    const r = rows({ d: '2026-03-01', n: 1 }, { d: '2026-01-01', n: 2 });
    expect(chartSeries(r, 'd', 'n').map((p) => p.label)).toEqual(['2026-01-01', '2026-03-01']);
  });

  it('formats values for display', () => {
    expect(formatValue(true)).toBe('✓');
    expect(formatValue(false)).toBe('—');
    expect(formatValue(1.23456)).toBe('1.23');
    expect(formatValue(null)).toBe('');
  });

  it('drops empty inputs from a record', () => {
    expect(cleanRecord({ a: '', b: null, c: 0, d: false, e: 'x' })).toEqual({ c: 0, d: false, e: 'x' });
  });
});
