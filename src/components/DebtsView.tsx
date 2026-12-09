'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  Coins,
  Handshake,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPen,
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
  updateDebtPayment,
  updateDebtRecord,
} from '@/lib/data-service';
import {
  formatDateOnly,
  formatDateTime,
  formatGrams,
  formatIQD,
  formatNumber,
  isWithinDateRange,
} from '@/lib/format';
import {
  DebtAssetType,
  DebtParty,
  DebtPartyType,
  DebtPayment,
  DebtRecord,
  UserProfile,
} from '@/types';
import { ActionMenu } from './ui/ActionMenu';
import { DateFilterBar } from './ui/DateFilterBar';
import { ModalDialog } from './ui/ModalDialog';
import { NumericInput } from './ui/NumericInput';

type DebtAssetFilter = 'all' | 'cash' | 'gold' | 'both';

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
  const [assetFilter, setAssetFilter] = useState<DebtAssetFilter>('all');
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  // Add / Edit Party Modal
  const [openAddParty, setOpenAddParty] = useState(false);
  const [editPartyTarget, setEditPartyTarget] = useState<DebtParty | null>(null);
  const [partyName, setPartyName] = useState('');
  const [partyPhone, setPartyPhone] = useState('');
  const [partyNotes, setPartyNotes] = useState('');
  const [partyError, setPartyError] = useState('');

  // Detail View Filters (Date + Asset Type)
  const [detailAssetFilter, setDetailAssetFilter] = useState<'all' | 'cash' | 'gold'>('all');
  const [detailFromDate, setDetailFromDate] = useState('');
  const [detailToDate, setDetailToDate] = useState('');

  // Mobile Detail Modals for Debt Record & Payment
  const [detailRecordTarget, setDetailRecordTarget] = useState<DebtRecord | null>(null);
  const [detailPaymentTarget, setDetailPaymentTarget] = useState<DebtPayment | null>(null);

  // Add Debt Modal (auto non-editable date & time)
  const [openAddDebt, setOpenAddDebt] = useState(false);
  const [debtType, setDebtType] = useState<DebtAssetType>('gold');
  const [debtAmount, setDebtAmount] = useState('');
  const [debtNotes, setDebtNotes] = useState('');
  const [debtNowPreview, setDebtNowPreview] = useState(() => new Date().toISOString());

  // Edit Debt Record Modal
  const [editRecordTarget, setEditRecordTarget] = useState<DebtRecord | null>(null);
  const [editRecType, setEditRecType] = useState<DebtAssetType>('gold');
  const [editRecAmount, setEditRecAmount] = useState('');
  const [editRecNotes, setEditRecNotes] = useState('');

  // Create / Edit Payment Modal (تسديد دفعة / استلام دفعة)
  const [paymentParty, setPaymentParty] = useState<DebtParty | null>(null);
  const [paymentDebtRecordId, setPaymentDebtRecordId] = useState<string | null>(null);
  const [editPaymentTarget, setEditPaymentTarget] = useState<DebtPayment | null>(null);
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
      .filter((r) =>
        detailAssetFilter === 'all' ? true : r.debt_type === detailAssetFilter
      )
      .filter((r) => isWithinDateRange(r.debt_date, detailFromDate, detailToDate))
      .sort((a, b) => new Date(b.debt_date).getTime() - new Date(a.debt_date).getTime());
  }, [records, selectedParty, detailAssetFilter, detailFromDate, detailToDate]);

  const selectedPartyPayments = useMemo(() => {
    if (!selectedParty) return [];
    return payments
      .filter((p) => p.party_id === selectedParty.id)
      .filter((p) =>
        detailAssetFilter === 'all' ? true : p.payment_type === detailAssetFilter
      )
      .filter((p) => isWithinDateRange(p.payment_date, detailFromDate, detailToDate))
      .sort(
        (a, b) =>
          new Date(b.payment_date).getTime() - new Date(a.payment_date).getTime()
      );
  }, [payments, selectedParty, detailAssetFilter, detailFromDate, detailToDate]);

  const recordAllocationMap = useMemo(() => {
    const map = new Map<
      string,
      { paid: number; remaining: number; isSettled: boolean; hasPayment: boolean }
    >();

    // Group records & payments by (party_id + asset_type)
    const partyIds = new Set<string>();
    for (const r of records) partyIds.add(r.party_id);

    const roundByType = (val: number, type: DebtAssetType) =>
      type === 'gold'
        ? Math.round((val + Number.EPSILON) * 1000) / 1000
        : Math.round((val + Number.EPSILON) * 100) / 100;

    for (const partyId of partyIds) {
      for (const assetType of ['cash', 'gold'] as DebtAssetType[]) {
        // Sort oldest first (FIFO ascending)
        const partyRecs = records
          .filter((r) => r.party_id === partyId && r.debt_type === assetType)
          .sort((a, b) => {
            const diff =
              new Date(a.debt_date).getTime() - new Date(b.debt_date).getTime();
            if (diff !== 0) return diff;
            return (
              new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
            );
          });

        const partyPays = payments
          .filter((p) => p.party_id === partyId && p.payment_type === assetType)
          .sort((a, b) => {
            const diff =
              new Date(a.payment_date).getTime() -
              new Date(b.payment_date).getTime();
            if (diff !== 0) return diff;
            return (
              new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
            );
          });

        for (const r of partyRecs) {
          map.set(r.id, {
            paid: 0,
            remaining: roundByType(r.amount, assetType),
            isSettled: false,
            hasPayment: false,
          });
        }

        // Pass 1: apply targeted payments (linked to a specific debt_record_id)
        let generalPool = 0;
        for (const p of partyPays) {
          if (p.debt_record_id && map.has(p.debt_record_id)) {
            const alloc = map.get(p.debt_record_id)!;
            const take = Math.min(alloc.remaining, p.amount);
            alloc.paid = roundByType(alloc.paid + take, assetType);
            alloc.remaining = roundByType(Math.max(0, alloc.remaining - take), assetType);
            const leftover = roundByType(p.amount - take, assetType);
            if (leftover > 0) {
              generalPool = roundByType(generalPool + leftover, assetType);
            }
          } else {
            generalPool = roundByType(generalPool + p.amount, assetType);
          }
        }

        // Pass 2: FIFO oldest-first allocation for general payments
        for (const r of partyRecs) {
          if (generalPool <= 0) break;
          const alloc = map.get(r.id)!;
          if (alloc.remaining <= 0) continue;
          const take = Math.min(alloc.remaining, generalPool);
          alloc.paid = roundByType(alloc.paid + take, assetType);
          alloc.remaining = roundByType(Math.max(0, alloc.remaining - take), assetType);
          generalPool = roundByType(Math.max(0, generalPool - take), assetType);
        }

        // Finalize flags
        for (const r of partyRecs) {
          const alloc = map.get(r.id)!;
          alloc.isSettled = alloc.remaining <= 0.0001;
          alloc.hasPayment = alloc.paid > 0.0001;
        }
      }
    }

    return map;
  }, [records, payments]);

  const filteredParties = useMemo(() => {
    const q = search.trim().toLowerCase();
    const cleanQPhone = q.replace(/[\s-]/g, '');

    return parties
      .filter((p) => p.party_type === activeTab)
      .filter((p) => {
        if (assetFilter === 'all') return true;
        const t = partyTotalsMap.get(p.id);
        const hasCash = (t?.remCash || 0) > 0;
        const hasGold = (t?.remGold || 0) > 0;
        if (assetFilter === 'cash') return hasCash && !hasGold;
        if (assetFilter === 'gold') return hasGold && !hasCash;
        if (assetFilter === 'both') return hasCash && hasGold;
        return true;
      })
      .filter((p) => {
        if (!q) return true;
        const cleanPhone = (p.phone || '').replace(/[\s-]/g, '').toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          cleanPhone.includes(cleanQPhone) ||
          (p.notes || '').toLowerCase().includes(q)
        );
      });
  }, [parties, activeTab, assetFilter, search, partyTotalsMap]);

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
    setDebtNotes('');
    setDebtNowPreview(new Date().toISOString());
    setOpenAddDebt(true);
  };

  const openEditRecordModal = (rec: DebtRecord) => {
    setEditRecordTarget(rec);
    setEditRecType(rec.debt_type);
    setEditRecAmount(String(rec.amount));
    setEditRecNotes(rec.notes || '');
  };

  const openPaymentModal = (
    party: DebtParty,
    preferredType?: DebtAssetType,
    prefillAmount = '',
    debtRecordId: string | null = null
  ) => {
    const t = partyTotalsMap.get(party.id);
    const autoType: DebtAssetType =
      preferredType ||
      ((t?.remCash || 0) <= 0 && (t?.remGold || 0) > 0 ? 'gold' : 'cash');
    setEditPaymentTarget(null);
    setPaymentDebtRecordId(debtRecordId);
    setPaymentParty(party);
    setPaymentType(autoType);
    setPaymentAmount(prefillAmount);
    setPaymentNotes('');
    setPaymentNowPreview(new Date().toISOString());
  };

  const openEditPaymentModal = (party: DebtParty, payment: DebtPayment) => {
    setEditPaymentTarget(payment);
    setPaymentDebtRecordId(null);
    setPaymentParty(party);
    setPaymentType(payment.payment_type);
    setPaymentAmount(String(payment.amount));
    setPaymentNotes(payment.notes || '');
    setPaymentNowPreview(payment.payment_date);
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
      debtDate: new Date().toISOString(),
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

  const maxPaymentAllowed = useMemo(() => {
    if (!paymentParty) return 0;
    const t = partyTotalsMap.get(paymentParty.id);
    let baseRemaining =
      paymentType === 'gold' ? Math.max(0, t?.remGold || 0) : Math.max(0, t?.remCash || 0);
    // When editing an existing payment of the same type, add its old amount back to the ceiling
    if (editPaymentTarget && editPaymentTarget.payment_type === paymentType) {
      baseRemaining += editPaymentTarget.amount;
    }
    return paymentType === 'gold'
      ? Math.round((baseRemaining + Number.EPSILON) * 1000) / 1000
      : Math.round((baseRemaining + Number.EPSILON) * 100) / 100;
  }, [paymentParty, paymentType, partyTotalsMap, editPaymentTarget]);

  const paymentNumericVal = Number(paymentAmount) || 0;
  const isPaymentOverLimit = paymentNumericVal > maxPaymentAllowed + 0.0001;

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentParty) return;
    const num = Number(paymentAmount) || 0;
    if (num <= 0 || num > maxPaymentAllowed + 0.0001) return;
    setSaving(true);
    if (editPaymentTarget) {
      await updateDebtPayment(user, paymentParty, editPaymentTarget, {
        paymentType,
        amount: num,
        notes: paymentNotes,
      });
    } else {
      await createDebtPayment(user, {
        party: paymentParty,
        paymentType,
        amount: num,
        notes: paymentNotes,
        paymentDate: new Date().toISOString(),
        debtRecordId: paymentDebtRecordId,
      });
    }
    setSaving(false);
    setPaymentParty(null);
    setPaymentDebtRecordId(null);
    setEditPaymentTarget(null);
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

  // Shared Add / Edit Party Modal (works from BOTH List View and Detail View)
  const partyModalElement = (
    <ModalDialog
      open={openAddParty}
      onClose={() => {
        setOpenAddParty(false);
        setEditPartyTarget(null);
      }}
      title={
        editPartyTarget
          ? `تعديل معلومات ${editPartyTarget.party_type === 'creditor' ? 'الدائن' : 'المديون'}`
          : isCreditorTab
          ? 'إضافة دائن جديد (المطلوب علينا)'
          : 'إضافة مديون جديد (المطلوب لنا)'
      }
      subtitle={
        editPartyTarget
          ? 'تحديث الاسم أو رقم الهاتف أو الملاحظات الشخصية.'
          : 'بعد الإضافة اضغط على السطر لتسجيل ديون الذهب أو الكاش.'
      }
    >
      <form onSubmit={handleSaveParty} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
            {editPartyTarget
              ? editPartyTarget.party_type === 'creditor'
                ? 'اسم الدائن *'
                : 'اسم المديون *'
              : isCreditorTab
              ? 'اسم الدائن *'
              : 'اسم المديون *'}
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
            disabled={saving || maxPaymentAllowed <= 0 || isPaymentOverLimit || paymentNumericVal <= 0}
            className="rounded-xl bg-[#9A6F08] px-5 py-2 text-sm font-semibold text-white hover:bg-[#7C5807] disabled:opacity-50"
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
  );

  // Shared Create / Edit Payment Modal
  const paymentModalElement = (
    <ModalDialog
      open={Boolean(paymentParty)}
      onClose={() => {
        setPaymentParty(null);
        setEditPaymentTarget(null);
      }}
      title={
        editPaymentTarget
          ? `تعديل التسديدة — ${paymentParty?.name || ''}`
          : paymentParty?.party_type === 'creditor'
          ? `تسديد دفعة — ${paymentParty?.name || ''}`
          : `استلام دفعة — ${paymentParty?.name || ''}`
      }
      subtitle={
        editPaymentTarget
          ? 'سيتم تحديث الصندوق تلقائياً بالفرق.'
          : paymentParty?.party_type === 'creditor'
          ? 'تسديد جزء أو كامل الدين للدائن (يقل الصندوق المختار تلقائياً).'
          : 'استلام جزء أو كامل الدين من المديون (يزداد الصندوق المختار تلقائياً).'
      }
    >
      <form onSubmit={handleSavePayment} className="space-y-4">
        {/* Field 1: نوع التسديد / الاستلام */}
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
              if (!editPaymentTarget) setPaymentAmount('');
            }}
            className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#B8860B]"
          >
            <option value="cash">كاش</option>
            <option value="gold">ذهب</option>
          </select>
        </div>

        {/* Field 2: المبلغ أو الوزن */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-[#334155]">
              {paymentType === 'gold'
                ? 'الوزن بالغرام *'
                : 'المبلغ (دينار عراقي) *'}
            </label>
            <span className="text-[11px] font-semibold text-[#64748B]">
              الحد الأقصى:{' '}
              <strong className="text-[#1E242B]">
                {paymentType === 'gold'
                  ? formatGrams(maxPaymentAllowed)
                  : formatIQD(maxPaymentAllowed)}
              </strong>
            </span>
          </div>
          <NumericInput
            required
            value={paymentAmount}
            onChange={setPaymentAmount}
            placeholder={paymentType === 'gold' ? '0.00' : '0'}
            className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm outline-none ${
              isPaymentOverLimit
                ? 'border-red-500 focus:border-red-600'
                : 'border-[#DDD5C7] focus:border-[#B8860B]'
            }`}
          />
          {maxPaymentAllowed <= 0 ? (
            <p className="mt-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800">
              لا يوجد رصيد متبقي من نوع ({paymentType === 'gold' ? 'ذهب' : 'كاش'}) للتسديد.
            </p>
          ) : isPaymentOverLimit ? (
            <p className="mt-1.5 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700">
              لا يمكن {paymentParty?.party_type === 'creditor' ? 'تسديد' : 'استلام'} أكثر من المطلوب! الحد الأقصى المسموح:{' '}
              {paymentType === 'gold'
                ? formatGrams(maxPaymentAllowed)
                : formatIQD(maxPaymentAllowed)}
            </p>
          ) : null}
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
          <div className="flex items-center gap-2 rounded-xl border border-[#E8E2D5] bg-[#FAF7F0] px-3.5 py-2.5">
            <Clock className="h-4 w-4 shrink-0 text-[#9A6F08]" />
            <span className="date-text">{formatDateTime(paymentNowPreview)}</span>
          </div>
        </div>

        {/* Live Vault Impact Preview */}
        {paymentParty && !editPaymentTarget && (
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
            onClick={() => {
              setPaymentParty(null);
              setEditPaymentTarget(null);
            }}
            className="rounded-xl border border-[#DDD5C7] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F6F2E8]"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={saving || maxPaymentAllowed <= 0 || isPaymentOverLimit || paymentNumericVal <= 0}
            className="rounded-xl bg-[#9A6F08] px-5 py-2 text-sm font-semibold text-white hover:bg-[#7C5807] disabled:opacity-50"
          >
            {saving
              ? 'جاري الحفظ...'
              : editPaymentTarget
              ? 'حفظ التعديل'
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
        {/* Prominent Clear Back Button */}
        <div>
          <button
            type="button"
            onClick={() => {
              setSelectedPartyId(null);
              setDetailAssetFilter('all');
              setDetailFromDate('');
              setDetailToDate('');
            }}
            className="inline-flex items-center gap-2 rounded-xl border-2 border-[#D4AF37] bg-[#FBF7EB] px-4 py-2 text-sm font-bold text-[#7C5807] shadow-xs transition hover:bg-[#9A6F08] hover:text-white"
          >
            <ArrowRight className="h-4 w-4" />
            <span>
              العودة إلى قائمة{' '}
              {isCreditor ? 'الدائنين (المطلوب علينا)' : 'المديونين (المطلوب لنا)'}
            </span>
          </button>
        </div>

        {/* Person Header & Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-xs">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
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
              <p className="text-sm text-[#475569]">
                {selectedParty.phone ? (
                  <span dir="ltr" className="font-medium">
                    {selectedParty.phone}
                  </span>
                ) : null}
                {selectedParty.phone && selectedParty.notes ? ' • ' : ''}
                {selectedParty.notes}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openEditPartyModal(selectedParty)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DDD5C7] bg-[#FAF7F0] px-3.5 py-2.5 text-sm font-semibold text-[#1E242B] transition hover:border-[#B8860B] hover:bg-[#F4E8C4]/40"
            >
              <UserPen className="h-4 w-4 text-[#9A6F08]" />
              تعديل المعلومات الشخصية
            </button>

            <button
              type="button"
              onClick={() => openPaymentModal(selectedParty)}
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
            <p className="mt-1.5 text-xs text-[#64748B]">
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
            <p className="mt-1.5 text-xs text-[#64748B]">
              الديون: {formatIQD(totals.debtCash)} • المسدد:{' '}
              {formatIQD(totals.paidCash)}
            </p>
          </div>
        </div>

        {/* Filter Bar for Debt & Payment Ledgers (Asset Type + Date Range) */}
        <div className="space-y-2.5 rounded-2xl border border-[#E8E2D5] bg-white p-3.5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#475569]">
              تصفية سجل الديون وسجل التسديد:
            </span>
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'cash', label: 'كاش' },
                  { id: 'gold', label: 'ذهب' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDetailAssetFilter(opt.id)}
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                    detailAssetFilter === opt.id
                      ? 'border-[#9A6F08] bg-[#9A6F08] text-white shadow-xs'
                      : 'border-[#DDD5C7] bg-[#FAF7F0] text-[#475569] hover:border-[#B8860B]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <DateFilterBar
            fromDate={detailFromDate}
            toDate={detailToDate}
            onChange={(f, t) => {
              setDetailFromDate(f);
              setDetailToDate(t);
            }}
          />
        </div>

        {/* Table 1: سجل الديون */}
        <div className="space-y-3">
          <h3 className="text-base font-bold text-[#1E242B]">
            سجل الديون ({formatNumber(selectedPartyRecords.length)})
          </h3>

          {/* Mobile Compact Single-Row Debt List */}
          <div className="overflow-hidden rounded-2xl border border-[#E8E2D5] bg-white sm:hidden">
            {selectedPartyRecords.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#64748B]">
                <Handshake className="mx-auto mb-2 h-8 w-8 opacity-30" />
                لا توجد ديون مطابقة للتصفية.
              </div>
            ) : (
              <div className="divide-y divide-[#F1ECE2]">
                {selectedPartyRecords.map((rec) => {
                  const isGold = rec.debt_type === 'gold';
                  const alloc = recordAllocationMap.get(rec.id) || {
                    paid: 0,
                    remaining: rec.amount,
                    isSettled: false,
                    hasPayment: false,
                  };
                  const isSettled = alloc.isSettled;
                  return (
                    <div
                      key={rec.id}
                      onClick={() => setDetailRecordTarget(rec)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setDetailRecordTarget(rec);
                        }
                      }}
                      className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2.5 transition hover:bg-[#FAF7F0]"
                    >
                      <span className="shrink-0 text-xs font-medium text-[#334155] tabular-nums">
                        {formatDateOnly(rec.debt_date)}
                      </span>
                      <span
                        className={`min-w-0 flex-1 truncate text-center text-xs font-bold ${
                          isGold ? 'text-[#9A6F08]' : 'text-emerald-700'
                        }`}
                      >
                        {isGold
                          ? formatGrams(isSettled ? rec.amount : alloc.remaining)
                          : formatIQD(isSettled ? rec.amount : alloc.remaining)}
                      </span>
                      {isSettled ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          تم التسديد
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openPaymentModal(
                              selectedParty,
                              rec.debt_type,
                              String(alloc.remaining),
                              rec.id
                            );
                          }}
                          className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                        >
                          تسديد
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Desktop & Tablet Debt Table */}
          <div
            tabIndex={0}
            role="region"
            aria-label="جدول الديون"
            className="table-wrapper hidden sm:block"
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
                    const alloc = recordAllocationMap.get(rec.id) || {
                      paid: 0,
                      remaining: rec.amount,
                      isSettled: false,
                      hasPayment: false,
                    };
                    const isSettled = alloc.isSettled;
                    const isLocked = alloc.hasPayment || alloc.isSettled;
                    return (
                      <tr key={rec.id}>
                        <td data-label="التاريخ والوقت" className="date-text">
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
                          <div>
                            {isGold
                              ? formatGrams(isSettled ? rec.amount : alloc.remaining)
                              : formatIQD(isSettled ? rec.amount : alloc.remaining)}
                          </div>
                          {alloc.hasPayment && !isSettled && (
                            <div className="mt-0.5 text-[11px] font-medium text-[#64748B]">
                              الأصل:{' '}
                              {isGold
                                ? formatGrams(rec.amount)
                                : formatIQD(rec.amount)}{' '}
                              • مسدد:{' '}
                              {isGold
                                ? formatGrams(alloc.paid)
                                : formatIQD(alloc.paid)}
                            </div>
                          )}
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
                          <div className="inline-flex items-center gap-1.5">
                            {isSettled ? (
                              <span
                                title="لا يمكن التعديل أو الحذف قبل حذف التسديدة من سجل التسديد"
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                تم التسديد
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  openPaymentModal(
                                    selectedParty,
                                    rec.debt_type,
                                    String(alloc.remaining),
                                    rec.id
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                              >
                                تسديد
                              </button>
                            )}

                            {!isLocked && (
                              <ActionMenu
                                ariaLabel="خيارات الحركة"
                                items={[
                                  {
                                    label: 'تعديل الحركة',
                                    icon: <Pencil className="h-3.5 w-3.5 text-[#9A6F08]" />,
                                    onClick: () => openEditRecordModal(rec),
                                  },
                                  {
                                    label: 'حذف',
                                    icon: <Trash2 className="h-3.5 w-3.5" />,
                                    variant: 'danger',
                                    hidden: !canDelete,
                                    onClick: () => setDeleteRecordTarget(rec),
                                  },
                                ]}
                              />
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

          {/* Mobile Compact Single-Row Payment List */}
          <div className="overflow-hidden rounded-2xl border border-[#E8E2D5] bg-white sm:hidden">
            {selectedPartyPayments.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#64748B]">
                <CheckCircle2 className="mx-auto mb-2 h-8 w-8 opacity-30" />
                لا توجد دفعات تسديد مطابقة للتصفية.
              </div>
            ) : (
              <div className="divide-y divide-[#F1ECE2]">
                {selectedPartyPayments.map((pay) => {
                  const isGold = pay.payment_type === 'gold';
                  return (
                    <button
                      key={pay.id}
                      type="button"
                      onClick={() => setDetailPaymentTarget(pay)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-right transition hover:bg-[#FAF7F0]"
                    >
                      <span className="shrink-0 text-xs font-medium text-[#334155] tabular-nums">
                        {formatDateOnly(pay.payment_date)}
                      </span>
                      <span
                        className={`min-w-0 flex-1 truncate text-center text-xs font-bold ${
                          isGold ? 'text-[#9A6F08]' : 'text-emerald-700'
                        }`}
                      >
                        {isGold ? formatGrams(pay.amount) : formatIQD(pay.amount)}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        {isGold ? 'ذهب' : 'كاش'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Desktop & Tablet Payment Table */}
          <div
            tabIndex={0}
            role="region"
            aria-label="سجل التسديد"
            className="table-wrapper hidden sm:block"
          >
            <table className="responsive-table">
              <thead>
                <tr>
                  <th>التاريخ والوقت</th>
                  <th>النوع</th>
                  <th>المبلغ أو الوزن</th>
                  <th>ملاحظات</th>
                  <th>بواسطة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {selectedPartyPayments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#64748B]">
                      <CheckCircle2 className="mx-auto mb-2 h-8 w-8 opacity-30" />
                      لا توجد دفعات تسديد مسجلة حتى الآن.
                    </td>
                  </tr>
                ) : (
                  selectedPartyPayments.map((pay) => {
                    const isGold = pay.payment_type === 'gold';
                    return (
                      <tr key={pay.id}>
                        <td data-label="التاريخ والوقت" className="date-text">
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
                        <td data-label="إجراءات">
                          <ActionMenu
                            ariaLabel="خيارات التسديدة"
                            items={[
                              {
                                label: 'تعديل التسديدة',
                                icon: <Pencil className="h-3.5 w-3.5 text-[#9A6F08]" />,
                                onClick: () => openEditPaymentModal(selectedParty, pay),
                              },
                              {
                                label: 'حذف الدفعة',
                                icon: <Trash2 className="h-3.5 w-3.5" />,
                                variant: 'danger',
                                hidden: !canDelete,
                                onClick: () => setDeletePaymentTarget(pay),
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
                التاريخ والوقت (تلقائي)
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-[#E8E2D5] bg-[#FAF7F0] px-3.5 py-2.5">
                <Clock className="h-4 w-4 shrink-0 text-[#9A6F08]" />
                <span className="date-text">{formatDateTime(debtNowPreview)}</span>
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

        {/* Mobile Debt Record Details Modal */}
        <ModalDialog
          open={Boolean(detailRecordTarget)}
          onClose={() => setDetailRecordTarget(null)}
          title="تفاصيل حركة الدين"
          subtitle={detailRecordTarget ? formatDateTime(detailRecordTarget.debt_date) : ''}
        >
          {detailRecordTarget && (() => {
            const isGold = detailRecordTarget.debt_type === 'gold';
            const alloc = recordAllocationMap.get(detailRecordTarget.id) || {
              paid: 0,
              remaining: detailRecordTarget.amount,
              isSettled: false,
              hasPayment: false,
            };
            const isSettled = alloc.isSettled;
            const isLocked = alloc.hasPayment || alloc.isSettled;
            return (
              <div className="space-y-4 text-sm">
                <div className="divide-y divide-[#F1ECE2] rounded-xl border border-[#E8E2D5] bg-[#FCFBF8] px-3.5">
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-xs text-[#64748B]">نوع الدين</span>
                    <span className="font-bold text-[#1E242B]">
                      {isGold ? 'ذهب' : 'كاش'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-xs text-[#64748B]">
                      {isGold ? 'الوزن الأصلي' : 'المبلغ الأصلي'}
                    </span>
                    <span className="font-semibold text-[#1E242B]">
                      {isGold
                        ? formatGrams(detailRecordTarget.amount)
                        : formatIQD(detailRecordTarget.amount)}
                    </span>
                  </div>
                  {alloc.hasPayment && (
                    <div className="flex items-center justify-between py-2.5">
                      <span className="text-xs text-[#64748B]">المسدد</span>
                      <span className="font-semibold text-emerald-700">
                        {isGold
                          ? formatGrams(alloc.paid)
                          : formatIQD(alloc.paid)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-xs text-[#64748B]">المتبقي</span>
                    <span
                      className={`text-base font-bold ${
                        isGold ? 'text-[#9A6F08]' : 'text-emerald-700'
                      }`}
                    >
                      {isGold
                        ? formatGrams(alloc.remaining)
                        : formatIQD(alloc.remaining)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-xs text-[#64748B]">الحالة</span>
                    <span
                      className={`font-bold ${
                        isSettled ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {isSettled
                        ? 'تم التسديد'
                        : alloc.hasPayment
                        ? 'مسدد جزئياً'
                        : 'غير مسدد'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-xs text-[#64748B]">التاريخ والوقت</span>
                    <span className="date-text">
                      {formatDateTime(detailRecordTarget.debt_date)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-xs text-[#64748B]">ملاحظات</span>
                    <span className="text-xs text-[#334155]">
                      {detailRecordTarget.notes || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-xs text-[#64748B]">بواسطة</span>
                    <span className="text-xs text-[#334155]">
                      {detailRecordTarget.created_by_name || '—'}
                    </span>
                  </div>
                </div>

                {isLocked && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                    لا يمكن تعديل أو حذف هذا الدين لأنه مرتبط بتسديدة؛ احذف التسديدة أولاً من سجل التسديد لإرجاع حالته.
                  </p>
                )}

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  {!isSettled && (
                    <button
                      type="button"
                      onClick={() => {
                        const rec = detailRecordTarget;
                        setDetailRecordTarget(null);
                        openPaymentModal(
                          selectedParty,
                          rec.debt_type,
                          String(alloc.remaining),
                          rec.id
                        );
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      تسديد
                    </button>
                  )}
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => {
                        const rec = detailRecordTarget;
                        setDetailRecordTarget(null);
                        openEditRecordModal(rec);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#B8860B] bg-[#FBF7EB] px-4 py-2 text-xs font-bold text-[#7C5807] hover:bg-[#9A6F08] hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      تعديل
                    </button>
                  )}
                  {!isLocked && canDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        const rec = detailRecordTarget;
                        setDetailRecordTarget(null);
                        setDeleteRecordTarget(rec);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      حذف
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </ModalDialog>

        {/* Mobile Payment Details Modal */}
        <ModalDialog
          open={Boolean(detailPaymentTarget)}
          onClose={() => setDetailPaymentTarget(null)}
          title="تفاصيل التسديدة"
          subtitle={detailPaymentTarget ? formatDateTime(detailPaymentTarget.payment_date) : ''}
        >
          {detailPaymentTarget && (() => {
            const isGold = detailPaymentTarget.payment_type === 'gold';
            return (
              <div className="space-y-4 text-sm">
                <div className="divide-y divide-[#F1ECE2] rounded-xl border border-[#E8E2D5] bg-[#FCFBF8] px-3.5">
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-xs text-[#64748B]">النوع</span>
                    <span className="font-bold text-[#1E242B]">
                      {isGold ? 'ذهب' : 'كاش'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-xs text-[#64748B]">المبلغ أو الوزن</span>
                    <span
                      className={`text-base font-bold ${
                        isGold ? 'text-[#9A6F08]' : 'text-emerald-700'
                      }`}
                    >
                      {isGold
                        ? formatGrams(detailPaymentTarget.amount)
                        : formatIQD(detailPaymentTarget.amount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-xs text-[#64748B]">التاريخ والوقت</span>
                    <span className="date-text">
                      {formatDateTime(detailPaymentTarget.payment_date)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-xs text-[#64748B]">ملاحظات</span>
                    <span className="text-xs text-[#334155]">
                      {detailPaymentTarget.notes || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-xs text-[#64748B]">بواسطة</span>
                    <span className="text-xs text-[#334155]">
                      {detailPaymentTarget.created_by_name || '—'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const pay = detailPaymentTarget;
                      setDetailPaymentTarget(null);
                      openEditPaymentModal(selectedParty, pay);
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
                        const pay = detailPaymentTarget;
                        setDetailPaymentTarget(null);
                        setDeletePaymentTarget(pay);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      حذف
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </ModalDialog>

        {partyModalElement}
        {paymentModalElement}
      </div>
    );
  }

  // ============================================================================
  // Main View: Two Sections + Asset Filter + Single-Row List with Portal Menu
  // ============================================================================
  const filterOptions: { id: DebtAssetFilter; label: string }[] = isCreditorTab
    ? [
        { id: 'all', label: 'الكل' },
        { id: 'cash', label: 'الذين يطلبون كاش' },
        { id: 'gold', label: 'الذين يطلبون ذهب' },
        { id: 'both', label: 'الذين يطلبون ذهب و كاش' },
      ]
    : [
        { id: 'all', label: 'الكل' },
        { id: 'cash', label: 'الي نطلبهم كاش' },
        { id: 'gold', label: 'الي نطلبهم ذهب' },
        { id: 'both', label: 'الي نطلبهم كاش و ذهب' },
      ];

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
            setAssetFilter('all');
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
            setAssetFilter('all');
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

      {/* Section Header, Search (Name & Phone) & Asset Filter Pills */}
      <div className="space-y-3">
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
                  ? 'ابحث باسم الدائن أو رقم الهاتف...'
                  : 'ابحث باسم المديون أو رقم الهاتف...'
              }
              className="w-full rounded-xl border border-[#DDD5C7] bg-white py-2.5 pr-10 pl-4 text-sm outline-none focus:border-[#B8860B]"
            />
          </div>
        </div>

        {/* Asset Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {filterOptions.map((opt) => {
            const active = assetFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAssetFilter(opt.id)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-[#9A6F08] bg-[#9A6F08] text-white shadow-xs'
                    : 'border-[#DDD5C7] bg-white text-[#475569] hover:border-[#B8860B] hover:bg-[#FAF7F0]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Single-Row Parties List */}
      {filteredParties.length === 0 ? (
        <div className="rounded-2xl border border-[#E8E2D5] bg-white py-14 text-center text-[#64748B]">
          <Handshake className="mx-auto mb-2 h-9 w-9 opacity-30" />
          <p className="text-sm">
            {search || assetFilter !== 'all'
              ? 'لا توجد نتائج مطابقة للبحث أو التصفية المحددة.'
              : isCreditorTab
              ? 'لا يوجد دائنون مسجلون حتى الآن.'
              : 'لا يوجد مديونون مسجلون حتى الآن.'}
          </p>
          {!search && assetFilter === 'all' && (
            <button
              type="button"
              onClick={openNewPartyModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#9A6F08] px-4 py-2 text-xs font-semibold text-white hover:bg-[#7C5807]"
            >
              <Plus className="h-4 w-4" />
              {isCreditorTab ? 'إضافة أول دائن' : 'إضافة أول مديون'}
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[#F1ECE2] rounded-2xl border border-[#E8E2D5] bg-white">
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
                  <div className="flex min-w-0 items-center gap-2">
                    <p className="truncate text-sm font-bold text-[#1E242B]">
                      {party.name}
                    </p>
                    {party.phone && (
                      <span
                        dir="ltr"
                        className="hidden shrink-0 text-xs text-[#64748B] sm:inline"
                      >
                        ({party.phone})
                      </span>
                    )}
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

                {/* Portal 3-Option Menu Button */}
                <div className="shrink-0">
                  <ActionMenu
                    ariaLabel="خيارات الحساب"
                    items={[
                      {
                        label: isCreditorTab ? 'تسديد دفعة' : 'استلام دفعة',
                        icon: <CheckCircle2 className="h-3.5 w-3.5" />,
                        variant: 'primary',
                        onClick: () => openPaymentModal(party),
                      },
                      {
                        label: 'تعديل',
                        icon: <Pencil className="h-3.5 w-3.5 text-[#9A6F08]" />,
                        onClick: () => openEditPartyModal(party),
                      },
                      {
                        label: 'حذف',
                        icon: <Trash2 className="h-3.5 w-3.5" />,
                        variant: 'danger',
                        hidden: !canDelete,
                        onClick: () => setDeletePartyTarget(party),
                      },
                    ]}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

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

      {partyModalElement}
      {paymentModalElement}
    </div>
  );
}
