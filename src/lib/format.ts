export const ARABIC_DIGITS_REGEX = /[\u0660-\u0669\u06F0-\u06F9]/;
export const ARABIC_DIGITS_GLOBAL_REGEX = /[\u0660-\u0669\u06F0-\u06F9]/g;

export function formatNumber(value: number, maxFractionDigits = 3): string {
  const num = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(num);
}

export function formatIQD(value: number): string {
  const num = Number.isFinite(value) ? value : 0;
  return `${new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(num)} د.ع`;
}

export function formatGrams(value: number): string {
  const num = Number.isFinite(value) ? value : 0;
  return `${new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  }).format(num)} غم`;
}

export function formatInputWithCommas(raw: string): string {
  if (!raw) return '';
  const cleaned = raw.replace(/,/g, '');
  const hasDot = cleaned.includes('.');
  const [intPart, decPart = ''] = cleaned.split('.');
  const formattedInt = intPart
    ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    : '';
  return hasDot ? `${formattedInt}.${decPart}` : formattedInt;
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('ar-IQ-u-nu-latn', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDateOnly(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('ar-IQ-u-nu-latn', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function formatTimeOnly(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('ar-IQ-u-nu-latn', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function getNowDateTimeLocal(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

export function getTodayDateLocal(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

export function getMonthStartDateLocal(): string {
  const today = getTodayDateLocal();
  return `${today.slice(0, 8)}01`;
}

export function getRelativeDateLocal(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

export function toLocalDateKey(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

export function isWithinDateRange(
  iso: string,
  fromDate: string,
  toDate: string
): boolean {
  if (!fromDate && !toDate) return true;
  const key = toLocalDateKey(iso);
  if (!key) return false;
  if (fromDate && key < fromDate) return false;
  if (toDate && key > toDate) return false;
  return true;
}

export function getSubscriptionDaysRemaining(endIso?: string | null): number | null {
  if (!endIso) return null;
  const end = new Date(endIso);
  if (Number.isNaN(end.getTime())) return null;
  const diffMs = end.getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function combineDateWithCurrentTime(dateStr: string): string {
  const now = new Date();
  if (!dateStr) return now.toISOString();
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return now.toISOString();
  const combined = new Date(
    y,
    m - 1,
    d,
    now.getHours(),
    now.getMinutes(),
    now.getSeconds(),
    now.getMilliseconds()
  );
  return combined.toISOString();
}

export function getSourceTypeLabel(sourceType: string): string {
  switch (sourceType) {
    case 'sale':
      return 'فاتورة بيع';
    case 'scrap_sell':
      return 'فاتورة كسر (بيع)';
    case 'scrap_buy':
      return 'فاتورة كسر (شراء)';
    case 'merchandise':
      return 'فاتورة بضاعة (أجور)';
    case 'expense':
      return 'مصروف';
    case 'debt_creditor':
      return 'دين (دائن - المطلوب علينا)';
    case 'debt_debtor':
      return 'دين (مديون - المطلوب لنا)';
    case 'debt_payment_out':
      return 'تسديد دفعة لدائن';
    case 'debt_payment_in':
      return 'استلام دفعة من مديون';
    case 'manual_adjust':
      return 'رصيد افتتاحي / تعديل';
    case 'reversal':
      return 'إلغاء / حذف فاتورة';
    default:
      return sourceType;
  }
}
