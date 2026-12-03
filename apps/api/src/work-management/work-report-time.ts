import { BadRequestException } from '@nestjs/common';
export function reportTimezone(value: string) {
  if (typeof value !== 'string' || !value || value.length > 80)
    throw new BadRequestException('Múi giờ không hợp lệ');
  try {
    new Intl.DateTimeFormat('en', { timeZone: value }).format();
  } catch {
    throw new BadRequestException('Múi giờ không hợp lệ');
  }
  return value;
}
export function reportLocal(timezone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now),
    get = (t: string) => parts.find((p) => p.type === t)!.value,
    day = `${get('year')}-${get('month')}-${get('day')}`;
  return { day, hour: Number(get('hour')), weekDay: new Date(day + 'T00:00:00Z').getUTCDay() };
}
export const shiftReportDay = (day: string, n: number) =>
  new Date(+new Date(day + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
/** Resolve local calendar boundary including changing UTC offsets around DST. */
export function zonedReportHour(day: string, hour: number, timezone: string) {
  const target = +new Date(day + `T${String(hour).padStart(2, '0')}:00:00Z`);
  let candidate = target;
  for (let n = 0; n < 5; n++) {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      }).formatToParts(new Date(candidate)),
      get = (t: string) => parts.find((p) => p.type === t)!.value,
      local = +new Date(
        `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}Z`,
      ),
      delta = target - local;
    if (!delta) return new Date(candidate);
    candidate += delta;
  }
  throw new BadRequestException('Khung giờ này không tồn tại trong múi giờ đã chọn');
}
export const reportIsQuiet = (hour: number, start: number, end: number) =>
  start === end ? false : start < end ? hour >= start && hour < end : hour >= start || hour < end;
