export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

/** Suma meses ajustando al último día válido (31 ene + 1 mes = 28/29 feb). */
export function addMonths(d: Date, months: number): Date {
  const target = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), lastDay));
}

export function sameDay(a: Date | null, b: Date | null): boolean {
  return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function coerceDate(value: Date | string | null | undefined): Date | null {
  if (value == null || value === '') return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : startOfDay(value);
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  const d = iso ? new Date(+iso[1], +iso[2] - 1, +iso[3]) : new Date(value);
  return isNaN(d.getTime()) ? null : startOfDay(d);
}

const TOKENS = /(yyyy|yy|MM|M|dd|d)/;

/** Tokens soportados: yyyy, yy, MM, M, dd, d. El resto de caracteres se tratan como literales. */
export function formatDate(date: Date, format: string): string {
  return format
    .split(TOKENS)
    .map((part) => {
      switch (part) {
        case 'yyyy': return String(date.getFullYear()).padStart(4, '0');
        case 'yy': return String(date.getFullYear() % 100).padStart(2, '0');
        case 'MM': return String(date.getMonth() + 1).padStart(2, '0');
        case 'M': return String(date.getMonth() + 1);
        case 'dd': return String(date.getDate()).padStart(2, '0');
        case 'd': return String(date.getDate());
        default: return part;
      }
    })
    .join('');
}

export function parseDate(text: string, format: string): Date | null {
  const order: string[] = [];
  const pattern = format
    .split(TOKENS)
    .map((part) => {
      switch (part) {
        case 'yyyy': order.push('y'); return '(\\d{4})';
        case 'yy': order.push('yy'); return '(\\d{2})';
        case 'MM': order.push('M'); return '(\\d{2})';
        case 'M': order.push('M'); return '(\\d{1,2})';
        case 'dd': order.push('d'); return '(\\d{2})';
        case 'd': order.push('d'); return '(\\d{1,2})';
        default: return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }
    })
    .join('');

  const match = new RegExp(`^${pattern}$`).exec(text.trim());
  if (!match) return null;

  let year = NaN, month = NaN, day = NaN;
  order.forEach((kind, i) => {
    const n = Number(match[i + 1]);
    if (kind === 'y') year = n;
    else if (kind === 'yy') year = 2000 + n;
    else if (kind === 'M') month = n;
    else day = n;
  });
  if (isNaN(year) || isNaN(month) || isNaN(day)) return null;

  const date = new Date(year, month - 1, day);
  date.setFullYear(year);
  const valid = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return valid ? date : null;
}
