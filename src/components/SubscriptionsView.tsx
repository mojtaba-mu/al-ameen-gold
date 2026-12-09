'use client';

import React, { useState } from 'react';
import {
  CalendarClock,
  Check,
  Crown,
  Sparkles,
} from 'lucide-react';
import {
  formatDateOnly,
  formatIQD,
  formatNumber,
  getSubscriptionDaysRemaining,
} from '@/lib/format';
import { Shop, SubscriptionPlan } from '@/types';

interface SubscriptionsViewProps {
  shop: Shop;
  plans: SubscriptionPlan[];
}

export function SubscriptionsView({ shop, plans }: SubscriptionsViewProps) {
  const [nowMs] = useState(() => Date.now());
  const activePlans = plans.filter((p) => p.is_active);
  const daysRemaining = getSubscriptionDaysRemaining(shop.subscription_end_date);

  const isExpired = daysRemaining !== null && daysRemaining <= 0;
  const isExpiringSoon =
    daysRemaining !== null && daysRemaining > 0 && daysRemaining <= 7;

  // Compute progress percentage if start and end dates exist
  let progressPercent = 100;
  if (shop.subscription_start_date && shop.subscription_end_date) {
    const start = new Date(shop.subscription_start_date).getTime();
    const end = new Date(shop.subscription_end_date).getTime();
    const total = Math.max(1, end - start);
    const remaining = Math.max(0, end - nowMs);
    progressPercent = Math.min(100, Math.max(0, Math.round((remaining / total) * 100)));
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-2xl font-bold text-[#1E242B]">
          <Crown className="h-6 w-6 text-[#9A6F08]" />
          الاشتراكات والباقات
        </h2>
        <p className="mt-1 text-sm text-[#64748B]">
          متابعة حالة اشتراك محلك والمدة المتبقية واستعراض باقات منصة الأمين المتوفرة.
        </p>
      </div>

      {/* Current Subscription Status Card */}
      <div className="rounded-3xl border border-[#E2D9C8] bg-gradient-to-br from-[#232A34] via-[#1E242B] to-[#171C22] p-6 text-white shadow-md">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B8860B]/25 px-3 py-1 text-xs font-semibold text-[#E9D28C]">
              <Sparkles className="h-3.5 w-3.5" />
              الباقة الحالية للمحل
            </span>
            <h3 className="pt-1 text-2xl font-bold">
              {shop.subscription_plan_name || 'الباقة الأساسية'}
            </h3>
            <p className="text-sm text-slate-300">{shop.name}</p>
          </div>

          <div
            className={`rounded-2xl border px-5 py-3.5 text-center ${
              isExpired
                ? 'border-red-400/40 bg-red-500/20 text-red-200'
                : isExpiringSoon
                ? 'border-amber-400/40 bg-amber-500/20 text-amber-200'
                : 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
            }`}
          >
            <div className="flex items-center justify-center gap-1.5 text-xs font-medium opacity-90">
              <CalendarClock className="h-4 w-4" />
              <span>المدة المتبقية</span>
            </div>
            <p className="mt-1 text-3xl font-bold">
              {daysRemaining === null
                ? 'غير محدد'
                : isExpired
                ? 'منتهي'
                : `${formatNumber(daysRemaining)} يوم`}
            </p>
          </div>
        </div>

        {/* Progress Bar & Dates */}
        <div className="mt-6 space-y-2 border-t border-white/10 pt-4">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              style={{ width: `${isExpired ? 0 : progressPercent}%` }}
              className={`h-full rounded-full transition-all ${
                isExpired
                  ? 'bg-red-500'
                  : isExpiringSoon
                  ? 'bg-amber-400'
                  : 'bg-gradient-to-l from-[#E9D28C] to-[#B8860B]'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <span>
              تاريخ التفعيل:{' '}
              <strong className="tabular-nums text-white">
                {shop.subscription_start_date
                  ? formatDateOnly(shop.subscription_start_date)
                  : formatDateOnly(shop.created_at)}
              </strong>
            </span>
            <span>
              تاريخ الانتهاء:{' '}
              <strong className="tabular-nums text-white">
                {shop.subscription_end_date
                  ? formatDateOnly(shop.subscription_end_date)
                  : '—'}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Available Subscription Plans */}
      <div className="space-y-3">
        <div>
          <h3 className="text-lg font-bold text-[#1E242B]">
            باقات الاشتراك المتوفرة
          </h3>
          <p className="text-xs text-[#64748B]">
            لتجديد الاشتراك أو الترقية إلى إحدى الباقات، يرجى التواصل مع إدارة منصة الأمين.
          </p>
        </div>

        {activePlans.length === 0 ? (
          <div className="rounded-2xl border border-[#E8E2D5] bg-white py-12 text-center text-sm text-[#64748B]">
            لا توجد باقات اشتراك متاحة حالياً.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {activePlans.map((plan) => {
              const isCurrent =
                shop.subscription_plan_id === plan.id ||
                shop.subscription_plan_name === plan.name;
              return (
                <div
                  key={plan.id}
                  className={`flex flex-col justify-between rounded-2xl border-2 bg-white p-6 shadow-xs transition ${
                    isCurrent
                      ? 'border-[#B8860B] ring-2 ring-[#B8860B]/15'
                      : 'border-[#E8E2D5] hover:border-[#D4AF37]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-lg font-bold text-[#1E242B]">
                        {plan.name}
                      </h4>
                      {isCurrent && (
                        <span className="shrink-0 rounded-full bg-[#FBF7EB] px-2.5 py-0.5 text-[11px] font-bold text-[#9A6F08]">
                          باقتك الحالية
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex items-baseline gap-1.5">
                      <span className="text-3xl font-bold text-[#9A6F08]">
                        {formatIQD(plan.price)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#475569]">
                      لمدة {formatNumber(plan.duration_days)} يوم
                    </p>

                    {plan.description && (
                      <p className="mt-3 text-xs leading-6 text-[#64748B]">
                        {plan.description}
                      </p>
                    )}

                    {plan.features.length > 0 && (
                      <ul className="mt-4 space-y-2 border-t border-[#F1ECE2] pt-4">
                        {plan.features.map((feat, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs text-[#334155]"
                          >
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-5 border-t border-[#F1ECE2] pt-4 text-center">
                    <span
                      className={`inline-block w-full rounded-xl px-4 py-2 text-xs font-bold ${
                        isCurrent
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-[#FAF7F0] text-[#9A6F08]'
                      }`}
                    >
                      {isCurrent
                        ? 'مفعّلة على حسابك حالياً'
                        : 'تواصل مع الإدارة لتفعيل هذه الباقة'}
                    </span>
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
