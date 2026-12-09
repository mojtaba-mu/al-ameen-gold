'use client';

import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Coins,
  PlusCircle,
  Search,
} from 'lucide-react';
import { adjustVaultBalance } from '@/lib/data-service';
import {
  formatDateTime,
  formatGrams,
  formatIQD,
  formatNumber,
  getNowDateTimeLocal,
  getSourceTypeLabel,
  isWithinDateRange,
} from '@/lib/format';
import {
  Shop,
  UserProfile,
  VaultDirection,
  VaultTransaction,
  VaultType,
} from '@/types';
import { DateFilterBar } from './ui/DateFilterBar';
import { ModalDialog } from './ui/ModalDialog';
import { NumericInput } from './ui/NumericInput';

interface VaultsViewProps {
  user: UserProfile;
  shop: Shop;
  transactions: VaultTransaction[];
  onRefresh: () => Promise<void>;
}

export function VaultsView({
  user,
  shop,
  transactions,
  onRefresh,
}: VaultsViewProps) {
  const [selectedVault, setSelectedVault] = useState<VaultType>('cash');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [openAdjust, setOpenAdjust] = useState(false);
  const [saving, setSaving] = useState(false);

  // Manual adjust fields
  const [adjDirection, setAdjDirection] = useState<VaultDirection>('in');
  const [adjAmount, setAdjAmount] = useState('');
  const [adjParty, setAdjParty] = useState('');
  const [adjNotes, setAdjNotes] = useState('');
  const [adjDate, setAdjDate] = useState(getNowDateTimeLocal());

  const isAdmin = user.role === 'shop_admin';

  const vaultTxs = transactions
    .filter((t) => t.vault_type === selectedVault)
    .filter((t) => isWithinDateRange(t.tx_date, fromDate, toDate))
    .filter(
      (t) =>
        t.party_name.toLowerCase().includes(search.toLowerCase()) ||
        t.notes.toLowerCase().includes(search.toLowerCase()) ||
        getSourceTypeLabel(t.source_type).includes(search)
    );

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(adjAmount) || 0;
    if (num <= 0 || !user.shop_id) return;
    setSaving(true);
    await adjustVaultBalance({
      shopId: user.shop_id,
      vaultType: selectedVault,
      direction: adjDirection,
      amount: num,
      partyName: adjParty.trim() || 'تعديل يدوي',
      notes: adjNotes.trim(),
      txDate: new Date(adjDate).toISOString(),
      createdByName: user.full_name,
    });
    setSaving(false);
    setOpenAdjust(false);
    setAdjAmount('');
    setAdjParty('');
    setAdjNotes('');
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1E242B]">الصندوق (الخزينة الرئيسية)</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            اضغط على صندوق الكاش أو صندوق الوزن لاستعراض جميع الحركات والتفاصيل.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setAdjDate(getNowDateTimeLocal());
              setOpenAdjust(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-[#B8860B] bg-[#FBF7EB] px-4 py-2 text-sm font-semibold text-[#9A6F08] transition hover:bg-[#9A6F08] hover:text-white"
          >
            <PlusCircle className="h-4 w-4" />
            تغذية / سحب من {selectedVault === 'cash' ? 'صندوق الكاش' : 'صندوق الوزن'}
          </button>
        )}
      </div>

      {/* Vault Selector Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setSelectedVault('cash')}
          className={`group rounded-2xl border-2 p-6 text-right transition ${
            selectedVault === 'cash'
              ? 'border-emerald-600 bg-white shadow-md'
              : 'border-[#E8E2D5] bg-white/80 hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#475569]">صندوق الكاش (دينار عراقي)</span>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Banknote className="h-6 w-6" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-bold text-emerald-700">
            {formatIQD(shop.cash_balance)}
          </p>
          <p className="mt-2 text-xs text-[#64748B]">
            {selectedVault === 'cash'
              ? '✓ يتم عرض سجل حركات صندوق الكاش أدناه'
              : 'اضغط لعرض سجل حركات الكاش'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSelectedVault('gold')}
          className={`group rounded-2xl border-2 p-6 text-right transition ${
            selectedVault === 'gold'
              ? 'border-[#B8860B] bg-white shadow-md'
              : 'border-[#E8E2D5] bg-white/80 hover:border-[#E2C275]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#475569]">صندوق الوزن (الذهب بالغرام)</span>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FBF7EB] text-[#9A6F08]">
              <Coins className="h-6 w-6" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-bold text-[#9A6F08]">
            {formatGrams(shop.gold_balance)}
          </p>
          <p className="mt-2 text-xs text-[#64748B]">
            {selectedVault === 'gold'
              ? '✓ يتم عرض سجل حركات صندوق الوزن أدناه'
              : 'اضغط لعرض سجل حركات الذهب'}
          </p>
        </button>
      </div>

      {/* Ledger Filter */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-[#1E242B]">
            سجل حركات {selectedVault === 'cash' ? 'صندوق الكاش' : 'صندوق الوزن'} (
            {formatNumber(vaultTxs.length)})
          </h3>
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالاسم، الملاحظات، أو نوع العملية..."
              className="w-full rounded-xl border border-[#DDD5C7] bg-white py-2.5 pr-10 pl-4 text-sm outline-none focus:border-[#B8860B]"
            />
          </div>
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

      {/* Mobile Compact Single-Row Ledger */}
      <div className="overflow-hidden rounded-2xl border border-[#E8E2D5] bg-white sm:hidden">
        {vaultTxs.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#64748B]">
            لا توجد حركات مسجلة في هذا الصندوق حتى الآن.
          </div>
        ) : (
          <div className="divide-y divide-[#F1ECE2]">
            {vaultTxs.map((tx) => {
              const isIn = tx.direction === 'in';
              const formattedVal =
                selectedVault === 'cash'
                  ? formatIQD(tx.amount)
                  : formatGrams(tx.amount);
              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 text-[11px]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
                    <span className="truncate font-bold text-[#1E242B]">
                      {tx.party_name}
                    </span>
                    <span className="shrink-0 rounded bg-[#F5F1E8] px-1.5 py-0.5 text-[10px] font-medium text-[#475569]">
                      {getSourceTypeLabel(tx.source_type)}
                    </span>
                    <span className="shrink-0 text-xs font-medium text-[#334155] tabular-nums">
                      {formatDateTime(tx.tx_date)}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 whitespace-nowrap font-bold ${
                      isIn ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {isIn ? '+' : '-'}
                    {formattedVal}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop & Tablet Ledger Table (unchanged) */}
      <div
        tabIndex={0}
        role="region"
        aria-label="سجل حركات الصندوق"
        className="table-wrapper hidden sm:block"
      >
        <table className="responsive-table">
          <thead>
            <tr>
              <th>التاريخ</th>
              <th>الاسم</th>
              <th>نوع الحركة</th>
              <th>القيمة</th>
              <th>الرصيد بعد الحركة</th>
              <th>الملاحظات</th>
              <th>بواسطة</th>
            </tr>
          </thead>
          <tbody>
            {vaultTxs.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-[#64748B]">
                  لا توجد حركات مسجلة في هذا الصندوق حتى الآن.
                </td>
              </tr>
            ) : (
              vaultTxs.map((tx) => {
                const isIn = tx.direction === 'in';
                const formattedVal =
                  selectedVault === 'cash'
                    ? formatIQD(tx.amount)
                    : formatGrams(tx.amount);
                const formattedBal =
                  selectedVault === 'cash'
                    ? formatIQD(tx.balance_after)
                    : formatGrams(tx.balance_after);
                return (
                  <tr key={tx.id}>
                    <td data-label="التاريخ" className="date-text">
                      {formatDateTime(tx.tx_date)}
                    </td>
                    <td data-label="الاسم" className="font-semibold text-[#1E242B]">
                      {tx.party_name}
                    </td>
                    <td data-label="نوع الحركة">
                      <span className="rounded-full bg-[#F5F1E8] px-2.5 py-0.5 text-xs font-medium text-[#475569]">
                        {getSourceTypeLabel(tx.source_type)}
                      </span>
                    </td>
                    <td data-label="القيمة">
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          isIn ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {isIn ? (
                          <ArrowDownLeft className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        )}
                        {isIn ? '+' : '-'}
                        {formattedVal}
                      </span>
                    </td>
                    <td data-label="الرصيد بعد الحركة" className="font-semibold text-[#1E242B]">
                      {formattedBal}
                    </td>
                    <td data-label="الملاحظات" className="max-w-[220px] text-xs text-[#475569]">
                      {tx.notes || '—'}
                    </td>
                    <td data-label="بواسطة" className="text-xs text-[#64748B]">
                      {tx.created_by_name || '—'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Manual Adjust Modal */}
      <ModalDialog
        open={openAdjust}
        onClose={() => setOpenAdjust(false)}
        title={`تعديل رصيد ${selectedVault === 'cash' ? 'صندوق الكاش' : 'صندوق الوزن'}`}
        subtitle="إضافة رصيد افتتاحي أو إيداع/سحب يدوي موثق في سجل الحركات."
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                نوع الحركة
              </label>
              <select
                value={adjDirection}
                onChange={(e) => setAdjDirection(e.target.value as VaultDirection)}
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              >
                <option value="in">إيداع / زيادة في الصندوق (+)</option>
                <option value="out">سحب / إنقاص من الصندوق (-)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                {selectedVault === 'cash' ? 'المبلغ (د.ع) *' : 'الوزن (غرام) *'}
              </label>
              <NumericInput
                required
                autoFocus
                value={adjAmount}
                onChange={setAdjAmount}
                placeholder="0"
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                الاسم / الجهة *
              </label>
              <input
                type="text"
                required
                value={adjParty}
                onChange={(e) => setAdjParty(e.target.value)}
                placeholder="مثال: صاحب المحل / رصيد افتتاحي"
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                التاريخ
              </label>
              <input
                type="datetime-local"
                required
                value={adjDate}
                onChange={(e) => setAdjDate(e.target.value)}
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155]">
              الملاحظات
            </label>
            <textarea
              rows={2}
              value={adjNotes}
              onChange={(e) => setAdjNotes(e.target.value)}
              placeholder="سبب التعديل أو الإيداع..."
              className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpenAdjust(false)}
              className="rounded-xl border border-[#DDD5C7] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F6F2E8]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#9A6F08] px-5 py-2 text-sm font-semibold text-white hover:bg-[#7C5807] disabled:opacity-60"
            >
              {saving ? 'جاري التنفيذ...' : 'تنفيذ الحركة'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
