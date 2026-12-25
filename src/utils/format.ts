import { config } from '../config.ts';

// Use numeric Gregorian dates and a predictable GMT offset for ISO timestamps.
const dateFormatter = new Intl.DateTimeFormat('en', {
  timeZone: config.timezone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZoneName: 'longOffset',
});

function dateParts(date: Date) {
  const parts = Object.fromEntries(
    dateFormatter.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}:${parts.second}`,
    offset:
      parts.timeZoneName!.replace('GMT', '').replace('\u2212', '-') || 'Z',
  };
}

export function formatDate(
  value: Date | string = new Date(),
  format: 'full' | 'short' | 'year' | 'datetime' = 'full',
) {
  // Calendar dates already represent a local day and must not shift time zones.
  const { date, time } =
    typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? { date: value, time: '00:00' }
      : dateParts(new Date(value));
  if (format === 'datetime') return `${date} ${time.slice(0, 5)}`;
  if (format === 'year') return date.slice(0, 4);
  if (format === 'short') return date.slice(5);
  return date;
}

export function formatTimestamp(value: Date) {
  const { date, time, offset } = dateParts(value);
  const ms = value.getMilliseconds();
  const fraction = ms ? '.' + String(ms).padStart(3, '0') : '';
  return `${date}T${time}${fraction}${offset}`;
}

const currencyOptions = {
  style: 'currency',
  currency: config.currency,
} as const;
const currencyFormatter = new Intl.NumberFormat(config.language, {
  ...currencyOptions,
  minimumFractionDigits: 0,
});
const fixedCurrencyFormatter = new Intl.NumberFormat(
  config.language,
  currencyOptions,
);

export function formatCurrency(
  value: number,
  precision: 'auto' | 'fixed' = 'auto',
) {
  return (
    precision === 'fixed' ? fixedCurrencyFormatter : currencyFormatter
  ).format(value);
}
