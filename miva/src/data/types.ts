export type CategoryId = 'food' | 'shopping' | 'transport' | 'home' | 'health' | 'salary' | 'other';

export type Transaction = {
  id: string;
  title: string;
  category: CategoryId;
  /** Signed amount in minor units (cents). Negative = expense. */
  amountMinor: number;
  currency: string; // ISO 4217
  date: string; // ISO 8601
};

export type Budget = {
  /** Monthly spending budget in minor units. */
  monthlyMinor: number;
  currency: string;
};

export type HomeData = {
  userName: string;
  budget: Budget;
  transactions: Transaction[];
};

export type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: HomeData };
