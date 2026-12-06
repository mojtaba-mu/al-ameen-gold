'use client';

import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  PauseCircle,
  PlayCircle,
  Search,
  Users,
} from 'lucide-react';
import { SuperAdminBundle, toggleShopStatus } from '@/lib/data-service';
import { formatDateOnly, formatGrams, formatIQD, formatNumber } from '@/lib/format';

interface SuperAdminViewProps {
  bundle: SuperAdminBundle;
  onRefresh: () => Promise<void>;
}

export function SuperAdminView({ bundle, onRefresh }: SuperAdminViewProps) {
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredShops = bundle.shops.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.owner_name.toLowerCase().includes(search.toLowerCase()) ||
      s.phone.includes(search)
  );

  const activeCount = bundle.shops.filter((s) => s.status === 'active').length;
  const totalInvoices =
    bundle.totalSalesCount +
    bundle.totalScrapCount +
    bundle.totalMerchandiseCount +
    bundle.totalExpensesCount;

  const handleToggle = async (shopId: string, current: 'active' | 'suspended') => {
    setBusyId(shopId);
    await toggleShopStatus(shopId, current === 'active' ? 'suspended' : 'active');
    await onRefresh();
    setBusyId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1E242B]">لوحة السوبر أدمن - متابعة المشتركين</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            مراقبة جميع محلات الذهب المشتركة في منصة الأمين وحالة اشتراكاتها.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#64748B]">إجمالي المحلات المشتركة</span>
            <Building2 className="h-5 w-5 text-[#9A6F08]" />
          </div>
          <p className="mt-3 text-3xl font-bold text-[#1E242B]">{formatNumber(bundle.shops.length)}</p>
        </div>

        <div className="rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#64748B]">الاشتراكات النشطة</span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-emerald-700">{formatNumber(activeCount)}</p>
        </div>

        <div className="rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#64748B]">إجمالي المستخدمين</span>
            <Users className="h-5 w-5 text-sky-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-[#1E242B]">{formatNumber(bundle.profiles.length)}</p>
        </div>

        <div className="rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#64748B]">إجمالي الفواتير والعمليات</span>
            <FileSpreadsheet className="h-5 w-5 text-[#B8860B]" />
          </div>
          <p className="mt-3 text-3xl font-bold text-[#1E242B]">{formatNumber(totalInvoices)}</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث باسم المحل، المالك، أو رقم الهاتف..."
          className="w-full rounded-xl border border-[#DDD5C7] bg-white py-2.5 pr-10 pl-4 text-sm outline-none focus:border-[#B8860B]"
        />
      </div>

      {/* Shops Table */}
      <div
        tabIndex={0}
        role="region"
        aria-label="جدول المحلات المشتركة في المنصة"
        className="table-wrapper"
      >
        <table className="responsive-table">
          <thead>
            <tr>
              <th>اسم المحل</th>
              <th>المالك</th>
              <th>الهاتف والعنوان</th>
              <th>عدد المستخدمين</th>
              <th>صندوق الكاش</th>
              <th>صندوق الوزن</th>
              <th>تاريخ الاشتراك</th>
              <th>الحالة</th>
              <th>إجراء</th>
            </tr>
          </thead>
          <tbody>
            {filteredShops.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-[#64748B]">
                  لا توجد محلات مطابقة للبحث.
                </td>
              </tr>
            ) : (
              filteredShops.map((shop) => {
                const staffCount = bundle.profiles.filter((p) => p.shop_id === shop.id).length;
                const isActive = shop.status === 'active';
                return (
                  <tr key={shop.id}>
                    <td data-label="اسم المحل" className="font-semibold text-[#1E242B]">
                      {shop.name}
                    </td>
                    <td data-label="المالك">{shop.owner_name}</td>
                    <td data-label="الهاتف والعنوان">
                      <div className="text-xs">
                        <div>{shop.phone || '—'}</div>
                        <div className="text-[#64748B]">{shop.address || '—'}</div>
                      </div>
                    </td>
                    <td data-label="عدد المستخدمين">{formatNumber(staffCount)}</td>
                    <td data-label="صندوق الكاش" className="font-medium text-emerald-700">
                      {formatIQD(shop.cash_balance)}
                    </td>
                    <td data-label="صندوق الوزن" className="font-medium text-[#9A6F08]">
                      {formatGrams(shop.gold_balance)}
                    </td>
                    <td data-label="تاريخ الاشتراك" className="text-xs text-[#64748B]">
                      {formatDateOnly(shop.created_at)}
                    </td>
                    <td data-label="الحالة">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {isActive ? 'نشط' : 'موقوف'}
                      </span>
                    </td>
                    <td data-label="إجراء">
                      <button
                        type="button"
                        disabled={busyId === shop.id}
                        onClick={() => handleToggle(shop.id, shop.status)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          isActive
                            ? 'border border-red-200 text-red-700 hover:bg-red-50'
                            : 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {isActive ? (
                          <>
                            <PauseCircle className="h-3.5 w-3.5" />
                            إيقاف
                          </>
                        ) : (
                          <>
                            <PlayCircle className="h-3.5 w-3.5" />
                            تفعيل
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
