import { describe, expect, test } from 'vitest';
import { cronPreset, parseCronSchedule, type CronDialect } from './cronDialects';

const now = new Date('2026-12-12T00:00:00Z');
const preview = (expression: string, dialect: CronDialect, zone = 'UTC', from = now) =>
  parseCronSchedule(expression, dialect, zone, from).nextRuns.map((run) => run.toISOString());

describe('Cron scheduler previews', () => {
  test('distinguishes numeric weekdays across six-field dialects', () => {
    expect(preview('0 0 9 ? * 1', 'spring')[0]).toBe('2026-12-14T09:00:00.000Z');
    expect(preview('0 0 9 ? * 1', 'quartz')[0]).toBe('2026-12-13T09:00:00.000Z');
    expect(preview('0 0 9 ? * MON', 'quartz')[0]).toBe('2026-12-14T09:00:00.000Z');
  });

  test('combines day-of-month and weekday according to the selected scheduler', () => {
    expect(preview('0 9 15 * MON', 'linux').slice(0, 2))
      .toEqual(['2026-12-14T09:00:00.000Z', '2026-12-15T09:00:00.000Z']);
    expect(preview('0 0 9 15 * MON', 'spring')[0]).toBe('2027-02-15T09:00:00.000Z');
    expect(preview('0 9 15 * MON', 'node')[0]).toBe('2027-02-15T09:00:00.000Z');
    expect(() => preview('0 0 9 15 * MON', 'quartz')).toThrow(/恰好有一项/);
    expect(() => preview('0 0 9 ? * ?', 'quartz')).toThrow(/恰好有一项/);
  });

  test('requires the correct field count and placement of special tokens', () => {
    expect(() => preview('0 0 9 * * *', 'linux')).toThrow(/需要 5 个字段/);
    expect(() => preview('0 9 * * *', 'spring')).toThrow(/需要 6 个字段/);
    expect(() => preview('0 9 * * ?', 'linux')).toThrow(/周字段无法解析/);
    expect(() => preview('0 ? 9 * * ?', 'spring')).toThrow(/分字段无法解析/);
    expect(() => preview('0 0 9 ? * 0', 'quartz')).toThrow(/周字段无法解析/);
    expect(() => preview('0 0 9 ? * MON 2027', 'node')).toThrow(/需要 5–6 个字段/);
    expect(preview('*/30 * * * * *', 'node')[0]).toBe('2026-12-12T00:00:30.000Z');
  });

  test('expands aliases and applies optional years and calendar-relative rules', () => {
    expect(preview('@daily', 'spring')[0]).toBe('2026-12-13T00:00:00.000Z');
    expect(preview('0 0 8 L * ? 2026', 'quartz')).toEqual(['2026-12-31T08:00:00.000Z']);
    expect(preview('0 0 9 1 * ? 2020', 'quartz')).toEqual([]);
    expect(preview('0 0 9 ? * 6#3', 'quartz')[0]).toBe('2026-12-18T09:00:00.000Z');
    expect(preview('0 9 1W * *', 'node')[2]).toBe('2027-03-01T09:00:00.000Z');
    expect(preview('0 0 9 ? * SUN-MON', 'spring').slice(0, 2))
      .toEqual(['2026-12-13T09:00:00.000Z', '2026-12-14T09:00:00.000Z']);
    expect(preview('0 22-2 * * *', 'node').slice(0, 3))
      .toEqual(['2026-12-12T01:00:00.000Z', '2026-12-12T02:00:00.000Z', '2026-12-12T22:00:00.000Z']);
  });

  test('evaluates the schedule in the selected time zone and resolves clock changes', () => {
    expect(preview('0 9 * * *', 'linux', 'Asia/Shanghai')[0]).toBe('2026-12-12T01:00:00.000Z');
    expect(preview('0 9 * * *', 'linux', 'UTC')[0]).toBe('2026-12-12T09:00:00.000Z');
    expect(preview('30 2 * * *', 'linux', 'America/New_York', new Date('2026-03-08T00:00:00Z'))[0])
      .toBe('2026-03-09T06:30:00.000Z');
    expect(preview('30 1 * * *', 'linux', 'America/New_York', new Date('2026-11-01T00:00:00Z')).slice(0, 2))
      .toEqual(['2026-11-01T05:30:00.000Z', '2026-11-01T06:30:00.000Z']);
  });

  test('generates equivalent weekday presets in every supported layout', () => {
    const expected = preview('0 9 * * MON-FRI', 'linux');
    const variants = [['linux', 5], ['spring', 6], ['quartz', 6], ['quartz', 7], ['node', 5], ['node', 6]] as const;
    for (const [dialect, count] of variants) {
      expect(preview(cronPreset('0 9 * * MON-FRI', dialect, count), dialect)).toEqual(expected);
    }
  });
});
