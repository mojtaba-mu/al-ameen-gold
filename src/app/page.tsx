'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  getCurrentSession,
  getShopBundle,
  getSuperAdminBundle,
  logoutUser,
  ShopBundle,
  SuperAdminBundle,
} from '@/lib/data-service';
import { ActiveSection, UserProfile } from '@/types';
import { AppShell } from '@/components/AppShell';
import { AuthView } from '@/components/AuthView';
import { CloudConfigModal } from '@/components/CloudConfigModal';
import { DashboardHome } from '@/components/DashboardHome';
import { DebtsView } from '@/components/DebtsView';
import { ExpensesView } from '@/components/ExpensesView';
import { MerchandiseView } from '@/components/MerchandiseView';
import { ReportsView } from '@/components/ReportsView';
import { SalesView } from '@/components/SalesView';
import { ScrapView } from '@/components/ScrapView';
import { SubscriptionsView } from '@/components/SubscriptionsView';
import { SuperAdminView } from '@/components/SuperAdminView';
import { UsersView } from '@/components/UsersView';
import { VaultsView } from '@/components/VaultsView';

export default function HomePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [booting, setBooting] = useState(true);
  const [activeSection, setActiveSection] = useState<ActiveSection>('dashboard');
  const [shopBundle, setShopBundle] = useState<ShopBundle | null>(null);
  const [superBundle, setSuperBundle] = useState<SuperAdminBundle | null>(null);
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [autoOpenNewSale, setAutoOpenNewSale] = useState(false);

  const loadDataForUser = useCallback(async (profile: UserProfile) => {
    if (profile.role === 'super_admin') {
      const sb = await getSuperAdminBundle();
      setSuperBundle(sb);
      setShopBundle(null);
      setActiveSection('super_admin');
    } else if (profile.shop_id) {
      const bundle = await getShopBundle(profile.shop_id);
      setShopBundle(bundle);
      setSuperBundle(null);
    }
  }, []);

  const reloadSession = useCallback(async () => {
    setBooting(true);
    try {
      const sessionUser = await getCurrentSession();
      setUser(sessionUser);
      if (sessionUser) {
        await loadDataForUser(sessionUser);
        setActiveSection(sessionUser.role === 'super_admin' ? 'super_admin' : 'dashboard');
      } else {
        setShopBundle(null);
        setSuperBundle(null);
      }
    } finally {
      setBooting(false);
    }
  }, [loadDataForUser]);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      try {
        const sessionUser = await getCurrentSession();
        if (cancelled) return;
        setUser(sessionUser);
        if (sessionUser) {
          await loadDataForUser(sessionUser);
          if (cancelled) return;
          setActiveSection(sessionUser.role === 'super_admin' ? 'super_admin' : 'dashboard');
        }
      } finally {
        if (!cancelled) {
          setBooting(false);
        }
      }
    };

    void init();

    return () => {
      cancelled = true;
    };
  }, [loadDataForUser]);

  const handleAuthenticated = async (profile: UserProfile) => {
    setUser(profile);
    setActiveSection(profile.role === 'super_admin' ? 'super_admin' : 'dashboard');
    await loadDataForUser(profile);
  };

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setShopBundle(null);
    setSuperBundle(null);
  };

  const handleRefresh = async () => {
    if (user) {
      await loadDataForUser(user);
    }
  };

  if (booting) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#FAF8F4]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#E8E2D5] border-t-[#9A6F08]" />
          <p className="mt-3 text-sm font-medium text-[#64748B]">
            جاري تحميل منصة الأمين...
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {!user ? (
        <AuthView
          onAuthenticated={handleAuthenticated}
          onOpenCloudConfig={() => setCloudModalOpen(true)}
        />
      ) : (
        <AppShell
          user={user}
          shop={shopBundle?.shop || null}
          activeSection={activeSection}
          onNavigate={setActiveSection}
          onLogout={handleLogout}
          onOpenCloudConfig={() => setCloudModalOpen(true)}
        >
          {user.role === 'super_admin' && superBundle ? (
            <SuperAdminView bundle={superBundle} onRefresh={handleRefresh} />
          ) : shopBundle ? (
            <>
              {activeSection === 'dashboard' && (
                <DashboardHome
                  user={user}
                  bundle={shopBundle}
                  onNavigate={setActiveSection}
                  onNewSale={() => {
                    setAutoOpenNewSale(true);
                    setActiveSection('sales');
                  }}
                />
              )}
              {activeSection === 'sales' && (
                <SalesView
                  user={user}
                  invoices={shopBundle.salesInvoices}
                  onRefresh={handleRefresh}
                  autoOpenNew={autoOpenNewSale}
                  onConsumedAutoOpen={() => setAutoOpenNewSale(false)}
                />
              )}
              {activeSection === 'scrap' && (
                <ScrapView
                  user={user}
                  invoices={shopBundle.scrapInvoices}
                  onRefresh={handleRefresh}
                />
              )}
              {activeSection === 'merchandise' && (
                <MerchandiseView
                  user={user}
                  invoices={shopBundle.merchandiseInvoices}
                  onRefresh={handleRefresh}
                />
              )}
              {activeSection === 'expenses' && (
                <ExpensesView
                  user={user}
                  expenses={shopBundle.expenses}
                  categories={shopBundle.expenseCategories}
                  onRefresh={handleRefresh}
                />
              )}
              {activeSection === 'debts' && (
                <DebtsView
                  user={user}
                  parties={shopBundle.debtParties}
                  records={shopBundle.debtRecords}
                  payments={shopBundle.debtPayments}
                  onRefresh={handleRefresh}
                />
              )}
              {activeSection === 'vaults' && (
                <VaultsView
                  user={user}
                  shop={shopBundle.shop}
                  transactions={shopBundle.vaultTransactions}
                  onRefresh={handleRefresh}
                />
              )}
              {activeSection === 'reports' && (
                <ReportsView bundle={shopBundle} />
              )}
              {activeSection === 'subscriptions' && (
                <SubscriptionsView
                  shop={shopBundle.shop}
                  plans={shopBundle.subscriptionPlans}
                />
              )}
              {activeSection === 'users' && user.shop_id && (
                <UsersView
                  shopId={user.shop_id}
                  users={shopBundle.users}
                  onRefresh={handleRefresh}
                />
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-[#E8E2D5] bg-white p-8 text-center text-sm text-[#64748B]">
              تعذر تحميل بيانات المحل. يرجى التحقق من اتصال قاعدة البيانات.
            </div>
          )}
        </AppShell>
      )}

      <CloudConfigModal
        open={cloudModalOpen}
        onClose={() => setCloudModalOpen(false)}
        onSaved={() => {
          void reloadSession();
        }}
      />
    </>
  );
}
