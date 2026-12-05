'use client';

import React, { useState } from 'react';
import { Plus, Receipt, Search, Trash2 } from 'lucide-react';
import { createSalesInvoice, deleteSalesInvoice } from '@/lib/data-service';
import {
  formatDateTime,
  formatGrams,
  formatIQD,
  getNowDateTimeLocal,
} from '@/lib/format';
import { SalesInvoice, UserProfile } from '@/types';
import { ModalDialog } from './ui/ModalDialog';

interface SalesViewProps {
  user: UserProfile;
  invoices: SalesInvoice[];
  onRefresh: () => Promise<void>;
}

export function SalesView({ user, invoices, onRefresh }: SalesViewProps) {
  const [openModal, setOpenModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SalesInvoice | null>(null);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  // Form fields
  const [invoiceDate, setInvoiceDate] = useState(getNowDateTimeLocal());
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [weight, setWeight] = useState('');
  const [gramPrice, setGramPrice] = useState('');
  const [laborPrice, setLaborPrice] = useState('');

  const w = Number(weight) || 0;
  const g = Number(gramPrice) || 0;
  const l = Number(laborPrice) || 0;
  // المعادلة المعتمدة من المستخدم: الوزن × سعر الغرام الواحد × سعر الأجور
  const previewTotal = w * g * l;

  const canDelete = user.role === 'shop_admin' || user.permissions.delete_invoices;

  const openNew = () => {
    setInvoiceDate(getNowDateTimeLocal());
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setNotes('');
    setWeight('');
    setGramPrice('');
    setLaborPrice('');
    setOpenModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || w <= 0 || g <= 0 || l <= 0) return;
    setSaving(true);
    await createSalesInvoice(user, {
      invoiceDate: new Date(invoiceDate).toISOString(),
      customerName,
      customerPhone,
      customerAddress,
      notes,
      weight: w,
      gramPrice: g,
      laborPrice: l,
    });
    setSaving(false);
    setOpenModal(false);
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
      inv.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      inv.customer_phone.includes(search) ||
      inv.notes.toLowerCase().includes(search.toLowerCase())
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

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم الزبون، الرقم، أو الملاحظات..."
          className="w-full rounded-xl border border-[#DDD5C7] bg-white py-2.5 pr-10 pl-4 text-sm outline-none focus:border-[#B8860B]"
        />
      </div>

      {/* Table */}
      <div
        tabIndex={0}
        role="region"
        aria-label="جدول فواتير البيع"
        className="table-wrapper"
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
              {canDelete && <th>حذف</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={canDelete ? 9 : 8} className="py-12 text-center text-[#64748B]">
                  <Receipt className="mx-auto mb-2 h-8 w-8 opacity-30" />
                  لا توجد فواتير بيع مسجلة حتى الآن.
                </td>
              </tr>
            ) : (
              filtered.map((inv) => (
                <tr key={inv.id}>
                  <td data-label="التاريخ" className="text-xs text-[#64748B]">
                    {formatDateTime(inv.invoice_date)}
                  </td>
                  <td data-label="اسم الزبون" className="font-semibold text-[#1E242B]">
                    {inv.customer_name}
                  </td>
                  <td data-label="الرقم والعنوان" className="text-xs text-[#475569]">
                    <div>{inv.customer_phone || '—'}</div>
                    <div className="text-[#64748B]">{inv.customer_address || '—'}</div>
                  </td>
                  <td data-label="الوزن" className="font-semibold text-[#9A6F08]">
                    {formatGrams(inv.weight)}
                  </td>
                  <td data-label="سعر الغرام">{formatIQD(inv.gram_price)}</td>
                  <td data-label="سعر الأجور">{inv.labor_price}</td>
                  <td data-label="الإجمالي" className="font-bold text-emerald-700">
                    {formatIQD(inv.total_amount)}
                  </td>
                  <td data-label="ملاحظات" className="max-w-[180px] text-xs text-[#475569]">
                    {inv.notes || '—'}
                  </td>
                  {canDelete && (
                    <td data-label="حذف">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(inv)}
                        aria-label="حذف الفاتورة"
                        className="rounded-lg p-1.5 text-red-600 transition hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create Sales Invoice Modal */}
      <ModalDialog
        open={openModal}
        onClose={() => setOpenModal(false)}
        title="إنشاء فاتورة بيع جديدة"
        subtitle="النتيجة تُضاف تلقائياً إلى صندوق الكاش ويُخصم الوزن من صندوق الذهب."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                التاريخ (تلقائي)
              </label>
              <input
                type="datetime-local"
                required
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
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

          {/* 3 Empty Numeric Fields: Weight * Gram Price * Labor Price */}
          <div className="grid gap-3 rounded-2xl border border-[#EAE2D3] bg-[#FAF7F0] p-3.5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                الوزن (غرام) *
              </label>
              <input
                type="number"
                required
                min="0.001"
                step="any"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-[#DDD5C7] bg-white px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                سعر الغرام الواحد *
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="any"
                value={gramPrice}
                onChange={(e) => setGramPrice(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-[#DDD5C7] bg-white px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                سعر الأجور *
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="any"
                value={laborPrice}
                onChange={(e) => setLaborPrice(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-[#DDD5C7] bg-white px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
          </div>

          {/* Live Preview */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm">
            <span className="font-medium text-emerald-900">
              الناتج (الوزن × سعر الغرام × سعر الأجور):
            </span>
            <span className="text-lg font-bold text-emerald-700">
              {formatIQD(previewTotal)}
            </span>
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
              {saving ? 'جاري الحفظ...' : 'حفظ فاتورة البيع'}
            </button>
          </div>
        </form>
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
