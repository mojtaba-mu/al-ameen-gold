'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  BarChart3,
  Coins,
  Package,
  Receipt,
  Scale,
  WalletCards,
} from 'lucide-react';
import { ShopBundle } from '@/lib/data-service';
import {
  formatGrams,
  formatIQD,
  formatNumber,
  getMonthStartDateLocal,
  getTodayDateLocal,
  isWithinDateRange,
} from '@/lib/format';
import { DateFilterBar } from './ui/DateFilterBar';

interface ReportsViewProps {
  bundle: ShopBundle;
}

export function ReportsView({ bundle }: ReportsViewProps) {
  // Automatically defaults from start of current month (1st) to today
  const [fromDate, setFromDate] = useState(() => getMonthStartDateLocal());
  const [toDate, setToDate] = useState(() => getTodayDateLocal());

  const report = useMemo(() => {
    const txs = bundle.vaultTransactions.filter((t) =>
      isWithinDateRange(t.tx_date, fromDate, toDate)
    );

    let cashIn = 0;
    let cashOut = 0;
    let goldIn = 0;
    let goldOut = 0;

    for (const tx of txs) {
      if (tx.vault_type === 'cash') {
        if (tx.direction === 'in') cashIn += tx.amount;
        else cashOut += tx.amount;
      } else {
        if (tx.direction === 'in') goldIn += tx.amount;
        else goldOut += tx.amount;
      }
    }

    const sales = bundle.salesInvoices.filter((i) =>
      isWithinDateRange(i.invoice_date, fromDate, toDate)
    );
    const scrap = bundle.scrapInvoices.filter((i) =>
      isWithinDateRange(i.invoice_date, fromDate, toDate)
    );
    const merchandise = bundle.merchandiseInvoices.filter((i) =>
      isWithinDateRange(i.invoice_date, fromDate, toDate)
    );
    const expenses = bundle.expenses.filter((e) =>
      isWithinDateRange(e.expense_date, fromDate, toDate)
    );

    return {
      txCount: txs.length,
      cashIn: Math.round(cashIn * 100) / 100,
      cashOut: Math.round(cashOut * 100) / 100,
      cashNet: Math.round((cashIn - cashOut) * 100) / 100,
      goldIn: Math.round(goldIn * 1000) / 1000,
      goldOut: Math.round(goldOut * 1000) / 1000,
      goldNet: Math.round((goldIn - goldOut) * 1000) / 1000,
      salesCount: sales.length,
      salesTotal: sales.reduce((s, i) => s + i.total_amount, 0),
      salesWeight: sales.reduce((s, i) => s + i.weight, 0),
      scrapSellCount: scrap.filter((i) => i.operation_type === 'sell').length,
      scrapSellTotal: scrap
        .filter((i) => i.operation_type === 'sell')
        .reduce((s, i) => s + i.total_amount, 0),
      scrapBuyCount: scrap.filter((i) => i.operation_type === 'buy').length,
      scrapBuyTotal: scrap
        .filter((i) => i.operation_type === 'buy')
        .reduce((s, i) => s + i.total_amount, 0),
      merchandiseCount: merchandise.length,
      merchandiseTotal: merchandise.reduce((s, i) => s + i.total_amount, 0),
      expensesCount: expenses.length,
      expensesTotal: expenses.reduce((s, e) => s + e.amount, 0),
    };
  }, [bundle, fromDate, toDate]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-[#1E242B]">
            <BarChart3 className="h-6 w-6 text-[#9A6F08]" />
            التقارير المالية والوزنية
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">
            ملخص شامل للمال الداخل والخارج والمحصلة، والذهب الداخل والخارج والمحصلة الباقية حسب الفترة المحددة.
          </p>
        </div>

        <div className="rounded-xl border border-[#E8E2D5] bg-white px-3.5 py-2 text-xs font-medium text-[#475569]">
          الفترة المعروضة:{' '}
          <span className="date-text">
            {fromDate || 'البداية'} ← {toDate || 'الآن'}
          </span>
        </div>
      </div>

      {/* Date Filter Bar (defaults to Start of Month -> Today) */}
      <div className="rounded-2xl border border-[#E8E2D5] bg-white p-4 shadow-xs">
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

      {/* Section 1: Cash Report (المال) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-lg font-bold text-[#1E242B]">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <Banknote className="h-4 w-4" />
            </div>
            تقرير الكاش (المال بالدينار العراقي)
          </h3>
          <span className="text-xs font-semibold text-[#64748B]">
            الرصيد الحالي في الصندوق:{' '}
            <strong className="text-emerald-700">
              {formatIQD(bundle.shop.cash_balance)}
            </strong>
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-white to-emerald-50/50 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-emerald-900">
                المال الداخل
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <ArrowDownLeft className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-emerald-700">
              +{formatIQD(report.cashIn)}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              إجمالي الكاش الوارد خلال الفترة
            </p>
          </div>

          <div className="rounded-2xl border border-red-200 bg-gradient-to-br from-white to-red-50/50 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-red-900">
                المال الخارج
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-100 text-red-700">
                <ArrowUpRight className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-red-700">
              -{formatIQD(report.cashOut)}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              إجمالي الكاش الصادر خلال الفترة
            </p>
          </div>

          <div className="rounded-2xl border-2 border-[#D4AF37]/50 bg-gradient-to-br from-[#232A34] to-[#1E242B] p-5 text-white shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#E9D28C]">
                محصلة الكاش (الصافي)
              </span>
              <Banknote className="h-5 w-5 text-[#D4AF37]" />
            </div>
            <p
              className={`mt-3 text-2xl font-bold ${
                report.cashNet >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {report.cashNet > 0 ? '+' : ''}
              {formatIQD(report.cashNet)}
            </p>
            <p className="mt-1 text-xs text-slate-300">
              المال الداخل مطروحاً منه المال الخارج
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Gold Report (الذهب) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-lg font-bold text-[#1E242B]">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F4E8C4] text-[#9A6F08]">
              <Coins className="h-4 w-4" />
            </div>
            تقرير الذهب (الوزن بالغرام)
          </h3>
          <span className="text-xs font-semibold text-[#64748B]">
            الرصيد الحالي في صندوق الوزن:{' '}
            <strong className="text-[#9A6F08]">
              {formatGrams(bundle.shop.gold_balance)}
            </strong>
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[#E9D28C] bg-gradient-to-br from-white to-[#FBF7EB] p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#7C5807]">
                الذهب الداخل
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F4E8C4] text-[#9A6F08]">
                <ArrowDownLeft className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-[#9A6F08]">
              +{formatGrams(report.goldIn)}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              إجمالي الأوزان الداخلة خلال الفترة
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-white to-amber-50/50 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-amber-900">
                الذهب الخارج
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <ArrowUpRight className="h-5 w-5" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-bold text-amber-800">
              -{formatGrams(report.goldOut)}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              إجمالي الأوزان الخارجة خلال الفترة
            </p>
          </div>

          <div className="rounded-2xl border-2 border-[#D4AF37]/50 bg-gradient-to-br from-[#232A34] to-[#1E242B] p-5 text-white shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#E9D28C]">
                محصلة الذهب الباقية
              </span>
              <Coins className="h-5 w-5 text-[#D4AF37]" />
            </div>
            <p
              className={`mt-3 text-2xl font-bold ${
                report.goldNet >= 0 ? 'text-[#E9D28C]' : 'text-red-400'
              }`}
            >
              {report.goldNet > 0 ? '+' : ''}
              {formatGrams(report.goldNet)}
            </p>
            <p className="mt-1 text-xs text-slate-300">
              صافي تغيّر الوزن خلال الفترة المحددة
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: Operations Breakdown */}
      <section className="space-y-3">
        <h3 className="text-base font-bold text-[#1E242B]">
          تفصيل العمليات خلال الفترة ({formatNumber(report.txCount)} حركة صندوق)
        </h3>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E8E2D5] bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B]">
                فواتير البيع
              </span>
              <Receipt className="h-4 w-4 text-[#9A6F08]" />
            </div>
            <p className="mt-2 text-lg font-bold text-emerald-700">
              {formatIQD(report.salesTotal)}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              {formatNumber(report.salesCount)} فاتورة • {formatGrams(report.salesWeight)}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8E2D5] bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B]">
                فواتير الكسر (بيع / شراء)
              </span>
              <Scale className="h-4 w-4 text-sky-700" />
            </div>
            <p className="mt-2 text-sm font-bold text-emerald-700">
              بيع: {formatIQD(report.scrapSellTotal)} ({formatNumber(report.scrapSellCount)})
            </p>
            <p className="mt-0.5 text-sm font-bold text-red-700">
              شراء: {formatIQD(report.scrapBuyTotal)} ({formatNumber(report.scrapBuyCount)})
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8E2D5] bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B]">
                فواتير البضاعة (أجور)
              </span>
              <Package className="h-4 w-4 text-amber-700" />
            </div>
            <p className="mt-2 text-lg font-bold text-amber-800">
              {formatIQD(report.merchandiseTotal)}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              {formatNumber(report.merchandiseCount)} فاتورة
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8E2D5] bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#64748B]">
                المصاريف
              </span>
              <WalletCards className="h-4 w-4 text-red-600" />
            </div>
            <p className="mt-2 text-lg font-bold text-red-700">
              {formatIQD(report.expensesTotal)}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              {formatNumber(report.expensesCount)} مصروف
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
