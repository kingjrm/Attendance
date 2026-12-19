export function getAppTimezone(): string {
  return process.env.APP_TIMEZONE || 'Asia/Manila';
}

export function getLocalDateTimeParts(date: Date = new Date()): {
  dateStr: string; // YYYY-MM-DD
  timeStr: string; // HH:mm:ss
  hhmm: string;    // HH:mm
  timezone: string;
} {
  const timezone = getAppTimezone();
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';

  const year = get('year');
  const month = get('month');
  const day = get('day');
  // Intl can return "24" for midnight in some locales
  const rawHour = get('hour');
  const hour = rawHour === '24' ? '00' : rawHour;
  const minute = get('minute');
  const second = get('second');

  return {
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${hour}:${minute}:${second}`,
    hhmm: `${hour}:${minute}`,
    timezone,
  };
}

export function normalizeHHMM(value: string): string {
  // Accept HH:mm or HH:mm:ss -> return HH:mm
  return value.trim().slice(0, 5);
}

export function formatTime12h(timeStr: string | null | undefined): string {
  if (!timeStr) return '—';
  const [hRaw, mRaw] = timeStr.split(':');
  const h = Number(hRaw);
  const m = mRaw ?? '00';
  if (Number.isNaN(h)) return timeStr;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m} ${suffix}`;
}

export function formatDateDisplay(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}
