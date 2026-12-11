export type TxnKind = 'expense' | 'income';

export type ExpenseCategory = 'food' | 'shopping' | 'home' | 'transport' | 'health' | 'personal' | 'entertainment' | 'otherExpense';
export type IncomeCategory = 'salary' | 'freelance' | 'investment' | 'gift' | 'sideIncome' | 'refund' | 'otherIncome';
export type CategoryId = ExpenseCategory | IncomeCategory;

export const EXPENSE_CATEGORIES: ExpenseCategory[] = ['food', 'shopping', 'home', 'transport', 'health', 'personal', 'entertainment', 'otherExpense'];
export const INCOME_CATEGORIES: IncomeCategory[] = ['salary', 'freelance', 'investment', 'gift', 'sideIncome', 'refund', 'otherIncome'];

export type PaymentMethod = 'card' | 'cash' | 'bank';

export type Transaction = {
  id: string;
  kind: TxnKind;
  category: CategoryId;
  /** Always positive, minor units (cents/kuruş). Sign comes from `kind`. */
  amountMinor: number;
  currency: string; // ISO 4217
  date: string; // ISO 8601
  note?: string;
  paymentMethod?: PaymentMethod;
  /** Stored preference only; automatic repetition is not implemented yet. */
  recurring?: boolean;
};

export type NewTransaction = Omit<Transaction, 'id' | 'currency'>;

export type Budget = {
  monthlyMinor: number;
  currency: string;
  /** Optional monthly limit per expense category (minor units), edited on the Budgets screen. */
  categoryLimits?: Partial<Record<ExpenseCategory, number>>;
};

/** Outline icon for a savings goal (Create Goal / New Goal "Icon" row in the savings references). */
export type GoalIcon = 'travel' | 'laptop' | 'home' | 'camera' | 'car' | 'shield' | 'gift' | 'heart';

export type Goal = {
  id: string;
  name: string;
  /** Optional emoji after the name, as in the references ("Travel to Japan ✈️"). */
  emoji?: string;
  icon: GoalIcon;
  targetMinor: number;
  savedMinor: number;
  currency: string;
  targetDate?: string;
  createdAt: string;
  /** Short description under the name ("My dream trip to Japan"). */
  note?: string;
};

export type NewGoal = Omit<Goal, 'id' | 'currency' | 'createdAt'>;

/** Money moved into or out of a goal (Add Savings / Withdraw Savings). Not a budget transaction. */
export type Contribution = {
  id: string;
  goalId: string;
  kind: 'deposit' | 'withdraw';
  /** Always positive, minor units. */
  amountMinor: number;
  currency: string;
  date: string;
  note?: string;
};

/** In-app notification types (settings-suite "Notifications"). */
export type NotificationKind = 'budgetAlerts' | 'dailyLimit' | 'goalUpdates' | 'expenseReminders';
export const NOTIFICATION_KINDS: NotificationKind[] = ['budgetAlerts', 'dailyLimit', 'goalUpdates', 'expenseReminders'];

export type FinanceData = {
  userName: string;
  budget: Budget;
  transactions: Transaction[];
  goals: Goal[];
  /** First day the app was used (Profile "Days"). */
  memberSince: string;
  /** Goal deposits and withdrawals, newest first. */
  contributions?: Contribution[];
  /** Edit Profile "Bio". */
  bio?: string;
  /** Off switches for in-app notifications; a missing key means on. */
  notificationPrefs?: Partial<Record<NotificationKind, boolean>>;
};

export type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: FinanceData }
  /** First launch: nothing stored yet, the onboarding screen collects name and budget. */
  | { status: 'onboarding' };

export const signed = (t: Transaction) => (t.kind === 'expense' ? -t.amountMinor : t.amountMinor);
