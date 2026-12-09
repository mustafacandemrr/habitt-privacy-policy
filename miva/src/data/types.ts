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

export type FinanceData = {
  userName: string;
  budget: Budget;
  transactions: Transaction[];
};

export type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: FinanceData };

export const signed = (t: Transaction) => (t.kind === 'expense' ? -t.amountMinor : t.amountMinor);
