'use client';

import React, { useState } from 'react';
import {
  BarChart3,
  Cloud,
  Crown,
  Gem,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Receipt,
  Scale,
  ShieldCheck,
  Users,
  Vault,
  WalletCards,
  X,
} from 'lucide-react';
import { isSupabaseConfigured } from '@/lib/supabase';
import { ActiveSection, Shop, UserProfile } from '@/types';

interface AppShellProps {
  user: UserProfile;
  shop: Shop | null;
  activeSection: ActiveSection;
  onNavigate: (section: ActiveSection) => void;
  onLogout: () => void;
  onOpenCloudConfig: () => void;
  children: React.ReactNode;
}

export function AppShell({
  user,
  shop,
  activeSection,
  onNavigate,
  onLogout,
  onOpenCloudConfig,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const cloudConnected = isSupabaseConfigured();

  const isSuper = user.role === 'super_admin';
  const isShopAdmin = user.role === 'shop_admin';

  const navItems: {
    id: ActiveSection;
    label: string;
    icon: React.ReactNode;
    visible: boolean;
  }[] = [
    {
      id: 'super_admin',
      label: 'إدارة المشتركين',
      icon: <ShieldCheck className="h-5 w-5" />,
      visible: isSuper,
    },
    {
      id: 'dashboard',
      label: 'الرئيسية',
      icon: <LayoutDashboard className="h-5 w-5" />,
      visible: !isSuper,
    },
    {
      id: 'sales',
      label: 'فواتير البيع',
      icon: <Receipt className="h-5 w-5" />,
      visible: !isSuper && (isShopAdmin || user.permissions.sales),
    },
    {
      id: 'scrap',
      label: 'فواتير الكسر',
      icon: <Scale className="h-5 w-5" />,
      visible: !isSuper && (isShopAdmin || user.permissions.scrap),
    },
    {
      id: 'merchandise',
      label: 'فواتير البضاعة',
      icon: <Package className="h-5 w-5" />,
      visible: !isSuper && (isShopAdmin || user.permissions.merchandise),
    },
    {
      id: 'expenses',
      label: 'المصاريف',
      icon: <WalletCards className="h-5 w-5" />,
      visible: !isSuper && (isShopAdmin || user.permissions.expenses),
    },
    {
      id: 'debts',
      label: 'الدائنين و المديونين',
      icon: <Handshake className="h-5 w-5" />,
      visible: !isSuper && (isShopAdmin || user.permissions.debts !== false),
    },
    {
      id: 'vaults',
      label: 'الصندوق (كاش ووزن)',
      icon: <Vault className="h-5 w-5" />,
      visible: !isSuper && (isShopAdmin || user.permissions.vaults),
    },
    {
      id: 'reports',
      label: 'التقارير',
      icon: <BarChart3 className="h-5 w-5" />,
      visible: !isSuper && (isShopAdmin || user.permissions.reports !== false),
    },
    {
      id: 'subscriptions',
      label: 'الاشتراكات',
      icon: <Crown className="h-5 w-5" />,
      visible: !isSuper && isShopAdmin,
    },
    {
      id: 'users',
      label: 'الموظفون والصلاحيات',
      icon: <Users className="h-5 w-5" />,
      visible: !isSuper && (isShopAdmin || user.permissions.manage_users),
    },
  ];

  const handleNavClick = (id: ActiveSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#1E242B] text-white">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#C59B27] to-[#8C6206] text-white shadow">
              <Gem className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-wide text-white">الأمين</h1>
              <p className="text-[11px] text-slate-400">
                {isSuper ? 'لوحة السوبر أدمن' : shop?.name || 'إدارة محلات الذهب'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="إغلاق القائمة"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 p-3" aria-label="القائمة الرئيسية">
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-[#B8860B] text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
        </nav>
      </div>

      {/* Footer Info & Logout */}
      <div className="space-y-2 border-t border-white/10 p-4">
        {isSuper && (
          <button
            type="button"
            onClick={onOpenCloudConfig}
            className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              cloudConnected
                ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                : 'border-amber-400/30 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20'
            }`}
          >
            <Cloud className="h-4 w-4" />
            {cloudConnected ? 'متصل بـ Supabase' : 'ربط قاعدة البيانات السحابية'}
          </button>
        )}

        <div className="rounded-xl bg-white/5 px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-white">{user.full_name}</p>
          <p className="truncate text-[11px] text-slate-400">
            {isSuper ? 'سوبر أدمن' : isShopAdmin ? 'مدير المحل' : 'موظف'} • @{user.username}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/8 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20 hover:text-red-200"
        >
          <LogOut className="h-4 w-4" />
          تسجيل الخروج
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[#FAF8F4]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-68 shrink-0 lg:block">{SidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 max-w-[85vw] shadow-2xl">{SidebarContent}</div>
          <button
            type="button"
            aria-label="إغلاق القائمة الجانبية"
            onClick={() => setMobileMenuOpen(false)}
            className="flex-1 bg-slate-900/50 backdrop-blur-[2px]"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E8E2D5] bg-white/90 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="فتح القائمة"
              className="rounded-xl border border-[#E8E2D5] p-2 text-[#1E242B] hover:bg-[#FAF7F0]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#9A6F08] text-white">
                <Gem className="h-4 w-4" />
              </div>
              <span className="font-bold text-[#1E242B]">الأمين</span>
            </div>
          </div>

          {isSuper && (
            <button
              type="button"
              onClick={onOpenCloudConfig}
              className="rounded-full border border-[#E8E2D5] px-2.5 py-1 text-[11px] font-medium text-[#5C6570]"
            >
              {cloudConnected ? 'سحابي ✓' : 'محلي'}
            </button>
          )}
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
