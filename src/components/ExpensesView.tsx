'use client';

import React, { useState } from 'react';
import { Check, Clock, Pencil, Plus, Search, Trash2, WalletCards } from 'lucide-react';
import {
  createExpense,
  createExpenseCategory,
  deleteExpense,
  updateExpense,
} from '@/lib/data-service';
import {
  formatDateOnly,
  formatDateTime,
  formatIQD,
  formatNumber,
  getMonthStartDateLocal,
  getTodayDateLocal,
  isWithinDateRange,
} from '@/lib/format';
import { Expense, ExpenseCategory, UserProfile } from '@/types';
import { ActionMenu } from './ui/ActionMenu';
import { DateFilterBar } from './ui/DateFilterBar';
import { ModalDialog } from './ui/ModalDialog';
import { NumericInput } from './ui/NumericInput';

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
  const [editTarget, setEditTarget] = useState<Expense | null>(null);
  const [detailTarget, setDetailTarget] = useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState(() => getMonthStartDateLocal());
  const [toDate, setToDate] = useState(() => getTodayDateLocal());
  const [saving, setSaving] = useState(false);

  // Modal fields (per user comment order: Notes first, Expense Type dropdown + Add button, Amount, Date)
  const [notes, setNotes] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [autoNowPreview, setAutoNowPreview] = useState(() => new Date().toISOString());

  // Inline add new expense category
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [catError, setCatError] = useState('');

  const canDelete = user.role === 'shop_admin' || user.permissions.delete_invoices;

  const openNew = () => {
    setEditTarget(null);
    setNotes('');
    setSelectedCategoryId(categories[0]?.id || '');
    setAmount('');
    setAutoNowPreview(new Date().toISOString());
    setAddingCategory(false);
    setNewCategoryName('');
    setCatError('');
    setOpenModal(true);
  };

  const openEdit = (exp: Expense) => {
    setEditTarget(exp);
    setNotes(exp.notes || '');
    const matchedCat =
      categories.find((c) => c.id === exp.category_id) ||
      categories.find((c) => c.name === exp.category_name);
    setSelectedCategoryId(matchedCat?.id || categories[0]?.id || '');
    setAmount(String(exp.amount));
    setAutoNowPreview(exp.expense_date);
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
    if (editTarget) {
      await updateExpense(user, editTarget, {
        notes,
        categoryId: cat.id,
        categoryName: cat.name,
        amount: numAmount,
      });
    } else {
      await createExpense(user, {
        notes,
        categoryId: cat.id,
        categoryName: cat.name,
        amount: numAmount,
        expenseDate: new Date().toISOString(),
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
    await deleteExpense(user, deleteTarget);
    setSaving(false);
    setDeleteTarget(null);
    await onRefresh();
  };

  const filtered = expenses.filter(
    (e) =>
      isWithinDateRange(e.expense_date, fromDate, toDate) &&
      (e.category_name.toLowerCase().includes(search.toLowerCase()) ||
        e.notes.toLowerCase().includes(search.toLowerCase()))
  );

  const totalExpenses = filtered.reduce((acc, exp) => acc + exp.amount, 0);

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

      {/* Top Filtered Total Summary */}
      <div className="rounded-2xl border border-red-200 bg-gradient-to-br from-white to-red-50/40 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-sm font-semibold text-[#475569]">
              مجموع المصاريف
            </span>
            <p className="mt-2 text-3xl font-bold text-red-700">
              {formatIQD(totalExpenses)}
            </p>
          </div>
          <div className="text-left">
            <span className="inline-block rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800">
              {formatNumber(filtered.length)} مصروف
            </span>
            <p className="mt-1.5 text-xs text-[#64748B]">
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
            placeholder="ابحث بنوع المصروف أو الملاحظة..."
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
            <WalletCards className="mx-auto mb-2 h-8 w-8 opacity-30" />
            لا توجد مصاريف خلال الفترة المحددة.
          </div>
        ) : (
          <div className="divide-y divide-[#F1ECE2]">
            {filtered.map((exp) => (
              <button
                key={exp.id}
                type="button"
                onClick={() => setDetailTarget(exp)}
                className="flex w-full items-center justify-between gap-1.5 px-2.5 py-3 text-right text-[11px] transition hover:bg-[#FAF7F0]"
              >
                <span className="shrink-0 font-medium text-[#334155] tabular-nums">
                  {formatDateOnly(exp.expense_date)}
                </span>
                <span className="min-w-0 flex-1 truncate font-bold text-[#1E242B]">
                  {exp.notes || exp.created_by_name || '—'}
                </span>
                <span className="shrink-0 rounded-full bg-[#FBF7EB] px-1.5 py-0.5 text-[10px] font-semibold text-[#9A6F08]">
                  {exp.category_name}
                </span>
                <span className="shrink-0 whitespace-nowrap font-bold text-red-700">
                  {formatIQD(exp.amount)}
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
        aria-label="جدول المصاريف"
        className="table-wrapper hidden sm:block"
      >
        <table className="responsive-table">
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>نوع المصروف</th>
              <th>الملاحظة</th>
              <th>المبلغ (د.ع)</th>
              <th>بواسطة</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-[#64748B]">
                  <WalletCards className="mx-auto mb-2 h-8 w-8 opacity-30" />
                  لا توجد مصاريف خلال الفترة المحددة.
                </td>
              </tr>
            ) : (
              filtered.map((exp) => (
                <tr key={exp.id}>
                  <td data-label="التاريخ" className="date-text">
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
                  <td data-label="إجراءات">
                    <ActionMenu
                      ariaLabel="خيارات المصروف"
                      items={[
                        {
                          label: 'تعديل المصروف',
                          icon: <Pencil className="h-3.5 w-3.5 text-[#9A6F08]" />,
                          onClick: () => openEdit(exp),
                        },
                        {
                          label: 'حذف المصروف',
                          icon: <Trash2 className="h-3.5 w-3.5" />,
                          variant: 'danger',
                          hidden: !canDelete,
                          onClick: () => setDeleteTarget(exp),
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

      {/* Add / Edit Expense Modal */}
      <ModalDialog
        open={openModal}
        onClose={() => {
          setOpenModal(false);
          setEditTarget(null);
        }}
        title={editTarget ? 'تعديل المصروف' : 'إضافة مصروف جديد'}
        subtitle={
          editTarget
            ? 'سيتم تحديث صندوق الكاش تلقائياً بفرق المبلغ.'
            : 'سيتم خصم مبلغ المصروف تلقائياً من صندوق الكاش فقط.'
        }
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
              <NumericInput
                required
                value={amount}
                onChange={setAmount}
                placeholder="0"
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                التاريخ والوقت (تلقائي)
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-[#E8E2D5] bg-[#FAF7F0] px-3.5 py-2.5">
                <Clock className="h-4 w-4 shrink-0 text-[#9A6F08]" />
                <span className="date-text">{formatDateTime(autoNowPreview)}</span>
              </div>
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
              {saving
                ? 'جاري الحفظ...'
                : editTarget
                ? 'حفظ التعديل'
                : 'حفظ المصروف'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Mobile Expense Details Modal */}
      <ModalDialog
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title="تفاصيل المصروف"
        subtitle={detailTarget ? formatDateTime(detailTarget.expense_date) : ''}
      >
        {detailTarget && (
          <div className="space-y-4 text-sm">
            <div className="divide-y divide-[#F1ECE2] rounded-xl border border-[#E8E2D5] bg-[#FCFBF8] px-3.5">
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">نوع المصروف</span>
                <span className="rounded-full bg-[#FBF7EB] px-2.5 py-0.5 text-xs font-bold text-[#9A6F08]">
                  {detailTarget.category_name}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">الملاحظة</span>
                <span className="font-semibold text-[#1E242B]">{detailTarget.notes || '—'}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">المبلغ</span>
                <span className="text-base font-bold text-red-700">
                  -{formatIQD(detailTarget.amount)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">التاريخ والوقت</span>
                <span className="date-text">{formatDateTime(detailTarget.expense_date)}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-xs text-[#64748B]">بواسطة</span>
                <span className="text-xs text-[#334155]">{detailTarget.created_by_name || '—'}</span>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const exp = detailTarget;
                  setDetailTarget(null);
                  openEdit(exp);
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
                    const exp = detailTarget;
                    setDetailTarget(null);
                    setDeleteTarget(exp);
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
