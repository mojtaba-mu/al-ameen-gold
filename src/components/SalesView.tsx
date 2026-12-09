'use client';

import React, { useEffect, useState } from 'react';
import { Clock, Pencil, Plus, Receipt, Search, Trash2 } from 'lucide-react';
import {
  createSalesInvoice,
  deleteSalesInvoice,
  updateSalesInvoice,
} from '@/lib/data-service';
import {
  formatDateOnly,
  formatDateTime,
  formatGrams,
  formatIQD,
  isWithinDateRange,
} from '@/lib/format';
import { PaymentMethod, SalesInvoice, UserProfile } from '@/types';
import { ActionMenu } from './ui/ActionMenu';
import { DateFilterBar } from './ui/DateFilterBar';
import { ModalDialog } from './ui/ModalDialog';
import { NumericInput } from './ui/NumericInput';

interface SalesViewProps {
  user: UserProfile;
  invoices: SalesInvoice[];
  onRefresh: () => Promise<void>;
  autoOpenNew?: boolean;
  onConsumedAutoOpen?: () => void;
}

export function SalesView({
  user,
  invoices,
  onRefresh,
  autoOpenNew,
  onConsumedAutoOpen,
}: SalesViewProps) {
  const [openModal, setOpenModal] = useState(() => Boolean(autoOpenNew));
  const [editTarget, setEditTarget] = useState<SalesInvoice | null>(null);
  const [detailTarget, setDetailTarget] = useState<SalesInvoice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SalesInvoice | null>(null);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [saving, setSaving] = useState(false);

  // Form fields
  const [autoNowPreview, setAutoNowPreview] = useState(() => new Date().toISOString());
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [weight, setWeight] = useState('');
  const [gramPrice, setGramPrice] = useState('');
  const [laborPrice, setLaborPrice] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');

  const w = Number(weight) || 0;
  const g = Number(gramPrice) || 0;
  const l = Number(laborPrice) || 0;
  // المعادلة المعتمدة: (سعر الغرام + سعر الأجور) × الوزن بالغرام
  const previewTotal = (g + l) * w;

  const canDelete = user.role === 'shop_admin' || user.permissions.delete_invoices;

  const openNew = () => {
    setEditTarget(null);
    setAutoNowPreview(new Date().toISOString());
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setNotes('');
    setWeight('');
    setGramPrice('');
    setLaborPrice('');
    setPaymentMethod('cash');
    setOpenModal(true);
  };

  const openEdit = (inv: SalesInvoice) => {
    setEditTarget(inv);
    setAutoNowPreview(inv.invoice_date);
    setCustomerName(inv.customer_name);
    setCustomerPhone(inv.customer_phone || '');
    setCustomerAddress(inv.customer_address || '');
    setNotes(inv.notes || '');
    setWeight(String(inv.weight));
    setGramPrice(String(inv.gram_price));
    setLaborPrice(String(inv.labor_price));
    setPaymentMethod(inv.payment_method || 'cash');
    setOpenModal(true);
  };

  useEffect(() => {
    if (autoOpenNew) {
      onConsumedAutoOpen?.();
    }
  }, [autoOpenNew, onConsumedAutoOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || w <= 0 || g <= 0 || laborPrice === '' || l < 0) return;
    setSaving(true);
    if (editTarget) {
      await updateSalesInvoice(user, editTarget, {
        customerName,
        customerPhone,
        customerAddress,
        notes,
        weight: w,
        gramPrice: g,
        laborPrice: l,
        paymentMethod,
      });
    } else {
      await createSalesInvoice(user, {
        invoiceDate: new Date().toISOString(),
        customerName,
        customerPhone,
        customerAddress,
        notes,
        weight: w,
        gramPrice: g,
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
    await deleteSalesInvoice(user, deleteTarget);
    setSaving(false);
    setDeleteTarget(null);
    await onRefresh();
  };

  const filtered = invoices.filter(
    (inv) =>
      isWithinDateRange(inv.invoice_date, fromDate, toDate) &&
      (inv.customer_name.toLowerCase().includes(search.toLowerCase()) ||
        inv.customer_phone.includes(search) ||
        inv.notes.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1E242B]">فواتير البيع</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            تسجيل مبيعات الذهب — تزيد تلقائياً في صندوق الكاش وتنقص من صندوق الوزن.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-xl bg-[#9A6F08] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7C5807]"
        >
          <Plus className="h-4 w-4" />
          فاتورة بيع جديدة
        </button>
      </div>

      {/* Search & Date Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم الزبون، الرقم، أو الملاحظات..."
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
            <Receipt className="mx-auto mb-2 h-8 w-8 opacity-30" />
            لا توجد فواتير بيع مطابقة للبحث أو التاريخ المحدد.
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
                  {inv.customer_name}
                </span>
                <span className="shrink-0 whitespace-nowrap text-xs font-bold text-emerald-700">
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
        aria-label="جدول فواتير البيع"
        className="table-wrapper hidden sm:block"
      >
        <table className="responsive-table">
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>اسم الزبون</th>
              <th>الرقم والعنوان</th>
              <th>الوزن</th>
              <th>سعر الغرام</th>
              <th>سعر الأجور</th>
              <th>الإجمالي (د.ع)</th>
              <th>ملاحظات</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-[#64748B]">
                  <Receipt className="mx-auto mb-2 h-8 w-8 opacity-30" />
                  لا توجد فواتير بيع مطابقة للبحث أو التاريخ المحدد.
                </td>
              </tr>
            ) : (
              filtered.map((inv) => (
                <tr key={inv.id}>
                  <td data-label="التاريخ" className="date-text">
                    {formatDateTime(inv.invoice_date)}
                  </td>
                  <td data-label="اسم الزبون" className="font-semibold text-[#1E242B]">
                    <div className="flex items-center gap-1.5">
                      <span>{inv.customer_name}</span>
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
                  <td data-label="الرقم والعنوان" className="text-xs text-[#475569]">
                    <div>{inv.customer_phone || '—'}</div>
                    <div className="text-[#64748B]">{inv.customer_address || '—'}</div>
                  </td>
                  <td data-label="الوزن" className="font-semibold text-[#9A6F08]">
                    {formatGrams(inv.weight)}
                  </td>
                  <td data-label="سعر الغرام">{formatIQD(inv.gram_price)}</td>
                  <td data-label="سعر الأجور">{formatIQD(inv.labor_price)}</td>
                  <td data-label="الإجمالي" className="font-bold text-emerald-700">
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
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Sales Invoice Modal */}
      <ModalDialog
        open={openModal}
        onClose={() => {
          setOpenModal(false);
          setEditTarget(null);
        }}
        title={editTarget ? 'تعديل فاتورة البيع' : 'إنشاء فاتورة بيع جديدة'}
        subtitle={
          editTarget
            ? 'سيتم تحديث الصناديق والحسابات الآجلة تلقائياً بالفرق.'
            : 'النتيجة تُضاف تلقائياً إلى صندوق الكاش ويُخصم الوزن من صندوق الذهب.'
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                التاريخ والوقت (تلقائي)
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-[#E8E2D5] bg-[#FAF7F0] px-3 py-2">
                <Clock className="h-4 w-4 shrink-0 text-[#9A6F08]" />
                <span className="date-text">{formatDateTime(autoNowPreview)}</span>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                اسم الزبون *
              </label>
              <input
                type="text"
                required
                autoFocus
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="اسم الزبون"
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                رقم الهاتف
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="0770xxxxxxx"
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                العنوان
              </label>
              <input
                type="text"
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                placeholder="عنوان الزبون"
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
          </div>

          {/* 3 Numeric Fields: (Gram Price + Labor Price) * Weight */}
          <div className="grid gap-3 rounded-2xl border border-[#EAE2D3] bg-[#FAF7F0] p-3.5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                الوزن (غرام) *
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
                سعر الغرام الواحد *
              </label>
              <NumericInput
                required
                value={gramPrice}
                onChange={setGramPrice}
                placeholder="0"
                className="w-full rounded-xl border border-[#DDD5C7] bg-white px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                سعر الأجور *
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

          {/* Live Preview */}
          <div
            className={`rounded-xl border px-4 py-3 text-sm ${
              paymentMethod === 'credit'
                ? 'border-amber-200 bg-amber-50 text-amber-950'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">
                الناتج ((سعر الغرام + سعر الأجور) × الوزن):
              </span>
              <span
                className={`text-lg font-bold ${
                  paymentMethod === 'credit' ? 'text-amber-800' : 'text-emerald-700'
                }`}
              >
                {formatIQD(previewTotal)}
              </span>
            </div>
            {paymentMethod === 'credit' && (
              <p className="mt-1 text-xs text-amber-800">
                فاتورة آجل: يُخصم {formatGrams(w)} من صندوق الوزن، ويُسجّل المبلغ تلقائياً في المديونين (المطلوب لنا) ولا يُضاف للكاش إلا عند التسديد.
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155]">
              ملاحظات
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أي ملاحظات إضافية عن الفاتورة..."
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
                : 'حفظ فاتورة البيع'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Mobile Invoice Details Modal */}
      <ModalDialog
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title="تفاصيل فاتورة البيع"
        subtitle={detailTarget ? formatDateTime(detailTarget.invoice_date) : ''}
      >
        {detailTarget && (
          <div className="space-y-4 text-sm">
            <div className="divide-y divide-[#F1ECE2] rounded-xl border border-[#E8E2D5] bg-[#FCFBF8] px-3.5">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">اسم الزبون</span>
                <span className="font-bold text-[#1E242B]">{detailTarget.customer_name}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">طريقة الدفع</span>
                <span className="font-semibold text-[#1E242B]">
                  {detailTarget.payment_method === 'credit' ? 'آجل' : 'نقدي'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">رقم الهاتف</span>
                <span dir="ltr" className="text-xs font-medium text-[#334155]">
                  {detailTarget.customer_phone || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">العنوان</span>
                <span className="text-xs text-[#334155]">{detailTarget.customer_address || '—'}</span>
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
                <span className="text-xs text-[#64748B]">سعر الأجور</span>
                <span className="font-medium text-[#1E242B]">{formatIQD(detailTarget.labor_price)}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">الإجمالي</span>
                <span className="text-base font-bold text-emerald-700">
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
        title="تأكيد حذف فاتورة البيع"
        subtitle="عند الحذف سيتم عكس المبلغ والوزن تلقائياً في صندوق الكاش وصندوق الوزن."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#475569]">
            هل أنت متأكد من حذف فاتورة الزبون{' '}
            <strong className="text-[#1E242B]">{deleteTarget?.customer_name}</strong> بمبلغ{' '}
            <strong className="text-emerald-700">
              {deleteTarget ? formatIQD(deleteTarget.total_amount) : ''}
            </strong>{' '}
            ووزن{' '}
            <strong className="text-[#9A6F08]">
              {deleteTarget ? formatGrams(deleteTarget.weight) : ''}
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
