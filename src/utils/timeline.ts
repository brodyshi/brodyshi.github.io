import { config } from '../config.ts';
import type { Device, UsageStatus } from './devices.ts';
import { formatCurrency, formatDate } from './format.ts';

export interface TimelineDevice {
  title?: string | undefined;
  purchase: Device['purchase'];
  sale?: Device['sale'];
  history: Device['history'];
}

const day = 86_400_000;

function round(value: number) {
  return Math.round(value * 1e4) / 1e4;
}

function timestamp(date: string) {
  const time = Date.parse(date);
  if (
    !Number.isFinite(time) ||
    new Date(time).toISOString().slice(0, 10) !== date
  ) {
    throw new Error(`Invalid date "${date}". Use YYYY-MM-DD.`);
  }
  return time;
}

// Scale each date by the number of days in its calendar year.
function yearPosition(time: number) {
  const year = new Date(time).getUTCFullYear();
  const start = Date.UTC(year, 0);
  return year + (time - start) / (Date.UTC(year + 1, 0) - start);
}

function holding(device: TimelineDevice, today: string) {
  const { purchase, sale, history } = device;
  const start = timestamp(purchase.date);
  const cost =
    purchase.price === null || (sale && sale.price === null)
      ? null
      : (Math.round(purchase.price * 100) -
          Math.round((sale?.price ?? 0) * 100)) /
        100;
  const segments: { start: number; end: number; status: UsageStatus }[] = [];
  let status: UsageStatus = 'active';
  let cursor = start;

  // Count the day of a status change toward the new status.
  function advance(until: number) {
    if (until < cursor) {
      const label = device.title ? ` for "${device.title}"` : '';
      throw new Error(`Dates${label} must be in chronological order.`);
    }
    if (until > cursor) {
      const previous = segments.at(-1);
      if (previous?.status === status) previous.end = until;
      else segments.push({ start: cursor, end: until, status });
    }
    cursor = until;
  }

  for (const change of history) {
    advance(timestamp(change.date));
    status = change.status;
  }
  // Clamp open-ended holdings so a visitor's lagging system clock never throws.
  const end = sale ? timestamp(sale.date) : Math.max(timestamp(today), cursor);
  advance(end);

  const days = (end - start) / day;
  return {
    start,
    end,
    segments,
    days,
    ownership: sale ? ('sold' as const) : ('owned' as const),
    usage: status,
    daily: days && cost !== null ? cost / days : null,
  };
}

export function timelineLayout(devices: TimelineDevice[], date: string) {
  const records = devices.map((device) => holding(device, date));
  const last = Math.max(
    Number(formatDate(date, 'year')),
    ...records.map((record) => new Date(record.end).getUTCFullYear()),
  );
  const first = Math.min(
    last,
    ...records.map((record) => new Date(record.start).getUTCFullYear()),
  );
  const years = last + 1 - first;
  const percent = (value: number) => ((value - first) * 100) / years;

  const bars = records.map((record) => {
    const start = yearPosition(record.start);
    const end = yearPosition(record.end);
    const left = percent(start);
    const endPercent = percent(end);
    const right = 100 - endPercent;
    const width = endPercent - left;
    const span = end - start;
    const segments = record.segments.map((part) => ({
      usage: part.status,
      weight: round((yearPosition(part.end) - yearPosition(part.start)) / span),
    }));
    if (!segments.length) segments.push({ usage: record.usage, weight: 1 });

    const side =
      width >= Math.max(left, right)
        ? ('inside' as const)
        : left > right
          ? ('left' as const)
          : ('right' as const);
    const labelSpace = side === 'inside' ? width : Math.max(left, right);

    return {
      side,
      style: {
        left: `${round(left)}%`,
        '--bar-width': `${round(width)}cqw`,
        '--label-space': `${round(labelSpace)}cqw`,
      },
      segments,
      summary: config.pages.setup.devices.summary(
        record.days,
        record.daily === null ? null : formatCurrency(record.daily, 'fixed'),
      ),
    };
  });

  return { records, bars, first, last };
}

export function timelineTicks(first: number, last: number, width: number) {
  if (width <= 0) return [];
  const years = last + 1 - first;
  const minYears = (60 * years) / width;
  const scale = 10 ** Math.floor(Math.log10(minYears));
  const multiplier = [1, 2, 5, 10].find((n) => n * scale >= minYears) ?? 10;
  const step = Math.max(1, Math.round(multiplier * scale));
  const values = [first];
  for (let year = first + step; year <= last - minYears; year += step) {
    values.push(year);
  }
  if (last - first >= minYears) values.push(last);
  return values.map((year) => ({
    year,
    left: `${round(((year - first) * 100) / years)}%`,
  }));
}
