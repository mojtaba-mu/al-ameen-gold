'use client';

import React, { useState } from 'react';
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Crown,
  FileSpreadsheet,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import {
  assignShopSubscription,
  createSubscriptionPlan,
  deleteSubscriptionPlan,
  SuperAdminBundle,
  toggleShopStatus,
  updateSubscriptionPlan,
} from '@/lib/data-service';
import {
  formatDateOnly,
  formatGrams,
  formatIQD,
  formatNumber,
  getSubscriptionDaysRemaining,
  getTodayDateLocal,
} from '@/lib/format';
import { Shop, SubscriptionPlan } from '@/types';
import { ModalDialog } from './ui/ModalDialog';
import { NumericInput } from './ui/NumericInput';

interface SuperAdminViewProps {
  bundle: SuperAdminBundle;
  onRefresh: () => Promise<void>;
}

export function SuperAdminView({ bundle, onRefresh }: SuperAdminViewProps) {
  const [activeTab, setActiveTab] = useState<'shops' | 'plans'>('shops');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Plan Create / Edit Modal
  const [openPlanModal, setOpenPlanModal] = useState(false);
  const [editPlanTarget, setEditPlanTarget] = useState<SubscriptionPlan | null>(null);
  const [planName, setPlanName] = useState('');
  const [planDuration, setPlanDuration] = useState('30');
  const [planPrice, setPlanPrice] = useState('');
  const [planDesc, setPlanDesc] = useState('');
  const [planFeaturesText, setPlanFeaturesText] = useState('');
  const [planActive, setPlanActive] = useState(true);
  const [planError, setPlanError] = useState('');
  const [deletePlanTarget, setDeletePlanTarget] = useState<SubscriptionPlan | null>(null);

  // Assign Subscription to Shop Modal
  const [subShopTarget, setSubShopTarget] = useState<Shop | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [customPlanName, setCustomPlanName] = useState('');
  const [subStartDate, setSubStartDate] = useState(getTodayDateLocal());
  const [subEndDate, setSubEndDate] = useState(getTodayDateLocal());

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

  // Plan Modal helpers
  const openNewPlan = () => {
    setEditPlanTarget(null);
    setPlanName('');
    setPlanDuration('30');
    setPlanPrice('');
    setPlanDesc('');
    setPlanFeaturesText('');
    setPlanActive(true);
    setPlanError('');
    setOpenPlanModal(true);
  };

  const openEditPlan = (plan: SubscriptionPlan) => {
    setEditPlanTarget(plan);
    setPlanName(plan.name);
    setPlanDuration(String(plan.duration_days));
    setPlanPrice(String(plan.price));
    setPlanDesc(plan.description || '');
    setPlanFeaturesText((plan.features || []).join('\n'));
    setPlanActive(plan.is_active);
    setPlanError('');
    setOpenPlanModal(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlanError('');
    const days = Number(planDuration) || 0;
    const price = Number(planPrice) || 0;
    if (!planName.trim() || days <= 0 || price < 0) {
      setPlanError('يرجى إدخال اسم الباقة ومدة صالحة بالأيام وسعر صحيح.');
      return;
    }

    const features = planFeaturesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setSaving(true);
    const res = editPlanTarget
      ? await updateSubscriptionPlan(editPlanTarget.id, {
          name: planName,
          durationDays: days,
          price,
          description: planDesc,
          features,
          isActive: planActive,
        })
      : await createSubscriptionPlan({
          name: planName,
          durationDays: days,
          price,
          description: planDesc,
          features,
          isActive: planActive,
        });
    setSaving(false);

    if (res.error) {
      setPlanError(res.error);
      return;
    }
    setOpenPlanModal(false);
    setEditPlanTarget(null);
    await onRefresh();
  };

  const handleConfirmDeletePlan = async () => {
    if (!deletePlanTarget) return;
    setSaving(true);
    await deleteSubscriptionPlan(deletePlanTarget.id);
    setSaving(false);
    setDeletePlanTarget(null);
    await onRefresh();
  };

  // Shop Subscription Modal helpers
  const computeEndDateFromDays = (startStr: string, days: number): string => {
    const base = startStr ? new Date(`${startStr}T12:00:00`) : new Date();
    base.setDate(base.getDate() + days);
    const offset = base.getTimezoneOffset();
    return new Date(base.getTime() - offset * 60_000).toISOString().slice(0, 10);
  };

  const openShopSubscriptionModal = (shop: Shop) => {
    setSubShopTarget(shop);
    const today = getTodayDateLocal();
    const matchedPlan = bundle.subscriptionPlans.find(
      (p) => p.id === shop.subscription_plan_id
    );
    setSelectedPlanId(matchedPlan?.id || '');
    setCustomPlanName(shop.subscription_plan_name || matchedPlan?.name || 'الباقة الشهرية');
    setSubStartDate(
      shop.subscription_start_date
        ? shop.subscription_start_date.slice(0, 10)
        : today
    );
    setSubEndDate(
      shop.subscription_end_date
        ? shop.subscription_end_date.slice(0, 10)
        : computeEndDateFromDays(today, matchedPlan?.duration_days || 30)
    );
  };

  const handleSelectPlanForShop = (planId: string) => {
    setSelectedPlanId(planId);
    const plan = bundle.subscriptionPlans.find((p) => p.id === planId);
    if (plan) {
      const today = getTodayDateLocal();
      setCustomPlanName(plan.name);
      setSubStartDate(today);
      setSubEndDate(computeEndDateFromDays(today, plan.duration_days));
    }
  };

  const handleSaveShopSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subShopTarget || !subEndDate) return;
    setSaving(true);
    await assignShopSubscription(subShopTarget.id, {
      planId: selectedPlanId || null,
      planName: customPlanName.trim() || 'باقة مخصصة',
      startDate: new Date(`${subStartDate}T00:00:00`).toISOString(),
      endDate: new Date(`${subEndDate}T23:59:59`).toISOString(),
    });
    setSaving(false);
    setSubShopTarget(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1E242B]">
            لوحة السوبر أدمن - إدارة المشتركين والباقات
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">
            متابعة المحلات المشتركة، التحكم بباقات الاشتراك وأسعارها، وتجديد اشتراكات المحلات.
          </p>
        </div>

        {/* Section Tabs */}
        <div className="inline-flex rounded-xl bg-[#EFEADF] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('shops')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
              activeTab === 'shops'
                ? 'bg-white text-[#1E242B] shadow-xs'
                : 'text-[#64748B] hover:text-[#1E242B]'
            }`}
          >
            <Building2 className="h-4 w-4 text-[#9A6F08]" />
            المشتركون ({formatNumber(bundle.shops.length)})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('plans')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
              activeTab === 'plans'
                ? 'bg-white text-[#1E242B] shadow-xs'
                : 'text-[#64748B] hover:text-[#1E242B]'
            }`}
          >
            <Crown className="h-4 w-4 text-[#9A6F08]" />
            باقات الاشتراك ({formatNumber(bundle.subscriptionPlans.length)})
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#64748B]">
              إجمالي المحلات المشتركة
            </span>
            <Building2 className="h-5 w-5 text-[#9A6F08]" />
          </div>
          <p className="mt-3 text-3xl font-bold text-[#1E242B]">
            {formatNumber(bundle.shops.length)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#64748B]">
              الاشتراكات النشطة
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-emerald-700">
            {formatNumber(activeCount)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#64748B]">
              إجمالي المستخدمين
            </span>
            <Users className="h-5 w-5 text-sky-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-[#1E242B]">
            {formatNumber(bundle.profiles.length)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#64748B]">
              إجمالي الفواتير والعمليات
            </span>
            <FileSpreadsheet className="h-5 w-5 text-[#B8860B]" />
          </div>
          <p className="mt-3 text-3xl font-bold text-[#1E242B]">
            {formatNumber(totalInvoices)}
          </p>
        </div>
      </div>

      {activeTab === 'shops' ? (
        <>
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
                  <th>المستخدمون</th>
                  <th>صندوق الكاش</th>
                  <th>صندوق الوزن</th>
                  <th>الباقة والمدة المتبقية</th>
                  <th>تاريخ الاشتراك</th>
                  <th>الحالة</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredShops.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-[#64748B]">
                      لا توجد محلات مطابقة للبحث.
                    </td>
                  </tr>
                ) : (
                  filteredShops.map((shop) => {
                    const staffCount = bundle.profiles.filter(
                      (p) => p.shop_id === shop.id
                    ).length;
                    const isActive = shop.status === 'active';
                    const daysLeft = getSubscriptionDaysRemaining(
                      shop.subscription_end_date
                    );
                    return (
                      <tr key={shop.id}>
                        <td
                          data-label="اسم المحل"
                          className="font-semibold text-[#1E242B]"
                        >
                          {shop.name}
                        </td>
                        <td data-label="المالك">{shop.owner_name}</td>
                        <td data-label="الهاتف والعنوان">
                          <div className="text-xs">
                            <div dir="ltr" className="text-right">
                              {shop.phone || '—'}
                            </div>
                            <div className="text-[#64748B]">
                              {shop.address || '—'}
                            </div>
                          </div>
                        </td>
                        <td data-label="المستخدمون">{formatNumber(staffCount)}</td>
                        <td
                          data-label="صندوق الكاش"
                          className="font-medium text-emerald-700"
                        >
                          {formatIQD(shop.cash_balance)}
                        </td>
                        <td
                          data-label="صندوق الوزن"
                          className="font-medium text-[#9A6F08]"
                        >
                          {formatGrams(shop.gold_balance)}
                        </td>
                        <td data-label="الباقة والمدة المتبقية">
                          <div className="text-xs">
                            <div className="font-semibold text-[#1E242B]">
                              {shop.subscription_plan_name || 'باقة تجريبية'}
                            </div>
                            <div
                              className={`font-bold ${
                                daysLeft === null
                                  ? 'text-[#64748B]'
                                  : daysLeft <= 0
                                  ? 'text-red-600'
                                  : daysLeft <= 7
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                              }`}
                            >
                              {daysLeft === null
                                ? 'غير محدد'
                                : daysLeft <= 0
                                ? 'منتهي'
                                : `متبقي ${formatNumber(daysLeft)} يوم`}
                            </div>
                          </div>
                        </td>
                        <td data-label="تاريخ الاشتراك" className="date-text">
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
                        <td data-label="إجراءات">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openShopSubscriptionModal(shop)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37] bg-[#FBF7EB] px-2.5 py-1.5 text-xs font-semibold text-[#7C5807] transition hover:bg-[#9A6F08] hover:text-white"
                            >
                              <CalendarClock className="h-3.5 w-3.5" />
                              الاشتراك
                            </button>

                            <button
                              type="button"
                              disabled={busyId === shop.id}
                              onClick={() => handleToggle(shop.id, shop.status)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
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
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        /* Subscription Plans Management Tab */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[#1E242B]">
                إدارة باقات الاشتراك والأسعار
              </h3>
              <p className="text-xs text-[#64748B]">
                أي باقة تضيفها أو تعدل سعرها هنا تظهر فوراً في صفحة &quot;الاشتراكات&quot; لدى جميع المشتركين.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewPlan}
              className="inline-flex items-center gap-2 rounded-xl bg-[#9A6F08] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7C5807]"
            >
              <Plus className="h-4 w-4" />
              إضافة باقة جديدة
            </button>
          </div>

          {bundle.subscriptionPlans.length === 0 ? (
            <div className="rounded-2xl border border-[#E8E2D5] bg-white py-12 text-center text-sm text-[#64748B]">
              لا توجد باقات اشتراك مضافة حتى الآن.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {bundle.subscriptionPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-base font-bold text-[#1E242B]">
                        {plan.name}
                      </h4>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          plan.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {plan.is_active ? 'ظاهرة للمشتركين' : 'مخفية'}
                      </span>
                    </div>

                    <p className="mt-3 text-2xl font-bold text-[#9A6F08]">
                      {formatIQD(plan.price)}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-[#475569]">
                      المدة: {formatNumber(plan.duration_days)} يوم
                    </p>

                    {plan.description && (
                      <p className="mt-2.5 text-xs leading-6 text-[#64748B]">
                        {plan.description}
                      </p>
                    )}

                    {plan.features.length > 0 && (
                      <ul className="mt-3 space-y-1 border-t border-[#F1ECE2] pt-3 text-xs text-[#334155]">
                        {plan.features.map((f, idx) => (
                          <li key={idx}>• {f}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#F1ECE2] pt-3">
                    <button
                      type="button"
                      onClick={() => openEditPlan(plan)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#DDD5C7] px-3 py-1.5 text-xs font-semibold text-[#1E242B] hover:bg-[#FAF7F0]"
                    >
                      <Pencil className="h-3.5 w-3.5 text-[#9A6F08]" />
                      تعديل
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletePlanTarget(plan)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      حذف
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Plan Modal */}
      <ModalDialog
        open={openPlanModal}
        onClose={() => {
          setOpenPlanModal(false);
          setEditPlanTarget(null);
        }}
        title={editPlanTarget ? 'تعديل باقة الاشتراك' : 'إضافة باقة اشتراك جديدة'}
        subtitle="التعديلات والأسعار ستنعكس فوراً في صفحة الاشتراكات لدى المشتركين."
      >
        <form onSubmit={handleSavePlan} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155]">
              اسم الباقة *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              placeholder="مثال: الباقة الشهرية / الباقة الذهبية"
              className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                المدة (بالأيام) *
              </label>
              <NumericInput
                required
                allowDecimal={false}
                value={planDuration}
                onChange={setPlanDuration}
                placeholder="30"
                className="w-full rounded-xl border border-[#DDD5C7] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                السعر (دينار عراقي) *
              </label>
              <NumericInput
                required
                value={planPrice}
                onChange={setPlanPrice}
                placeholder="50000"
                className="w-full rounded-xl border border-[#DDD5C7] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155]">
              وصف الباقة
            </label>
            <input
              type="text"
              value={planDesc}
              onChange={(e) => setPlanDesc(e.target.value)}
              placeholder="وصف مختصر يظهر للمشترك..."
              className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155]">
              مميزات الباقة (كل ميزة في سطر مستقل)
            </label>
            <textarea
              rows={3}
              value={planFeaturesText}
              onChange={(e) => setPlanFeaturesText(e.target.value)}
              placeholder={'فواتير غير محدودة\nدعم فني مباشر\nنسخ احتياطي يومي'}
              className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2 text-sm outline-none focus:border-[#B8860B]"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#334155]">
            <input
              type="checkbox"
              checked={planActive}
              onChange={(e) => setPlanActive(e.target.checked)}
              className="h-4 w-4 accent-[#9A6F08]"
            />
            إظهار هذه الباقة للمشتركين
          </label>

          {planError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
              {planError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setOpenPlanModal(false);
                setEditPlanTarget(null);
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
              {saving ? 'جاري الحفظ...' : editPlanTarget ? 'حفظ التعديل' : 'إضافة الباقة'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Assign / Renew Shop Subscription Modal */}
      <ModalDialog
        open={Boolean(subShopTarget)}
        onClose={() => setSubShopTarget(null)}
        title={`إدارة اشتراك — ${subShopTarget?.name || ''}`}
        subtitle="اختر إحدى الباقات أو حدد تاريخ البداية والنهاية لتحديث المدة المتبقية لدى المشترك."
      >
        <form onSubmit={handleSaveShopSubscription} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              اختيار باقة جاهزة (تضبط المدة تلقائياً)
            </label>
            <select
              value={selectedPlanId}
              onChange={(e) => handleSelectPlanForShop(e.target.value)}
              className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
            >
              <option value="">-- باقة مخصصة --</option>
              {bundle.subscriptionPlans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name} ({formatNumber(plan.duration_days)} يوم -{' '}
                  {formatIQD(plan.price)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              اسم الباقة الظاهر للمشترك *
            </label>
            <input
              type="text"
              required
              value={customPlanName}
              onChange={(e) => setCustomPlanName(e.target.value)}
              className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                تاريخ بداية الاشتراك *
              </label>
              <input
                type="date"
                required
                value={subStartDate}
                onChange={(e) => setSubStartDate(e.target.value)}
                className="date-text w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 outline-none focus:border-[#B8860B]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                تاريخ انتهاء الاشتراك *
              </label>
              <input
                type="date"
                required
                value={subEndDate}
                onChange={(e) => setSubEndDate(e.target.value)}
                className="date-text w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 outline-none focus:border-[#B8860B]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSubShopTarget(null)}
              className="rounded-xl border border-[#DDD5C7] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F6F2E8]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#9A6F08] px-5 py-2 text-sm font-semibold text-white hover:bg-[#7C5807] disabled:opacity-60"
            >
              {saving ? 'جاري الحفظ...' : 'حفظ وتفعيل الاشتراك'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Plan Confirmation */}
      <ModalDialog
        open={Boolean(deletePlanTarget)}
        onClose={() => setDeletePlanTarget(null)}
        title="تأكيد حذف الباقة"
        subtitle="ستختفي هذه الباقة من صفحة الاشتراكات لدى المشتركين."
      >
        <div className="space-y-4">
          <p className="text-sm text-[#475569]">
            هل أنت متأكد من حذف باقة{' '}
            <strong className="text-[#1E242B]">{deletePlanTarget?.name}</strong>؟
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => setDeletePlanTarget(null)}
              className="rounded-xl border border-[#DDD5C7] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F6F2E8]"
            >
              تراجع
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleConfirmDeletePlan}
              className="rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {saving ? 'جاري الحذف...' : 'نعم، احذف الباقة'}
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
