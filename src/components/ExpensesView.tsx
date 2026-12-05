'use client';

import React, { useState } from 'react';
import { Check, Plus, Search, Trash2, WalletCards } from 'lucide-react';
import {
  createExpense,
  createExpenseCategory,
  deleteExpense,
} from '@/lib/data-service';
import { formatDateTime, formatIQD, getNowDateTimeLocal } from '@/lib/format';
import { Expense, ExpenseCategory, UserProfile } from '@/types';
import { ModalDialog } from './ui/ModalDialog';

interface ExpensesViewProps {
  user: UserProfile;
  expenses: Expense[];
  categories: ExpenseCategory[];
  onRefresh: () => Promise<void>;
}

export function ExpensesView({
  user,
  expenses,
  categories,
  onRefresh,
}: ExpensesViewProps) {
  const [openModal, setOpenModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  // Modal fields (per user comment order: Notes first, Expense Type dropdown + Add button, Amount, Date)
  const [notes, setNotes] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(getNowDateTimeLocal());

  // Inline add new expense category
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [catError, setCatError] = useState('');

  const canDelete = user.role === 'shop_admin' || user.permissions.delete_invoices;

  const openNew = () => {
    setNotes('');
    setSelectedCategoryId(categories[0]?.id || '');
    setAmount('');
    setExpenseDate(getNowDateTimeLocal());
    setAddingCategory(false);
    setNewCategoryName('');
    setCatError('');
    setOpenModal(true);
  };

  const handleAddCategory = async () => {
    if (!user.shop_id) return;
    setCatError('');
    const res = await createExpenseCategory(user.shop_id, newCategoryName);
    if (res.error || !res.category) {
      setCatError(res.error || 'تعذر إضافة النوع.');
      return;
    }
    await onRefresh();
    setSelectedCategoryId(res.category.id);
    setNewCategoryName('');
    setAddingCategory(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount) || 0;
    const cat = categories.find((c) => c.id === selectedCategoryId);
    if (numAmount <= 0 || !cat) return;

    setSaving(true);
    await createExpense(user, {
      notes,
      categoryId: cat.id,
      categoryName: cat.name,
      amount: numAmount,
      expenseDate: new Date(expenseDate).toISOString(),
    });
    setSaving(false);
    setOpenModal(false);
    await onRefresh();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    await deleteExpense(user, deleteTarget);
    setSaving(false);
    setDeleteTarget(null);
    await onRefresh();
  };

  const filtered = expenses.filter(
    (e) =>
      e.category_name.toLowerCase().includes(search.toLowerCase()) ||
      e.notes.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1E242B]">المصاريف</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            تسجيل مصاريف المحل اليومية — تنقص تلقائياً من صندوق الكاش فقط.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-xl bg-[#9A6F08] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7C5807]"
        >
          <Plus className="h-4 w-4" />
          إضافة مصروف
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث بنوع المصروف أو الملاحظة..."
          className="w-full rounded-xl border border-[#DDD5C7] bg-white py-2.5 pr-10 pl-4 text-sm outline-none focus:border-[#B8860B]"
        />
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="جدول المصاريف"
        className="table-wrapper"
      >
        <table className="responsive-table">
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>نوع المصروف</th>
              <th>الملاحظة</th>
              <th>المبلغ (د.ع)</th>
              <th>بواسطة</th>
              {canDelete && <th>حذف</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={canDelete ? 6 : 5} className="py-12 text-center text-[#64748B]">
                  <WalletCards className="mx-auto mb-2 h-8 w-8 opacity-30" />
                  لا توجد مصاريف مسجلة حتى الآن.
                </td>
              </tr>
            ) : (
              filtered.map((exp) => (
                <tr key={exp.id}>
                  <td data-label="التاريخ" className="text-xs text-[#64748B]">
                    {formatDateTime(exp.expense_date)}
                  </td>
                  <td data-label="نوع المصروف">
                    <span className="rounded-full bg-[#FBF7EB] px-2.5 py-1 text-xs font-semibold text-[#9A6F08]">
                      {exp.category_name}
                    </span>
                  </td>
                  <td data-label="الملاحظة" className="text-sm text-[#1E242B]">
                    {exp.notes || '—'}
                  </td>
                  <td data-label="المبلغ" className="font-bold text-red-700">
                    -{formatIQD(exp.amount)}
                  </td>
                  <td data-label="بواسطة" className="text-xs text-[#64748B]">
                    {exp.created_by_name || '—'}
                  </td>
                  {canDelete && (
                    <td data-label="حذف">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(exp)}
                        aria-label="حذف المصروف"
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

      {/* Add Expense Modal - Exact user-requested field order */}
      <ModalDialog
        open={openModal}
        onClose={() => setOpenModal(false)}
        title="إضافة مصروف جديد"
        subtitle="سيتم خصم مبلغ المصروف تلقائياً من صندوق الكاش فقط."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Field 1: الملاحظة */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              الملاحظة *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="اكتب تفاصيل أو ملاحظة المصروف..."
              className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
            />
          </div>

          {/* Field 2: نوع المصروف + زر الإضافة بجانبه */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              نوع المصروف *
            </label>
            <div className="flex items-center gap-2">
              <select
                required
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                className="flex-1 rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
              >
                {categories.length === 0 && (
                  <option value="">أضف نوع مصروف أولاً...</option>
                )}
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  setAddingCategory((v) => !v);
                  setCatError('');
                }}
                title="إضافة نوع مصروف جديد"
                aria-label="إضافة نوع مصروف جديد"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#B8860B] bg-[#FBF7EB] text-[#9A6F08] transition hover:bg-[#9A6F08] hover:text-white"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>

            {addingCategory && (
              <div className="mt-2.5 rounded-xl border border-[#E8E2D5] bg-[#FAF7F0] p-3">
                <p className="mb-1.5 text-xs font-semibold text-[#475569]">
                  إضافة نوع مصروف جديد للقائمة:
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="مثال: إنترنت، صيانة، ضيافة..."
                    className="flex-1 rounded-lg border border-[#DDD5C7] bg-white px-3 py-1.5 text-sm outline-none focus:border-[#B8860B]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCategory}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#9A6F08] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#7C5807]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    إضافة
                  </button>
                </div>
                {catError && <p className="mt-1.5 text-xs text-red-600">{catError}</p>}
              </div>
            )}
          </div>

          {/* Amount & Date */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                المبلغ (دينار عراقي) *
              </label>
              <input
                type="number"
                required
                min="1"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                التاريخ *
              </label>
              <input
                type="datetime-local"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
              />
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
              disabled={saving || !selectedCategoryId}
              className="rounded-xl bg-[#9A6F08] px-5 py-2 text-sm font-semibold text-white hover:bg-[#7C5807] disabled:opacity-60"
            >
              {saving ? 'جاري الحفظ...' : 'حفظ المصروف'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Confirmation */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="تأكيد حذف المصروف"
        subtitle="سيتم استرجاع المبلغ إلى صندوق الكاش تلقائياً."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#475569]">
            هل أنت متأكد من حذف مصروف{' '}
            <strong className="text-[#1E242B]">{deleteTarget?.category_name}</strong> بمبلغ{' '}
            <strong className="text-red-700">
              {deleteTarget ? formatIQD(deleteTarget.amount) : ''}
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
              {saving ? 'جاري الحذف...' : 'نعم، احذف المصروف'}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
