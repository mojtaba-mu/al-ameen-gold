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

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('ar-IQ', {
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
  return new Intl.DateTimeFormat('ar-IQ', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getNowDateTimeLocal(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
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
    case 'manual_adjust':
      return 'رصيد افتتاحي / تعديل';
    case 'reversal':
      return 'إلغاء / حذف فاتورة';
    default:
      return sourceType;
  }
}
