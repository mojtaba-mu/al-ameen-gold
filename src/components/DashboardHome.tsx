'use client';

import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  BarChart3,
  Coins,
  Handshake,
  Package,
  Plus,
  Receipt,
  Scale,
  WalletCards,
} from 'lucide-react';
import { ShopBundle } from '@/lib/data-service';
import {
  formatDateTime,
  formatGrams,
  formatIQD,
  formatNumber,
  getSourceTypeLabel,
} from '@/lib/format';
import { ActiveSection, UserProfile } from '@/types';

interface DashboardHomeProps {
  user: UserProfile;
  bundle: ShopBundle;
  onNavigate: (section: ActiveSection) => void;
  onNewSale: () => void;
}

export function DashboardHome({
  user,
  bundle,
  onNavigate,
  onNewSale,
}: DashboardHomeProps) {
  const {
    shop,
    salesInvoices,
    scrapInvoices,
    merchandiseInvoices,
    expenses,
    debtParties,
    vaultTransactions,
  } = bundle;

  const recentTxs = vaultTransactions.slice(0, 6);

  const quickCards: {
    id: ActiveSection;
    title: string;
    count: number;
    desc: string;
    icon: React.ReactNode;
    allowed: boolean;
  }[] = [
    {
      id: 'sales',
      title: 'فواتير البيع',
      count: salesInvoices.length,
      desc: 'يزداد الكاش ويقل الوزن',
      icon: <Receipt className="h-5 w-5 text-[#9A6F08]" />,
      allowed: user.role === 'shop_admin' || user.permissions.sales,
    },
    {
      id: 'scrap',
      title: 'فواتير الكسر',
      count: scrapInvoices.length,
      desc: 'بيع وشراء الذهب الكسر',
      icon: <Scale className="h-5 w-5 text-sky-700" />,
      allowed: user.role === 'shop_admin' || user.permissions.scrap,
    },
    {
      id: 'merchandise',
      title: 'فواتير البضاعة',
      count: merchandiseInvoices.length,
      desc: 'أجور تُخصم من الكاش فقط',
      icon: <Package className="h-5 w-5 text-amber-700" />,
      allowed: user.role === 'shop_admin' || user.permissions.merchandise,
    },
    {
      id: 'expenses',
      title: 'المصاريف',
      count: expenses.length,
      desc: 'تُخصم من الكاش فقط',
      icon: <WalletCards className="h-5 w-5 text-red-600" />,
      allowed: user.role === 'shop_admin' || user.permissions.expenses,
    },
    {
      id: 'debts',
      title: 'الدائنين و المديونين',
      count: debtParties.length,
      desc: 'المطلوب علينا والمطلوب لنا',
      icon: <Handshake className="h-5 w-5 text-indigo-600" />,
      allowed: user.role === 'shop_admin' || user.permissions.debts !== false,
    },
    {
      id: 'reports',
      title: 'التقارير',
      count: vaultTransactions.length,
      desc: 'الداخل والخارج والمحصلة',
      icon: <BarChart3 className="h-5 w-5 text-emerald-700" />,
      allowed: user.role === 'shop_admin' || user.permissions.reports !== false,
    },
  ];

  const canCreateSale = user.role === 'shop_admin' || user.permissions.sales;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1E242B]">
            أهلاً بك، {user.full_name}
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">
            ملخص سريع لحالة الصناديق والعمليات اليومية في {shop.name}.
          </p>
        </div>

        {canCreateSale && (
          <button
            type="button"
            onClick={onNewSale}
            className="inline-flex items-center gap-2 rounded-xl bg-[#9A6F08] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#7C5807]"
          >
            <Plus className="h-5 w-5" />
            فاتورة بيع جديدة
          </button>
        )}
      </div>

      {/* Main Vault Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onNavigate('vaults')}
          className="rounded-2xl border border-[#E8E2D5] bg-gradient-to-br from-white to-emerald-50/40 p-6 text-right shadow-xs transition hover:border-emerald-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#475569]">صندوق الكاش</span>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Banknote className="h-6 w-6" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-bold text-emerald-700">
            {formatIQD(shop.cash_balance)}
          </p>
          <p className="mt-2 text-xs text-[#64748B]">اضغط لعرض تفاصيل وحركات الكاش</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('vaults')}
          className="rounded-2xl border border-[#E8E2D5] bg-gradient-to-br from-white to-[#FBF7EB] p-6 text-right shadow-xs transition hover:border-[#D4AF37] hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#475569]">صندوق الوزن (الذهب)</span>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4E8C4] text-[#9A6F08]">
              <Coins className="h-6 w-6" />
            </div>
          </div>
          <p className="mt-4 text-3xl font-bold text-[#9A6F08]">
            {formatGrams(shop.gold_balance)}
          </p>
          <p className="mt-2 text-xs text-[#64748B]">اضغط لعرض تفاصيل وحركات الذهب</p>
        </button>
      </div>

      {/* Quick Section Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {quickCards
          .filter((c) => c.allowed)
          .map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id)}
              className="rounded-2xl border border-[#E8E2D5] bg-white p-5 text-right shadow-xs transition hover:border-[#B8860B] hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#1E242B]">{card.title}</span>
                {card.icon}
              </div>
              <p className="mt-3 text-2xl font-bold text-[#1E242B]">{formatNumber(card.count)}</p>
              <p className="mt-1 text-xs text-[#64748B]">{card.desc}</p>
            </button>
          ))}
      </div>

      {/* Recent Activity */}
      <div className="rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#1E242B]">آخر حركات الصناديق</h3>
          <button
            type="button"
            onClick={() => onNavigate('vaults')}
            className="text-xs font-semibold text-[#9A6F08] hover:underline"
          >
            عرض السجل الكامل
          </button>
        </div>

        {recentTxs.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#64748B]">
            لا توجد حركات مسجلة حتى الآن.
          </p>
        ) : (
          <div className="divide-y divide-[#F1ECE2]">
            {recentTxs.map((tx) => {
              const isIn = tx.direction === 'in';
              const valueStr =
                tx.vault_type === 'cash'
                  ? formatIQD(tx.amount)
                  : formatGrams(tx.amount);
              return (
                <div
                  key={tx.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                        isIn
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {isIn ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <p className="font-semibold text-[#1E242B]">
                        {tx.party_name}{' '}
                        <span className="font-normal text-xs text-[#64748B]">
                          • {getSourceTypeLabel(tx.source_type)}
                        </span>
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {tx.notes || '—'} •{' '}
                        <span className="date-text text-xs">
                          {formatDateTime(tx.tx_date)}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="text-left">
                    <span
                      className={`font-bold ${
                        isIn ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {isIn ? '+' : '-'}
                      {valueStr}
                    </span>
                    <p className="text-[11px] text-[#64748B]">
                      {tx.vault_type === 'cash' ? 'صندوق الكاش' : 'صندوق الوزن'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
