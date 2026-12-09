'use client';

import React from 'react';
import { Calendar, RotateCcw } from 'lucide-react';
import {
  getMonthStartDateLocal,
  getRelativeDateLocal,
  getTodayDateLocal,
} from '@/lib/format';

interface DateFilterBarProps {
  fromDate: string;
  toDate: string;
  onChange: (from: string, to: string) => void;
  showMonthStartButton?: boolean;
  showAllButton?: boolean;
}

export function DateFilterBar({
  fromDate,
  toDate,
  onChange,
  showMonthStartButton = false,
  showAllButton = true,
}: DateFilterBarProps) {
  const today = getTodayDateLocal();
  const yesterday = getRelativeDateLocal(-1);
  const weekAgo = getRelativeDateLocal(-6);
  const monthAgo = getRelativeDateLocal(-29);
  const monthStart = getMonthStartDateLocal();

  const isToday = fromDate === today && toDate === today;
  const isYesterday = fromDate === yesterday && toDate === yesterday;
  const isLastWeek = fromDate === weekAgo && toDate === today;
  const isLastMonth = fromDate === monthAgo && toDate === today;
  const isMonthStart = fromDate === monthStart && toDate === today;
  const isAll = !fromDate && !toDate;

  const btnCls = (active: boolean) =>
    `shrink-0 rounded-lg border px-2 py-1 text-[11px] font-semibold transition whitespace-nowrap sm:px-2.5 sm:py-1.5 sm:text-xs ${
      active
        ? 'border-[#9A6F08] bg-[#9A6F08] text-white shadow-xs'
        : 'border-[#DDD5C7] bg-white text-[#475569] hover:border-[#B8860B] hover:bg-[#FAF7F0]'
    }`;

  return (
    <div className="no-scrollbar flex w-full max-w-full flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:w-auto sm:flex-wrap sm:gap-2 sm:overflow-visible sm:pb-0">
      {/* Quick Preset Buttons */}
      <div className="flex shrink-0 flex-nowrap items-center gap-1 sm:flex-wrap sm:gap-1.5">
        <button
          type="button"
          onClick={() => onChange(today, today)}
          className={btnCls(isToday)}
        >
          اليوم
        </button>
        <button
          type="button"
          onClick={() => onChange(yesterday, yesterday)}
          className={btnCls(isYesterday)}
        >
          الأمس
        </button>
        <button
          type="button"
          onClick={() => onChange(weekAgo, today)}
          className={btnCls(isLastWeek)}
        >
          آخر أسبوع
        </button>
        <button
          type="button"
          onClick={() => onChange(monthAgo, today)}
          className={btnCls(isLastMonth)}
        >
          آخر شهر
        </button>
        {showMonthStartButton && (
          <button
            type="button"
            onClick={() => onChange(monthStart, today)}
            className={btnCls(isMonthStart && !isToday)}
          >
            بداية الشهر
          </button>
        )}
        {showAllButton && (
          <button
            type="button"
            onClick={() => onChange('', '')}
            className={btnCls(isAll)}
          >
            الكل
          </button>
        )}
      </div>

      {/* Custom Date Range Pickers */}
      <div className="flex shrink-0 flex-nowrap items-center gap-1 rounded-xl border border-[#DDD5C7] bg-white px-2 py-0.5 sm:gap-1.5 sm:px-2.5 sm:py-1">
        <Calendar className="h-3.5 w-3.5 shrink-0 text-[#9A6F08]" />
        <label className="flex items-center gap-1 text-[11px] font-medium text-[#64748B] sm:text-xs">
          <span>من</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => onChange(e.target.value, toDate)}
            className="w-[106px] cursor-pointer rounded bg-transparent px-0.5 py-0.5 text-xs font-medium text-[#334155] tabular-nums outline-none sm:w-auto sm:px-1 sm:text-sm"
          />
        </label>
        <span className="text-xs text-[#CBD5E1]">|</span>
        <label className="flex items-center gap-1 text-[11px] font-medium text-[#64748B] sm:text-xs">
          <span>إلى</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => onChange(fromDate, e.target.value)}
            className="w-[106px] cursor-pointer rounded bg-transparent px-0.5 py-0.5 text-xs font-medium text-[#334155] tabular-nums outline-none sm:w-auto sm:px-1 sm:text-sm"
          />
        </label>
        {(fromDate || toDate) && showAllButton && (
          <button
            type="button"
            onClick={() => onChange('', '')}
            title="إعادة تعيين التاريخ"
            aria-label="إعادة تعيين التاريخ"
            className="rounded p-1 text-[#94A3B8] hover:bg-[#FAF7F0] hover:text-[#1E242B]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
