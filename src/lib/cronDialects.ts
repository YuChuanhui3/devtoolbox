import { ToolError } from './errors';

export const CRON_DIALECTS = {
  linux: {
    name: 'Linux crontab', counts: [5],
    rule: { zh: '从分钟开始，0 或 7 表示周日。日期和星期都受限时，满足任一条件即可。', en: 'Starts with minutes. Sunday is 0 or 7. When both day fields are restricted, either can match.' },
    docs: 'https://man7.org/linux/man-pages/man5/crontab.5.html',
  },
  spring: {
    name: 'Spring', counts: [6],
    rule: { zh: '@Scheduled 从秒开始，0 或 7 表示周日。日期和星期需同时匹配。', en: '@Scheduled starts with seconds. Sunday is 0 or 7. Both day fields must match.' },
    docs: 'https://docs.spring.io/spring-framework/reference/integration/scheduling.html#scheduling-cron-expression',
  },
  quartz: {
    name: 'Quartz', counts: [6, 7],
    rule: { zh: '从秒开始，末尾可加年份。1 表示周日，日期和星期必须有一项填 ?。', en: 'Starts with seconds and accepts a trailing year. Sunday is 1. Exactly one day field must be ?.' },
    docs: 'https://www.quartz-scheduler.org/documentation/quartz-2.5.x/tutorials/crontrigger.html',
  },
  node: {
    name: 'node-cron', counts: [5, 6],
    rule: { zh: '可省略开头的秒字段，默认在第 0 秒运行。0 或 7 表示周日，日期和星期需同时匹配。', en: 'Omit the leading seconds field to run at second 0. Sunday is 0 or 7. Both day fields must match.' },
    docs: 'https://www.nodecron.com/cron-syntax.html',
  },
} as const;

export type CronDialect = keyof typeof CRON_DIALECTS;
export type CronField = keyof typeof CRON_FIELDS;

export const CRON_FIELDS = {
  second: { label: { zh: '秒', en: 'Second' }, min: 0, max: 59 },
  minute: { label: { zh: '分', en: 'Minute' }, min: 0, max: 59 },
  hour: { label: { zh: '时', en: 'Hour' }, min: 0, max: 23 },
  day: { label: { zh: '日', en: 'Day' }, min: 1, max: 31 },
  month: { label: { zh: '月', en: 'Month' }, min: 1, max: 12 },
  weekday: { label: { zh: '周', en: 'Weekday' }, min: 0, max: 7 },
  year: { label: { zh: '年', en: 'Year' }, min: 1970, max: 2199 },
} as const;

const FIELDS = Object.keys(CRON_FIELDS) as CronField[];
export const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const QUARTZ_STEP_MAX: Partial<Record<CronField, number>> = { second: 59, minute: 59, hour: 23 };
const FULL_WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const FULL_MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
const MACROS: Record<string, string> = {
  '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0', '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *',
};

export function cronFields(count: number): CronField[] {
  return FIELDS.slice(count === 5 ? 1 : 0, count === 7 ? 7 : 6);
}

export function cronLimits(field: CronField, dialect: CronDialect) {
  const { min, max } = CRON_FIELDS[field];
  return { min: field === 'weekday' && dialect === 'quartz' ? 1 : min, max };
}

export function cronStepMax(field: CronField, dialect: CronDialect): number {
  const { min, max } = cronLimits(field, dialect);
  return dialect === 'quartz' && field !== 'year' ? QUARTZ_STEP_MAX[field] ?? max : max - min + 1;
}

export function cronPreset(expression: string, dialect: CronDialect, count: number): string {
  const fields = expression.split(' ');
  if (dialect === 'quartz') {
    const day = fields[2] === '*' && fields[4] !== '*' ? 2 : 4;
    fields[day] = '?';
  }
  if (count >= 6) fields.unshift('0');
  if (count === 7) fields.push('*');
  return fields.join(' ');
}

function invalidField(field: CronField, token: string, dialect: CronDialect): never {
  const { min, max } = cronLimits(field, dialect);
  const { label } = CRON_FIELDS[field];
  throw new ToolError({
    zh: `${label.zh}字段无法解析「${token}」`,
    en: `Invalid ${label.en.toLowerCase()} field: ${token}`,
  }, {
    zh: `检查 ${CRON_DIALECTS[dialect].name} 的字段规则，数值范围为 ${min}–${max}。`,
    en: `Check the ${CRON_DIALECTS[dialect].name} syntax. The numeric range is ${min}–${max}.`,
  });
}

function readValue(value: string, field: CronField, dialect: CronDialect): number {
  const { min, max } = cronLimits(field, dialect);
  let number = /^\d+$/.test(value) ? Number(value) : NaN;
  if (field === 'weekday' || field === 'month') {
    const names = field === 'weekday' ? WEEKDAYS : MONTHS;
    const fullNames = field === 'weekday' ? FULL_WEEKDAYS : FULL_MONTHS;
    const shortIndex = names.indexOf(value);
    const nameIndex = shortIndex < 0 && dialect === 'node' ? fullNames.indexOf(value) : shortIndex;
    if (nameIndex >= 0) number = field === 'weekday' && dialect === 'spring' && nameIndex === 0 ? 7 : nameIndex + min;
  }
  if (!Number.isInteger(number) || number < min || number > max) invalidField(field, value, dialect);
  return number;
}

function readRange(part: string, field: CronField, dialect: CronDialect): number[] {
  const { min, max } = cronLimits(field, dialect);
  const match = /^(\*|[A-Z]+|\d+)(?:-([A-Z]+|\d+))?(?:\/(\d+))?$/.exec(part);
  if (!match) return invalidField(field, part, dialect);
  const [, first, last, stepText] = match;
  const step = stepText ? Number(stepText) : 1;
  if (step < 1 || !Number.isSafeInteger(step) || (dialect === 'quartz' && field !== 'year' && step > cronStepMax(field, dialect))
    || (first === '*' && last) || ((dialect === 'linux' || dialect === 'node') && stepText && first !== '*' && !last)) {
    return invalidField(field, part, dialect);
  }

  const sundayStartsAtOne = field === 'weekday' && dialect === 'spring';
  const startValue = first === '*' ? (sundayStartsAtOne ? 1 : min) : readValue(first, field, dialect);
  const end = last ? readValue(last, field, dialect) : first === '*' || stepText ? max : startValue;
  const start = sundayStartsAtOne && last && startValue === 7 && end !== 7 ? 0 : startValue;
  const wraps = end < start;
  if (wraps && dialect !== 'quartz' && dialect !== 'node') return invalidField(field, part, dialect);
  const upper = wraps && dialect === 'node' && field === 'weekday' ? 6 : max;
  const span = upper - min + 1;
  const values: number[] = [];
  const distance = wraps ? ((end - start) % span + span) % span : end - start;
  for (let offset = 0; offset <= distance; offset += step) {
    const index = start + offset;
    values.push(index > upper ? index - span : index);
  }
  return values;
}

type DayMatch = (date: Date, lastDay: number) => boolean;

function nearestWeekday(date: Date, target: number, lastDay: number): number {
  if (target < 1 || target > lastDay) return 0;
  const weekday = (date.getUTCDay() + target - date.getUTCDate() + 35) % 7;
  if (weekday === 6) return target === 1 ? 3 : target - 1;
  if (weekday === 0) return target === lastDay ? target - 2 : target + 1;
  return target;
}

function readDay(token: string, field: 'day' | 'weekday', dialect: CronDialect): DayMatch {
  if (token === '?' && dialect !== 'linux') return () => true;
  const weekdayNumber = (value: number) => dialect === 'quartz' ? value - 1 : value % 7;

  const parts = token.split(',');
  const tests = parts.map((part): DayMatch => {
    if (dialect !== 'linux' && field === 'day') {
      const relative = /^L(?:-(\d+))?(W)?$/.exec(part);
      if (relative) {
        const offset = Number(relative[1] ?? 0);
        if (offset > 30 || (relative[1] && relative[2] && dialect !== 'quartz')) invalidField(field, part, dialect);
        return (date, last) => date.getUTCDate() === (relative[2] ? nearestWeekday(date, last - offset, last) : last - offset);
      }
      const weekday = /^(\d+)W$/.exec(part);
      if (weekday) {
        const target = readValue(weekday[1], field, dialect);
        return (date, last) => date.getUTCDate() === nearestWeekday(date, target, last);
      }
    }
    if (dialect !== 'linux' && field === 'weekday') {
      if (part === 'L' && dialect === 'quartz') return (date) => date.getUTCDay() === 6;
      const relative = /^([A-Z]+|\d+)(L|#[1-5])$/.exec(part);
      if (relative) {
        if (dialect === 'quartz' && parts.length !== 1) invalidField(field, token, dialect);
        const day = weekdayNumber(readValue(relative[1], field, dialect));
        return (date, last) => date.getUTCDay() === day && (relative[2] === 'L'
          ? date.getUTCDate() + 7 > last
          : Math.ceil(date.getUTCDate() / 7) === Number(relative[2][1]));
      }
    }

    const values = readRange(part, field, dialect);
    if (field === 'weekday') return (date) => values.some((value) => weekdayNumber(value) === date.getUTCDay());
    return (date) => values.includes(date.getUTCDate());
  });
  return (date, last) => tests.some((matches) => matches(date, last));
}

const DAY = 86_400_000;

function wallTime(format: Intl.DateTimeFormat, time: number): number {
  const parts = Object.fromEntries(format.formatToParts(time).map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}

function nextRunsForDay(
  clock: Intl.DateTimeFormat, midnight: number, after: number,
  hours: number[], minutes: number[], seconds: number[], count: number,
): number[] {
  // Sample either side of the local day to capture both offsets on a clock-change day.
  const offsets = new Set([-DAY, 0, DAY].map((delta) => wallTime(clock, midnight + delta) - midnight - delta));
  const matches: number[] = [];
  for (const offset of offsets) {
    let found = 0;
    times: for (const hour of hours) {
      for (const minute of minutes) {
        if (midnight + (hour * 3600 + minute * 60 + 59) * 1000 - offset <= after) continue;
        for (const second of seconds) {
          const local = midnight + (hour * 3600 + minute * 60 + second) * 1000;
          const instant = local - offset;
          if (instant <= after || (offsets.size > 1 && wallTime(clock, instant) !== local)) continue;
          matches.push(instant);
          found += 1;
          if (found === count) break times;
        }
      }
    }
  }
  return matches.sort((a, b) => a - b).slice(0, count);
}

export function parseCronSchedule(
  expression: string, dialect: CronDialect, timeZone: string, now = new Date(),
) {
  const input = expression.trim().toUpperCase();
  const macro = dialect !== 'quartz' && Object.hasOwn(MACROS, input.toLowerCase())
    ? MACROS[input.toLowerCase()] : undefined;
  const fields = (macro ? cronPreset(macro, dialect, dialect === 'spring' ? 6 : 5) : input).split(/\s+/);
  const counts: readonly number[] = CRON_DIALECTS[dialect].counts;
  if (!input || !counts.includes(fields.length)) {
    const [min, max] = counts;
    const expected = max ? `${min}–${max}` : String(min);
    throw new ToolError(input
      ? { zh: `${CRON_DIALECTS[dialect].name} 需要 ${expected} 个字段，当前有 ${fields.length} 个`, en: `${CRON_DIALECTS[dialect].name} expects ${expected} fields, received ${fields.length}` }
      : { zh: '请输入 Cron 表达式', en: 'Enter a Cron expression' });
  }

  const [second, minute, hour, day, month, weekday, year] = fields.length === 5 ? ['0', ...fields] : fields;
  if (dialect === 'quartz' && (day === '?') === (weekday === '?')) {
    throw new ToolError({
      zh: 'Quartz 的日期和星期必须恰好有一项填 ?',
      en: 'Quartz requires exactly one of day-of-month and day-of-week to be ?',
    }, {
      zh: '按星期设置任务时，把日期设为 ?。按日期设置时，把星期设为 ?。',
      en: 'Use ? for the day of the month when scheduling by weekday, or for weekday when scheduling by date.',
    });
  }
  const values = (token: string, field: CronField) => [...new Set(
    token.split(',').flatMap((part) => readRange(part, field, dialect)),
  )].sort((a, b) => a - b);
  const seconds = values(second, 'second');
  const minutes = values(minute, 'minute');
  const hours = values(hour, 'hour');
  const months = values(month, 'month');
  const years = year ? values(year, 'year') : undefined;
  const dayMatches = readDay(day, 'day', dialect);
  const weekdayMatches = readDay(weekday, 'weekday', dialect);
  const eitherDay = dialect === 'linux' && !day.startsWith('*') && !weekday.startsWith('*');
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23',
  });

  const start = new Date(wallTime(clock, now.getTime()));
  start.setUTCHours(0, 0, 0, 0);
  const lastYear = dialect === 'quartz'
    ? Math.min(CRON_FIELDS.year.max, now.getFullYear() + 100)
    : start.getUTCFullYear() + 400;
  const endYear = years ? Math.min(lastYear, years[years.length - 1]) : lastYear;
  const nextRuns: Date[] = [];
  for (const date = start; date.getUTCFullYear() <= endYear && nextRuns.length < 5;) {
    const localYear = date.getUTCFullYear();
    const monthIndex = date.getUTCMonth();
    if (!months.includes(monthIndex + 1) || (years && !years.includes(localYear))) {
      date.setUTCMonth(monthIndex + 1, 1);
      continue;
    }
    const lastDay = new Date(Date.UTC(localYear, monthIndex + 1, 0)).getUTCDate();
    const matchesDay = dayMatches(date, lastDay);
    const matchesWeekday = weekdayMatches(date, lastDay);
    if (eitherDay ? matchesDay || matchesWeekday : matchesDay && matchesWeekday) {
      nextRuns.push(...nextRunsForDay(clock, date.getTime(), now.getTime(), hours, minutes, seconds, 5 - nextRuns.length)
        .map((instant) => new Date(instant)));
    }
    date.setUTCDate(date.getUTCDate() + 1);
  }

  const weekdayOnly = !['*', '?'].includes(weekday) && !/(?:L(?:,|$)|#)/.test(weekday)
    && [day, month, year ?? '*'].every((token) => token === '*' || token === '?');
  const weekdays = weekdayOnly ? WEEKDAYS.flatMap((_, index) => {
    const date = new Date(Date.UTC(2026, 0, 4 + index)); // Starts on a Sunday.
    return weekdayMatches(date, 31) ? [date] : [];
  }) : undefined;

  return {
    fields, nextRuns, eitherDay, weekdays,
    everyDay: [day, month, weekday, year ?? '*'].every((token) => token === '*' || token === '?'),
    minuteInterval: hour === '*' && seconds.length === 1 && seconds[0] === 0
      ? minute === '*' ? 1 : /^\*\/(\d+)$/.exec(minute)?.[1] : undefined,
    clockTime: hours.length === 1 && minutes.length === 1 && seconds.length === 1
      ? [hours[0], minutes[0], seconds[0]].map((value) => String(value).padStart(2, '0')).join(':') : undefined,
  };
}
