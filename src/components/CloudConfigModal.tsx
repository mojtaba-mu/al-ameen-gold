'use client';

import React, { useState } from 'react';
import { Cloud, CheckCircle2, Trash2, Database } from 'lucide-react';
import { ModalDialog } from './ui/ModalDialog';
import {
  clearSupabaseRuntimeConfig,
  getSupabaseConfig,
  isSupabaseConfigured,
  saveSupabaseRuntimeConfig,
} from '@/lib/supabase';

interface CloudConfigModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function CloudConfigModal({
  open,
  onClose,
  onSaved,
}: CloudConfigModalProps) {
  const existing = getSupabaseConfig();
  const [url, setUrl] = useState(existing.url);
  const [anonKey, setAnonKey] = useState(existing.anonKey);
  const [error, setError] = useState('');
  const connected = isSupabaseConfigured();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim().startsWith('https://') || !anonKey.trim()) {
      setError('يرجى إدخال رابط مشروع Supabase الصحيح (يبدأ بـ https://) ومفتاح Anon Key.');
      return;
    }
    saveSupabaseRuntimeConfig(url, anonKey);
    setError('');
    onSaved();
    onClose();
  };

  const handleDisconnect = () => {
    clearSupabaseRuntimeConfig();
    setUrl('');
    setAnonKey('');
    onSaved();
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="الربط المباشر مع قاعدة البيانات السحابية (Supabase)"
      subtitle="اربط منصة الأمين بمشروعك المجاني على Supabase لحفظ البيانات سحابياً ومشاركتها مع تطبيق الموبايل مستقبلاً."
    >
      <div className="space-y-4">
        <div
          className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
            connected
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          {connected ? (
            <>
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold">متصل بقاعدة البيانات السحابية (Supabase)</p>
                <p className="text-xs opacity-80">جميع الفواتير والصناديق تُحفظ مباشرة على السحابة.</p>
              </div>
            </>
          ) : (
            <>
              <Database className="h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <p className="font-semibold">وضع التجربة المحلي نشط حالياً</p>
                <p className="text-xs opacity-85">
                  أدخل مفاتيح مشروعك المجاني من Supabase أدناه للتحول فوراً للتخزين السحابي الحقيقي.
                </p>
              </div>
            </>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#334155]">
              رابط المشروع (Project URL)
            </label>
            <input
              type="url"
              dir="ltr"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://xxxxxxxxxxxx.supabase.co"
              className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#B8860B]/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#334155]">
              مفتاح الوصول العام (Anon Public Key)
            </label>
            <input
              type="password"
              dir="ltr"
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
              className="w-full rounded-xl border border-[#DDD5C7] bg-[#FCFBF8] px-3.5 py-2.5 text-sm outline-none focus:border-[#B8860B] focus:ring-2 focus:ring-[#B8860B]/20"
            />
          </div>

          <div className="rounded-xl bg-[#F8F5EE] p-3.5 text-xs leading-6 text-[#475569]">
            <p className="font-semibold text-[#1E242B]">خطوات الربط السريع (مجاناً):</p>
            <ol className="mt-1 list-inside list-decimal space-y-0.5">
              <li>أنشئ مشروعاً مجانياً في <strong>supabase.com</strong>.</li>
              <li>انسخ محتوى الملف <code className="rounded bg-white px-1.5 py-0.5 font-mono">supabase/schema.sql</code> وشغّله في <strong>SQL Editor</strong>.</li>
              <li>من <strong>Project Settings &gt; API</strong> انسخ Project URL و Anon Key والصقهما هنا (أو في ملف <code className="rounded bg-white px-1.5 py-0.5 font-mono">.env.local</code>).</li>
            </ol>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {connected ? (
              <button
                type="button"
                onClick={handleDisconnect}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
                العودة للوضع المحلي
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#DDD5C7] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-[#F6F2E8]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-[#9A6F08] px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7C5807]"
              >
                <Cloud className="h-4 w-4" />
                حفظ والاتصال
              </button>
            </div>
          </div>
        </form>
      </div>
    </ModalDialog>
  );
}
