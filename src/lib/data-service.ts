import {
  DebtAssetType,
  DebtParty,
  DebtPartyType,
  DebtPayment,
  DebtRecord,
  Expense,
  ExpenseCategory,
  MerchandiseInvoice,
  PaymentMethod,
  SalesInvoice,
  ScrapInvoice,
  ScrapOperationType,
  Shop,
  SubscriptionPlan,
  UserPermissions,
  UserProfile,
  VaultDirection,
  VaultSourceType,
  VaultTransaction,
  VaultType,
} from '@/types';
import { formatNumber } from './format';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';

const LOCAL_DB_KEY = 'alameen_gold_db_v1';
const LOCAL_SESSION_KEY = 'alameen_gold_session_v1';

interface LocalDatabase {
  shops: Shop[];
  profiles: UserProfile[];
  expense_categories: ExpenseCategory[];
  sales_invoices: SalesInvoice[];
  scrap_invoices: ScrapInvoice[];
  merchandise_invoices: MerchandiseInvoice[];
  expenses: Expense[];
  vault_transactions: VaultTransaction[];
  debt_parties: DebtParty[];
  debt_records: DebtRecord[];
  debt_payments: DebtPayment[];
  subscription_plans: SubscriptionPlan[];
}

export interface ShopBundle {
  shop: Shop;
  users: UserProfile[];
  expenseCategories: ExpenseCategory[];
  salesInvoices: SalesInvoice[];
  scrapInvoices: ScrapInvoice[];
  merchandiseInvoices: MerchandiseInvoice[];
  expenses: Expense[];
  vaultTransactions: VaultTransaction[];
  debtParties: DebtParty[];
  debtRecords: DebtRecord[];
  debtPayments: DebtPayment[];
  subscriptionPlans: SubscriptionPlan[];
}

export interface SuperAdminBundle {
  shops: Shop[];
  profiles: UserProfile[];
  subscriptionPlans: SubscriptionPlan[];
  totalSalesCount: number;
  totalScrapCount: number;
  totalMerchandiseCount: number;
  totalExpensesCount: number;
}

function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
}

function createDefaultPlans(now: string): SubscriptionPlan[] {
  return [
    {
      id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1',
      name: 'الباقة الشهرية',
      duration_days: 30,
      price: 50000,
      description: 'مناسبة للبداية وإدارة جميع عمليات المحل الشهرية.',
      features: [
        'فواتير البيع والكسر والبضاعة غير محدودة',
        'إدارة صندوق الكاش وصندوق الوزن',
        'صفحة الدائنين والمديونين والتقارير',
      ],
      is_active: true,
      created_at: now,
    },
    {
      id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2',
      name: 'الباقة نصف السنوية',
      duration_days: 180,
      price: 250000,
      description: 'توفير ممتاز لمدة 6 أشهر مع كامل المزايا.',
      features: [
        'كامل مزايا الباقة الشهرية',
        'عدد غير محدود من الموظفين والصلاحيات',
        'دعم فني أولوية وتحديثات مجانية',
      ],
      is_active: true,
      created_at: now,
    },
    {
      id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee3',
      name: 'الباقة السنوية',
      duration_days: 365,
      price: 450000,
      description: 'أفضل قيمة سنوية لمحلات الذهب والمجوهرات.',
      features: [
        'كامل مزايا المنصة طوال العام',
        'نسخ احتياطي سحابي مستمر',
        'دعم فني مباشر وتخصيص أولوية',
      ],
      is_active: true,
      created_at: now,
    },
  ];
}

function createSeedDatabase(): LocalDatabase {
  const now = new Date().toISOString();
  const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const shop1Id = '11111111-1111-4111-8111-111111111111';
  const shop2Id = '22222222-2222-4222-8222-222222222222';
  const superAdminId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const shopAdminId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const employeeId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const catRentId = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1';
  const catElecId = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd2';
  const catHospitalityId = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd3';
  const catSalariesId = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd4';

  return {
    shops: [
      {
        id: shop1Id,
        name: 'مجوهرات الأمين - الفرع الرئيسي',
        owner_name: 'الحاج أبو محمد الأمين',
        phone: '07701234567',
        address: 'بغداد - الكاظمية - سوق الذهب',
        currency: 'IQD',
        status: 'active',
        cash_balance: 50000000,
        gold_balance: 1250.5,
        subscription_plan_id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1',
        subscription_plan_name: 'الباقة الشهرية',
        subscription_start_date: now,
        subscription_end_date: in30Days,
        created_at: now,
      },
      {
        id: shop2Id,
        name: 'مجوهرات النور للذهب',
        owner_name: 'أحمد العراقي',
        phone: '07809876543',
        address: 'البصرة - العشار - سوق الصاغة',
        currency: 'IQD',
        status: 'active',
        cash_balance: 28500000,
        gold_balance: 840.25,
        subscription_plan_id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1',
        subscription_plan_name: 'الباقة الشهرية',
        subscription_start_date: now,
        subscription_end_date: in30Days,
        created_at: now,
      },
    ],
    profiles: [
      {
        id: superAdminId,
        shop_id: null,
        full_name: 'المدير العام للمنصة (السوبر أدمن)',
        username: 'superadmin',
        email: 'superadmin@alameen.local',
        phone: '07700000000',
        role: 'super_admin',
        permissions: {
          sales: true,
          scrap: true,
          merchandise: true,
          expenses: true,
          vaults: true,
          debts: true,
          delete_invoices: true,
          manage_users: true,
        },
        is_active: true,
        created_at: now,
        password: 'admin123',
      },
      {
        id: shopAdminId,
        shop_id: shop1Id,
        full_name: 'محمد الأمين (مدير المحل)',
        username: 'admin',
        email: 'admin@alameen.local',
        phone: '07701234567',
        role: 'shop_admin',
        permissions: {
          sales: true,
          scrap: true,
          merchandise: true,
          expenses: true,
          vaults: true,
          debts: true,
          delete_invoices: true,
          manage_users: true,
        },
        is_active: true,
        created_at: now,
        password: '123456',
      },
      {
        id: employeeId,
        shop_id: shop1Id,
        full_name: 'علي حسين (موظف مبيعات)',
        username: 'ali',
        email: 'ali@alameen.local',
        phone: '07712223344',
        role: 'employee',
        permissions: {
          sales: true,
          scrap: true,
          merchandise: false,
          expenses: true,
          vaults: true,
          debts: true,
          delete_invoices: false,
          manage_users: false,
        },
        is_active: true,
        created_at: now,
        password: '123456',
      },
    ],
    expense_categories: [
      { id: catRentId, shop_id: shop1Id, name: 'إيجار المحل', created_at: now },
      { id: catElecId, shop_id: shop1Id, name: 'كهرباء ومولد', created_at: now },
      { id: catHospitalityId, shop_id: shop1Id, name: 'ضيافة ومشروبات', created_at: now },
      { id: catSalariesId, shop_id: shop1Id, name: 'رواتب موظفين', created_at: now },
    ],
    sales_invoices: [],
    scrap_invoices: [],
    merchandise_invoices: [],
    expenses: [],
    vault_transactions: [
      {
        id: uid(),
        shop_id: shop1Id,
        vault_type: 'cash',
        direction: 'in',
        amount: 50000000,
        balance_after: 50000000,
        source_type: 'manual_adjust',
        source_id: null,
        party_name: 'رصيد افتتاحي',
        notes: 'تأسيس صندوق الكاش الافتتاحي للمحل',
        tx_date: now,
        created_by_name: 'محمد الأمين (مدير المحل)',
        created_at: now,
      },
      {
        id: uid(),
        shop_id: shop1Id,
        vault_type: 'gold',
        direction: 'in',
        amount: 1250.5,
        balance_after: 1250.5,
        source_type: 'manual_adjust',
        source_id: null,
        party_name: 'رصيد افتتاحي',
        notes: 'تأسيس صندوق الوزن الافتتاحي للمحل',
        tx_date: now,
        created_by_name: 'محمد الأمين (مدير المحل)',
        created_at: now,
      },
    ],
    debt_parties: [],
    debt_records: [],
    debt_payments: [],
    subscription_plans: createDefaultPlans(now),
  };
}

function readLocalDB(): LocalDatabase {
  if (typeof window === 'undefined') return createSeedDatabase();
  const raw = window.localStorage.getItem(LOCAL_DB_KEY);
  if (!raw) {
    const seed = createSeedDatabase();
    window.localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(seed));
    return seed;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    return {
      shops: parsed.shops || [],
      profiles: parsed.profiles || [],
      expense_categories: parsed.expense_categories || [],
      sales_invoices: parsed.sales_invoices || [],
      scrap_invoices: parsed.scrap_invoices || [],
      merchandise_invoices: parsed.merchandise_invoices || [],
      expenses: parsed.expenses || [],
      vault_transactions: parsed.vault_transactions || [],
      debt_parties: parsed.debt_parties || [],
      debt_records: parsed.debt_records || [],
      debt_payments: parsed.debt_payments || [],
      subscription_plans:
        parsed.subscription_plans && parsed.subscription_plans.length > 0
          ? parsed.subscription_plans
          : createDefaultPlans(new Date().toISOString()),
    };
  } catch {
    const seed = createSeedDatabase();
    window.localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(seed));
    return seed;
  }
}

function writeLocalDB(db: LocalDatabase): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
}

function round3(n: number): number {
  return Math.round((n + Number.EPSILON) * 1000) / 1000;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// ============================================================================
// Auth & Session
// ============================================================================

export async function getCurrentSession(): Promise<UserProfile | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const { data: authData } = await sb.auth.getUser();
    if (!authData.user) return null;
    const { data: profile } = await sb
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .single();
    if (!profile || !profile.is_active) return null;
    return profile as UserProfile;
  }

  if (typeof window === 'undefined') return null;
  const userId = window.localStorage.getItem(LOCAL_SESSION_KEY);
  if (!userId) return null;
  const db = readLocalDB();
  const user = db.profiles.find((p) => p.id === userId && p.is_active);
  return user || null;
}

export async function loginUser(
  identifier: string,
  password: string
): Promise<{ user?: UserProfile; error?: string }> {
  const cleanId = identifier.trim().toLowerCase();
  if (!cleanId || !password) {
    return { error: 'يرجى إدخال اسم المستخدم (أو البريد) وكلمة المرور.' };
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const emailToUse = cleanId.includes('@') ? cleanId : `${cleanId}@alameen.local`;
    const { data, error } = await sb.auth.signInWithPassword({
      email: emailToUse,
      password,
    });
    if (error || !data.user) {
      return { error: 'بيانات الدخول غير صحيحة. تأكد من اسم المستخدم وكلمة المرور.' };
    }
    const { data: profile, error: pErr } = await sb
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();
    if (pErr || !profile) {
      return { error: 'لم يتم العثور على ملف المستخدم في قاعدة البيانات.' };
    }
    if (!profile.is_active) {
      await sb.auth.signOut();
      return { error: 'تم إيقاف هذا الحساب. يرجى مراجعة مدير المحل.' };
    }
    if (profile.shop_id) {
      const { data: shop } = await sb
        .from('shops')
        .select('status')
        .eq('id', profile.shop_id)
        .single();
      if (shop && shop.status === 'suspended') {
        await sb.auth.signOut();
        return { error: 'اشتراك هذا المحل موقوف حالياً. يرجى التواصل مع إدارة منصة الأمين.' };
      }
    }
    return { user: profile as UserProfile };
  }

  // Local mode
  const db = readLocalDB();
  const found = db.profiles.find(
    (p) =>
      (p.username.toLowerCase() === cleanId || p.email.toLowerCase() === cleanId) &&
      p.password === password
  );
  if (!found) {
    return { error: 'بيانات الدخول غير صحيحة. تأكد من اسم المستخدم وكلمة المرور.' };
  }
  if (!found.is_active) {
    return { error: 'تم إيقاف هذا الحساب. يرجى مراجعة مدير المحل.' };
  }
  if (found.shop_id) {
    const shop = db.shops.find((s) => s.id === found.shop_id);
    if (shop && shop.status === 'suspended') {
      return { error: 'اشتراك هذا المحل موقوف حالياً. يرجى التواصل مع إدارة منصة الأمين.' };
    }
  }
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCAL_SESSION_KEY, found.id);
  }
  return { user: found };
}

export async function logoutUser(): Promise<void> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb.auth.signOut();
    return;
  }
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(LOCAL_SESSION_KEY);
  }
}

export interface RegisterShopPayload {
  shopName: string;
  ownerName: string;
  phone: string;
  address: string;
  username: string;
  email: string;
  password: string;
  initialCash: number;
  initialGold: number;
}

export async function registerNewShop(
  payload: RegisterShopPayload
): Promise<{ user?: UserProfile; error?: string }> {
  const cleanUsername = payload.username.trim().toLowerCase();
  const cleanEmail = (payload.email.trim() || `${cleanUsername}@alameen.local`).toLowerCase();
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const { data: authData, error: authErr } = await sb.auth.signUp({
      email: cleanEmail,
      password: payload.password,
    });
    if (authErr || !authData.user) {
      return { error: authErr?.message || 'تعذر إنشاء الحساب في Supabase.' };
    }

    if (!authData.session) {
      return {
        error:
          'تم إنشاء الحساب، لكن يتطلب تأكيد البريد الإلكتروني. أوقف خيار Confirm email من إعدادات Supabase (Authentication > Providers > Email) ليتمكن المستخدم من الدخول مباشرة.',
      };
    }

    const shopId = uid();
    const { error: shopErr } = await sb
      .from('shops')
      .insert({
        id: shopId,
        name: payload.shopName.trim(),
        owner_name: payload.ownerName.trim(),
        phone: payload.phone.trim(),
        address: payload.address.trim(),
        currency: 'IQD',
        status: 'active',
        cash_balance: round2(payload.initialCash || 0),
        gold_balance: round3(payload.initialGold || 0),
      });

    if (shopErr) {
      return { error: shopErr.message || 'تعذر إنشاء بيانات المحل.' };
    }

    const fullPerms: UserPermissions = {
      sales: true,
      scrap: true,
      merchandise: true,
      expenses: true,
      vaults: true,
      debts: true,
      reports: true,
      delete_invoices: true,
      manage_users: true,
    };

    const { data: profileData, error: profErr } = await sb
      .from('profiles')
      .insert({
        id: authData.user.id,
        shop_id: shopId,
        full_name: payload.ownerName.trim(),
        username: cleanUsername,
        email: cleanEmail,
        phone: payload.phone.trim(),
        role: 'shop_admin',
        permissions: fullPerms,
        is_active: true,
      })
      .select()
      .single();

    if (profErr || !profileData) {
      return { error: profErr?.message || 'تعذر حفظ ملف المدير.' };
    }

    // Default expense categories
    await sb.from('expense_categories').insert([
      { shop_id: shopId, name: 'إيجار المحل' },
      { shop_id: shopId, name: 'كهرباء ومولد' },
      { shop_id: shopId, name: 'ضيافة ومشروبات' },
      { shop_id: shopId, name: 'رواتب موظفين' },
    ]);

    if (payload.initialCash > 0) {
      await sb.from('vault_transactions').insert({
        shop_id: shopId,
        vault_type: 'cash',
        direction: 'in',
        amount: round2(payload.initialCash),
        balance_after: round2(payload.initialCash),
        source_type: 'manual_adjust',
        party_name: 'رصيد افتتاحي',
        notes: 'الرصيد الافتتاحي عند تسجيل المحل',
        tx_date: now,
        created_by_name: payload.ownerName.trim(),
      });
    }
    if (payload.initialGold > 0) {
      await sb.from('vault_transactions').insert({
        shop_id: shopId,
        vault_type: 'gold',
        direction: 'in',
        amount: round3(payload.initialGold),
        balance_after: round3(payload.initialGold),
        source_type: 'manual_adjust',
        party_name: 'رصيد افتتاحي',
        notes: 'الوزن الافتتاحي عند تسجيل المحل',
        tx_date: now,
        created_by_name: payload.ownerName.trim(),
      });
    }

    return { user: profileData as UserProfile };
  }

  // Local mode
  const db = readLocalDB();
  if (
    db.profiles.some(
      (p) => p.username.toLowerCase() === cleanUsername || p.email.toLowerCase() === cleanEmail
    )
  ) {
    return { error: 'اسم المستخدم أو البريد الإلكتروني مستخدم مسبقاً.' };
  }

  const shopId = uid();
  const userId = uid();

  const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const newShop: Shop = {
    id: shopId,
    name: payload.shopName.trim(),
    owner_name: payload.ownerName.trim(),
    phone: payload.phone.trim(),
    address: payload.address.trim(),
    currency: 'IQD',
    status: 'active',
    cash_balance: round2(payload.initialCash || 0),
    gold_balance: round3(payload.initialGold || 0),
    subscription_plan_id: null,
    subscription_plan_name: 'باقة تجريبية',
    subscription_start_date: now,
    subscription_end_date: in30Days,
    created_at: now,
  };

  const newProfile: UserProfile = {
    id: userId,
    shop_id: shopId,
    full_name: payload.ownerName.trim(),
    username: cleanUsername,
    email: cleanEmail,
    phone: payload.phone.trim(),
    role: 'shop_admin',
    permissions: {
      sales: true,
      scrap: true,
      merchandise: true,
      expenses: true,
      vaults: true,
      debts: true,
      reports: true,
      delete_invoices: true,
      manage_users: true,
    },
    is_active: true,
    created_at: now,
    password: payload.password,
  };

  db.shops.unshift(newShop);
  db.profiles.unshift(newProfile);

  const defaultCats = ['إيجار المحل', 'كهرباء ومولد', 'ضيافة ومشروبات', 'رواتب موظفين'];
  for (const name of defaultCats) {
    db.expense_categories.push({ id: uid(), shop_id: shopId, name, created_at: now });
  }

  if (payload.initialCash > 0) {
    db.vault_transactions.unshift({
      id: uid(),
      shop_id: shopId,
      vault_type: 'cash',
      direction: 'in',
      amount: round2(payload.initialCash),
      balance_after: round2(payload.initialCash),
      source_type: 'manual_adjust',
      source_id: null,
      party_name: 'رصيد افتتاحي',
      notes: 'الرصيد الافتتاحي عند تسجيل المحل',
      tx_date: now,
      created_by_name: payload.ownerName.trim(),
      created_at: now,
    });
  }
  if (payload.initialGold > 0) {
    db.vault_transactions.unshift({
      id: uid(),
      shop_id: shopId,
      vault_type: 'gold',
      direction: 'in',
      amount: round3(payload.initialGold),
      balance_after: round3(payload.initialGold),
      source_type: 'manual_adjust',
      source_id: null,
      party_name: 'رصيد افتتاحي',
      notes: 'الوزن الافتتاحي عند تسجيل المحل',
      tx_date: now,
      created_by_name: payload.ownerName.trim(),
      created_at: now,
    });
  }

  writeLocalDB(db);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCAL_SESSION_KEY, newProfile.id);
  }
  return { user: newProfile };
}

// ============================================================================
// Data Fetching
// ============================================================================

export async function getShopBundle(shopId: string): Promise<ShopBundle | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const [
      shopRes,
      usersRes,
      catsRes,
      salesRes,
      scrapRes,
      merchRes,
      expRes,
      txRes,
      debtPartiesRes,
      debtRecordsRes,
      debtPaymentsRes,
      plansRes,
    ] = await Promise.all([
      sb.from('shops').select('*').eq('id', shopId).single(),
      sb.from('profiles').select('*').eq('shop_id', shopId).order('created_at', { ascending: false }),
      sb.from('expense_categories').select('*').eq('shop_id', shopId).order('created_at', { ascending: true }),
      sb.from('sales_invoices').select('*').eq('shop_id', shopId).order('invoice_date', { ascending: false }),
      sb.from('scrap_invoices').select('*').eq('shop_id', shopId).order('invoice_date', { ascending: false }),
      sb.from('merchandise_invoices').select('*').eq('shop_id', shopId).order('invoice_date', { ascending: false }),
      sb.from('expenses').select('*').eq('shop_id', shopId).order('expense_date', { ascending: false }),
      sb.from('vault_transactions').select('*').eq('shop_id', shopId).order('tx_date', { ascending: false }),
      sb.from('debt_parties').select('*').eq('shop_id', shopId).order('created_at', { ascending: false }),
      sb.from('debt_records').select('*').eq('shop_id', shopId).order('debt_date', { ascending: false }),
      sb.from('debt_payments').select('*').eq('shop_id', shopId).order('payment_date', { ascending: false }),
      sb.from('subscription_plans').select('*').order('price', { ascending: true }),
    ]);

    if (!shopRes.data) return null;
    return {
      shop: {
        ...(shopRes.data as Shop),
        cash_balance: Number(shopRes.data.cash_balance),
        gold_balance: Number(shopRes.data.gold_balance),
      },
      users: (usersRes.data || []) as UserProfile[],
      expenseCategories: (catsRes.data || []) as ExpenseCategory[],
      salesInvoices: ((salesRes.data || []) as SalesInvoice[]).map((i) => ({
        ...i,
        weight: Number(i.weight),
        gram_price: Number(i.gram_price),
        labor_price: Number(i.labor_price),
        total_amount: Number(i.total_amount),
      })),
      scrapInvoices: ((scrapRes.data || []) as ScrapInvoice[]).map((i) => ({
        ...i,
        weight: Number(i.weight),
        gram_price: Number(i.gram_price),
        total_amount: Number(i.total_amount),
      })),
      merchandiseInvoices: ((merchRes.data || []) as MerchandiseInvoice[]).map((i) => ({
        ...i,
        weight: Number(i.weight),
        labor_price: Number(i.labor_price),
        total_amount: Number(i.total_amount),
      })),
      expenses: ((expRes.data || []) as Expense[]).map((e) => ({
        ...e,
        amount: Number(e.amount),
      })),
      vaultTransactions: ((txRes.data || []) as VaultTransaction[]).map((t) => ({
        ...t,
        amount: Number(t.amount),
        balance_after: Number(t.balance_after),
      })),
      debtParties: (debtPartiesRes.data || []) as DebtParty[],
      debtRecords: ((debtRecordsRes.data || []) as DebtRecord[]).map((r) => ({
        ...r,
        amount: Number(r.amount),
      })),
      debtPayments: ((debtPaymentsRes.data || []) as DebtPayment[]).map((p) => ({
        ...p,
        amount: Number(p.amount),
      })),
      subscriptionPlans: ((plansRes.data || []) as SubscriptionPlan[]).map((pl) => ({
        ...pl,
        price: Number(pl.price),
        duration_days: Number(pl.duration_days),
        features: Array.isArray(pl.features) ? pl.features : [],
      })),
    };
  }

  const db = readLocalDB();
  const shop = db.shops.find((s) => s.id === shopId);
  if (!shop) return null;
  return {
    shop,
    users: db.profiles.filter((p) => p.shop_id === shopId),
    expenseCategories: db.expense_categories.filter((c) => c.shop_id === shopId),
    salesInvoices: db.sales_invoices.filter((i) => i.shop_id === shopId),
    scrapInvoices: db.scrap_invoices.filter((i) => i.shop_id === shopId),
    merchandiseInvoices: db.merchandise_invoices.filter((i) => i.shop_id === shopId),
    expenses: db.expenses.filter((e) => e.shop_id === shopId),
    vaultTransactions: db.vault_transactions.filter((t) => t.shop_id === shopId),
    debtParties: db.debt_parties.filter((p) => p.shop_id === shopId),
    debtRecords: db.debt_records.filter((r) => r.shop_id === shopId),
    debtPayments: db.debt_payments.filter((p) => p.shop_id === shopId),
    subscriptionPlans: db.subscription_plans,
  };
}

export async function getSuperAdminBundle(): Promise<SuperAdminBundle> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const [shopsRes, profRes, plansRes, salesRes, scrapRes, merchRes, expRes] = await Promise.all([
      sb.from('shops').select('*').order('created_at', { ascending: false }),
      sb.from('profiles').select('*').order('created_at', { ascending: false }),
      sb.from('subscription_plans').select('*').order('price', { ascending: true }),
      sb.from('sales_invoices').select('id', { count: 'exact', head: true }),
      sb.from('scrap_invoices').select('id', { count: 'exact', head: true }),
      sb.from('merchandise_invoices').select('id', { count: 'exact', head: true }),
      sb.from('expenses').select('id', { count: 'exact', head: true }),
    ]);

    return {
      shops: ((shopsRes.data || []) as Shop[]).map((s) => ({
        ...s,
        cash_balance: Number(s.cash_balance),
        gold_balance: Number(s.gold_balance),
      })),
      profiles: (profRes.data || []) as UserProfile[],
      subscriptionPlans: ((plansRes.data || []) as SubscriptionPlan[]).map((pl) => ({
        ...pl,
        price: Number(pl.price),
        duration_days: Number(pl.duration_days),
        features: Array.isArray(pl.features) ? pl.features : [],
      })),
      totalSalesCount: salesRes.count || 0,
      totalScrapCount: scrapRes.count || 0,
      totalMerchandiseCount: merchRes.count || 0,
      totalExpensesCount: expRes.count || 0,
    };
  }

  const db = readLocalDB();
  return {
    shops: db.shops,
    profiles: db.profiles,
    subscriptionPlans: db.subscription_plans,
    totalSalesCount: db.sales_invoices.length,
    totalScrapCount: db.scrap_invoices.length,
    totalMerchandiseCount: db.merchandise_invoices.length,
    totalExpensesCount: db.expenses.length,
  };
}

export async function toggleShopStatus(
  shopId: string,
  newStatus: 'active' | 'suspended'
): Promise<void> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb.from('shops').update({ status: newStatus }).eq('id', shopId);
    return;
  }
  const db = readLocalDB();
  const shop = db.shops.find((s) => s.id === shopId);
  if (shop) {
    shop.status = newStatus;
    writeLocalDB(db);
  }
}

// ============================================================================
// Employee Management (Shop Admin)
// ============================================================================

export async function createEmployee(
  shopId: string,
  data: {
    fullName: string;
    username: string;
    phone: string;
    password: string;
    permissions: UserPermissions;
  }
): Promise<{ error?: string }> {
  const cleanUsername = data.username.trim().toLowerCase();
  const email = `${cleanUsername}@alameen.local`;
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    // Create auth user via signUp (note: in production with email confirm disabled on Supabase)
    const { data: authRes, error: authErr } = await sb.auth.signUp({
      email,
      password: data.password,
    });
    if (authErr || !authRes.user) {
      return { error: authErr?.message || 'تعذر إنشاء حساب الموظف.' };
    }
    const { error: profErr } = await sb.from('profiles').insert({
      id: authRes.user.id,
      shop_id: shopId,
      full_name: data.fullName.trim(),
      username: cleanUsername,
      email,
      phone: data.phone.trim(),
      role: 'employee',
      permissions: data.permissions,
      is_active: true,
    });
    if (profErr) return { error: profErr.message };
    return {};
  }

  const db = readLocalDB();
  if (db.profiles.some((p) => p.username.toLowerCase() === cleanUsername)) {
    return { error: 'اسم المستخدم هذا موجود مسبقاً، اختر اسماً آخر.' };
  }
  db.profiles.unshift({
    id: uid(),
    shop_id: shopId,
    full_name: data.fullName.trim(),
    username: cleanUsername,
    email,
    phone: data.phone.trim(),
    role: 'employee',
    permissions: data.permissions,
    is_active: true,
    created_at: now,
    password: data.password,
  });
  writeLocalDB(db);
  return {};
}

export async function updateEmployeePermissions(
  userId: string,
  permissions: UserPermissions,
  isActive: boolean
): Promise<void> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb
      .from('profiles')
      .update({ permissions, is_active: isActive })
      .eq('id', userId);
    return;
  }
  const db = readLocalDB();
  const emp = db.profiles.find((p) => p.id === userId);
  if (emp) {
    emp.permissions = permissions;
    emp.is_active = isActive;
    writeLocalDB(db);
  }
}

// ============================================================================
// Vault Helper (Updates balances & inserts ledger records)
// ============================================================================

async function recordVaultMovement(params: {
  shopId: string;
  vaultType: VaultType;
  direction: VaultDirection;
  amount: number;
  sourceType: VaultSourceType;
  sourceId: string | null;
  partyName: string;
  notes: string;
  txDate: string;
  createdByName: string;
}): Promise<void> {
  const delta = params.direction === 'in' ? params.amount : -params.amount;

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const { data: shop } = await sb
      .from('shops')
      .select('cash_balance, gold_balance')
      .eq('id', params.shopId)
      .single();
    if (!shop) return;

    const currentBalance =
      params.vaultType === 'cash' ? Number(shop.cash_balance) : Number(shop.gold_balance);
    const nextBalance =
      params.vaultType === 'cash' ? round2(currentBalance + delta) : round3(currentBalance + delta);

    const updateObj =
      params.vaultType === 'cash' ? { cash_balance: nextBalance } : { gold_balance: nextBalance };

    await sb.from('shops').update(updateObj).eq('id', params.shopId);
    const txPayload = {
      shop_id: params.shopId,
      vault_type: params.vaultType,
      direction: params.direction,
      amount: params.vaultType === 'cash' ? round2(params.amount) : round3(params.amount),
      balance_after: nextBalance,
      source_type: params.sourceType,
      source_id: params.sourceId,
      party_name: params.partyName,
      notes: params.notes,
      tx_date: params.txDate,
      created_by_name: params.createdByName,
    };
    const { error: txErr } = await sb.from('vault_transactions').insert(txPayload);
    // Fallback if older Supabase DB hasn't updated source_type CHECK constraint yet
    if (
      txErr &&
      (params.sourceType === 'debt_creditor' ||
        params.sourceType === 'debt_debtor' ||
        params.sourceType === 'debt_payment_out' ||
        params.sourceType === 'debt_payment_in')
    ) {
      await sb.from('vault_transactions').insert({
        ...txPayload,
        source_type: 'manual_adjust',
      });
    }
    return;
  }

  const db = readLocalDB();
  const shop = db.shops.find((s) => s.id === params.shopId);
  if (!shop) return;

  const currentBalance = params.vaultType === 'cash' ? shop.cash_balance : shop.gold_balance;
  const nextBalance =
    params.vaultType === 'cash' ? round2(currentBalance + delta) : round3(currentBalance + delta);

  if (params.vaultType === 'cash') {
    shop.cash_balance = nextBalance;
  } else {
    shop.gold_balance = nextBalance;
  }

  db.vault_transactions.unshift({
    id: uid(),
    shop_id: params.shopId,
    vault_type: params.vaultType,
    direction: params.direction,
    amount: params.vaultType === 'cash' ? round2(params.amount) : round3(params.amount),
    balance_after: nextBalance,
    source_type: params.sourceType,
    source_id: params.sourceId,
    party_name: params.partyName,
    notes: params.notes,
    tx_date: params.txDate,
    created_by_name: params.createdByName,
    created_at: new Date().toISOString(),
  });

  writeLocalDB(db);
}

export async function adjustVaultBalance(params: {
  shopId: string;
  vaultType: VaultType;
  direction: VaultDirection;
  amount: number;
  partyName: string;
  notes: string;
  txDate: string;
  createdByName: string;
}): Promise<void> {
  await recordVaultMovement({
    ...params,
    sourceType: 'manual_adjust',
    sourceId: null,
  });
}

// ============================================================================
// 1. فواتير البيع (Sales Invoices)
// المعادلة المعتمدة: (سعر الغرام + سعر الأجور) × الوزن بالغرام
// نقدي: يزيد صندوق الكاش + يقل صندوق الوزن
// آجل: يقل صندوق الوزن فقط + يُسجل المبلغ تلقائياً في المديونين (المطلوب لنا)
// ============================================================================

export async function createSalesInvoice(
  user: UserProfile,
  payload: {
    invoiceDate: string;
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    notes: string;
    weight: number;
    gramPrice: number;
    laborPrice: number;
    paymentMethod?: PaymentMethod;
  }
): Promise<void> {
  if (!user.shop_id) return;
  const totalAmount = round2((payload.gramPrice + payload.laborPrice) * payload.weight);
  const paymentMethod: PaymentMethod = payload.paymentMethod || 'cash';
  const id = uid();
  const now = new Date().toISOString();

  let savedId = id;
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const baseInsert = {
      shop_id: user.shop_id,
      created_by: user.id,
      created_by_name: user.full_name,
      invoice_date: payload.invoiceDate,
      customer_name: payload.customerName.trim(),
      customer_phone: payload.customerPhone.trim(),
      customer_address: payload.customerAddress.trim(),
      notes: payload.notes.trim(),
      weight: round3(payload.weight),
      gram_price: round2(payload.gramPrice),
      labor_price: round2(payload.laborPrice),
      total_amount: totalAmount,
    };
    const firstRes = await sb
      .from('sales_invoices')
      .insert({ ...baseInsert, payment_method: paymentMethod })
      .select()
      .single();
    let data = firstRes.data;
    if (firstRes.error) {
      ({ data } = await sb.from('sales_invoices').insert(baseInsert).select().single());
    }
    savedId = data?.id || id;
  } else {
    const db = readLocalDB();
    db.sales_invoices.unshift({
      id,
      shop_id: user.shop_id,
      created_by: user.id,
      created_by_name: user.full_name,
      invoice_date: payload.invoiceDate,
      customer_name: payload.customerName.trim(),
      customer_phone: payload.customerPhone.trim(),
      customer_address: payload.customerAddress.trim(),
      notes: payload.notes.trim(),
      weight: round3(payload.weight),
      gram_price: round2(payload.gramPrice),
      labor_price: round2(payload.laborPrice),
      total_amount: totalAmount,
      payment_method: paymentMethod,
      created_at: now,
    });
    writeLocalDB(db);
  }

  // Always deduct gold weight from gold vault
  await recordVaultMovement({
    shopId: user.shop_id,
    vaultType: 'gold',
    direction: 'out',
    amount: round3(payload.weight),
    sourceType: 'sale',
    sourceId: savedId,
    partyName: payload.customerName.trim(),
    notes:
      payload.notes.trim() ||
      (paymentMethod === 'credit' ? 'مبيعات ذهب آجل للزبون' : 'مبيعات ذهب للزبون'),
    txDate: payload.invoiceDate,
    createdByName: user.full_name,
  });

  if (paymentMethod === 'cash') {
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: 'cash',
      direction: 'in',
      amount: totalAmount,
      sourceType: 'sale',
      sourceId: savedId,
      partyName: payload.customerName.trim(),
      notes: payload.notes.trim() || `فاتورة بيع (${formatNumber(payload.weight)} غم)`,
      txDate: payload.invoiceDate,
      createdByName: user.full_name,
    });
  } else {
    await createAutoCreditDebt(user, {
      partyType: 'debtor',
      partyName: payload.customerName.trim(),
      partyPhone: payload.customerPhone.trim(),
      amount: totalAmount,
      notes:
        payload.notes.trim() ||
        `فاتورة بيع آجل (${formatNumber(payload.weight)} غم)`,
      debtDate: payload.invoiceDate,
      sourceInvoiceId: savedId,
    });
  }
}

export async function deleteSalesInvoice(user: UserProfile, invoice: SalesInvoice): Promise<void> {
  if (!user.shop_id) return;
  const now = new Date().toISOString();
  const isCredit = invoice.payment_method === 'credit';

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb.from('sales_invoices').delete().eq('id', invoice.id);
  } else {
    const db = readLocalDB();
    db.sales_invoices = db.sales_invoices.filter((i) => i.id !== invoice.id);
    writeLocalDB(db);
  }

  if (!isCredit) {
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: 'cash',
      direction: 'out',
      amount: invoice.total_amount,
      sourceType: 'reversal',
      sourceId: invoice.id,
      partyName: invoice.customer_name,
      notes: `عكس قيد حذف فاتورة بيع (${formatNumber(invoice.weight)} غم)`,
      txDate: now,
      createdByName: user.full_name,
    });
  } else {
    await deleteAutoCreditDebtByInvoiceId(user, invoice.id);
  }

  await recordVaultMovement({
    shopId: user.shop_id,
    vaultType: 'gold',
    direction: 'in',
    amount: invoice.weight,
    sourceType: 'reversal',
    sourceId: invoice.id,
    partyName: invoice.customer_name,
    notes: `استرجاع وزن بعد حذف فاتورة بيع`,
    txDate: now,
    createdByName: user.full_name,
  });
}

// ============================================================================
// 2. فواتير الكسر (Scrap Invoices)
// نقدي: بيع (يزداد الكاش + يقل الوزن) | شراء (يقل الكاش + يزداد الوزن)
// آجل: الوزن يتأثر فقط والمبلغ يُسجل في المديونين (بيع) أو الدائنين (شراء)
// ============================================================================

export async function createScrapInvoice(
  user: UserProfile,
  payload: {
    operationType: ScrapOperationType;
    partyName: string;
    invoiceDate: string;
    notes: string;
    weight: number;
    gramPrice: number;
    paymentMethod?: PaymentMethod;
  }
): Promise<void> {
  if (!user.shop_id) return;
  const totalAmount = round2(payload.weight * payload.gramPrice);
  const paymentMethod: PaymentMethod = payload.paymentMethod || 'cash';
  const id = uid();
  const now = new Date().toISOString();
  const isSell = payload.operationType === 'sell';
  const sourceType: VaultSourceType = isSell ? 'scrap_sell' : 'scrap_buy';

  let savedId = id;
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const baseInsert = {
      shop_id: user.shop_id,
      created_by: user.id,
      created_by_name: user.full_name,
      operation_type: payload.operationType,
      party_name: payload.partyName.trim(),
      invoice_date: payload.invoiceDate,
      notes: payload.notes.trim(),
      weight: round3(payload.weight),
      gram_price: round2(payload.gramPrice),
      total_amount: totalAmount,
    };
    const firstRes = await sb
      .from('scrap_invoices')
      .insert({ ...baseInsert, payment_method: paymentMethod })
      .select()
      .single();
    let data = firstRes.data;
    if (firstRes.error) {
      ({ data } = await sb.from('scrap_invoices').insert(baseInsert).select().single());
    }
    savedId = data?.id || id;
  } else {
    const db = readLocalDB();
    db.scrap_invoices.unshift({
      id,
      shop_id: user.shop_id,
      created_by: user.id,
      created_by_name: user.full_name,
      operation_type: payload.operationType,
      party_name: payload.partyName.trim(),
      invoice_date: payload.invoiceDate,
      notes: payload.notes.trim(),
      weight: round3(payload.weight),
      gram_price: round2(payload.gramPrice),
      total_amount: totalAmount,
      payment_method: paymentMethod,
      created_at: now,
    });
    writeLocalDB(db);
  }

  // Always update gold vault
  await recordVaultMovement({
    shopId: user.shop_id,
    vaultType: 'gold',
    direction: isSell ? 'out' : 'in',
    amount: round3(payload.weight),
    sourceType,
    sourceId: savedId,
    partyName: payload.partyName.trim(),
    notes: payload.notes.trim() || (isSell ? 'خروج وزن كسر بيع' : 'دخول وزن كسر شراء'),
    txDate: payload.invoiceDate,
    createdByName: user.full_name,
  });

  if (paymentMethod === 'cash') {
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: 'cash',
      direction: isSell ? 'in' : 'out',
      amount: totalAmount,
      sourceType,
      sourceId: savedId,
      partyName: payload.partyName.trim(),
      notes: payload.notes.trim() || (isSell ? 'كسر بيع لصايغ' : 'كسر شراء من صايغ'),
      txDate: payload.invoiceDate,
      createdByName: user.full_name,
    });
  } else {
    await createAutoCreditDebt(user, {
      partyType: isSell ? 'debtor' : 'creditor',
      partyName: payload.partyName.trim(),
      partyPhone: '',
      amount: totalAmount,
      notes:
        payload.notes.trim() ||
        `فاتورة كسر ${isSell ? 'بيع' : 'شراء'} آجل (${formatNumber(payload.weight)} غم)`,
      debtDate: payload.invoiceDate,
      sourceInvoiceId: savedId,
    });
  }
}

export async function deleteScrapInvoice(user: UserProfile, invoice: ScrapInvoice): Promise<void> {
  if (!user.shop_id) return;
  const now = new Date().toISOString();
  const isSell = invoice.operation_type === 'sell';
  const isCredit = invoice.payment_method === 'credit';

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb.from('scrap_invoices').delete().eq('id', invoice.id);
  } else {
    const db = readLocalDB();
    db.scrap_invoices = db.scrap_invoices.filter((i) => i.id !== invoice.id);
    writeLocalDB(db);
  }

  if (!isCredit) {
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: 'cash',
      direction: isSell ? 'out' : 'in',
      amount: invoice.total_amount,
      sourceType: 'reversal',
      sourceId: invoice.id,
      partyName: invoice.party_name,
      notes: `عكس قيد حذف فاتورة كسر (${isSell ? 'بيع' : 'شراء'})`,
      txDate: now,
      createdByName: user.full_name,
    });
  } else {
    await deleteAutoCreditDebtByInvoiceId(user, invoice.id);
  }

  await recordVaultMovement({
    shopId: user.shop_id,
    vaultType: 'gold',
    direction: isSell ? 'in' : 'out',
    amount: invoice.weight,
    sourceType: 'reversal',
    sourceId: invoice.id,
    partyName: invoice.party_name,
    notes: `عكس وزن بعد حذف فاتورة كسر (${isSell ? 'بيع' : 'شراء'})`,
    txDate: now,
    createdByName: user.full_name,
  });
}

// ============================================================================
// 3. فواتير البضاعة (Merchandise Invoices)
// نقدي: الوزن × سعر الأجور = ينقص من الكاش فقط (لا يمس صندوق الذهب)
// آجل: يُسجل المبلغ تلقائياً في الدائنين (المطلوب علينا) دون خصم من الكاش
// ============================================================================

export async function createMerchandiseInvoice(
  user: UserProfile,
  payload: {
    supplierName: string;
    invoiceDate: string;
    notes: string;
    weight: number;
    laborPrice: number;
    paymentMethod?: PaymentMethod;
  }
): Promise<void> {
  if (!user.shop_id) return;
  const totalAmount = round2(payload.weight * payload.laborPrice);
  const paymentMethod: PaymentMethod = payload.paymentMethod || 'cash';
  const id = uid();
  const now = new Date().toISOString();
  const cleanSupplier = payload.supplierName.trim() || 'فاتورة بضاعة';

  let savedId = id;
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const baseInsert = {
      shop_id: user.shop_id,
      created_by: user.id,
      created_by_name: user.full_name,
      supplier_name: cleanSupplier,
      invoice_date: payload.invoiceDate,
      notes: payload.notes.trim(),
      weight: round3(payload.weight),
      labor_price: round2(payload.laborPrice),
      total_amount: totalAmount,
    };
    const firstRes = await sb
      .from('merchandise_invoices')
      .insert({ ...baseInsert, payment_method: paymentMethod })
      .select()
      .single();
    let data = firstRes.data;
    if (firstRes.error) {
      ({ data } = await sb.from('merchandise_invoices').insert(baseInsert).select().single());
    }
    savedId = data?.id || id;
  } else {
    const db = readLocalDB();
    db.merchandise_invoices.unshift({
      id,
      shop_id: user.shop_id,
      created_by: user.id,
      created_by_name: user.full_name,
      supplier_name: cleanSupplier,
      invoice_date: payload.invoiceDate,
      notes: payload.notes.trim(),
      weight: round3(payload.weight),
      labor_price: round2(payload.laborPrice),
      total_amount: totalAmount,
      payment_method: paymentMethod,
      created_at: now,
    });
    writeLocalDB(db);
  }

  if (paymentMethod === 'cash') {
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: 'cash',
      direction: 'out',
      amount: totalAmount,
      sourceType: 'merchandise',
      sourceId: savedId,
      partyName: cleanSupplier,
      notes:
        payload.notes.trim() ||
        `أجور بضاعة (${formatNumber(payload.weight)} غم × ${formatNumber(payload.laborPrice)})`,
      txDate: payload.invoiceDate,
      createdByName: user.full_name,
    });
  } else {
    await createAutoCreditDebt(user, {
      partyType: 'creditor',
      partyName: cleanSupplier,
      partyPhone: '',
      amount: totalAmount,
      notes:
        payload.notes.trim() ||
        `فاتورة بضاعة آجل (${formatNumber(payload.weight)} غم × ${formatNumber(payload.laborPrice)})`,
      debtDate: payload.invoiceDate,
      sourceInvoiceId: savedId,
    });
  }
}

export async function deleteMerchandiseInvoice(
  user: UserProfile,
  invoice: MerchandiseInvoice
): Promise<void> {
  if (!user.shop_id) return;
  const now = new Date().toISOString();
  const isCredit = invoice.payment_method === 'credit';

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb.from('merchandise_invoices').delete().eq('id', invoice.id);
  } else {
    const db = readLocalDB();
    db.merchandise_invoices = db.merchandise_invoices.filter((i) => i.id !== invoice.id);
    writeLocalDB(db);
  }

  if (!isCredit) {
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: 'cash',
      direction: 'in',
      amount: invoice.total_amount,
      sourceType: 'reversal',
      sourceId: invoice.id,
      partyName: invoice.supplier_name,
      notes: `استرجاع مبلغ بعد حذف فاتورة بضاعة`,
      txDate: now,
      createdByName: user.full_name,
    });
  } else {
    await deleteAutoCreditDebtByInvoiceId(user, invoice.id);
  }
}

// ============================================================================
// 4. المصاريف وأنواع المصاريف (Expenses & Categories)
// تنقص من الكاش فقط
// ============================================================================

export async function createExpenseCategory(
  shopId: string,
  name: string
): Promise<{ category?: ExpenseCategory; error?: string }> {
  const cleanName = name.trim();
  if (!cleanName) return { error: 'يرجى إدخال اسم نوع المصروف.' };

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb
      .from('expense_categories')
      .insert({ shop_id: shopId, name: cleanName })
      .select()
      .single();
    if (error || !data) {
      return { error: 'هذا النوع موجود مسبقاً أو تعذر الحفظ.' };
    }
    return { category: data as ExpenseCategory };
  }

  const db = readLocalDB();
  if (
    db.expense_categories.some(
      (c) => c.shop_id === shopId && c.name.trim().toLowerCase() === cleanName.toLowerCase()
    )
  ) {
    return { error: 'هذا النوع موجود مسبقاً.' };
  }
  const cat: ExpenseCategory = {
    id: uid(),
    shop_id: shopId,
    name: cleanName,
    created_at: new Date().toISOString(),
  };
  db.expense_categories.push(cat);
  writeLocalDB(db);
  return { category: cat };
}

export async function createExpense(
  user: UserProfile,
  payload: {
    notes: string;
    categoryId: string | null;
    categoryName: string;
    amount: number;
    expenseDate: string;
  }
): Promise<void> {
  if (!user.shop_id) return;
  const id = uid();
  const now = new Date().toISOString();
  const amt = round2(payload.amount);

  let savedId = id;
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const { data } = await sb
      .from('expenses')
      .insert({
        shop_id: user.shop_id,
        created_by: user.id,
        created_by_name: user.full_name,
        category_id: payload.categoryId,
        category_name: payload.categoryName,
        amount: amt,
        notes: payload.notes.trim(),
        expense_date: payload.expenseDate,
      })
      .select()
      .single();
    savedId = data?.id || id;
  } else {
    const db = readLocalDB();
    db.expenses.unshift({
      id,
      shop_id: user.shop_id,
      created_by: user.id,
      created_by_name: user.full_name,
      category_id: payload.categoryId,
      category_name: payload.categoryName,
      amount: amt,
      notes: payload.notes.trim(),
      expense_date: payload.expenseDate,
      created_at: now,
    });
    writeLocalDB(db);
  }

  await recordVaultMovement({
    shopId: user.shop_id,
    vaultType: 'cash',
    direction: 'out',
    amount: amt,
    sourceType: 'expense',
    sourceId: savedId,
    partyName: payload.categoryName,
    notes: payload.notes.trim() || payload.categoryName,
    txDate: payload.expenseDate,
    createdByName: user.full_name,
  });
}

export async function deleteExpense(user: UserProfile, expense: Expense): Promise<void> {
  if (!user.shop_id) return;
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb.from('expenses').delete().eq('id', expense.id);
  } else {
    const db = readLocalDB();
    db.expenses = db.expenses.filter((e) => e.id !== expense.id);
    writeLocalDB(db);
  }

  await recordVaultMovement({
    shopId: user.shop_id,
    vaultType: 'cash',
    direction: 'in',
    amount: expense.amount,
    sourceType: 'reversal',
    sourceId: expense.id,
    partyName: expense.category_name,
    notes: `استرجاع مبلغ بعد حذف مصروف (${expense.category_name})`,
    txDate: now,
    createdByName: user.full_name,
  });
}

// ============================================================================
// 5. الدائنون والمديونون وسجل التسديد (Creditors, Debtors & Payments)
// ============================================================================

async function findOrCreateDebtParty(
  user: UserProfile,
  partyType: DebtPartyType,
  name: string,
  phone: string
): Promise<DebtParty | null> {
  if (!user.shop_id) return null;
  const cleanName = name.trim();
  if (!cleanName) return null;

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const { data: existing } = await sb
      .from('debt_parties')
      .select('*')
      .eq('shop_id', user.shop_id)
      .eq('party_type', partyType)
      .ilike('name', cleanName)
      .limit(1);
    if (existing && existing.length > 0) {
      return existing[0] as DebtParty;
    }
    const created = await createDebtParty(user, {
      partyType,
      name: cleanName,
      phone,
      notes: '',
    });
    return created.party || null;
  }

  const db = readLocalDB();
  const existing = db.debt_parties.find(
    (p) =>
      p.shop_id === user.shop_id &&
      p.party_type === partyType &&
      p.name.trim().toLowerCase() === cleanName.toLowerCase()
  );
  if (existing) return existing;

  const created = await createDebtParty(user, {
    partyType,
    name: cleanName,
    phone,
    notes: '',
  });
  return created.party || null;
}

async function createAutoCreditDebt(
  user: UserProfile,
  payload: {
    partyType: DebtPartyType;
    partyName: string;
    partyPhone: string;
    amount: number;
    notes: string;
    debtDate: string;
    sourceInvoiceId: string;
  }
): Promise<void> {
  if (!user.shop_id) return;
  const party = await findOrCreateDebtParty(
    user,
    payload.partyType,
    payload.partyName,
    payload.partyPhone
  );
  if (!party) return;

  const id = uid();
  const now = new Date().toISOString();
  const cleanAmount = round2(payload.amount);

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const baseInsert = {
      shop_id: user.shop_id,
      party_id: party.id,
      debt_type: 'cash',
      amount: cleanAmount,
      notes: payload.notes,
      debt_date: payload.debtDate,
      created_by: user.id,
      created_by_name: user.full_name,
    };
    const { error } = await sb.from('debt_records').insert({
      ...baseInsert,
      affects_vault: false,
      source_invoice_id: payload.sourceInvoiceId,
    });
    if (error) {
      await sb.from('debt_records').insert(baseInsert);
    }
    return;
  }

  const db = readLocalDB();
  db.debt_records.unshift({
    id,
    shop_id: user.shop_id,
    party_id: party.id,
    debt_type: 'cash',
    amount: cleanAmount,
    notes: payload.notes,
    debt_date: payload.debtDate,
    affects_vault: false,
    source_invoice_id: payload.sourceInvoiceId,
    created_by: user.id,
    created_by_name: user.full_name,
    created_at: now,
  });
  writeLocalDB(db);
}

async function deleteAutoCreditDebtByInvoiceId(
  user: UserProfile,
  invoiceId: string
): Promise<void> {
  if (!user.shop_id) return;
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb.from('debt_records').delete().eq('source_invoice_id', invoiceId);
    return;
  }
  const db = readLocalDB();
  db.debt_records = db.debt_records.filter((r) => r.source_invoice_id !== invoiceId);
  writeLocalDB(db);
}

export async function createDebtParty(
  user: UserProfile,
  payload: {
    partyType: DebtPartyType;
    name: string;
    phone: string;
    notes: string;
  }
): Promise<{ party?: DebtParty; error?: string }> {
  if (!user.shop_id) return { error: 'لا يوجد محل مرتبط بالحساب.' };
  const cleanName = payload.name.trim();
  if (!cleanName) return { error: 'يرجى إدخال الاسم.' };

  const id = uid();
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb
      .from('debt_parties')
      .insert({
        shop_id: user.shop_id,
        party_type: payload.partyType,
        name: cleanName,
        phone: payload.phone.trim(),
        notes: payload.notes.trim(),
        created_by: user.id,
        created_by_name: user.full_name,
      })
      .select()
      .single();
    if (error || !data) {
      return { error: error?.message || 'تعذر حفظ البيانات.' };
    }
    return { party: data as DebtParty };
  }

  const db = readLocalDB();
  const newParty: DebtParty = {
    id,
    shop_id: user.shop_id,
    party_type: payload.partyType,
    name: cleanName,
    phone: payload.phone.trim(),
    notes: payload.notes.trim(),
    created_by: user.id,
    created_by_name: user.full_name,
    created_at: now,
  };
  db.debt_parties.unshift(newParty);
  writeLocalDB(db);
  return { party: newParty };
}

export async function updateDebtParty(
  user: UserProfile,
  partyId: string,
  payload: {
    name: string;
    phone: string;
    notes: string;
  }
): Promise<{ error?: string }> {
  if (!user.shop_id) return { error: 'لا يوجد محل مرتبط بالحساب.' };
  const cleanName = payload.name.trim();
  if (!cleanName) return { error: 'يرجى إدخال الاسم.' };

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const { error } = await sb
      .from('debt_parties')
      .update({
        name: cleanName,
        phone: payload.phone.trim(),
        notes: payload.notes.trim(),
      })
      .eq('id', partyId);
    if (error) return { error: error.message };
    return {};
  }

  const db = readLocalDB();
  const target = db.debt_parties.find((p) => p.id === partyId);
  if (target) {
    target.name = cleanName;
    target.phone = payload.phone.trim();
    target.notes = payload.notes.trim();
    writeLocalDB(db);
  }
  return {};
}

export async function deleteDebtParty(
  user: UserProfile,
  party: DebtParty,
  partyRecords: DebtRecord[],
  partyPayments: DebtPayment[] = []
): Promise<void> {
  if (!user.shop_id) return;
  const now = new Date().toISOString();
  const isCreditor = party.party_type === 'creditor';

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb.from('debt_parties').delete().eq('id', party.id);
  } else {
    const db = readLocalDB();
    db.debt_parties = db.debt_parties.filter((p) => p.id !== party.id);
    db.debt_records = db.debt_records.filter((r) => r.party_id !== party.id);
    db.debt_payments = db.debt_payments.filter((p) => p.party_id !== party.id);
    writeLocalDB(db);
  }

  // Reverse vault movements for debt records that affected the vault
  for (const rec of partyRecords) {
    if (rec.affects_vault === false) continue;
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: rec.debt_type,
      direction: isCreditor ? 'out' : 'in',
      amount: rec.amount,
      sourceType: 'reversal',
      sourceId: rec.id,
      partyName: party.name,
      notes: `عكس قيد حذف ${isCreditor ? 'دائن' : 'مديون'} (${
        rec.debt_type === 'gold'
          ? `${formatNumber(rec.amount)} غم`
          : `${formatNumber(rec.amount)} د.ع`
      })`,
      txDate: now,
      createdByName: user.full_name,
    });
  }

  // Reverse vault movements for payments/receipts
  for (const pay of partyPayments) {
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: pay.payment_type,
      direction: isCreditor ? 'in' : 'out',
      amount: pay.amount,
      sourceType: 'reversal',
      sourceId: pay.id,
      partyName: party.name,
      notes: `عكس ${isCreditor ? 'تسديد دفعة' : 'استلام دفعة'} بعد حذف الحساب`,
      txDate: now,
      createdByName: user.full_name,
    });
  }
}

export async function createDebtRecord(
  user: UserProfile,
  payload: {
    party: DebtParty;
    debtType: DebtAssetType;
    amount: number;
    notes: string;
    debtDate: string;
  }
): Promise<void> {
  if (!user.shop_id) return;
  const id = uid();
  const now = new Date().toISOString();
  const cleanAmount =
    payload.debtType === 'gold' ? round3(payload.amount) : round2(payload.amount);
  const isCreditor = payload.party.party_type === 'creditor';

  let savedId = id;
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const baseInsert = {
      shop_id: user.shop_id,
      party_id: payload.party.id,
      debt_type: payload.debtType,
      amount: cleanAmount,
      notes: payload.notes.trim(),
      debt_date: payload.debtDate,
      created_by: user.id,
      created_by_name: user.full_name,
    };
    const firstRes = await sb
      .from('debt_records')
      .insert({ ...baseInsert, affects_vault: true })
      .select()
      .single();
    let data = firstRes.data;
    if (firstRes.error) {
      ({ data } = await sb.from('debt_records').insert(baseInsert).select().single());
    }
    savedId = data?.id || id;
  } else {
    const db = readLocalDB();
    db.debt_records.unshift({
      id,
      shop_id: user.shop_id,
      party_id: payload.party.id,
      debt_type: payload.debtType,
      amount: cleanAmount,
      notes: payload.notes.trim(),
      debt_date: payload.debtDate,
      affects_vault: true,
      created_by: user.id,
      created_by_name: user.full_name,
      created_at: now,
    });
    writeLocalDB(db);
  }

  // دائن (المطلوب علينا): استلمنا منه ذهب أو كاش -> يزداد الصندوق (in)
  // مديون (المطلوب لنا): أعطيناه ذهب أو كاش -> يقل الصندوق (out)
  await recordVaultMovement({
    shopId: user.shop_id,
    vaultType: payload.debtType,
    direction: isCreditor ? 'in' : 'out',
    amount: cleanAmount,
    sourceType: isCreditor ? 'debt_creditor' : 'debt_debtor',
    sourceId: savedId,
    partyName: payload.party.name,
    notes:
      payload.notes.trim() ||
      (isCreditor
        ? `دين علينا (${payload.debtType === 'gold' ? 'ذهب' : 'كاش'})`
        : `دين لنا (${payload.debtType === 'gold' ? 'ذهب' : 'كاش'})`),
    txDate: payload.debtDate,
    createdByName: user.full_name,
  });
}

export async function updateDebtRecord(
  user: UserProfile,
  party: DebtParty,
  oldRecord: DebtRecord,
  payload: {
    debtType: DebtAssetType;
    amount: number;
    notes: string;
  }
): Promise<void> {
  if (!user.shop_id) return;
  const now = new Date().toISOString();
  const isCreditor = party.party_type === 'creditor';
  const cleanAmount =
    payload.debtType === 'gold' ? round3(payload.amount) : round2(payload.amount);

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb
      .from('debt_records')
      .update({
        debt_type: payload.debtType,
        amount: cleanAmount,
        notes: payload.notes.trim(),
      })
      .eq('id', oldRecord.id);
  } else {
    const db = readLocalDB();
    const target = db.debt_records.find((r) => r.id === oldRecord.id);
    if (target) {
      target.debt_type = payload.debtType;
      target.amount = cleanAmount;
      target.notes = payload.notes.trim();
      writeLocalDB(db);
    }
  }

  // Sync vaults only if this record originally affected vaults
  if (oldRecord.affects_vault !== false) {
    if (oldRecord.debt_type === payload.debtType) {
      const diff =
        payload.debtType === 'gold'
          ? round3(cleanAmount - oldRecord.amount)
          : round2(cleanAmount - oldRecord.amount);
      if (diff !== 0) {
        const direction: VaultDirection = isCreditor
          ? diff > 0
            ? 'in'
            : 'out'
          : diff > 0
          ? 'out'
          : 'in';
        await recordVaultMovement({
          shopId: user.shop_id,
          vaultType: payload.debtType,
          direction,
          amount: Math.abs(diff),
          sourceType: isCreditor ? 'debt_creditor' : 'debt_debtor',
          sourceId: oldRecord.id,
          partyName: party.name,
          notes: `تعديل حركة دين (${payload.notes.trim() || 'تعديل القيمة'})`,
          txDate: now,
          createdByName: user.full_name,
        });
      }
    } else {
      // Asset type changed (gold <-> cash): reverse old vault, apply new vault
      await recordVaultMovement({
        shopId: user.shop_id,
        vaultType: oldRecord.debt_type,
        direction: isCreditor ? 'out' : 'in',
        amount: oldRecord.amount,
        sourceType: 'reversal',
        sourceId: oldRecord.id,
        partyName: party.name,
        notes: `تعديل نوع الدين (عكس الحركة السابقة)`,
        txDate: now,
        createdByName: user.full_name,
      });
      await recordVaultMovement({
        shopId: user.shop_id,
        vaultType: payload.debtType,
        direction: isCreditor ? 'in' : 'out',
        amount: cleanAmount,
        sourceType: isCreditor ? 'debt_creditor' : 'debt_debtor',
        sourceId: oldRecord.id,
        partyName: party.name,
        notes: `تعديل نوع الدين (${payload.notes.trim() || (payload.debtType === 'gold' ? 'ذهب' : 'كاش')})`,
        txDate: now,
        createdByName: user.full_name,
      });
    }
  }
}

export async function deleteDebtRecord(
  user: UserProfile,
  party: DebtParty,
  record: DebtRecord
): Promise<void> {
  if (!user.shop_id) return;
  const now = new Date().toISOString();
  const isCreditor = party.party_type === 'creditor';

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb.from('debt_records').delete().eq('id', record.id);
  } else {
    const db = readLocalDB();
    db.debt_records = db.debt_records.filter((r) => r.id !== record.id);
    writeLocalDB(db);
  }

  if (record.affects_vault !== false) {
    // Reverse the vault movement: creditor ('in' -> 'out'), debtor ('out' -> 'in')
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: record.debt_type,
      direction: isCreditor ? 'out' : 'in',
      amount: record.amount,
      sourceType: 'reversal',
      sourceId: record.id,
      partyName: party.name,
      notes: `عكس قيد حذف دين (${isCreditor ? 'دائن - المطلوب علينا' : 'مديون - المطلوب لنا'})`,
      txDate: now,
      createdByName: user.full_name,
    });
  }
}

export async function createDebtPayment(
  user: UserProfile,
  payload: {
    party: DebtParty;
    paymentType: DebtAssetType;
    amount: number;
    notes: string;
    paymentDate: string;
    debtRecordId?: string | null;
  }
): Promise<void> {
  if (!user.shop_id) return;
  const id = uid();
  const now = new Date().toISOString();
  const cleanAmount =
    payload.paymentType === 'gold' ? round3(payload.amount) : round2(payload.amount);
  const isCreditor = payload.party.party_type === 'creditor';

  let savedId = id;
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const baseInsert = {
      shop_id: user.shop_id,
      party_id: payload.party.id,
      payment_type: payload.paymentType,
      amount: cleanAmount,
      notes: payload.notes.trim(),
      payment_date: payload.paymentDate,
      created_by: user.id,
      created_by_name: user.full_name,
    };
    const firstRes = await sb
      .from('debt_payments')
      .insert({ ...baseInsert, debt_record_id: payload.debtRecordId || null })
      .select()
      .single();
    let data = firstRes.data;
    if (firstRes.error) {
      ({ data } = await sb.from('debt_payments').insert(baseInsert).select().single());
    }
    savedId = data?.id || id;

    if (payload.debtRecordId) {
      await sb
        .from('debt_records')
        .update({ is_settled: true })
        .eq('id', payload.debtRecordId);
    }
  } else {
    const db = readLocalDB();
    db.debt_payments.unshift({
      id,
      shop_id: user.shop_id,
      party_id: payload.party.id,
      payment_type: payload.paymentType,
      amount: cleanAmount,
      notes: payload.notes.trim(),
      payment_date: payload.paymentDate,
      debt_record_id: payload.debtRecordId || null,
      created_by: user.id,
      created_by_name: user.full_name,
      created_at: now,
    });
    if (payload.debtRecordId) {
      const rec = db.debt_records.find((r) => r.id === payload.debtRecordId);
      if (rec) rec.is_settled = true;
    }
    writeLocalDB(db);
  }

  // تسديد دفعة لدائن: يقل الصندوق (out)
  // استلام دفعة من مديون: يزداد الصندوق (in)
  await recordVaultMovement({
    shopId: user.shop_id,
    vaultType: payload.paymentType,
    direction: isCreditor ? 'out' : 'in',
    amount: cleanAmount,
    sourceType: isCreditor ? 'debt_payment_out' : 'debt_payment_in',
    sourceId: savedId,
    partyName: payload.party.name,
    notes:
      payload.notes.trim() ||
      (isCreditor
        ? `تسديد دفعة (${payload.paymentType === 'gold' ? 'ذهب' : 'كاش'})`
        : `استلام دفعة (${payload.paymentType === 'gold' ? 'ذهب' : 'كاش'})`),
    txDate: payload.paymentDate,
    createdByName: user.full_name,
  });
}

export async function deleteDebtPayment(
  user: UserProfile,
  party: DebtParty,
  payment: DebtPayment
): Promise<void> {
  if (!user.shop_id) return;
  const now = new Date().toISOString();
  const isCreditor = party.party_type === 'creditor';

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb.from('debt_payments').delete().eq('id', payment.id);
    if (payment.debt_record_id) {
      await sb
        .from('debt_records')
        .update({ is_settled: false })
        .eq('id', payment.debt_record_id);
    }
  } else {
    const db = readLocalDB();
    db.debt_payments = db.debt_payments.filter((p) => p.id !== payment.id);
    if (payment.debt_record_id) {
      const rec = db.debt_records.find((r) => r.id === payment.debt_record_id);
      if (rec) rec.is_settled = false;
    }
    writeLocalDB(db);
  }

  // Reverse payment vault movement
  await recordVaultMovement({
    shopId: user.shop_id,
    vaultType: payment.payment_type,
    direction: isCreditor ? 'in' : 'out',
    amount: payment.amount,
    sourceType: 'reversal',
    sourceId: payment.id,
    partyName: party.name,
    notes: `عكس حذف ${isCreditor ? 'تسديد دفعة' : 'استلام دفعة'}`,
    txDate: now,
    createdByName: user.full_name,
  });
}

export async function updateDebtPayment(
  user: UserProfile,
  party: DebtParty,
  oldPayment: DebtPayment,
  payload: {
    paymentType: DebtAssetType;
    amount: number;
    notes: string;
  }
): Promise<void> {
  if (!user.shop_id) return;
  const now = new Date().toISOString();
  const isCreditor = party.party_type === 'creditor';
  const cleanAmount =
    payload.paymentType === 'gold' ? round3(payload.amount) : round2(payload.amount);

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb
      .from('debt_payments')
      .update({
        payment_type: payload.paymentType,
        amount: cleanAmount,
        notes: payload.notes.trim(),
      })
      .eq('id', oldPayment.id);
  } else {
    const db = readLocalDB();
    const target = db.debt_payments.find((p) => p.id === oldPayment.id);
    if (target) {
      target.payment_type = payload.paymentType;
      target.amount = cleanAmount;
      target.notes = payload.notes.trim();
      writeLocalDB(db);
    }
  }

  if (oldPayment.payment_type === payload.paymentType) {
    const diff =
      payload.paymentType === 'gold'
        ? round3(cleanAmount - oldPayment.amount)
        : round2(cleanAmount - oldPayment.amount);
    if (diff !== 0) {
      // Creditor payment is 'out': increase means more 'out', decrease means 'in'
      // Debtor receipt is 'in': increase means more 'in', decrease means 'out'
      const direction: VaultDirection = isCreditor
        ? diff > 0
          ? 'out'
          : 'in'
        : diff > 0
        ? 'in'
        : 'out';
      await recordVaultMovement({
        shopId: user.shop_id,
        vaultType: payload.paymentType,
        direction,
        amount: Math.abs(diff),
        sourceType: isCreditor ? 'debt_payment_out' : 'debt_payment_in',
        sourceId: oldPayment.id,
        partyName: party.name,
        notes: `تعديل ${isCreditor ? 'تسديد دفعة' : 'استلام دفعة'} (${payload.notes.trim() || 'تعديل القيمة'})`,
        txDate: now,
        createdByName: user.full_name,
      });
    }
  } else {
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: oldPayment.payment_type,
      direction: isCreditor ? 'in' : 'out',
      amount: oldPayment.amount,
      sourceType: 'reversal',
      sourceId: oldPayment.id,
      partyName: party.name,
      notes: 'تعديل نوع الدفعة (عكس الحركة السابقة)',
      txDate: now,
      createdByName: user.full_name,
    });
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: payload.paymentType,
      direction: isCreditor ? 'out' : 'in',
      amount: cleanAmount,
      sourceType: isCreditor ? 'debt_payment_out' : 'debt_payment_in',
      sourceId: oldPayment.id,
      partyName: party.name,
      notes: `تعديل نوع الدفعة (${payload.notes.trim() || (payload.paymentType === 'gold' ? 'ذهب' : 'كاش')})`,
      txDate: now,
      createdByName: user.full_name,
    });
  }
}

// ============================================================================
// 6. تعديل الفواتير والمصاريف (مع مزامنة الصناديق والديون الآجلة)
// ============================================================================

export async function updateSalesInvoice(
  user: UserProfile,
  oldInvoice: SalesInvoice,
  payload: {
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    notes: string;
    weight: number;
    gramPrice: number;
    laborPrice: number;
    paymentMethod: PaymentMethod;
  }
): Promise<void> {
  if (!user.shop_id) return;
  const now = new Date().toISOString();
  const nextWeight = round3(payload.weight);
  const nextGram = round2(payload.gramPrice);
  const nextLabor = round2(payload.laborPrice);
  const nextTotal = round2((nextGram + nextLabor) * nextWeight);
  const oldCredit = oldInvoice.payment_method === 'credit';
  const nextCredit = payload.paymentMethod === 'credit';
  const cleanName = payload.customerName.trim();

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const baseUpdate = {
      customer_name: cleanName,
      customer_phone: payload.customerPhone.trim(),
      customer_address: payload.customerAddress.trim(),
      notes: payload.notes.trim(),
      weight: nextWeight,
      gram_price: nextGram,
      labor_price: nextLabor,
      total_amount: nextTotal,
    };
    const { error } = await sb
      .from('sales_invoices')
      .update({ ...baseUpdate, payment_method: payload.paymentMethod })
      .eq('id', oldInvoice.id);
    if (error) {
      await sb.from('sales_invoices').update(baseUpdate).eq('id', oldInvoice.id);
    }
  } else {
    const db = readLocalDB();
    const target = db.sales_invoices.find((i) => i.id === oldInvoice.id);
    if (target) {
      target.customer_name = cleanName;
      target.customer_phone = payload.customerPhone.trim();
      target.customer_address = payload.customerAddress.trim();
      target.notes = payload.notes.trim();
      target.weight = nextWeight;
      target.gram_price = nextGram;
      target.labor_price = nextLabor;
      target.total_amount = nextTotal;
      target.payment_method = payload.paymentMethod;
      writeLocalDB(db);
    }
  }

  // Sync Gold Vault (sale deducts weight)
  const weightDiff = round3(nextWeight - oldInvoice.weight);
  if (weightDiff !== 0) {
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: 'gold',
      direction: weightDiff > 0 ? 'out' : 'in',
      amount: Math.abs(weightDiff),
      sourceType: 'sale',
      sourceId: oldInvoice.id,
      partyName: cleanName,
      notes: `تعديل وزن فاتورة بيع (${formatNumber(nextWeight)} غم)`,
      txDate: now,
      createdByName: user.full_name,
    });
  }

  // Sync Cash Vault & Auto Credit Debt
  if (!oldCredit && !nextCredit) {
    const cashDiff = round2(nextTotal - oldInvoice.total_amount);
    if (cashDiff !== 0) {
      await recordVaultMovement({
        shopId: user.shop_id,
        vaultType: 'cash',
        direction: cashDiff > 0 ? 'in' : 'out',
        amount: Math.abs(cashDiff),
        sourceType: 'sale',
        sourceId: oldInvoice.id,
        partyName: cleanName,
        notes: 'تعديل مبلغ فاتورة بيع',
        txDate: now,
        createdByName: user.full_name,
      });
    }
  } else if (!oldCredit && nextCredit) {
    // Switched cash -> credit
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: 'cash',
      direction: 'out',
      amount: oldInvoice.total_amount,
      sourceType: 'reversal',
      sourceId: oldInvoice.id,
      partyName: cleanName,
      notes: 'تحويل فاتورة بيع إلى آجل',
      txDate: now,
      createdByName: user.full_name,
    });
    await createAutoCreditDebt(user, {
      partyType: 'debtor',
      partyName: cleanName,
      partyPhone: payload.customerPhone.trim(),
      amount: nextTotal,
      notes: payload.notes.trim() || `فاتورة بيع آجل (${formatNumber(nextWeight)} غم)`,
      debtDate: oldInvoice.invoice_date,
      sourceInvoiceId: oldInvoice.id,
    });
  } else if (oldCredit && !nextCredit) {
    // Switched credit -> cash
    await deleteAutoCreditDebtByInvoiceId(user, oldInvoice.id);
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: 'cash',
      direction: 'in',
      amount: nextTotal,
      sourceType: 'sale',
      sourceId: oldInvoice.id,
      partyName: cleanName,
      notes: 'تحويل فاتورة بيع إلى نقدي',
      txDate: now,
      createdByName: user.full_name,
    });
  } else {
    // Both credit: recreate linked auto credit debt with updated amount/name
    await deleteAutoCreditDebtByInvoiceId(user, oldInvoice.id);
    await createAutoCreditDebt(user, {
      partyType: 'debtor',
      partyName: cleanName,
      partyPhone: payload.customerPhone.trim(),
      amount: nextTotal,
      notes: payload.notes.trim() || `فاتورة بيع آجل (${formatNumber(nextWeight)} غم)`,
      debtDate: oldInvoice.invoice_date,
      sourceInvoiceId: oldInvoice.id,
    });
  }
}

export async function updateScrapInvoice(
  user: UserProfile,
  oldInvoice: ScrapInvoice,
  payload: {
    operationType: ScrapOperationType;
    partyName: string;
    notes: string;
    weight: number;
    gramPrice: number;
    paymentMethod: PaymentMethod;
  }
): Promise<void> {
  if (!user.shop_id) return;
  const now = new Date().toISOString();
  const nextWeight = round3(payload.weight);
  const nextGram = round2(payload.gramPrice);
  const nextTotal = round2(nextWeight * nextGram);
  const cleanName = payload.partyName.trim();
  const oldSell = oldInvoice.operation_type === 'sell';
  const nextSell = payload.operationType === 'sell';
  const oldCredit = oldInvoice.payment_method === 'credit';
  const nextCredit = payload.paymentMethod === 'credit';

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const baseUpdate = {
      operation_type: payload.operationType,
      party_name: cleanName,
      notes: payload.notes.trim(),
      weight: nextWeight,
      gram_price: nextGram,
      total_amount: nextTotal,
    };
    const { error } = await sb
      .from('scrap_invoices')
      .update({ ...baseUpdate, payment_method: payload.paymentMethod })
      .eq('id', oldInvoice.id);
    if (error) {
      await sb.from('scrap_invoices').update(baseUpdate).eq('id', oldInvoice.id);
    }
  } else {
    const db = readLocalDB();
    const target = db.scrap_invoices.find((i) => i.id === oldInvoice.id);
    if (target) {
      target.operation_type = payload.operationType;
      target.party_name = cleanName;
      target.notes = payload.notes.trim();
      target.weight = nextWeight;
      target.gram_price = nextGram;
      target.total_amount = nextTotal;
      target.payment_method = payload.paymentMethod;
      writeLocalDB(db);
    }
  }

  // Net gold delta (sell = -weight, buy = +weight)
  const oldGoldEffect = oldSell ? -oldInvoice.weight : oldInvoice.weight;
  const nextGoldEffect = nextSell ? -nextWeight : nextWeight;
  const goldDelta = round3(nextGoldEffect - oldGoldEffect);
  if (goldDelta !== 0) {
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: 'gold',
      direction: goldDelta > 0 ? 'in' : 'out',
      amount: Math.abs(goldDelta),
      sourceType: nextSell ? 'scrap_sell' : 'scrap_buy',
      sourceId: oldInvoice.id,
      partyName: cleanName,
      notes: `تعديل فاتورة كسر (${nextSell ? 'بيع' : 'شراء'})`,
      txDate: now,
      createdByName: user.full_name,
    });
  }

  // Net cash delta (cash sell = +total, cash buy = -total, credit = 0)
  const oldCashEffect = oldCredit ? 0 : oldSell ? oldInvoice.total_amount : -oldInvoice.total_amount;
  const nextCashEffect = nextCredit ? 0 : nextSell ? nextTotal : -nextTotal;
  const cashDelta = round2(nextCashEffect - oldCashEffect);
  if (cashDelta !== 0) {
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: 'cash',
      direction: cashDelta > 0 ? 'in' : 'out',
      amount: Math.abs(cashDelta),
      sourceType: nextSell ? 'scrap_sell' : 'scrap_buy',
      sourceId: oldInvoice.id,
      partyName: cleanName,
      notes: `تعديل فاتورة كسر (${nextSell ? 'بيع' : 'شراء'})`,
      txDate: now,
      createdByName: user.full_name,
    });
  }

  // Update auto credit debt
  if (oldCredit) {
    await deleteAutoCreditDebtByInvoiceId(user, oldInvoice.id);
  }
  if (nextCredit) {
    await createAutoCreditDebt(user, {
      partyType: nextSell ? 'debtor' : 'creditor',
      partyName: cleanName,
      partyPhone: '',
      amount: nextTotal,
      notes:
        payload.notes.trim() ||
        `فاتورة كسر ${nextSell ? 'بيع' : 'شراء'} آجل (${formatNumber(nextWeight)} غم)`,
      debtDate: oldInvoice.invoice_date,
      sourceInvoiceId: oldInvoice.id,
    });
  }
}

export async function updateMerchandiseInvoice(
  user: UserProfile,
  oldInvoice: MerchandiseInvoice,
  payload: {
    supplierName: string;
    notes: string;
    weight: number;
    laborPrice: number;
    paymentMethod: PaymentMethod;
  }
): Promise<void> {
  if (!user.shop_id) return;
  const now = new Date().toISOString();
  const nextWeight = round3(payload.weight);
  const nextLabor = round2(payload.laborPrice);
  const nextTotal = round2(nextWeight * nextLabor);
  const cleanSupplier = payload.supplierName.trim() || 'فاتورة بضاعة';
  const oldCredit = oldInvoice.payment_method === 'credit';
  const nextCredit = payload.paymentMethod === 'credit';

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const baseUpdate = {
      supplier_name: cleanSupplier,
      notes: payload.notes.trim(),
      weight: nextWeight,
      labor_price: nextLabor,
      total_amount: nextTotal,
    };
    const { error } = await sb
      .from('merchandise_invoices')
      .update({ ...baseUpdate, payment_method: payload.paymentMethod })
      .eq('id', oldInvoice.id);
    if (error) {
      await sb.from('merchandise_invoices').update(baseUpdate).eq('id', oldInvoice.id);
    }
  } else {
    const db = readLocalDB();
    const target = db.merchandise_invoices.find((i) => i.id === oldInvoice.id);
    if (target) {
      target.supplier_name = cleanSupplier;
      target.notes = payload.notes.trim();
      target.weight = nextWeight;
      target.labor_price = nextLabor;
      target.total_amount = nextTotal;
      target.payment_method = payload.paymentMethod;
      writeLocalDB(db);
    }
  }

  // Cash effect (cash merchandise = -total, credit = 0)
  const oldCashEffect = oldCredit ? 0 : -oldInvoice.total_amount;
  const nextCashEffect = nextCredit ? 0 : -nextTotal;
  const cashDelta = round2(nextCashEffect - oldCashEffect);
  if (cashDelta !== 0) {
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: 'cash',
      direction: cashDelta > 0 ? 'in' : 'out',
      amount: Math.abs(cashDelta),
      sourceType: 'merchandise',
      sourceId: oldInvoice.id,
      partyName: cleanSupplier,
      notes: 'تعديل فاتورة بضاعة',
      txDate: now,
      createdByName: user.full_name,
    });
  }

  if (oldCredit) {
    await deleteAutoCreditDebtByInvoiceId(user, oldInvoice.id);
  }
  if (nextCredit) {
    await createAutoCreditDebt(user, {
      partyType: 'creditor',
      partyName: cleanSupplier,
      partyPhone: '',
      amount: nextTotal,
      notes:
        payload.notes.trim() ||
        `فاتورة بضاعة آجل (${formatNumber(nextWeight)} غم × ${formatNumber(nextLabor)})`,
      debtDate: oldInvoice.invoice_date,
      sourceInvoiceId: oldInvoice.id,
    });
  }
}

export async function updateExpense(
  user: UserProfile,
  oldExpense: Expense,
  payload: {
    notes: string;
    categoryId: string | null;
    categoryName: string;
    amount: number;
  }
): Promise<void> {
  if (!user.shop_id) return;
  const now = new Date().toISOString();
  const nextAmt = round2(payload.amount);

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb
      .from('expenses')
      .update({
        notes: payload.notes.trim(),
        category_id: payload.categoryId,
        category_name: payload.categoryName,
        amount: nextAmt,
      })
      .eq('id', oldExpense.id);
  } else {
    const db = readLocalDB();
    const target = db.expenses.find((e) => e.id === oldExpense.id);
    if (target) {
      target.notes = payload.notes.trim();
      target.category_id = payload.categoryId;
      target.category_name = payload.categoryName;
      target.amount = nextAmt;
      writeLocalDB(db);
    }
  }

  const diff = round2(nextAmt - oldExpense.amount);
  if (diff !== 0) {
    await recordVaultMovement({
      shopId: user.shop_id,
      vaultType: 'cash',
      direction: diff > 0 ? 'out' : 'in',
      amount: Math.abs(diff),
      sourceType: 'expense',
      sourceId: oldExpense.id,
      partyName: payload.categoryName,
      notes: `تعديل مصروف (${payload.notes.trim() || payload.categoryName})`,
      txDate: now,
      createdByName: user.full_name,
    });
  }
}

// ============================================================================
// 7. إدارة باقات واشتراكات المحلات (Super Admin & Subscribers)
// ============================================================================

export async function createSubscriptionPlan(payload: {
  name: string;
  durationDays: number;
  price: number;
  description: string;
  features: string[];
  isActive: boolean;
}): Promise<{ error?: string }> {
  const cleanName = payload.name.trim();
  if (!cleanName) return { error: 'يرجى إدخال اسم الباقة.' };
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const { error } = await sb.from('subscription_plans').insert({
      name: cleanName,
      duration_days: Math.max(1, Math.round(payload.durationDays)),
      price: round2(payload.price),
      description: payload.description.trim(),
      features: payload.features,
      is_active: payload.isActive,
    });
    if (error) return { error: error.message };
    return {};
  }

  const db = readLocalDB();
  db.subscription_plans.push({
    id: uid(),
    name: cleanName,
    duration_days: Math.max(1, Math.round(payload.durationDays)),
    price: round2(payload.price),
    description: payload.description.trim(),
    features: payload.features,
    is_active: payload.isActive,
    created_at: now,
  });
  writeLocalDB(db);
  return {};
}

export async function updateSubscriptionPlan(
  planId: string,
  payload: {
    name: string;
    durationDays: number;
    price: number;
    description: string;
    features: string[];
    isActive: boolean;
  }
): Promise<{ error?: string }> {
  const cleanName = payload.name.trim();
  if (!cleanName) return { error: 'يرجى إدخال اسم الباقة.' };

  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const { error } = await sb
      .from('subscription_plans')
      .update({
        name: cleanName,
        duration_days: Math.max(1, Math.round(payload.durationDays)),
        price: round2(payload.price),
        description: payload.description.trim(),
        features: payload.features,
        is_active: payload.isActive,
      })
      .eq('id', planId);
    if (error) return { error: error.message };
    return {};
  }

  const db = readLocalDB();
  const target = db.subscription_plans.find((p) => p.id === planId);
  if (target) {
    target.name = cleanName;
    target.duration_days = Math.max(1, Math.round(payload.durationDays));
    target.price = round2(payload.price);
    target.description = payload.description.trim();
    target.features = payload.features;
    target.is_active = payload.isActive;
    writeLocalDB(db);
  }
  return {};
}

export async function deleteSubscriptionPlan(planId: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    await sb.from('subscription_plans').delete().eq('id', planId);
    return;
  }
  const db = readLocalDB();
  db.subscription_plans = db.subscription_plans.filter((p) => p.id !== planId);
  writeLocalDB(db);
}

export async function assignShopSubscription(
  shopId: string,
  payload: {
    planId: string | null;
    planName: string;
    startDate: string;
    endDate: string;
  }
): Promise<{ error?: string }> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseClient()!;
    const { error } = await sb
      .from('shops')
      .update({
        subscription_plan_id: payload.planId,
        subscription_plan_name: payload.planName,
        subscription_start_date: payload.startDate,
        subscription_end_date: payload.endDate,
      })
      .eq('id', shopId);
    if (error) return { error: error.message };
    return {};
  }

  const db = readLocalDB();
  const shop = db.shops.find((s) => s.id === shopId);
  if (shop) {
    shop.subscription_plan_id = payload.planId;
    shop.subscription_plan_name = payload.planName;
    shop.subscription_start_date = payload.startDate;
    shop.subscription_end_date = payload.endDate;
    writeLocalDB(db);
  }
  return {};
}
