// Money Logger backend client. See API_REFERENCE.md for the full contract.

export const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8005').replace(/\/+$/, '');

const ACCESS_KEY = 'access';
const REFRESH_KEY = 'refresh';
const USER_KEY = 'user';

// ---------- Types ----------

export type TxType = 'INCOME' | 'EXPENSE' | 'SWITCH' | 'SAVING';
export type MoneyType = 'UPI CASH' | 'HAND CASH';
export type SwitchDirection = 'UPI_TO_HAND' | 'HAND_TO_UPI';

export interface ApiUser {
  id: number;
  username: string;
  email: string;
  mobile_number?: string | null;
  is_email_verified?: boolean;
  /** Superuser: may open the admin panel. Missing on sessions stored before this field existed. */
  is_admin?: boolean;
}

export interface PageA<T> {
  results: T[];
  page: number;
  total_pages: number;
  total_count: number;
  has_next: boolean;
  has_previous: boolean;
}

export interface DashboardStats {
  total_income: string;
  total_expense: string;
  balance: string;
  balance_without_savings: string;
  total_saved: string;
  spendable_balance: number;
  savings_rate: number;
  is_healthy: boolean;
  upi_balance: number;
  hand_balance: number;
  warning_message: string;
  whatif: boolean;
  expense_mtd: string;
  today_expense: number;
  avg_daily: number;
  projected_end: number;
  survive: boolean;
  health: number;
  days_until_broke: number | null;
  broke_date: string | null;
}

export interface DashboardTx {
  id: number;
  date: string;
  transaction_type: TxType;
  category: string;
  amount: string;
  money_type: MoneyType;
  description: string;
  switch_direction: SwitchDirection | null;
  is_pinned: boolean;
  is_whatif: boolean;
  savings_goal_id: number | null;
  savings_action: 'ADD' | 'WITHDRAW' | null;
}

export interface DashboardTxPage {
  transactions: DashboardTx[];
  page: number;
  total_pages: number;
  total_count: number;
  has_next: boolean;
  has_previous: boolean;
}

export interface FilterOptions {
  categories: string[];
  transaction_types: [string, string][];
  money_types: [string, string][];
}

export interface LedgerTx {
  id: number;
  transaction_type: TxType;
  money_type: MoneyType;
  switch_direction: SwitchDirection | null;
  amount: string;
  category: string;
  description: string;
  date: string;
  created_at: string;
  is_active?: boolean;
  is_pinned?: boolean;
  savings_goal_id?: number | null;
  is_whatif?: boolean;
}

export interface TxInput {
  transaction_type: 'INCOME' | 'EXPENSE' | 'SWITCH';
  amount: number | string;
  date: string;
  category?: string;
  money_type?: MoneyType;
  switch_direction?: SwitchDirection;
  description?: string;
}

export interface Analytics {
  total_income: string;
  total_expense: string;
  balance: string;
  total_transactions: number;
  month_income: string;
  month_expense: string;
  month_balance: string;
  month_transaction_count: number;
  category_expense: { category: string; total: number }[];
  category_income: { category: string; total: number }[];
  selected_month: number;
  selected_year: number;
  month_name: string;
  prev_month: number;
  prev_year: number;
  next_month: number;
  next_year: number;
  daily_labels: string[];
  daily_income: number[];
  daily_expense: number[];
  month_labels: string[];
  yearly_income: number[];
  yearly_expense: number[];
  warning_message: string;
  whatif: boolean;
}

export interface Survival {
  income_mtd: string;
  expense_mtd: string;
  net_mtd: string;
  upi_balance: number;
  hand_balance: number;
  available_funds: number;
  spendable_balance: number;
  total_saved: string;
  avg_daily_spend: number;
  projected_remaining_spend: number;
  projected_end_balance: number;
  survive: boolean;
  days_left: number;
  days_passed: number;
  days_in_month: number;
  days_until_broke: number | null;
  broke_date: string | null;
  health_score: number;
  health_status: string;
  health_color: string;
  warning_message: string;
  insights: { type: 'success' | 'info' | 'warning' | 'danger'; message: string }[];
  today_expense: number;
  spending_difference: number;
  remaining_budget: number;
  week_data: { day: string; date: string; full_date: string; expense: number; income: number; is_today: boolean }[];
  week_total_expense: number;
  week_total_income: number;
  whatif: boolean;
  start_date: string | null;
  end_date: string | null;
}

export interface BudgetRow {
  id: number;
  category: string;
  amount: number;
  spent: number;
  remaining: number;
  percentage: number;
  status: 'safe' | 'warning' | 'danger';
  alert_threshold: number;
  period: 'MONTHLY' | 'YEARLY';
  month: number;
  year: number;
}

export interface BudgetPage {
  budget_data: BudgetRow[];
  total_budget: number;
  total_spent: number;
  total_remaining: number;
  total_percentage: number;
  selected_month: number;
  selected_year: number;
  month_name: string;
  prev_month: number;
  prev_year: number;
  prev_month_name: string;
  next_month: number;
  next_year: number;
  next_month_name: string;
  current_month: number;
  current_year: number;
  is_current_period: boolean;
  whatif: boolean;
}

export interface ApiGoal {
  id: number;
  title: string;
  icon: string;
  target_amount: string;
  current_amount: string;
  description: string;
  deadline: string | null;
  status: 'ACTIVE' | 'COMPLETED' | 'PAUSED';
  progress: number;
  remaining: number;
  created_at: string;
  updated_at: string;
}

export interface ApiSavingsStats {
  total_saved: number;
  monthly_savings: number;
  total_added: number;
  total_withdrawn: number;
  level: number;
  xp: number;
  saving_health_score: number;
  active_goals: number;
  completed_goals: number;
  total_goals: number;
}

export interface ApiSavingsAnalytics {
  stats: ApiSavingsStats;
  monthly_data: { month: string; year: number; added: number; withdrawn: number; net: number }[];
  withdrawal_categories: { category: string; total: number }[];
  total_spent: number;
}

export type ApiNoteColor = 'blue' | 'purple' | 'green' | 'yellow' | 'red' | 'pink';
export type ApiNoteCategory = 'important' | 'goals' | 'reminder' | 'ideas' | 'archived';
export type ApiNotePriority = 'high' | 'med' | 'low';

export interface ApiNote {
  id: number;
  title: string;
  content: string;
  color: ApiNoteColor;
  category: ApiNoteCategory;
  priority: ApiNotePriority;
  is_pinned: boolean;
  is_active: boolean;
  date: string;
  created_at: string;
  updated_at: string;
}

export interface NotesPage extends PageA<ApiNote> {
  stats: {
    total_notes: number;
    pinned_count: number;
    archived_count: number;
    by_category: Record<ApiNoteCategory, number>;
  };
}

export type TrashModelType = 'transaction' | 'budget' | 'note' | 'saving_goal' | 'saving_transaction';

export interface TrashItem {
  id: number;
  model_type: TrashModelType;
  display: string;
  user_email: string;
  user_id: number;
}

export type AdminHealth = 'healthy' | 'caution' | 'at_risk' | 'none';

export interface AdminKpi {
  value: number;
  /** % change vs the previous 30 days */
  change: number;
}

export interface AdminUserRow {
  id: number;
  username: string;
  name: string;
  email: string;
  is_active: boolean;
  is_admin: boolean;
  is_email_verified: boolean;
  balance: number;
  savings: number;
  income: number;
  expense: number;
  savings_rate: number;
  health: AdminHealth;
  transactions: number;
  date_joined: string | null;
  last_active: string | null;
}

export interface AdminOverview {
  kpis: { total_users: AdminKpi; active_users: AdminKpi; transactions: AdminKpi; money_tracked: AdminKpi };
  series: { month: string; year: number; signups: number; active: number; transactions: number; money: number }[];
  health: Record<AdminHealth, number>;
  newest_users: AdminUserRow[];
  recent_activity: { kind: 'income' | 'expense' | 'transfer' | 'saving' | 'withdraw' | 'signup'; user: string; text: string; amount: number | null; at: string }[];
  attention: { at_risk_users: number; suspended_users: number; trash_items: number };
}

export type AdminUserFilter = 'all' | 'active' | 'at_risk' | 'suspended' | 'admins';
export type AdminUserSort = 'joined' | 'name' | 'balance' | 'savings_rate' | 'last_active';

export interface AdminUsersPage {
  results: AdminUserRow[];
  page: number;
  page_size: number;
  total_pages: number;
  total_count: number;
  has_next: boolean;
  has_previous: boolean;
  counts: Record<AdminUserFilter, number>;
}

// ---------- Token storage ----------

export const tokens = {
  get access() {
    return localStorage.getItem(ACCESS_KEY);
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY);
  },
  set(access: string, refresh?: string) {
    localStorage.setItem(ACCESS_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export function getStoredUser(): ApiUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as ApiUser) : null;
  } catch {
    return null;
  }
}

export function storeUser(user: ApiUser) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

// Fired when the session can't be recovered, so the app can send the user to /login.
export const AUTH_EXPIRED_EVENT = 'money-logger:auth-expired';

// ---------- Errors ----------

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(status: number, data: any) {
    super(extractMessage(data));
    this.status = status;
    this.data = data;
  }
}

function extractMessage(d: any): string {
  if (!d) return 'Network error. Please try again.';
  if (typeof d === 'string') return d;
  if (typeof d.error === 'string') return d.error;
  if (typeof d.detail === 'string') return d.detail;
  const first = Object.values(d)[0];
  if (Array.isArray(first)) return String(first[0]);
  return first != null ? String(first) : 'Something went wrong.';
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong.';
}

// ---------- Core request ----------

type Query = Record<string, string | number | boolean | null | undefined>;

interface RequestOptions {
  method?: string;
  body?: unknown;
  query?: Query;
  auth?: boolean;
  raw?: boolean;
}

function buildUrl(path: string, query?: Query) {
  const url = new URL(API_URL + path);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

let refreshing: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  const refresh = tokens.refresh;
  if (!refresh) return false;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await fetch(buildUrl('/accounts/api/token/refresh/'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh }),
          credentials: 'omit',
        });
        if (!res.ok) return false;
        const data = await res.json();
        tokens.set(data.access);
        return true;
      } catch {
        return false;
      } finally {
        refreshing = null;
      }
    })();
  }
  return refreshing;
}

async function send(path: string, opts: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.auth !== false && tokens.access) headers.Authorization = `Bearer ${tokens.access}`;
  return fetch(buildUrl(path, opts.query), {
    method: opts.method || 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    // Never send the Django session cookie; it switches DRF to session auth + CSRF.
    credentials: 'omit',
  });
}

export async function request<T = any>(path: string, opts: RequestOptions = {}): Promise<T> {
  let res: Response;
  try {
    res = await send(path, opts);
  } catch {
    throw new ApiError(0, null);
  }

  if (res.status === 401 && opts.auth !== false && tokens.refresh) {
    if (await refreshAccessToken()) {
      res = await send(path, opts);
    } else {
      tokens.clear();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
  }

  if (opts.raw && res.ok) return res as unknown as T;

  const text = await res.text();
  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}

// ---------- Endpoints ----------

export const api = {
  // Auth (public)
  signup: (body: { username: string; email: string; password: string; confirm_password: string }) =>
    request<{ message: string; user_id: number; email: string }>('/accounts/api/signup/', { method: 'POST', body, auth: false }),
  verifyOtp: (user_id: number, otp: string) =>
    request<{ message: string; tokens: { access: string; refresh: string }; user: ApiUser }>('/accounts/api/verify-otp/', {
      method: 'POST',
      body: { user_id, otp },
      auth: false,
    }),
  resendOtp: (body: { user_id: number } | { email: string }) =>
    request<{ message: string }>('/accounts/api/resend-otp/', { method: 'POST', body, auth: false }),
  login: (email: string, password: string) =>
    request<{ access: string; refresh: string; user: ApiUser }>('/accounts/api/login/', {
      method: 'POST',
      body: { email, password },
      auth: false,
    }),
  google: (id_token: string) =>
    request<{ message: string; tokens: { access: string; refresh: string }; user: ApiUser }>('/accounts/api/google/', {
      method: 'POST',
      body: { id_token },
      auth: false,
    }),
  logout: (refresh: string) => request('/accounts/api/logout/', { method: 'POST', body: { refresh }, auth: false }),
  forgotPassword: (email: string) =>
    request<{ message: string; email: string }>('/accounts/api/forgot-password/', { method: 'POST', body: { email }, auth: false }),
  resetPassword: (body: { email: string; otp: string; new_password: string; confirm_password: string }) =>
    request<{ message: string }>('/accounts/api/change-password/', { method: 'POST', body, auth: false }),

  // Profile
  getProfile: () => request<{ user: ApiUser; stats: Record<string, any> }>('/accounts/api/profile/'),
  updateProfile: (body: Partial<Pick<ApiUser, 'email' | 'mobile_number'>>) =>
    request('/accounts/api/profile/', { method: 'PATCH', body }),
  verifyNewEmail: (otp: string) => request('/accounts/api/profile/verify-email/', { method: 'POST', body: { otp } }),
  changePassword: (body: { old_password: string; new_password: string; confirm_password: string }) =>
    request<{ message: string }>('/accounts/api/profile/change-password/', { method: 'POST', body }),

  // Dashboard & analytics
  getStats: () => request<DashboardStats>('/api/stats/'),
  getDashboardTransactions: (query: {
    page?: number;
    start_date?: string;
    end_date?: string;
    category?: string;
    transaction_type?: string;
    money_type?: string;
    search?: string;
  }) => request<DashboardTxPage>('/api/transactions/', { query }),
  getFilters: () => request<FilterOptions>('/api/filters/'),
  getAnalytics: (month?: number, year?: number) => request<Analytics>('/api/analytics/', { query: { month, year } }),
  getSurvival: (start_date?: string, end_date?: string) =>
    request<Survival>('/api/survival/', { query: { start_date, end_date } }),

  // Ledger transactions
  listTransactions: (query: Query = {}) =>
    request<PageA<LedgerTx> & { whatif: boolean }>('/ledger/api/transactions/', { query }),
  createTransaction: (body: TxInput) => request<any>('/ledger/api/transactions/', { method: 'POST', body }),
  getTransaction: (id: number) => request<LedgerTx>(`/ledger/api/transactions/${id}/`),
  updateTransaction: (id: number, body: Partial<TxInput> & { is_pinned?: boolean }) =>
    request<LedgerTx>(`/ledger/api/transactions/${id}/`, { method: 'PATCH', body }),
  deleteTransaction: (id: number) => request(`/ledger/api/transactions/${id}/`, { method: 'DELETE' }),
  toggleTransactionPin: (id: number) =>
    request<{ success: boolean; is_pinned: boolean }>(`/ledger/api/transactions/${id}/toggle-pin/`, { method: 'POST' }),
  getBalances: (exclude_transaction?: number) =>
    request<{ upi_balance: number; hand_balance: number; whatif: boolean }>('/ledger/api/balances/', {
      query: { exclude_transaction },
    }),
  getCategories: () =>
    request<{ categories: string[]; default_categories: string[]; used_categories: string[] }>('/ledger/api/categories/'),
  getActivityLog: (query: Query = {}) => request<PageA<any>>('/ledger/api/activity-log/', { query }),

  // What-If
  getWhatIf: () => request<{ whatif: boolean }>('/ledger/api/whatif/toggle/'),
  setWhatIf: (enabled: boolean) =>
    request<{ whatif: boolean; message: string }>('/ledger/api/whatif/toggle/', { method: 'POST', body: { enabled } }),
  listWhatIf: () => request<LedgerTx[]>('/ledger/api/whatif/'),
  clearWhatIf: () => request('/ledger/api/whatif/', { method: 'DELETE' }),
  updateWhatIf: (id: number, body: Partial<TxInput>) => request(`/ledger/api/whatif/${id}/`, { method: 'PATCH', body }),
  deleteWhatIf: (id: number) => request(`/ledger/api/whatif/${id}/`, { method: 'DELETE' }),
  confirmWhatIf: (id: number) => request(`/ledger/api/whatif/${id}/confirm/`, { method: 'POST' }),

  // Budgets
  getBudgets: (month?: number, year?: number) => request<BudgetPage>('/api/budgets/', { query: { month, year } }),
  createBudget: (body: {
    category: string;
    amount: number;
    month: number;
    year: number;
    alert_threshold?: number;
    period?: 'MONTHLY' | 'YEARLY';
  }) => request<{ message: string; id: number }>('/api/budgets/create/', { method: 'POST', body }),
  updateBudget: (id: number, body: { amount?: number; alert_threshold?: number }) =>
    request(`/api/budgets/${id}/`, { method: 'PATCH', body }),
  deleteBudget: (id: number) => request(`/api/budgets/${id}/`, { method: 'DELETE' }),

  // Savings
  getGoals: (status?: ApiGoal['status']) => request<ApiGoal[]>('/savings/api/goals/', { query: { status } }),
  createGoal: (body: { title: string; target_amount: number; icon?: string; description?: string; deadline?: string }) =>
    request<ApiGoal>('/savings/api/goals/', { method: 'POST', body }),
  getGoal: (id: number) => request<ApiGoal>(`/savings/api/goals/${id}/`),
  updateGoal: (id: number, body: Partial<Pick<ApiGoal, 'title' | 'icon' | 'description' | 'deadline' | 'status'>> & { target_amount?: number }) =>
    request<ApiGoal>(`/savings/api/goals/${id}/`, { method: 'PATCH', body }),
  deleteGoal: (id: number) => request(`/savings/api/goals/${id}/`, { method: 'DELETE' }),
  addToGoal: (id: number, body: { amount: number; source: MoneyType; note?: string; date?: string }) =>
    request<{ success: boolean; message: string; goal: ApiGoal }>(`/savings/api/goals/${id}/add/`, { method: 'POST', body }),
  withdrawFromGoal: (id: number, body: { amount: number; source: MoneyType; spent_on?: string; note?: string; date?: string }) =>
    request<{ success: boolean; message: string; goal: ApiGoal }>(`/savings/api/goals/${id}/withdraw/`, { method: 'POST', body }),
  getGoalTransactions: (id: number, page = 1) =>
    request<{ count: number; next: string | null; previous: string | null; results: any[] }>(
      `/savings/api/goals/${id}/transactions/`,
      { query: { page } },
    ),
  updateSavingsTransaction: (id: number, body: Record<string, unknown>) =>
    request(`/savings/api/transactions/${id}/`, { method: 'PATCH', body }),
  deleteSavingsTransaction: (id: number) => request(`/savings/api/transactions/${id}/`, { method: 'DELETE' }),
  getSavingsStats: () => request<ApiSavingsStats>('/savings/api/stats/'),
  getSavingsAnalytics: () => request<ApiSavingsAnalytics>('/savings/api/analytics/'),

  // Notes
  getNotes: (query: { category?: ApiNoteCategory; q?: string; page?: number; page_size?: number } = {}) =>
    request<NotesPage>('/notes/api/notes/', { query }),
  createNote: (body: Partial<ApiNote> & { title: string; date: string }) =>
    request<ApiNote>('/notes/api/notes/', { method: 'POST', body }),
  updateNote: (id: number, body: Partial<ApiNote>) => request<ApiNote>(`/notes/api/notes/${id}/`, { method: 'PATCH', body }),
  deleteNote: (id: number) => request(`/notes/api/notes/${id}/`, { method: 'DELETE' }),
  toggleNotePin: (id: number) => request<{ is_pinned: boolean }>(`/notes/api/notes/${id}/toggle-pin/`, { method: 'POST' }),
  toggleNoteArchive: (id: number) =>
    request<{ is_archived: boolean }>(`/notes/api/notes/${id}/toggle-archive/`, { method: 'POST' }),

  // Admin (superuser only)
  getAdminOverview: () => request<AdminOverview>('/api/admin/overview/'),
  getAdminUsers: (query: { search?: string; filter?: AdminUserFilter; sort?: AdminUserSort; page?: number; page_size?: number } = {}) =>
    request<AdminUsersPage>('/api/admin/users/', { query }),
  setAdminUserStatus: (id: number, is_active: boolean) =>
    request<{ success: boolean; is_active: boolean; message: string }>(`/api/admin/users/${id}/status/`, { method: 'POST', body: { is_active } }),
  /** Permanent. The backend only allows it for suspended accounts. */
  deleteAdminUser: (id: number) => request<{ success: boolean; message: string }>(`/api/admin/users/${id}/`, { method: 'DELETE' }),
  getTrash: () => request<{ items: TrashItem[] }>('/api/trash/'),
  restoreTrash: (model_type: TrashModelType, item_id: number) =>
    request('/api/trash/restore/', { method: 'POST', body: { model_type, item_id } }),
};

// Downloads the Excel (default) or CSV-zip export.
export async function downloadExport(kind: 'excel' | 'csv' = 'excel') {
  const path = kind === 'excel' ? '/api/export/' : '/ledger/api/export/';
  const res = await request<Response>(path, { raw: true });
  const blob = await res.blob();
  const header = res.headers.get('content-disposition') || '';
  const name = /filename="?([^";]+)"?/.exec(header)?.[1] ?? (kind === 'excel' ? 'export.xlsx' : 'export.zip');
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}

export const toNum = (v: string | number | null | undefined) => (v == null ? 0 : Number(v));

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
