'use client';

import React, { useState } from 'react';
import { Clock, Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  createMerchandiseInvoice,
  deleteMerchandiseInvoice,
  updateMerchandiseInvoice,
} from '@/lib/data-service';
import {
  formatDateOnly,
  formatDateTime,
  formatGrams,
  formatIQD,
  formatNumber,
  getMonthStartDateLocal,
  getTodayDateLocal,
  isWithinDateRange,
} from '@/lib/format';
import { MerchandiseInvoice, PaymentMethod, UserProfile } from '@/types';
import { ActionMenu } from './ui/ActionMenu';
import { DateFilterBar } from './ui/DateFilterBar';
import { ModalDialog } from './ui/ModalDialog';
import { NumericInput } from './ui/NumericInput';

interface MerchandiseViewProps {
  user: UserProfile;
  invoices: MerchandiseInvoice[];
  onRefresh: () => Promise<void>;
}

export function MerchandiseView({
  user,
  invoices,
  onRefresh,
}: MerchandiseViewProps) {
  const [openModal, setOpenModal] = useState(false);
  const [editTarget, setEditTarget] = useState<MerchandiseInvoice | null>(null);
  const [detailTarget, setDetailTarget] = useState<MerchandiseInvoice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MerchandiseInvoice | null>(null);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState(() => getMonthStartDateLocal());
  const [toDate, setToDate] = useState(() => getTodayDateLocal());
  const [saving, setSaving] = useState(false);

  const [supplierName, setSupplierName] = useState('');
  const [autoNowPreview, setAutoNowPreview] = useState(() => new Date().toISOString());
  const [weight, setWeight] = useState('');
  const [laborPrice, setLaborPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');

  const w = Number(weight) || 0;
  const l = Number(laborPrice) || 0;
  const previewTotal = w * l;
  const canDelete = user.role === 'shop_admin' || user.permissions.delete_invoices;

  const openNew = () => {
    setEditTarget(null);
    setSupplierName('');
    setAutoNowPreview(new Date().toISOString());
    setWeight('');
    setLaborPrice('');
    setNotes('');
    setPaymentMethod('cash');
    setOpenModal(true);
  };

  const openEdit = (inv: MerchandiseInvoice) => {
    setEditTarget(inv);
    setSupplierName(inv.supplier_name);
    setAutoNowPreview(inv.invoice_date);
    setWeight(String(inv.weight));
    setLaborPrice(String(inv.labor_price));
    setNotes(inv.notes || '');
    setPaymentMethod(inv.payment_method || 'cash');
    setOpenModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (w <= 0 || l <= 0) return;
    setSaving(true);
    if (editTarget) {
      await updateMerchandiseInvoice(user, editTarget, {
        supplierName: supplierName.trim() || 'بضاعة جديدة',
        notes,
        weight: w,
        laborPrice: l,
        paymentMethod,
      });
    } else {
      await createMerchandiseInvoice(user, {
        supplierName: supplierName.trim() || 'بضاعة جديدة',
        invoiceDate: new Date().toISOString(),
        notes,
        weight: w,
        laborPrice: l,
        paymentMethod,
      });
    }
    setSaving(false);
    setOpenModal(false);
    setEditTarget(null);
    await onRefresh();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    await deleteMerchandiseInvoice(user, deleteTarget);
    setSaving(false);
    setDeleteTarget(null);
    await onRefresh();
  };

  const filtered = invoices.filter(
    (inv) =>
      isWithinDateRange(inv.invoice_date, fromDate, toDate) &&
      (inv.supplier_name.toLowerCase().includes(search.toLowerCase()) ||
        inv.notes.toLowerCase().includes(search.toLowerCase()))
  );

  const totalSpent = filtered.reduce((acc, inv) => acc + inv.total_amount, 0);
  const totalWeight = filtered.reduce((acc, inv) => acc + inv.weight, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1E242B]">فواتير البضاعة (الأجور)</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            حساب مبلغ الأجور (الوزن × سعر الأجور) — يُخصم من صندوق الكاش فقط دون التأثير على صندوق الذهب.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-xl bg-[#9A6F08] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7C5807]"
        >
          <Plus className="h-4 w-4" />
          فاتورة بضاعة جديدة
        </button>
      </div>

      {/* Top Filtered Total Summary */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-white to-amber-50/50 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#475569]">
              مجموع المبلغ المصروف في البضاعة
            </span>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
              {formatNumber(filtered.length)} فاتورة
            </span>
          </div>
          <p className="mt-2.5 text-3xl font-bold text-red-700">
            {formatIQD(totalSpent)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {fromDate || toDate ? (
              <>
                الفترة:{' '}
                <span className="date-text text-xs">
                  {fromDate || '...'} ← {toDate || '...'}
                </span>
              </>
            ) : (
              'جميع الفترات'
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-xs">
          <span className="text-sm font-semibold text-[#475569]">
            إجمالي أوزان البضاعة خلال الفترة
          </span>
          <p className="mt-2.5 text-3xl font-bold text-[#9A6F08]">
            {formatGrams(totalWeight)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            مجموع الأوزان المحتسب عليها الأجور
          </p>
        </div>
      </div>

      {/* Search & Date Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم المورد أو الملاحظات..."
            className="w-full rounded-xl border border-[#DDD5C7] bg-white py-2.5 pr-10 pl-4 text-sm outline-none focus:border-[#B8860B]"
          />
        </div>

        <DateFilterBar
          fromDate={fromDate}
          toDate={toDate}
          showMonthStartButton
          onChange={(f, t) => {
            setFromDate(f);
            setToDate(t);
          }}
        />
      </div>

      {/* Mobile Compact Single-Row List */}
      <div className="overflow-hidden rounded-2xl border border-[#E8E2D5] bg-white sm:hidden">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#64748B]">
            <Package className="mx-auto mb-2 h-8 w-8 opacity-30" />
            لا توجد فواتير بضاعة خلال الفترة المحددة.
          </div>
        ) : (
          <div className="divide-y divide-[#F1ECE2]">
            {filtered.map((inv) => (
              <button
                key={inv.id}
                type="button"
                onClick={() => setDetailTarget(inv)}
                className="flex w-full items-center justify-between gap-2 px-3 py-3 text-right transition hover:bg-[#FAF7F0]"
              >
                <span className="shrink-0 text-xs font-medium text-[#334155] tabular-nums">
                  {formatDateOnly(inv.invoice_date)}
                </span>
                <span className="min-w-0 flex-1 truncate text-xs font-bold text-[#1E242B]">
                  {inv.supplier_name}
                </span>
                <span className="shrink-0 whitespace-nowrap text-xs font-bold text-red-700">
                  {formatIQD(inv.total_amount)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Desktop & Tablet Table */}
      <div
        tabIndex={0}
        role="region"
        aria-label="جدول فواتير البضاعة"
        className="table-wrapper hidden sm:block"
      >
        <table className="responsive-table">
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>الاسم / المورد</th>
              <th>الوزن (للحساب فقط)</th>
              <th>سعر الأجور</th>
              <th>المبلغ المخصوم من الكاش</th>
              <th>ملاحظات</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-[#64748B]">
                  <Package className="mx-auto mb-2 h-8 w-8 opacity-30" />
                  لا توجد فواتير بضاعة خلال الفترة المحددة.
                </td>
              </tr>
            ) : (
              filtered.map((inv) => (
                <tr key={inv.id}>
                  <td data-label="التاريخ" className="date-text">
                    {formatDateTime(inv.invoice_date)}
                  </td>
                  <td data-label="الاسم / المورد" className="font-semibold text-[#1E242B]">
                    <div className="flex items-center gap-1.5">
                      <span>{inv.supplier_name}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          inv.payment_method === 'credit'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {inv.payment_method === 'credit' ? 'آجل' : 'نقدي'}
                      </span>
                    </div>
                  </td>
                  <td data-label="الوزن" className="text-[#64748B]">
                    {formatGrams(inv.weight)}
                  </td>
                  <td data-label="سعر الأجور">{formatIQD(inv.labor_price)}</td>
                  <td data-label="المبلغ المخصوم" className="font-bold text-red-700">
                    -{formatIQD(inv.total_amount)}
                  </td>
                  <td data-label="ملاحظات" className="max-w-[200px] text-xs text-[#475569]">
                    {inv.notes || '—'}
                  </td>
                  <td data-label="إجراءات">
                    <ActionMenu
                      ariaLabel="خيارات الفاتورة"
                      items={[
                        {
                          label: 'تعديل الفاتورة',
                          icon: <Pencil className="h-3.5 w-3.5 text-[#9A6F08]" />,
                          onClick: () => openEdit(inv),
                        },
                        {
                          label: 'حذف الفاتورة',
                          icon: <Trash2 className="h-3.5 w-3.5" />,
                          variant: 'danger',
                          hidden: !canDelete,
                          onClick: () => setDeleteTarget(inv),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Merchandise Modal */}
      <ModalDialog
        open={openModal}
        onClose={() => {
          setOpenModal(false);
          setEditTarget(null);
        }}
        title={editTarget ? 'تعديل فاتورة البضاعة' : 'إنشاء فاتورة بضاعة (أجور)'}
        subtitle={
          editTarget
            ? 'سيتم تحديث الصندوق أو الدين الآجل تلقائياً بالفرق.'
            : 'الوزن يُستخدم لحساب الأجور فقط ولا يُخصم من صندوق الوزن.'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                الاسم / المورد
              </label>
              <input
                type="text"
                autoFocus
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="اسم الورشة أو المورد"
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                التاريخ والوقت (تلقائي)
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-[#E8E2D5] bg-[#FAF7F0] px-3 py-2">
                <Clock className="h-4 w-4 shrink-0 text-[#9A6F08]" />
                <span className="date-text">{formatDateTime(autoNowPreview)}</span>
              </div>
            </div>
          </div>

          <div className="grid gap-3 rounded-2xl border border-[#EAE2D3] bg-[#FAF7F0] p-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                الوزن بالغرام (لحساب الأجور) *
              </label>
              <NumericInput
                required
                value={weight}
                onChange={setWeight}
                placeholder="0.00"
                className="w-full rounded-xl border border-[#DDD5C7] bg-white px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                سعر الأجور للغرام (د.ع) *
              </label>
              <NumericInput
                required
                value={laborPrice}
                onChange={setLaborPrice}
                placeholder="0"
                className="w-full rounded-xl border border-[#DDD5C7] bg-white px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <div className="flex items-center justify-between font-bold">
              <span>
                {paymentMethod === 'credit'
                  ? 'مبلغ الأجور (يُسجّل آجل في الدائنين):'
                  : 'مبلغ الأجور (يُخصم من الكاش فقط):'}
              </span>
              <span className="text-lg text-red-700">
                {paymentMethod === 'credit' ? '' : '-'}
                {formatIQD(previewTotal)}
              </span>
            </div>
            <p className="mt-1 text-xs opacity-80">
              {paymentMethod === 'credit'
                ? 'فاتورة آجل: يُسجّل المبلغ في الدائنين (المطلوب علينا) ولا يُخصم من الكاش حتى التسديد.'
                : 'صندوق الوزن لن يتأثر بهذه الفاتورة.'}
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155]">
              ملاحظات
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="تفاصيل البضاعة..."
              className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
            />
          </div>

          {/* Payment Method Toggle: نقدي / آجل */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              طريقة الدفع
            </label>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F5F1E8] p-1">
              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`rounded-lg py-2 text-sm font-semibold transition ${
                  paymentMethod === 'cash'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-[#475569] hover:text-[#1E242B]'
                }`}
              >
                نقدي
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('credit')}
                className={`rounded-lg py-2 text-sm font-semibold transition ${
                  paymentMethod === 'credit'
                    ? 'bg-[#9A6F08] text-white shadow-xs'
                    : 'text-[#475569] hover:text-[#1E242B]'
                }`}
              >
                آجل
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpenModal(false)}
              className="rounded-xl border border-[#DDD5C7] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F6F2E8]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#9A6F08] px-5 py-2 text-sm font-semibold text-white hover:bg-[#7C5807] disabled:opacity-60"
            >
              {saving
                ? 'جاري الحفظ...'
                : editTarget
                ? 'حفظ التعديل'
                : 'حفظ فاتورة البضاعة'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Mobile Merchandise Details Modal */}
      <ModalDialog
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title="تفاصيل فاتورة البضاعة"
        subtitle={detailTarget ? formatDateTime(detailTarget.invoice_date) : ''}
      >
        {detailTarget && (
          <div className="space-y-4 text-sm">
            <div className="divide-y divide-[#F1ECE2] rounded-xl border border-[#E8E2D5] bg-[#FCFBF8] px-3.5">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">الاسم / المورد</span>
                <span className="font-bold text-[#1E242B]">{detailTarget.supplier_name}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">طريقة الدفع</span>
                <span className="font-semibold text-[#1E242B]">
                  {detailTarget.payment_method === 'credit' ? 'آجل' : 'نقدي'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">الوزن</span>
                <span className="font-semibold text-[#9A6F08]">{formatGrams(detailTarget.weight)}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">سعر الأجور</span>
                <span className="font-medium text-[#1E242B]">{formatIQD(detailTarget.labor_price)}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">المبلغ الإجمالي</span>
                <span className="text-base font-bold text-red-700">
                  {formatIQD(detailTarget.total_amount)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">التاريخ والوقت</span>
                <span className="date-text">{formatDateTime(detailTarget.invoice_date)}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">ملاحظات</span>
                <span className="text-xs text-[#334155]">{detailTarget.notes || '—'}</span>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const inv = detailTarget;
                  setDetailTarget(null);
                  openEdit(inv);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#B8860B] bg-[#FBF7EB] px-4 py-2 text-xs font-bold text-[#7C5807] hover:bg-[#9A6F08] hover:text-white"
              >
                <Pencil className="h-3.5 w-3.5" />
                تعديل
              </button>
              {canDelete && (
                <button
                  type="button"
                  onClick={() => {
                    const inv = detailTarget;
                    setDetailTarget(null);
                    setDeleteTarget(inv);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  حذف
                </button>
              )}
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Delete Confirmation */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="تأكيد حذف فاتورة البضاعة"
        subtitle="سيتم استرجاع مبلغ الأجور المخصوم إلى صندوق الكاش تلقائياً."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#475569]">
            هل أنت متأكد من حذف فاتورة البضاعة ({deleteTarget?.supplier_name}) بمبلغ{' '}
            <strong className="text-red-700">
              {deleteTarget ? formatIQD(deleteTarget.total_amount) : ''}
            </strong>
            ؟
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setDeleteTarget(null)}
              className="rounded-xl border border-[#DDD5C7] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F6F2E8]"
            >
              تراجع
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleConfirmDelete}
              className="rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {saving ? 'جاري الحذف...' : 'نعم، احذف الفاتورة'}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
