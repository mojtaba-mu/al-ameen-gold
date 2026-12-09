export type UserRole = 'super_admin' | 'shop_admin' | 'employee';

export interface UserPermissions {
  sales: boolean;
  scrap: boolean;
  merchandise: boolean;
  expenses: boolean;
  vaults: boolean;
  debts?: boolean;
  reports?: boolean;
  delete_invoices: boolean;
  manage_users: boolean;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  duration_days: number;
  price: number; // بالدينار العراقي
  description: string;
  features: string[];
  is_active: boolean;
  created_at: string;
}

export interface Shop {
  id: string;
  name: string;
  owner_name: string;
  phone: string;
  address: string;
  currency: 'IQD';
  status: 'active' | 'suspended';
  cash_balance: number; // بالدينار العراقي
  gold_balance: number; // بالغرام
  subscription_plan_id?: string | null;
  subscription_plan_name?: string;
  subscription_start_date?: string | null;
  subscription_end_date?: string | null;
  created_at: string;
}

export interface UserProfile {
  id: string;
  shop_id: string | null;
  full_name: string;
  username: string;
  email: string;
  phone: string;
  role: UserRole;
  permissions: UserPermissions;
  is_active: boolean;
  created_at: string;
  // Used only in local demo mode for password checks
  password?: string;
}

export interface ExpenseCategory {
  id: string;
  shop_id: string;
  name: string;
  created_at: string;
}

export type PaymentMethod = 'cash' | 'credit';

export interface SalesInvoice {
  id: string;
  shop_id: string;
  created_by: string | null;
  created_by_name: string;
  invoice_date: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  notes: string;
  weight: number;
  gram_price: number;
  labor_price: number;
  total_amount: number; // (gram_price + labor_price) * weight
  payment_method?: PaymentMethod;
  created_at: string;
}

export type ScrapOperationType = 'sell' | 'buy';

export interface ScrapInvoice {
  id: string;
  shop_id: string;
  created_by: string | null;
  created_by_name: string;
  operation_type: ScrapOperationType;
  party_name: string;
  invoice_date: string;
  notes: string;
  weight: number;
  gram_price: number;
  total_amount: number; // weight * gram_price
  payment_method?: PaymentMethod;
  created_at: string;
}

export interface MerchandiseInvoice {
  id: string;
  shop_id: string;
  created_by: string | null;
  created_by_name: string;
  supplier_name: string;
  invoice_date: string;
  notes: string;
  weight: number;
  labor_price: number;
  total_amount: number; // weight * labor_price
  payment_method?: PaymentMethod;
  created_at: string;
}

export interface Expense {
  id: string;
  shop_id: string;
  created_by: string | null;
  created_by_name: string;
  category_id: string | null;
  category_name: string;
  amount: number;
  notes: string;
  expense_date: string;
  created_at: string;
}

export type VaultType = 'cash' | 'gold';
export type VaultDirection = 'in' | 'out';
export type VaultSourceType =
  | 'sale'
  | 'scrap_sell'
  | 'scrap_buy'
  | 'merchandise'
  | 'expense'
  | 'debt_creditor'
  | 'debt_debtor'
  | 'debt_payment_out'
  | 'debt_payment_in'
  | 'manual_adjust'
  | 'reversal';

export interface VaultTransaction {
  id: string;
  shop_id: string;
  vault_type: VaultType;
  direction: VaultDirection;
  amount: number;
  balance_after: number;
  source_type: VaultSourceType;
  source_id: string | null;
  party_name: string;
  notes: string;
  tx_date: string;
  created_by_name: string;
  created_at: string;
}

export type DebtPartyType = 'creditor' | 'debtor';
export type DebtAssetType = 'gold' | 'cash';

export interface DebtParty {
  id: string;
  shop_id: string;
  party_type: DebtPartyType;
  name: string;
  phone: string;
  notes: string;
  created_by: string | null;
  created_by_name: string;
  created_at: string;
}

export interface DebtRecord {
  id: string;
  shop_id: string;
  party_id: string;
  debt_type: DebtAssetType;
  amount: number; // وزن بالغرام إذا ذهب، أو مبلغ بالدينار العراقي إذا كاش
  notes: string;
  debt_date: string;
  affects_vault?: boolean; // false when created automatically from a credit invoice
  source_invoice_id?: string | null;
  is_settled?: boolean;
  created_by: string | null;
  created_by_name: string;
  created_at: string;
}

export interface DebtPayment {
  id: string;
  shop_id: string;
  party_id: string;
  payment_type: DebtAssetType;
  amount: number; // وزن بالغرام إذا ذهب، أو مبلغ بالدينار العراقي إذا كاش
  notes: string;
  payment_date: string;
  debt_record_id?: string | null;
  created_by: string | null;
  created_by_name: string;
  created_at: string;
}

export type ActiveSection =
  | 'dashboard'
  | 'sales'
  | 'scrap'
  | 'merchandise'
  | 'expenses'
  | 'debts'
  | 'vaults'
  | 'reports'
  | 'subscriptions'
  | 'users'
  | 'super_admin';
