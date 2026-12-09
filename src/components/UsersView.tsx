'use client';

import React, { useState } from 'react';
import { Shield, UserPlus, Check, X } from 'lucide-react';
import { createEmployee, updateEmployeePermissions } from '@/lib/data-service';
import { UserPermissions, UserProfile } from '@/types';
import { ModalDialog } from './ui/ModalDialog';

interface UsersViewProps {
  shopId: string;
  users: UserProfile[];
  onRefresh: () => Promise<void>;
}

const PERMISSION_LABELS: { key: keyof UserPermissions; label: string }[] = [
  { key: 'sales', label: 'فواتير البيع' },
  { key: 'scrap', label: 'فواتير الكسر' },
  { key: 'merchandise', label: 'فواتير البضاعة' },
  { key: 'expenses', label: 'المصاريف' },
  { key: 'debts', label: 'الدائنين و المديونين' },
  { key: 'vaults', label: 'الصناديق (كاش ووزن)' },
  { key: 'reports', label: 'التقارير' },
  { key: 'delete_invoices', label: 'حذف الفواتير' },
  { key: 'manage_users', label: 'إدارة الموظفين' },
];

const DEFAULT_EMP_PERMS: UserPermissions = {
  sales: true,
  scrap: true,
  merchandise: false,
  expenses: true,
  debts: true,
  vaults: true,
  reports: true,
  delete_invoices: false,
  manage_users: false,
};

export function UsersView({ shopId, users, onRefresh }: UsersViewProps) {
  const [openModal, setOpenModal] = useState(false);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [perms, setPerms] = useState<UserPermissions>(DEFAULT_EMP_PERMS);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const togglePerm = (key: keyof UserPermissions) => {
    setPerms((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !username.trim() || password.length < 6) {
      setError('يرجى إدخال الاسم، اسم المستخدم، وكلمة مرور من 6 أحرف على الأقل.');
      return;
    }
    setSaving(true);
    const res = await createEmployee(shopId, {
      fullName,
      username,
      phone,
      password,
      permissions: perms,
    });
    setSaving(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setFullName('');
    setUsername('');
    setPhone('');
    setPassword('');
    setPerms(DEFAULT_EMP_PERMS);
    setOpenModal(false);
    await onRefresh();
  };

  const handleToggleUserStatus = async (emp: UserProfile) => {
    await updateEmployeePermissions(emp.id, emp.permissions, !emp.is_active);
    await onRefresh();
  };

  const handleToggleExistingPerm = async (
    emp: UserProfile,
    key: keyof UserPermissions
  ) => {
    if (emp.role === 'shop_admin') return;
    const currentVal =
      key === 'debts' || key === 'reports'
        ? emp.permissions[key] !== false
        : Boolean(emp.permissions[key]);
    const next = { ...emp.permissions, [key]: !currentVal };
    await updateEmployeePermissions(emp.id, next, emp.is_active);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1E242B]">إدارة الموظفين والصلاحيات</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            أضف موظفين جدد بحسابات مستقلة (يوزر وكلمة مرور) وحدد صلاحية كل موظف بدقة.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOpenModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#9A6F08] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7C5807]"
        >
          <UserPlus className="h-4 w-4" />
          إضافة موظف جديد
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {users.map((emp) => {
          const isAdmin = emp.role === 'shop_admin';
          return (
            <div
              key={emp.id}
              className="rounded-2xl border border-[#E8E2D5] bg-white p-5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[#1E242B]">{emp.full_name}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isAdmin
                          ? 'bg-[#FBF7EB] text-[#9A6F08]'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {isAdmin ? 'مدير المحل' : 'موظف'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]" dir="ltr">
                    @{emp.username} {emp.phone ? `• ${emp.phone}` : ''}
                  </p>
                </div>

                {!isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleToggleUserStatus(emp)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      emp.is_active
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-red-50 text-red-700 hover:bg-red-100'
                    }`}
                  >
                    {emp.is_active ? 'حساب نشط' : 'حساب موقوف'}
                  </button>
                )}
              </div>

              <div className="mt-4 border-t border-[#F1ECE2] pt-3.5">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                  <Shield className="h-3.5 w-3.5 text-[#9A6F08]" />
                  الصلاحيات الممنوحة (اضغط لتعديلها):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {PERMISSION_LABELS.map((item) => {
                    const enabled =
                      isAdmin ||
                      (item.key === 'debts' || item.key === 'reports'
                        ? emp.permissions[item.key] !== false
                        : Boolean(emp.permissions[item.key]));
                    return (
                      <button
                        key={item.key}
                        type="button"
                        disabled={isAdmin}
                        onClick={() => handleToggleExistingPerm(emp, item.key)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                          enabled
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-[#E5DED0] bg-[#FAF8F4] text-[#94A3B8]'
                        } ${isAdmin ? 'cursor-default' : 'hover:opacity-80'}`}
                      >
                        {enabled ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <X className="h-3 w-3" />
                        )}
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Employee Modal */}
      <ModalDialog
        open={openModal}
        onClose={() => setOpenModal(false)}
        title="إضافة موظف جديد"
        subtitle="سيتمكن الموظف من الدخول باستخدام اسم المستخدم وكلمة المرور حسب الصلاحيات المحددة."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                الاسم الكامل *
              </label>
              <input
                type="text"
                required
                autoFocus
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: كرار علي"
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                رقم الهاتف
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0770xxxxxxx"
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                اسم المستخدم (اليوزر) *
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="karar_sales"
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                كلمة المرور *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 أحرف فأكثر"
                className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-[#334155]">حدد صلاحيات الموظف:</p>
            <div className="grid grid-cols-2 gap-2">
              {PERMISSION_LABELS.map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#E8E2D5] bg-[#FAF8F4] px-3 py-2 text-xs font-medium text-[#1E242B]"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(perms[item.key])}
                    onChange={() => togglePerm(item.key)}
                    className="h-4 w-4 accent-[#9A6F08]"
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpenModal(false)}
              className="rounded-xl border border-[#DDD5C7] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F6F2E8]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#9A6F08] px-5 py-2 text-sm font-semibold text-white hover:bg-[#7C5807] disabled:opacity-60"
            >
              {saving ? 'جاري الحفظ...' : 'حفظ الموظف'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
