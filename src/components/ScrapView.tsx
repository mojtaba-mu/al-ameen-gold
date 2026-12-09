'use client';

import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Clock, Pencil, Plus, Scale, Search, Trash2 } from 'lucide-react';
import {
  createScrapInvoice,
  deleteScrapInvoice,
  updateScrapInvoice,
} from '@/lib/data-service';
import {
  formatDateOnly,
  formatDateTime,
  formatGrams,
  formatIQD,
  isWithinDateRange,
} from '@/lib/format';
import { PaymentMethod, ScrapInvoice, ScrapOperationType, UserProfile } from '@/types';
import { ActionMenu } from './ui/ActionMenu';
import { DateFilterBar } from './ui/DateFilterBar';
import { ModalDialog } from './ui/ModalDialog';
import { NumericInput } from './ui/NumericInput';

interface ScrapViewProps {
  user: UserProfile;
  invoices: ScrapInvoice[];
  onRefresh: () => Promise<void>;
}

export function ScrapView({ user, invoices, onRefresh }: ScrapViewProps) {
  const [openModal, setOpenModal] = useState(false);
  const [editTarget, setEditTarget] = useState<ScrapInvoice | null>(null);
  const [detailTarget, setDetailTarget] = useState<ScrapInvoice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ScrapInvoice | null>(null);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [saving, setSaving] = useState(false);

  // Form fields
  const [operationType, setOperationType] = useState<ScrapOperationType>('sell');
  const [partyName, setPartyName] = useState('');
  const [autoNowPreview, setAutoNowPreview] = useState(() => new Date().toISOString());
  const [notes, setNotes] = useState('');
  const [weight, setWeight] = useState('');
  const [gramPrice, setGramPrice] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');

  const w = Number(weight) || 0;
  const g = Number(gramPrice) || 0;
  const previewTotal = w * g;
  const canDelete = user.role === 'shop_admin' || user.permissions.delete_invoices;

  const openNew = () => {
    setEditTarget(null);
    setOperationType('sell');
    setPartyName('');
    setAutoNowPreview(new Date().toISOString());
    setNotes('');
    setWeight('');
    setGramPrice('');
    setPaymentMethod('cash');
    setOpenModal(true);
  };

  const openEdit = (inv: ScrapInvoice) => {
    setEditTarget(inv);
    setOperationType(inv.operation_type);
    setPartyName(inv.party_name);
    setAutoNowPreview(inv.invoice_date);
    setNotes(inv.notes || '');
    setWeight(String(inv.weight));
    setGramPrice(String(inv.gram_price));
    setPaymentMethod(inv.payment_method || 'cash');
    setOpenModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partyName.trim() || w <= 0 || g <= 0) return;
    setSaving(true);
    if (editTarget) {
      await updateScrapInvoice(user, editTarget, {
        operationType,
        partyName,
        notes,
        weight: w,
        gramPrice: g,
        paymentMethod,
      });
    } else {
      await createScrapInvoice(user, {
        operationType,
        partyName,
        invoiceDate: new Date().toISOString(),
        notes,
        weight: w,
        gramPrice: g,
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
    await deleteScrapInvoice(user, deleteTarget);
    setSaving(false);
    setDeleteTarget(null);
    await onRefresh();
  };

  const filtered = invoices.filter(
    (inv) =>
      isWithinDateRange(inv.invoice_date, fromDate, toDate) &&
      (inv.party_name.toLowerCase().includes(search.toLowerCase()) ||
        inv.notes.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1E242B]">فواتير الكسر</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            بيع الكسر لصايغ (يزداد الكاش ويقل الوزن) أو شراء الكسر من صايغ (يقل الكاش ويزداد الوزن).
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-xl bg-[#9A6F08] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7C5807]"
        >
          <Plus className="h-4 w-4" />
          فاتورة كسر جديدة
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث بالاسم أو الملاحظات..."
            className="w-full rounded-xl border border-[#DDD5C7] bg-white py-2.5 pr-10 pl-4 text-sm outline-none focus:border-[#B8860B]"
          />
        </div>

        <DateFilterBar
          fromDate={fromDate}
          toDate={toDate}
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
            <Scale className="mx-auto mb-2 h-8 w-8 opacity-30" />
            لا توجد فواتير كسر مطابقة للبحث أو التاريخ المحدد.
          </div>
        ) : (
          <div className="divide-y divide-[#F1ECE2]">
            {filtered.map((inv) => {
              const isSell = inv.operation_type === 'sell';
              return (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => setDetailTarget(inv)}
                  className="flex w-full items-center justify-between gap-1.5 px-2.5 py-3 text-right text-[11px] transition hover:bg-[#FAF7F0]"
                >
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      isSell
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-sky-50 text-sky-700'
                    }`}
                  >
                    {isSell ? 'بيع' : 'شراء'}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-bold text-[#1E242B]">
                    {inv.party_name}
                  </span>
                  <span className="shrink-0 font-medium text-[#334155] tabular-nums">
                    {formatDateOnly(inv.invoice_date)}
                  </span>
                  <span className="shrink-0 whitespace-nowrap font-semibold text-[#9A6F08]">
                    {formatGrams(inv.weight)}
                  </span>
                  <span
                    className={`shrink-0 whitespace-nowrap font-bold ${
                      isSell ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {formatIQD(inv.total_amount)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop & Tablet Table */}
      <div
        tabIndex={0}
        role="region"
        aria-label="جدول فواتير الكسر"
        className="table-wrapper hidden sm:block"
      >
        <table className="responsive-table">
          <thead>
            <tr>
              <th>النوع</th>
              <th>الاسم</th>
              <th>التاريخ</th>
              <th>الوزن (غرام)</th>
              <th>سعر الغرام</th>
              <th>المبلغ الإجمالي</th>
              <th>ملاحظات</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-[#64748B]">
                  <Scale className="mx-auto mb-2 h-8 w-8 opacity-30" />
                  لا توجد فواتير كسر مطابقة للبحث أو التاريخ المحدد.
                </td>
              </tr>
            ) : (
              filtered.map((inv) => {
                const isSell = inv.operation_type === 'sell';
                return (
                  <tr key={inv.id}>
                    <td data-label="النوع">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isSell
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-sky-50 text-sky-700'
                        }`}
                      >
                        {isSell ? (
                          <ArrowDownLeft className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        )}
                        {isSell ? 'بيع كسر' : 'شراء كسر'}
                      </span>
                    </td>
                    <td data-label="الاسم" className="font-semibold text-[#1E242B]">
                      <div className="flex items-center gap-1.5">
                        <span>{inv.party_name}</span>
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
                    <td data-label="التاريخ" className="date-text">
                      {formatDateTime(inv.invoice_date)}
                    </td>
                    <td data-label="الوزن" className="font-semibold text-[#9A6F08]">
                      {formatGrams(inv.weight)}
                    </td>
                    <td data-label="سعر الغرام">{formatIQD(inv.gram_price)}</td>
                    <td
                      data-label="المبلغ الإجمالي"
                      className={`font-bold ${isSell ? 'text-emerald-700' : 'text-red-700'}`}
                    >
                      {formatIQD(inv.total_amount)}
                    </td>
                    <td data-label="ملاحظات" className="max-w-[180px] text-xs text-[#475569]">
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
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Scrap Modal */}
      <ModalDialog
        open={openModal}
        onClose={() => {
          setOpenModal(false);
          setEditTarget(null);
        }}
        title={editTarget ? 'تعديل فاتورة الكسر' : 'إنشاء فاتورة كسر'}
        subtitle={
          editTarget
            ? 'سيتم تحديث الصناديق والحسابات الآجلة تلقائياً بالفرق.'
            : 'اختر نوع العملية (بيع أو شراء) وسيتحدث صندوق الكاش وصندوق الوزن تلقائياً.'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* First Field: Dropdown for Sell or Buy */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              نوع فاتورة الكسر *
            </label>
            <select
              autoFocus
              value={operationType}
              onChange={(e) => setOperationType(e.target.value as ScrapOperationType)}
              className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#B8860B]"
            >
              <option value="sell">بيع الكسر ( يزداد الكاش و يقل الوزن )</option>
              <option value="buy">شراء كسر (يقل الكاش و يزداد الوزن)</option>
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                الاسم *
              </label>
              <input
                type="text"
                required
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder="اسم الصايغ أو الشخص"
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
                الوزن بالغرام *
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
                سعر الغرام (د.ع) *
              </label>
              <NumericInput
                required
                value={gramPrice}
                onChange={setGramPrice}
                placeholder="0"
                className="w-full rounded-xl border border-[#DDD5C7] bg-white px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
          </div>

          <div
            className={`rounded-xl border px-4 py-3 text-sm ${
              paymentMethod === 'credit'
                ? 'border-amber-200 bg-amber-50 text-amber-950'
                : operationType === 'sell'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-sky-200 bg-sky-50 text-sky-900'
            }`}
          >
            <div className="flex items-center justify-between font-bold">
              <span>إجمالي المبلغ:</span>
              <span className="text-lg">{formatIQD(previewTotal)}</span>
            </div>
            <p className="mt-1 text-xs opacity-85">
              {paymentMethod === 'credit'
                ? operationType === 'sell'
                  ? `فاتورة آجل: -${formatGrams(w)} من الوزن | يُسجّل ${formatIQD(previewTotal)} في المديونين (المطلوب لنا)`
                  : `فاتورة آجل: +${formatGrams(w)} في الوزن | يُسجّل ${formatIQD(previewTotal)} في الدائنين (المطلوب علينا)`
                : operationType === 'sell'
                ? `الأثر: +${formatIQD(previewTotal)} في الكاش | -${formatGrams(w)} من الوزن`
                : `الأثر: -${formatIQD(previewTotal)} من الكاش | +${formatGrams(w)} في الوزن`}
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
              placeholder="ملاحظات عن فاتورة الكسر..."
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
                : 'حفظ فاتورة الكسر'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Mobile Scrap Invoice Details Modal */}
      <ModalDialog
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title="تفاصيل فاتورة الكسر"
        subtitle={detailTarget ? formatDateTime(detailTarget.invoice_date) : ''}
      >
        {detailTarget && (
          <div className="space-y-4 text-sm">
            <div className="divide-y divide-[#F1ECE2] rounded-xl border border-[#E8E2D5] bg-[#FCFBF8] px-3.5">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">نوع العملية</span>
                <span className="font-bold text-[#1E242B]">
                  {detailTarget.operation_type === 'sell' ? 'بيع كسر' : 'شراء كسر'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">الاسم</span>
                <span className="font-bold text-[#1E242B]">{detailTarget.party_name}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">طريقة الدفع</span>
                <span className="font-semibold text-[#1E242B]">
                  {detailTarget.payment_method === 'credit' ? 'آجل' : 'نقدي'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">الوزن</span>
                <span className="font-bold text-[#9A6F08]">{formatGrams(detailTarget.weight)}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">سعر الغرام</span>
                <span className="font-medium text-[#1E242B]">{formatIQD(detailTarget.gram_price)}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">المبلغ الإجمالي</span>
                <span
                  className={`text-base font-bold ${
                    detailTarget.operation_type === 'sell' ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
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
        title="تأكيد حذف فاتورة الكسر"
        subtitle="سيتم عكس حركة الكاش وحركة الوزن تلقائياً في الصناديق."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#475569]">
            هل أنت متأكد من حذف فاتورة الكسر الخاصة بـ{' '}
            <strong className="text-[#1E242B]">{deleteTarget?.party_name}</strong>؟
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
