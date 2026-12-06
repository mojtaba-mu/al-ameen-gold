'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  ChevronLeft,
  Clock,
  Coins,
  Handshake,
  Plus,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  createDebtParty,
  createDebtRecord,
  deleteDebtParty,
  deleteDebtRecord,
} from '@/lib/data-service';
import {
  combineDateWithCurrentTime,
  formatDateTime,
  formatGrams,
  formatIQD,
  formatNumber,
  formatTimeOnly,
  getTodayDateLocal,
} from '@/lib/format';
import {
  DebtAssetType,
  DebtParty,
  DebtPartyType,
  DebtRecord,
  UserProfile,
} from '@/types';
import { ModalDialog } from './ui/ModalDialog';
import { NumericInput } from './ui/NumericInput';

interface DebtsViewProps {
  user: UserProfile;
  parties: DebtParty[];
  records: DebtRecord[];
  onRefresh: () => Promise<void>;
}

export function DebtsView({
  user,
  parties,
  records,
  onRefresh,
}: DebtsViewProps) {
  const [activeTab, setActiveTab] = useState<DebtPartyType>('creditor');
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  // Add Party Modal
  const [openAddParty, setOpenAddParty] = useState(false);
  const [partyName, setPartyName] = useState('');
  const [partyPhone, setPartyPhone] = useState('');
  const [partyNotes, setPartyNotes] = useState('');
  const [partyError, setPartyError] = useState('');

  // Add Debt Modal
  const [openAddDebt, setOpenAddDebt] = useState(false);
  const [debtType, setDebtType] = useState<DebtAssetType>('gold');
  const [debtAmount, setDebtAmount] = useState('');
  const [debtDate, setDebtDate] = useState(getTodayDateLocal());
  const [debtNotes, setDebtNotes] = useState('');
  const [autoTimePreview, setAutoTimePreview] = useState(formatTimeOnly());

  // Delete confirmations
  const [deletePartyTarget, setDeletePartyTarget] = useState<DebtParty | null>(null);
  const [deleteRecordTarget, setDeleteRecordTarget] = useState<DebtRecord | null>(null);

  const canDelete = user.role === 'shop_admin' || user.permissions.delete_invoices;

  // Precompute totals per party and per section
  const partyTotalsMap = useMemo(() => {
    const map = new Map<string, { gold: number; cash: number; count: number }>();
    for (const r of records) {
      const current = map.get(r.party_id) || { gold: 0, cash: 0, count: 0 };
      if (r.debt_type === 'gold') {
        current.gold += r.amount;
      } else {
        current.cash += r.amount;
      }
      current.count += 1;
      map.set(r.party_id, current);
    }
    return map;
  }, [records]);

  const sectionTotals = useMemo(() => {
    const res = {
      creditor: { people: 0, gold: 0, cash: 0 },
      debtor: { people: 0, gold: 0, cash: 0 },
    };
    for (const p of parties) {
      const bucket = res[p.party_type];
      bucket.people += 1;
      const t = partyTotalsMap.get(p.id);
      if (t) {
        bucket.gold += t.gold;
        bucket.cash += t.cash;
      }
    }
    return res;
  }, [parties, partyTotalsMap]);

  const selectedParty = useMemo(
    () => parties.find((p) => p.id === selectedPartyId) || null,
    [parties, selectedPartyId]
  );

  const selectedPartyRecords = useMemo(() => {
    if (!selectedParty) return [];
    return records
      .filter((r) => r.party_id === selectedParty.id)
      .sort((a, b) => new Date(b.debt_date).getTime() - new Date(a.debt_date).getTime());
  }, [records, selectedParty]);

  const filteredParties = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parties
      .filter((p) => p.party_type === activeTab)
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.phone.includes(q) ||
          p.notes.toLowerCase().includes(q)
      );
  }, [parties, activeTab, search]);

  const openNewPartyModal = () => {
    setPartyName('');
    setPartyPhone('');
    setPartyNotes('');
    setPartyError('');
    setOpenAddParty(true);
  };

  const openNewDebtModal = () => {
    setDebtType('gold');
    setDebtAmount('');
    setDebtDate(getTodayDateLocal());
    setDebtNotes('');
    setAutoTimePreview(formatTimeOnly(new Date()));
    setOpenAddDebt(true);
  };

  const handleCreateParty = async (e: React.FormEvent) => {
    e.preventDefault();
    setPartyError('');
    if (!partyName.trim()) {
      setPartyError('يرجى إدخال الاسم.');
      return;
    }
    setSaving(true);
    const res = await createDebtParty(user, {
      partyType: activeTab,
      name: partyName,
      phone: partyPhone,
      notes: partyNotes,
    });
    setSaving(false);
    if (res.error) {
      setPartyError(res.error);
      return;
    }
    setOpenAddParty(false);
    await onRefresh();
  };

  const handleCreateDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParty) return;
    const num = Number(debtAmount) || 0;
    if (num <= 0) return;
    setSaving(true);
    await createDebtRecord(user, {
      party: selectedParty,
      debtType,
      amount: num,
      notes: debtNotes,
      debtDate: combineDateWithCurrentTime(debtDate),
    });
    setSaving(false);
    setOpenAddDebt(false);
    await onRefresh();
  };

  const handleConfirmDeleteParty = async () => {
    if (!deletePartyTarget) return;
    setSaving(true);
    const partyRecs = records.filter((r) => r.party_id === deletePartyTarget.id);
    await deleteDebtParty(user, deletePartyTarget, partyRecs);
    setSaving(false);
    if (selectedPartyId === deletePartyTarget.id) {
      setSelectedPartyId(null);
    }
    setDeletePartyTarget(null);
    await onRefresh();
  };

  const handleConfirmDeleteRecord = async () => {
    if (!deleteRecordTarget || !selectedParty) return;
    setSaving(true);
    await deleteDebtRecord(user, selectedParty, deleteRecordTarget);
    setSaving(false);
    setDeleteRecordTarget(null);
    await onRefresh();
  };

  const isCreditorTab = activeTab === 'creditor';

  // ============================================================================
  // Detail View for a Selected Creditor or Debtor
  // ============================================================================
  if (selectedParty) {
    const isCreditor = selectedParty.party_type === 'creditor';
    const totals = partyTotalsMap.get(selectedParty.id) || {
      gold: 0,
      cash: 0,
      count: 0,
    };

    return (
      <div className="space-y-6">
        {/* Back & Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setSelectedPartyId(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A6F08] hover:underline"
            >
              <ArrowRight className="h-4 w-4" />
              العودة إلى قائمة {isCreditor ? 'الدائنين (المطلوب علينا)' : 'المديونين (المطلوب لنا)'}
            </button>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <h2 className="text-2xl font-bold text-[#1E242B]">{selectedParty.name}</h2>
              <span
                className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                  isCreditor
                    ? 'bg-red-50 text-red-700'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {isCreditor ? 'دائن (المطلوب علينا)' : 'مديون (المطلوب لنا)'}
              </span>
            </div>
            {(selectedParty.phone || selectedParty.notes) && (
              <p className="text-sm text-[#64748B]">
                {selectedParty.phone ? <span dir="ltr">{selectedParty.phone}</span> : null}
                {selectedParty.phone && selectedParty.notes ? ' • ' : ''}
                {selectedParty.notes}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={openNewDebtModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#9A6F08] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7C5807]"
          >
            <Plus className="h-4 w-4" />
            إضافة دين
          </button>
        </div>

        {/* Person Totals */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#E8E2D5] bg-gradient-to-br from-white to-[#FBF7EB] p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#475569]">إجمالي دين الذهب</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4E8C4] text-[#9A6F08]">
                <Coins className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#9A6F08]">
              {formatGrams(totals.gold)}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8E2D5] bg-gradient-to-br from-white to-emerald-50/40 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#475569]">إجمالي دين الكاش</span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Banknote className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-emerald-700">
              {formatIQD(totals.cash)}
            </p>
          </div>
        </div>

        {/* Debts Table */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-[#1E242B]">
            سجل الديون ({formatNumber(selectedPartyRecords.length)})
          </h3>

          <div
            tabIndex={0}
            role="region"
            aria-label="جدول الديون"
            className="table-wrapper"
          >
            <table className="responsive-table">
              <thead>
                <tr>
                  <th>التاريخ والوقت</th>
                  <th>نوع الدين</th>
                  <th>الوزن / المبلغ المدان</th>
                  <th>ملاحظات</th>
                  <th>بواسطة</th>
                  {canDelete && <th>حذف</th>}
                </tr>
              </thead>
              <tbody>
                {selectedPartyRecords.length === 0 ? (
                  <tr>
                    <td colSpan={canDelete ? 6 : 5} className="py-12 text-center text-[#64748B]">
                      <Handshake className="mx-auto mb-2 h-8 w-8 opacity-30" />
                      لا توجد ديون مسجلة لهذا الشخص حتى الآن. اضغط على &quot;إضافة دين&quot; للتسجيل.
                    </td>
                  </tr>
                ) : (
                  selectedPartyRecords.map((rec) => {
                    const isGold = rec.debt_type === 'gold';
                    return (
                      <tr key={rec.id}>
                        <td data-label="التاريخ والوقت" className="text-xs text-[#64748B]">
                          {formatDateTime(rec.debt_date)}
                        </td>
                        <td data-label="نوع الدين">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              isGold
                                ? 'bg-[#FBF7EB] text-[#9A6F08]'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {isGold ? (
                              <Coins className="h-3.5 w-3.5" />
                            ) : (
                              <Banknote className="h-3.5 w-3.5" />
                            )}
                            {isGold ? 'ذهب' : 'كاش'}
                          </span>
                        </td>
                        <td
                          data-label={isGold ? 'الوزن المدان' : 'المبلغ المدان'}
                          className={`font-bold ${
                            isGold ? 'text-[#9A6F08]' : 'text-emerald-700'
                          }`}
                        >
                          {isGold ? formatGrams(rec.amount) : formatIQD(rec.amount)}
                        </td>
                        <td data-label="ملاحظات" className="max-w-[220px] text-xs text-[#475569]">
                          {rec.notes || '—'}
                        </td>
                        <td data-label="بواسطة" className="text-xs text-[#64748B]">
                          {rec.created_by_name || '—'}
                        </td>
                        {canDelete && (
                          <td data-label="حذف">
                            <button
                              type="button"
                              onClick={() => setDeleteRecordTarget(rec)}
                              aria-label="حذف الدين"
                              className="rounded-lg p-1.5 text-red-600 transition hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Debt Modal */}
        <ModalDialog
          open={openAddDebt}
          onClose={() => setOpenAddDebt(false)}
          title={`إضافة دين — ${selectedParty.name}`}
          subtitle={isCreditor ? 'دائن (المطلوب علينا)' : 'مديون (المطلوب لنا)'}
        >
          <form onSubmit={handleCreateDebt} className="space-y-4">
            {/* Field 1: نوع الدين (ذهب أو كاش) */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                نوع الدين *
              </label>
              <select
                autoFocus
                value={debtType}
                onChange={(e) => {
                  setDebtType(e.target.value as DebtAssetType);
                  setDebtAmount('');
                }}
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#B8860B]"
              >
                <option value="gold">ذهب</option>
                <option value="cash">كاش</option>
              </select>
            </div>

            {/* Field 2: الوزن المدان (إذا ذهب) أو المبلغ المدان (إذا كاش) */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                {debtType === 'gold'
                  ? 'الوزن المدان (غرام) *'
                  : 'المبلغ المدان (دينار عراقي) *'}
              </label>
              <NumericInput
                required
                value={debtAmount}
                onChange={setDebtAmount}
                placeholder={debtType === 'gold' ? '0.00' : '0'}
                className="w-full rounded-xl border border-[#DDD5C7] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>

            {/* Field 3: التاريخ (تلقائي لليوم مع إمكانية التحديد) + الوقت تلقائي */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                التاريخ *
              </label>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <input
                  type="date"
                  required
                  value={debtDate}
                  onChange={(e) => setDebtDate(e.target.value)}
                  className="sm:col-span-2 w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
                />
                <div className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E8E2D5] bg-[#FAF7F0] px-3 py-2 text-xs font-medium text-[#475569]">
                  <Clock className="h-3.5 w-3.5 text-[#9A6F08]" />
                  <span>الوقت تلقائي ({autoTimePreview})</span>
                </div>
              </div>
            </div>

            {/* Vault Impact Preview */}
            <div
              className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
                isCreditor
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              {(() => {
                const val = Number(debtAmount) || 0;
                const formatted =
                  debtType === 'gold' ? formatGrams(val) : formatIQD(val);
                const vaultLabel =
                  debtType === 'gold' ? 'صندوق الوزن (الذهب)' : 'صندوق الكاش';
                return isCreditor
                  ? `الأثر على الصندوق: +${formatted} (يزداد ${vaultLabel})`
                  : `الأثر على الصندوق: -${formatted} (يقل ${vaultLabel})`;
              })()}
            </div>

            {/* Optional Notes */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                ملاحظات (اختياري)
              </label>
              <textarea
                rows={2}
                value={debtNotes}
                onChange={(e) => setDebtNotes(e.target.value)}
                placeholder="أي تفاصيل إضافية عن الدين..."
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOpenAddDebt(false)}
                className="rounded-xl border border-[#DDD5C7] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F6F2E8]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#9A6F08] px-5 py-2 text-sm font-semibold text-white hover:bg-[#7C5807] disabled:opacity-60"
              >
                {saving ? 'جاري الحفظ...' : 'حفظ الدين'}
              </button>
            </div>
          </form>
        </ModalDialog>

        {/* Delete Record Confirmation */}
        <ModalDialog
          open={Boolean(deleteRecordTarget)}
          onClose={() => setDeleteRecordTarget(null)}
          title="تأكيد حذف الدين"
          subtitle="سيتم إزالة هذا القيد وعكس أثره تلقائياً في الصندوق."
        >
          <div className="space-y-4">
            <p className="text-sm text-[#475569]">
              هل أنت متأكد من حذف قيد الدين بقيمة{' '}
              <strong className="text-[#1E242B]">
                {deleteRecordTarget
                  ? deleteRecordTarget.debt_type === 'gold'
                    ? formatGrams(deleteRecordTarget.amount)
                    : formatIQD(deleteRecordTarget.amount)
                  : ''}
              </strong>
              ؟
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setDeleteRecordTarget(null)}
                className="rounded-xl border border-[#DDD5C7] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F6F2E8]"
              >
                تراجع
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmDeleteRecord}
                className="rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {saving ? 'جاري الحذف...' : 'نعم، احذف الدين'}
              </button>
            </div>
          </div>
        </ModalDialog>
      </div>
    );
  }

  // ============================================================================
  // Main View: Two Sections — الدائنين (المطلوب علينا) & المديونين (المطلوب لنا)
  // ============================================================================
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1E242B]">الدائنين و المديونين</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            إدارة حسابات الدائنين (المطلوب علينا) والمديونين (المطلوب لنا) سواء بالذهب أو الكاش.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewPartyModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#9A6F08] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7C5807]"
        >
          <UserPlus className="h-4 w-4" />
          {isCreditorTab ? 'إضافة دائن' : 'إضافة مديون'}
        </button>
      </div>

      {/* Two Section Selector Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => {
            setActiveTab('creditor');
            setSearch('');
          }}
          className={`rounded-2xl border-2 p-5 text-right transition ${
            isCreditorTab
              ? 'border-red-600 bg-white shadow-md'
              : 'border-[#E8E2D5] bg-white/80 hover:border-red-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#1E242B]">
                الدائنين <span className="text-sm font-semibold text-red-700">(المطلوب علينا)</span>
              </h3>
              <p className="mt-0.5 text-xs text-[#64748B]">
                عدد الدائنين: {formatNumber(sectionTotals.creditor.people)}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-700">
              <Handshake className="h-6 w-6" />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#F1ECE2] pt-3 text-xs">
            <div>
              <span className="text-[#64748B]">إجمالي الذهب:</span>
              <p className="mt-0.5 text-sm font-bold text-[#9A6F08]">
                {formatGrams(sectionTotals.creditor.gold)}
              </p>
            </div>
            <div>
              <span className="text-[#64748B]">إجمالي الكاش:</span>
              <p className="mt-0.5 text-sm font-bold text-red-700">
                {formatIQD(sectionTotals.creditor.cash)}
              </p>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('debtor');
            setSearch('');
          }}
          className={`rounded-2xl border-2 p-5 text-right transition ${
            !isCreditorTab
              ? 'border-emerald-600 bg-white shadow-md'
              : 'border-[#E8E2D5] bg-white/80 hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#1E242B]">
                المديونين <span className="text-sm font-semibold text-emerald-700">(المطلوب لنا)</span>
              </h3>
              <p className="mt-0.5 text-xs text-[#64748B]">
                عدد المديونين: {formatNumber(sectionTotals.debtor.people)}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Handshake className="h-6 w-6" />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#F1ECE2] pt-3 text-xs">
            <div>
              <span className="text-[#64748B]">إجمالي الذهب:</span>
              <p className="mt-0.5 text-sm font-bold text-[#9A6F08]">
                {formatGrams(sectionTotals.debtor.gold)}
              </p>
            </div>
            <div>
              <span className="text-[#64748B]">إجمالي الكاش:</span>
              <p className="mt-0.5 text-sm font-bold text-emerald-700">
                {formatIQD(sectionTotals.debtor.cash)}
              </p>
            </div>
          </div>
        </button>
      </div>

      {/* Section Header & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-[#1E242B]">
          {isCreditorTab ? 'قائمة الدائنين (المطلوب علينا)' : 'قائمة المديونين (المطلوب لنا)'} (
          {formatNumber(filteredParties.length)})
        </h3>
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isCreditorTab ? 'ابحث باسم الدائن أو الهاتف...' : 'ابحث باسم المديون أو الهاتف...'
            }
            className="w-full rounded-xl border border-[#DDD5C7] bg-white py-2.5 pr-10 pl-4 text-sm outline-none focus:border-[#B8860B]"
          />
        </div>
      </div>

      {/* Parties List */}
      {filteredParties.length === 0 ? (
        <div className="rounded-2xl border border-[#E8E2D5] bg-white py-14 text-center text-[#64748B]">
          <Handshake className="mx-auto mb-2 h-9 w-9 opacity-30" />
          <p className="text-sm">
            {isCreditorTab
              ? 'لا يوجد دائنون مسجلون حتى الآن.'
              : 'لا يوجد مديونون مسجلون حتى الآن.'}
          </p>
          <button
            type="button"
            onClick={openNewPartyModal}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#9A6F08] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7C5807]"
          >
            <Plus className="h-4 w-4" />
            {isCreditorTab ? 'إضافة أول دائن' : 'إضافة أول مديون'}
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredParties.map((party) => {
            const totals = partyTotalsMap.get(party.id) || {
              gold: 0,
              cash: 0,
              count: 0,
            };
            return (
              <div
                key={party.id}
                className="group flex flex-col justify-between rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-xs transition hover:border-[#B8860B] hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedPartyId(party.id)}
                    className="flex-1 text-right"
                  >
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-bold text-[#1E242B] group-hover:text-[#9A6F08]">
                        {party.name}
                      </h4>
                      <span className="rounded-full bg-[#F5F1E8] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                        {formatNumber(totals.count)} دين
                      </span>
                    </div>
                    {party.phone && (
                      <p className="mt-1 text-xs text-[#64748B]" dir="ltr">
                        {party.phone}
                      </p>
                    )}
                    {party.notes && (
                      <p className="mt-1 text-xs text-[#64748B] line-clamp-1">{party.notes}</p>
                    )}
                  </button>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => setDeletePartyTarget(party)}
                      aria-label="حذف"
                      className="rounded-lg p-1.5 text-red-600 transition hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1ECE2] pt-3.5">
                  <div className="flex flex-wrap gap-4 text-xs">
                    <div>
                      <span className="text-[#64748B]">الذهب: </span>
                      <strong className="text-[#9A6F08]">{formatGrams(totals.gold)}</strong>
                    </div>
                    <div>
                      <span className="text-[#64748B]">الكاش: </span>
                      <strong className={isCreditorTab ? 'text-red-700' : 'text-emerald-700'}>
                        {formatIQD(totals.cash)}
                      </strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedPartyId(party.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#FBF7EB] px-3 py-1.5 text-xs font-semibold text-[#9A6F08] transition hover:bg-[#9A6F08] hover:text-white"
                  >
                    <span>فتح الحساب والديون</span>
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Creditor / Debtor Modal */}
      <ModalDialog
        open={openAddParty}
        onClose={() => setOpenAddParty(false)}
        title={isCreditorTab ? 'إضافة دائن جديد (المطلوب علينا)' : 'إضافة مديون جديد (المطلوب لنا)'}
        subtitle="بعد الإضافة يمكنك الدخول على الحساب وتسجيل ديون الذهب أو الكاش."
      >
        <form onSubmit={handleCreateParty} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              {isCreditorTab ? 'اسم الدائن *' : 'اسم المديون *'}
            </label>
            <input
              type="text"
              required
              autoFocus
              value={partyName}
              onChange={(e) => setPartyName(e.target.value)}
              placeholder="الاسم الكامل"
              className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              رقم الهاتف (اختياري)
            </label>
            <input
              type="tel"
              dir="ltr"
              value={partyPhone}
              onChange={(e) => setPartyPhone(e.target.value)}
              placeholder="0770xxxxxxx"
              className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-left text-sm outline-none focus:border-[#B8860B]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              ملاحظات (اختياري)
            </label>
            <textarea
              rows={2}
              value={partyNotes}
              onChange={(e) => setPartyNotes(e.target.value)}
              placeholder="أي ملاحظات إضافية..."
              className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2 text-sm outline-none focus:border-[#B8860B]"
            />
          </div>

          {partyError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{partyError}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpenAddParty(false)}
              className="rounded-xl border border-[#DDD5C7] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F6F2E8]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#9A6F08] px-5 py-2 text-sm font-semibold text-white hover:bg-[#7C5807] disabled:opacity-60"
            >
              {saving ? 'جاري الحفظ...' : isCreditorTab ? 'حفظ الدائن' : 'حفظ المديون'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Party Confirmation */}
      <ModalDialog
        open={Boolean(deletePartyTarget)}
        onClose={() => setDeletePartyTarget(null)}
        title="تأكيد الحذف"
        subtitle="سيتم حذف هذا الشخص مع جميع ديونه وعكس أثرها تلقائياً في الصناديق."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#475569]">
            هل أنت متأكد من حذف{' '}
            <strong className="text-[#1E242B]">{deletePartyTarget?.name}</strong> وكافة سجلات
            ديونه؟
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setDeletePartyTarget(null)}
              className="rounded-xl border border-[#DDD5C7] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F6F2E8]"
            >
              تراجع
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleConfirmDeleteParty}
              className="rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {saving ? 'جاري الحذف...' : 'نعم، احذف'}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
