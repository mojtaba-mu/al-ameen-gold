'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  Coins,
  Handshake,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  createDebtParty,
  createDebtPayment,
  createDebtRecord,
  deleteDebtParty,
  deleteDebtPayment,
  deleteDebtRecord,
  updateDebtParty,
  updateDebtRecord,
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
  DebtPayment,
  DebtRecord,
  UserProfile,
} from '@/types';
import { ModalDialog } from './ui/ModalDialog';
import { NumericInput } from './ui/NumericInput';

interface DebtsViewProps {
  user: UserProfile;
  parties: DebtParty[];
  records: DebtRecord[];
  payments: DebtPayment[];
  onRefresh: () => Promise<void>;
}

export function DebtsView({
  user,
  parties,
  records,
  payments,
  onRefresh,
}: DebtsViewProps) {
  const [activeTab, setActiveTab] = useState<DebtPartyType>('creditor');
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  // Open dropdown menu IDs (for party list rows & debt record rows)
  const [openPartyMenuId, setOpenPartyMenuId] = useState<string | null>(null);
  const [openRecordMenuId, setOpenRecordMenuId] = useState<string | null>(null);

  // Add / Edit Party Modal
  const [openAddParty, setOpenAddParty] = useState(false);
  const [editPartyTarget, setEditPartyTarget] = useState<DebtParty | null>(null);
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

  // Edit Debt Record Modal
  const [editRecordTarget, setEditRecordTarget] = useState<DebtRecord | null>(null);
  const [editRecType, setEditRecType] = useState<DebtAssetType>('gold');
  const [editRecAmount, setEditRecAmount] = useState('');
  const [editRecNotes, setEditRecNotes] = useState('');

  // Payment / Receipt Modal (تسديد دفعة / استلام دفعة)
  const [paymentParty, setPaymentParty] = useState<DebtParty | null>(null);
  const [paymentType, setPaymentType] = useState<DebtAssetType>('cash');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [paymentNowPreview, setPaymentNowPreview] = useState(() =>
    new Date().toISOString()
  );

  // Delete confirmations
  const [deletePartyTarget, setDeletePartyTarget] = useState<DebtParty | null>(null);
  const [deleteRecordTarget, setDeleteRecordTarget] = useState<DebtRecord | null>(null);
  const [deletePaymentTarget, setDeletePaymentTarget] = useState<DebtPayment | null>(
    null
  );

  const canDelete = user.role === 'shop_admin' || user.permissions.delete_invoices;

  // Close open dropdown menus when clicking anywhere outside
  useEffect(() => {
    if (!openPartyMenuId && !openRecordMenuId) return;
    const handleOutside = () => {
      setOpenPartyMenuId(null);
      setOpenRecordMenuId(null);
    };
    document.addEventListener('click', handleOutside);
    return () => document.removeEventListener('click', handleOutside);
  }, [openPartyMenuId, openRecordMenuId]);

  // Precompute totals per party (debts, payments, remaining)
  const partyTotalsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        debtGold: number;
        debtCash: number;
        paidGold: number;
        paidCash: number;
        remGold: number;
        remCash: number;
        count: number;
      }
    >();

    const ensure = (id: string) => {
      let cur = map.get(id);
      if (!cur) {
        cur = {
          debtGold: 0,
          debtCash: 0,
          paidGold: 0,
          paidCash: 0,
          remGold: 0,
          remCash: 0,
          count: 0,
        };
        map.set(id, cur);
      }
      return cur;
    };

    for (const r of records) {
      const cur = ensure(r.party_id);
      if (r.debt_type === 'gold') cur.debtGold += r.amount;
      else cur.debtCash += r.amount;
      cur.count += 1;
    }

    for (const p of payments) {
      const cur = ensure(p.party_id);
      if (p.payment_type === 'gold') cur.paidGold += p.amount;
      else cur.paidCash += p.amount;
    }

    for (const cur of map.values()) {
      cur.remGold = Math.round((cur.debtGold - cur.paidGold) * 1000) / 1000;
      cur.remCash = Math.round((cur.debtCash - cur.paidCash) * 100) / 100;
    }

    return map;
  }, [records, payments]);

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
        bucket.gold += t.remGold;
        bucket.cash += t.remCash;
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

  const selectedPartyPayments = useMemo(() => {
    if (!selectedParty) return [];
    return payments
      .filter((p) => p.party_id === selectedParty.id)
      .sort(
        (a, b) =>
          new Date(b.payment_date).getTime() - new Date(a.payment_date).getTime()
      );
  }, [payments, selectedParty]);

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

  // Modal Openers
  const openNewPartyModal = () => {
    setEditPartyTarget(null);
    setPartyName('');
    setPartyPhone('');
    setPartyNotes('');
    setPartyError('');
    setOpenAddParty(true);
  };

  const openEditPartyModal = (party: DebtParty) => {
    setEditPartyTarget(party);
    setPartyName(party.name);
    setPartyPhone(party.phone || '');
    setPartyNotes(party.notes || '');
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

  const openEditRecordModal = (rec: DebtRecord) => {
    setEditRecordTarget(rec);
    setEditRecType(rec.debt_type);
    setEditRecAmount(String(rec.amount));
    setEditRecNotes(rec.notes || '');
  };

  const openPaymentModal = (party: DebtParty, preferredType: DebtAssetType = 'cash') => {
    setPaymentParty(party);
    setPaymentType(preferredType);
    setPaymentAmount('');
    setPaymentNotes('');
    setPaymentNowPreview(new Date().toISOString());
  };

  // Handlers
  const handleSaveParty = async (e: React.FormEvent) => {
    e.preventDefault();
    setPartyError('');
    if (!partyName.trim()) {
      setPartyError('يرجى إدخال الاسم.');
      return;
    }
    setSaving(true);
    const res = editPartyTarget
      ? await updateDebtParty(user, editPartyTarget.id, {
          name: partyName,
          phone: partyPhone,
          notes: partyNotes,
        })
      : await createDebtParty(user, {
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
    setEditPartyTarget(null);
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

  const handleUpdateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParty || !editRecordTarget) return;
    const num = Number(editRecAmount) || 0;
    if (num <= 0) return;
    setSaving(true);
    await updateDebtRecord(user, selectedParty, editRecordTarget, {
      debtType: editRecType,
      amount: num,
      notes: editRecNotes,
    });
    setSaving(false);
    setEditRecordTarget(null);
    await onRefresh();
  };

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentParty) return;
    const num = Number(paymentAmount) || 0;
    if (num <= 0) return;
    setSaving(true);
    await createDebtPayment(user, {
      party: paymentParty,
      paymentType,
      amount: num,
      notes: paymentNotes,
      paymentDate: new Date().toISOString(),
    });
    setSaving(false);
    setPaymentParty(null);
    await onRefresh();
  };

  const handleConfirmDeleteParty = async () => {
    if (!deletePartyTarget) return;
    setSaving(true);
    const partyRecs = records.filter((r) => r.party_id === deletePartyTarget.id);
    const partyPays = payments.filter((p) => p.party_id === deletePartyTarget.id);
    await deleteDebtParty(user, deletePartyTarget, partyRecs, partyPays);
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

  const handleConfirmDeletePayment = async () => {
    if (!deletePaymentTarget || !selectedParty) return;
    setSaving(true);
    await deleteDebtPayment(user, selectedParty, deletePaymentTarget);
    setSaving(false);
    setDeletePaymentTarget(null);
    await onRefresh();
  };

  const isCreditorTab = activeTab === 'creditor';

  // Shared Payment / Receipt Modal (used from both List View and Detail View)
  const paymentModalElement = (
    <ModalDialog
      open={Boolean(paymentParty)}
      onClose={() => setPaymentParty(null)}
      title={
        paymentParty?.party_type === 'creditor'
          ? `تسديد دفعة — ${paymentParty?.name || ''}`
          : `استلام دفعة — ${paymentParty?.name || ''}`
      }
      subtitle={
        paymentParty?.party_type === 'creditor'
          ? 'تسديد جزء أو كامل الدين للدائن (يقل الصندوق المختار تلقائياً).'
          : 'استلام جزء أو كامل الدين من المديون (يزداد الصندوق المختار تلقائياً).'
      }
    >
      <form onSubmit={handleCreatePayment} className="space-y-4">
        {/* Field 1: نوع التسديد / الاستلام (ذهب أو كاش) */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
            {paymentParty?.party_type === 'creditor'
              ? 'نوع التسديد (ذهب أو كاش) *'
              : 'نوع الاستلام (ذهب أو كاش) *'}
          </label>
          <select
            autoFocus
            value={paymentType}
            onChange={(e) => {
              setPaymentType(e.target.value as DebtAssetType);
              setPaymentAmount('');
            }}
            className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#B8860B]"
          >
            <option value="cash">كاش</option>
            <option value="gold">ذهب</option>
          </select>
        </div>

        {/* Field 2: المبلغ أو الوزن */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
            {paymentType === 'gold'
              ? 'الوزن بالغرام *'
              : 'المبلغ (دينار عراقي) *'}
          </label>
          <NumericInput
            required
            value={paymentAmount}
            onChange={setPaymentAmount}
            placeholder={paymentType === 'gold' ? '0.00' : '0'}
            className="w-full rounded-xl border border-[#DDD5C7] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
          />
        </div>

        {/* Field 3: ملاحظة اختيارية */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
            ملاحظة (اختياري)
          </label>
          <textarea
            rows={2}
            value={paymentNotes}
            onChange={(e) => setPaymentNotes(e.target.value)}
            placeholder="أي ملاحظة عن الدفعة..."
            className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2 text-sm outline-none focus:border-[#B8860B]"
          />
        </div>

        {/* Field 4: التاريخ والوقت تلقائي لا يمكن تغييره */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
            التاريخ والوقت (تلقائي)
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-[#E8E2D5] bg-[#FAF7F0] px-3.5 py-2.5 text-xs font-medium text-[#475569]">
            <Clock className="h-4 w-4 shrink-0 text-[#9A6F08]" />
            <span>{formatDateTime(paymentNowPreview)}</span>
          </div>
        </div>

        {/* Live Vault Impact Preview */}
        {paymentParty && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
              paymentParty.party_type === 'creditor'
                ? 'border-red-200 bg-red-50 text-red-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            {(() => {
              const val = Number(paymentAmount) || 0;
              const formatted =
                paymentType === 'gold' ? formatGrams(val) : formatIQD(val);
              const vaultLabel =
                paymentType === 'gold' ? 'صندوق الوزن (الذهب)' : 'صندوق الكاش';
              return paymentParty.party_type === 'creditor'
                ? `الأثر على الصندوق: -${formatted} (يقل ${vaultLabel})`
                : `الأثر على الصندوق: +${formatted} (يزداد ${vaultLabel})`;
            })()}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setPaymentParty(null)}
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
              : paymentParty?.party_type === 'creditor'
              ? 'تأكيد التسديد'
              : 'تأكيد الاستلام'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );

  // ============================================================================
  // Detail View for a Selected Creditor or Debtor
  // ============================================================================
  if (selectedParty) {
    const isCreditor = selectedParty.party_type === 'creditor';
    const totals = partyTotalsMap.get(selectedParty.id) || {
      debtGold: 0,
      debtCash: 0,
      paidGold: 0,
      paidCash: 0,
      remGold: 0,
      remCash: 0,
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
              العودة إلى قائمة{' '}
              {isCreditor ? 'الدائنين (المطلوب علينا)' : 'المديونين (المطلوب لنا)'}
            </button>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <h2 className="text-2xl font-bold text-[#1E242B]">
                {selectedParty.name}
              </h2>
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
                {selectedParty.phone ? (
                  <span dir="ltr">{selectedParty.phone}</span>
                ) : null}
                {selectedParty.phone && selectedParty.notes ? ' • ' : ''}
                {selectedParty.notes}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openPaymentModal(selectedParty, 'cash')}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-600 hover:text-white"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isCreditor ? 'تسديد دفعة' : 'استلام دفعة'}
            </button>

            <button
              type="button"
              onClick={openNewDebtModal}
              className="inline-flex items-center gap-2 rounded-xl bg-[#9A6F08] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7C5807]"
            >
              <Plus className="h-4 w-4" />
              إضافة دين
            </button>
          </div>
        </div>

        {/* Person Remaining Balance Cards */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#E8E2D5] bg-gradient-to-br from-white to-[#FBF7EB] p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#475569]">
                المتبقي (الذهب)
              </span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F4E8C4] text-[#9A6F08]">
                <Coins className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#9A6F08]">
              {formatGrams(totals.remGold)}
            </p>
            <p className="mt-1.5 text-[11px] text-[#64748B]">
              الديون: {formatGrams(totals.debtGold)} • المسدد:{' '}
              {formatGrams(totals.paidGold)}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8E2D5] bg-gradient-to-br from-white to-emerald-50/40 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#475569]">
                المتبقي (الكاش)
              </span>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Banknote className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-emerald-700">
              {formatIQD(totals.remCash)}
            </p>
            <p className="mt-1.5 text-[11px] text-[#64748B]">
              الديون: {formatIQD(totals.debtCash)} • المسدد:{' '}
              {formatIQD(totals.paidCash)}
            </p>
          </div>
        </div>

        {/* Table 1: سجل الديون */}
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
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {selectedPartyRecords.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#64748B]">
                      <Handshake className="mx-auto mb-2 h-8 w-8 opacity-30" />
                      لا توجد ديون مسجلة لهذا الشخص حتى الآن.
                    </td>
                  </tr>
                ) : (
                  selectedPartyRecords.map((rec) => {
                    const isGold = rec.debt_type === 'gold';
                    const menuOpen = openRecordMenuId === rec.id;
                    return (
                      <tr key={rec.id}>
                        <td
                          data-label="التاريخ والوقت"
                          className="text-xs text-[#64748B]"
                        >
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
                          {isGold
                            ? formatGrams(rec.amount)
                            : formatIQD(rec.amount)}
                        </td>
                        <td
                          data-label="ملاحظات"
                          className="max-w-[220px] text-xs text-[#475569]"
                        >
                          {rec.notes || '—'}
                        </td>
                        <td
                          data-label="بواسطة"
                          className="text-xs text-[#64748B]"
                        >
                          {rec.created_by_name || '—'}
                        </td>
                        <td data-label="إجراءات">
                          <div className="relative inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                openPaymentModal(selectedParty, rec.debt_type)
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-emerald-700"
                            >
                              تسديد
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenRecordMenuId(menuOpen ? null : rec.id);
                              }}
                              aria-label="خيارات الحركة"
                              className="rounded-lg border border-[#E8E2D5] p-1 text-[#475569] transition hover:bg-[#F5F1E8]"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>

                            {menuOpen && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute left-0 top-full z-30 mt-1 w-36 overflow-hidden rounded-xl border border-[#E8E2D5] bg-white py-1 shadow-lg"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenRecordMenuId(null);
                                    openEditRecordModal(rec);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-right text-xs font-medium text-[#1E242B] hover:bg-[#FAF7F0]"
                                >
                                  <Pencil className="h-3.5 w-3.5 text-[#9A6F08]" />
                                  تعديل الحركة
                                </button>
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenRecordMenuId(null);
                                      setDeleteRecordTarget(rec);
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-right text-xs font-medium text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    حذف
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Table 2: سجل التسديد */}
        <div className="space-y-3 pt-2">
          <h3 className="text-base font-bold text-[#1E242B]">
            سجل التسديد ({formatNumber(selectedPartyPayments.length)})
          </h3>

          <div
            tabIndex={0}
            role="region"
            aria-label="سجل التسديد"
            className="table-wrapper"
          >
            <table className="responsive-table">
              <thead>
                <tr>
                  <th>التاريخ والوقت</th>
                  <th>النوع</th>
                  <th>المبلغ أو الوزن</th>
                  <th>ملاحظات</th>
                  <th>بواسطة</th>
                  {canDelete && <th>حذف</th>}
                </tr>
              </thead>
              <tbody>
                {selectedPartyPayments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canDelete ? 6 : 5}
                      className="py-10 text-center text-[#64748B]"
                    >
                      <CheckCircle2 className="mx-auto mb-2 h-8 w-8 opacity-30" />
                      لا توجد دفعات تسديد مسجلة حتى الآن.
                    </td>
                  </tr>
                ) : (
                  selectedPartyPayments.map((pay) => {
                    const isGold = pay.payment_type === 'gold';
                    return (
                      <tr key={pay.id}>
                        <td
                          data-label="التاريخ والوقت"
                          className="text-xs text-[#64748B]"
                        >
                          {formatDateTime(pay.payment_date)}
                        </td>
                        <td data-label="النوع">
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
                          data-label="المبلغ أو الوزن"
                          className={`font-bold ${
                            isGold ? 'text-[#9A6F08]' : 'text-emerald-700'
                          }`}
                        >
                          {isGold
                            ? formatGrams(pay.amount)
                            : formatIQD(pay.amount)}
                        </td>
                        <td
                          data-label="ملاحظات"
                          className="max-w-[220px] text-xs text-[#475569]"
                        >
                          {pay.notes || '—'}
                        </td>
                        <td
                          data-label="بواسطة"
                          className="text-xs text-[#64748B]"
                        >
                          {pay.created_by_name || '—'}
                        </td>
                        {canDelete && (
                          <td data-label="حذف">
                            <button
                              type="button"
                              onClick={() => setDeletePaymentTarget(pay)}
                              aria-label="حذف الدفعة"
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

        {/* Edit Debt Record Modal */}
        <ModalDialog
          open={Boolean(editRecordTarget)}
          onClose={() => setEditRecordTarget(null)}
          title="تعديل حركة الدين"
          subtitle="سيتم تحديث الصندوق تلقائياً بالفرق عند تعديل القيمة أو النوع."
        >
          <form onSubmit={handleUpdateRecord} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                نوع الدين *
              </label>
              <select
                value={editRecType}
                onChange={(e) => setEditRecType(e.target.value as DebtAssetType)}
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#B8860B]"
              >
                <option value="gold">ذهب</option>
                <option value="cash">كاش</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                {editRecType === 'gold'
                  ? 'الوزن المدان (غرام) *'
                  : 'المبلغ المدان (دينار عراقي) *'}
              </label>
              <NumericInput
                required
                value={editRecAmount}
                onChange={setEditRecAmount}
                placeholder={editRecType === 'gold' ? '0.00' : '0'}
                className="w-full rounded-xl border border-[#DDD5C7] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                ملاحظات (اختياري)
              </label>
              <textarea
                rows={2}
                value={editRecNotes}
                onChange={(e) => setEditRecNotes(e.target.value)}
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditRecordTarget(null)}
                className="rounded-xl border border-[#DDD5C7] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F6F2E8]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#9A6F08] px-5 py-2 text-sm font-semibold text-white hover:bg-[#7C5807] disabled:opacity-60"
              >
                {saving ? 'جاري التعديل...' : 'حفظ التعديل'}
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

        {/* Delete Payment Confirmation */}
        <ModalDialog
          open={Boolean(deletePaymentTarget)}
          onClose={() => setDeletePaymentTarget(null)}
          title="تأكيد حذف الدفعة"
          subtitle="سيتم حذف هذه الدفعة وعكس أثرها تلقائياً في الصندوق."
        >
          <div className="space-y-4">
            <p className="text-sm text-[#475569]">
              هل أنت متأكد من حذف الدفعة بقيمة{' '}
              <strong className="text-[#1E242B]">
                {deletePaymentTarget
                  ? deletePaymentTarget.payment_type === 'gold'
                    ? formatGrams(deletePaymentTarget.amount)
                    : formatIQD(deletePaymentTarget.amount)
                  : ''}
              </strong>
              ؟
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setDeletePaymentTarget(null)}
                className="rounded-xl border border-[#DDD5C7] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F6F2E8]"
              >
                تراجع
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmDeletePayment}
                className="rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {saving ? 'جاري الحذف...' : 'نعم، احذف الدفعة'}
              </button>
            </div>
          </div>
        </ModalDialog>

        {paymentModalElement}
      </div>
    );
  }

  // ============================================================================
  // Main View: Two Sections + Single-Row List with 3-Option Menu
  // ============================================================================
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1E242B]">
            الدائنين و المديونين
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">
            إدارة حسابات الدائنين (المطلوب علينا) والمديونين (المطلوب لنا) وربطها بالصناديق.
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
                الدائنين{' '}
                <span className="text-sm font-semibold text-red-700">
                  (المطلوب علينا)
                </span>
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
              <span className="text-[#64748B]">المتبقي ذهب:</span>
              <p className="mt-0.5 text-sm font-bold text-[#9A6F08]">
                {formatGrams(sectionTotals.creditor.gold)}
              </p>
            </div>
            <div>
              <span className="text-[#64748B]">المتبقي كاش:</span>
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
                المديونين{' '}
                <span className="text-sm font-semibold text-emerald-700">
                  (المطلوب لنا)
                </span>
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
              <span className="text-[#64748B]">المتبقي ذهب:</span>
              <p className="mt-0.5 text-sm font-bold text-[#9A6F08]">
                {formatGrams(sectionTotals.debtor.gold)}
              </p>
            </div>
            <div>
              <span className="text-[#64748B]">المتبقي كاش:</span>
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
          {isCreditorTab
            ? 'قائمة الدائنين (المطلوب علينا)'
            : 'قائمة المديونين (المطلوب لنا)'}{' '}
          ({formatNumber(filteredParties.length)})
        </h3>
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isCreditorTab
                ? 'ابحث باسم الدائن أو الهاتف...'
                : 'ابحث باسم المديون أو الهاتف...'
            }
            className="w-full rounded-xl border border-[#DDD5C7] bg-white py-2.5 pr-10 pl-4 text-sm outline-none focus:border-[#B8860B]"
          />
        </div>
      </div>

      {/* Single-Row Parties List */}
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
        <div className="rounded-2xl border border-[#E8E2D5] bg-white divide-y divide-[#F1ECE2]">
          {filteredParties.map((party) => {
            const totals = partyTotalsMap.get(party.id) || {
              debtGold: 0,
              debtCash: 0,
              paidGold: 0,
              paidCash: 0,
              remGold: 0,
              remCash: 0,
              count: 0,
            };
            const menuOpen = openPartyMenuId === party.id;
            return (
              <div
                key={party.id}
                onClick={() => setSelectedPartyId(party.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedPartyId(party.id);
                  }
                }}
                className="flex cursor-pointer items-center justify-between gap-2 px-3.5 py-3 transition hover:bg-[#FAF7F0] sm:px-5"
              >
                {/* Name & Totals in a single clean row */}
                <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#1E242B]">
                      {party.name}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5 text-xs sm:gap-4 sm:text-sm">
                    <span className="whitespace-nowrap font-bold text-[#9A6F08]">
                      {formatGrams(totals.remGold)}
                    </span>
                    <span
                      className={`whitespace-nowrap font-bold ${
                        isCreditorTab ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {formatIQD(totals.remCash)}
                    </span>
                  </div>
                </div>

                {/* 3-Option Menu Button */}
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenPartyMenuId(menuOpen ? null : party.id);
                    }}
                    aria-label="خيارات"
                    className="rounded-lg border border-transparent p-1.5 text-[#475569] transition hover:border-[#E8E2D5] hover:bg-white"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>

                  {menuOpen && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute left-0 top-full z-30 mt-1 w-40 overflow-hidden rounded-xl border border-[#E8E2D5] bg-white py-1 shadow-lg"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setOpenPartyMenuId(null);
                          openPaymentModal(party, 'cash');
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-right text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isCreditorTab ? 'تسديد دفعة' : 'استلام دفعة'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setOpenPartyMenuId(null);
                          openEditPartyModal(party);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-right text-xs font-medium text-[#1E242B] hover:bg-[#FAF7F0]"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[#9A6F08]" />
                        تعديل
                      </button>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenPartyMenuId(null);
                            setDeletePartyTarget(party);
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-right text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          حذف
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Creditor / Debtor Modal */}
      <ModalDialog
        open={openAddParty}
        onClose={() => {
          setOpenAddParty(false);
          setEditPartyTarget(null);
        }}
        title={
          editPartyTarget
            ? `تعديل بيانات ${editPartyTarget.party_type === 'creditor' ? 'الدائن' : 'المديون'}`
            : isCreditorTab
            ? 'إضافة دائن جديد (المطلوب علينا)'
            : 'إضافة مديون جديد (المطلوب لنا)'
        }
        subtitle={
          editPartyTarget
            ? 'تحديث الاسم أو رقم الهاتف أو الملاحظات.'
            : 'بعد الإضافة اضغط على السطر لتسجيل ديون الذهب أو الكاش.'
        }
      >
        <form onSubmit={handleSaveParty} className="space-y-4">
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
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {partyError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setOpenAddParty(false);
                setEditPartyTarget(null);
              }}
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
                : editPartyTarget
                ? 'حفظ التعديل'
                : isCreditorTab
                ? 'حفظ الدائن'
                : 'حفظ المديون'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Party Confirmation */}
      <ModalDialog
        open={Boolean(deletePartyTarget)}
        onClose={() => setDeletePartyTarget(null)}
        title="تأكيد الحذف"
        subtitle="سيتم حذف هذا الشخص مع جميع ديونه ودفعاته وعكس أثرها تلقائياً في الصناديق."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#475569]">
            هل أنت متأكد من حذف{' '}
            <strong className="text-[#1E242B]">{deletePartyTarget?.name}</strong>{' '}
            وكافة سجلات ديونه وتسديداته؟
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

      {paymentModalElement}
    </div>
  );
}
