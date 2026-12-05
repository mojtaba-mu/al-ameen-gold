'use client';

import React, { useState } from 'react';
import {
  Cloud,
  Gem,
  Lock,
  LogIn,
  ShieldCheck,
  Store,
  UserPlus,
  User,
} from 'lucide-react';
import { loginUser, registerNewShop } from '@/lib/data-service';
import { isSupabaseConfigured } from '@/lib/supabase';
import { UserProfile } from '@/types';

interface AuthViewProps {
  onAuthenticated: (user: UserProfile) => void;
  onOpenCloudConfig: () => void;
}

export function AuthView({ onAuthenticated, onOpenCloudConfig }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Register fields
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [initialCash, setInitialCash] = useState('');
  const [initialGold, setInitialGold] = useState('');

  const cloudConnected = isSupabaseConfigured();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await loginUser(identifier, password);
    setLoading(false);
    if (res.error || !res.user) {
      setError(res.error || 'تعذر تسجيل الدخول.');
      return;
    }
    onAuthenticated(res.user);
  };

  const handleQuickDemo = async (u: string, p: string) => {
    setError('');
    setLoading(true);
    const res = await loginUser(u, p);
    setLoading(false);
    if (res.user) {
      onAuthenticated(res.user);
    } else if (res.error) {
      setError(res.error);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!shopName.trim() || !ownerName.trim() || !regUsername.trim() || regPassword.length < 6) {
      setError('يرجى ملء اسم المحل، اسم المالك، اسم المستخدم، وكلمة مرور (6 أحرف على الأقل).');
      return;
    }
    setLoading(true);
    const res = await registerNewShop({
      shopName,
      ownerName,
      phone,
      address,
      username: regUsername,
      email: regEmail,
      password: regPassword,
      initialCash: Number(initialCash) || 0,
      initialGold: Number(initialGold) || 0,
    });
    setLoading(false);
    if (res.error || !res.user) {
      setError(res.error || 'تعذر إتمام التسجيل.');
      return;
    }
    onAuthenticated(res.user);
  };

  return (
    <div className="min-h-dvh bg-[#FAF8F4] px-4 py-8 sm:py-12 flex flex-col items-center justify-center">
      {/* Top Cloud Status Pill */}
      <div className="mb-6 flex w-full max-w-4xl items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#B8860B] to-[#8C6206] text-white shadow-md">
            <Gem className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#1E242B]">منصة الأمين</h1>
            <p className="text-xs text-[#64748B]">النظام السحابي المتكامل لإدارة محلات الذهب</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenCloudConfig}
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
            cloudConnected
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              : 'border-[#E2D9C8] bg-white text-[#5C6570] hover:border-[#B8860B] hover:text-[#1E242B]'
          }`}
        >
          <Cloud className="h-3.5 w-3.5" />
          {cloudConnected ? 'متصل بـ Supabase' : 'ربط قاعدة البيانات السحابية'}
        </button>
      </div>

      {/* Main Auth Card */}
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#E8E2D5] bg-white shadow-[0_18px_50px_rgba(30,36,43,0.07)] md:grid-cols-12">
        {/* Right Decorative Panel */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-[#232A34] via-[#1E242B] to-[#171C22] p-7 text-white md:col-span-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B8860B]/20 px-3 py-1 text-xs font-medium text-[#E9D28C]">
              <ShieldCheck className="h-3.5 w-3.5" />
              دقة محاسبية عالية بالدينار العراقي
            </span>
            <h2 className="mt-5 text-2xl font-bold leading-snug">
              إدارة محلك للذهب بكل سهولة وأمان من أي جهاز
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">
              تابع فواتير البيع، الكسر، البضاعة، المصاريف، ورصيد صندوق الكاش وصندوق الوزن لحظة بلحظة مع نظام صلاحيات متكامل للموظفين.
            </p>
          </div>

          <div className="mt-8 space-y-2.5 border-t border-white/10 pt-5 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#D4AF37]" />
              <span>تحديث فوري وتلقائي لصندوق الكاش وصندوق الوزن</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#D4AF37]" />
              <span>تصميم متجاوب بالكامل للكمبيوتر والموبايل</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#D4AF37]" />
              <span>قاعدة بيانات سحابية جاهزة لتطبيق Android و iOS</span>
            </div>
          </div>
        </div>

        {/* Left Form Panel */}
        <div className="p-6 sm:p-8 md:col-span-7">
          {/* Switch Tabs */}
          <div className="mb-6 grid grid-cols-2 rounded-2xl bg-[#F5F1E8] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-[#1E242B] shadow-sm'
                  : 'text-[#64748B] hover:text-[#1E242B]'
              }`}
            >
              <LogIn className="h-4 w-4" />
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
                mode === 'register'
                  ? 'bg-white text-[#1E242B] shadow-sm'
                  : 'text-[#64748B] hover:text-[#1E242B]'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              تسجيل محل جديد
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#334155]">
                  اسم المستخدم أو البريد الإلكتروني
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="مثال: admin أو superadmin"
                    className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] py-2.5 pr-10 pl-3.5 text-sm outline-none transition focus:border-[#B8860B] focus:bg-white focus:ring-2 focus:ring-[#B8860B]/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#334155]">
                  كلمة المرور
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute right-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] py-2.5 pr-10 pl-3.5 text-sm outline-none transition focus:border-[#B8860B] focus:bg-white focus:ring-2 focus:ring-[#B8860B]/20"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#9A6F08] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7C5807] disabled:opacity-60"
              >
                {loading ? 'جاري التحقق...' : 'دخول إلى منصة الأمين'}
              </button>

              <p className="text-center text-xs text-[#64748B]">
                غير مسجل في المنصة؟{' '}
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="font-semibold text-[#9A6F08] hover:underline"
                >
                  اضغط هنا لتسجيل محلك الآن
                </button>
              </p>

              {/* Quick Demo Access in Local Mode */}
              {!cloudConnected && (
                <div className="mt-5 rounded-2xl border border-[#EAE2D3] bg-[#FAF7F0] p-4">
                  <p className="mb-2.5 text-xs font-semibold text-[#475569]">
                    دخول سريع للتجربة الفورية (الوضع المحلي):
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => handleQuickDemo('admin', '123456')}
                      className="rounded-xl border border-[#E2D9C8] bg-white px-3 py-2 text-xs font-semibold text-[#1E242B] transition hover:border-[#B8860B] hover:bg-[#FBF7EB]"
                    >
                      مدير المحل (admin)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickDemo('ali', '123456')}
                      className="rounded-xl border border-[#E2D9C8] bg-white px-3 py-2 text-xs font-semibold text-[#1E242B] transition hover:border-[#B8860B] hover:bg-[#FBF7EB]"
                    >
                      موظف مبيعات (ali)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickDemo('superadmin', 'admin123')}
                      className="rounded-xl border border-[#E2D9C8] bg-white px-3 py-2 text-xs font-semibold text-[#9A6F08] transition hover:border-[#B8860B] hover:bg-[#FBF7EB]"
                    >
                      السوبر أدمن
                    </button>
                  </div>
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    اسم المحل *
                  </label>
                  <div className="relative">
                    <Store className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
                    <input
                      type="text"
                      required
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      placeholder="مجوهرات..."
                      className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] py-2 pr-9 pl-3 text-sm outline-none focus:border-[#B8860B]"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    اسم المالك / المدير *
                  </label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="الاسم الكامل"
                    className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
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
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    العنوان
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="المدينة - السوق"
                    className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    اسم المستخدم للدخول (إنجليزي) *
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="myshop_admin"
                    className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#334155]">
                    كلمة المرور (6 أحرف فأكثر) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#334155]">
                  البريد الإلكتروني (اختياري)
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="shop@example.com"
                  className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3 py-2 text-sm outline-none focus:border-[#B8860B]"
                />
              </div>

              <div className="grid gap-3 rounded-xl bg-[#FAF7F0] p-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    رصيد الكاش الافتتاحي (د.ع)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={initialCash}
                    onChange={(e) => setInitialCash(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-lg border border-[#DDD5C7] bg-white px-3 py-1.5 text-sm outline-none focus:border-[#B8860B]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    رصيد الوزن الافتتاحي (غرام)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={initialGold}
                    onChange={(e) => setInitialGold(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-lg border border-[#DDD5C7] bg-white px-3 py-1.5 text-sm outline-none focus:border-[#B8860B]"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#9A6F08] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7C5807] disabled:opacity-60"
              >
                {loading ? 'جاري إنشاء الحساب...' : 'إنشاء حساب المحل والدخول'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
