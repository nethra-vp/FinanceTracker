import { createContext, useContext, useMemo, useState } from 'react';

export type Person = { id: string; name: string; photoUri?: string };
export type ExpenseCategory = 'Groceries' | 'Shopping';
export type ExpenseRecord = { id: string; name: string; amount: number; category: ExpenseCategory; date: string; notes: string };
export type TransactionType = 'lent' | 'borrowed' | 'repaymentReceived' | 'repaymentMade';
export type LendingTransaction = { id: string; personId: string; type: TransactionType; amountPaise: number; description: string; createdAt: string };
export type TransactionInput = Omit<LendingTransaction, 'id' | 'createdAt'> & Partial<Pick<LendingTransaction, 'id' | 'createdAt'>>;
export type TransactionValidation = { valid: true } | { valid: false; message: string };
export type OutstandingBalances = { receivablePaise: number; payablePaise: number; netBalancePaise: number };
export type PersonFinancialSummary = Record<TransactionType, number> & OutstandingBalances;

type Store = { people: Person[]; transactions: LendingTransaction[]; expenses: ExpenseRecord[]; addPerson: (person: Omit<Person, 'id'>) => Person; updatePerson: (person: Person) => void; deletePerson: (id: string) => void; saveTransaction: (transaction: TransactionInput) => TransactionValidation; deleteTransaction: (id: string) => TransactionValidation; addExpense: (expense: Omit<ExpenseRecord, 'id'>) => ExpenseRecord; updateExpense: (expense: ExpenseRecord) => void; deleteExpense: (id: string) => void };
const FinanceContext = createContext<Store | null>(null);
const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [people, setPeople] = useState<Person[]>([]);
  const [transactions, setTransactions] = useState<LendingTransaction[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const value = useMemo<Store>(() => ({
    people, transactions, expenses,
    addPerson: (person) => { const added = { ...person, id: id() }; setPeople((current) => [...current, added]); return added; },
    updatePerson: (person) => setPeople((current) => current.map((item) => item.id === person.id ? person : item)),
    deletePerson: (personId) => { setPeople((current) => current.filter((item) => item.id !== personId)); setTransactions((current) => current.filter((item) => item.personId !== personId)); },
    saveTransaction: (transaction) => {
      const validation = validateTransactionChange(transactions, transaction);
      if (!validation.valid) return validation;
      setTransactions((current) => {
        const saved: LendingTransaction = { id: transaction.id ?? id(), createdAt: transaction.createdAt ?? new Date().toISOString(), personId: transaction.personId, type: transaction.type, amountPaise: transaction.amountPaise, description: transaction.description };
        return transaction.id ? current.map((item) => item.id === transaction.id ? saved : item) : [saved, ...current];
      });
      return validation;
    },
    deleteTransaction: (transactionId) => {
      const validation = validateTransactionDeletion(transactions, transactionId);
      if (!validation.valid) return validation;
      setTransactions((current) => current.filter((item) => item.id !== transactionId));
      return validation;
    },
    addExpense: (expense) => { const added = { ...expense, id: id() }; setExpenses((current) => [...current, added]); return added; },
    updateExpense: (expense) => setExpenses((current) => current.map((item) => item.id === expense.id ? expense : item)),
    deleteExpense: (expenseId) => setExpenses((current) => current.filter((item) => item.id !== expenseId)),
  }), [people, transactions, expenses]);
  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}
export function useFinance() { const value = useContext(FinanceContext); if (!value) throw new Error('useFinance must be used inside FinanceProvider'); return value; }
export const formatINR = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const toPaise = (value: string) => {
  const normalized = value.trim();
  if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(normalized)) return null;
  const [whole = '0', fraction = ''] = normalized.split('.');
  const paise = Number(whole) * 100 + Number((fraction + '00').slice(0, 2));
  return Number.isSafeInteger(paise) && paise > 0 ? paise : null;
};
export function dateInputValue(value?: string): string {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
export function transactionTimestamp(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day, 12);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
  return date.toISOString();
}
export function totalsFor(transactions: LendingTransaction[]) { return transactions.reduce((totals, item) => { totals[item.type] += item.amountPaise; return totals; }, { lent: 0, borrowed: 0, repaymentReceived: 0, repaymentMade: 0 } as Record<TransactionType, number>); }
export function balanceFor(transactions: LendingTransaction[]) { const t = totalsFor(transactions); return t.lent - t.borrowed - t.repaymentReceived + t.repaymentMade; }

export function outstandingFor(transactions: LendingTransaction[], personId: string): OutstandingBalances {
  const totals = totalsFor(transactions.filter((item) => item.personId === personId));
  const receivableSidePaise = totals.lent - totals.repaymentReceived;
  const payableSidePaise = totals.borrowed - totals.repaymentMade;
  const netBalancePaise = receivableSidePaise - payableSidePaise;
  return {
    receivablePaise: Math.max(0, netBalancePaise),
    payablePaise: Math.max(0, -netBalancePaise),
    netBalancePaise,
  };
}

export function financialSummaryFor(transactions: LendingTransaction[], personId: string): PersonFinancialSummary {
  const personTransactions = transactions.filter((item) => item.personId === personId);
  return {
    ...totalsFor(personTransactions),
    ...outstandingFor(personTransactions, personId),
  };
}

function safeTotalsFor(transactions: LendingTransaction[], personId: string): Record<TransactionType, number> | null {
  const totals: Record<TransactionType, number> = { lent: 0, borrowed: 0, repaymentReceived: 0, repaymentMade: 0 };
  for (const item of transactions) {
    if (item.personId !== personId) continue;
    if (!Number.isSafeInteger(item.amountPaise) || item.amountPaise <= 0) return null;
    const total = totals[item.type] + item.amountPaise;
    if (!Number.isSafeInteger(total)) return null;
    totals[item.type] = total;
  }
  return totals;
}

export function validateTransactionChange(transactions: LendingTransaction[], transaction: TransactionInput): TransactionValidation {
  if (!transaction.personId) return { valid: false, message: 'Choose a person.' };
  if (!Number.isSafeInteger(transaction.amountPaise) || transaction.amountPaise <= 0) {
    return { valid: false, message: 'Enter a positive amount within the supported safe range.' };
  }

  const original = transaction.id ? transactions.find((item) => item.id === transaction.id) : undefined;
  if (transaction.id && !original) return { valid: false, message: 'This transaction no longer exists. Close the form and try again.' };
  const withoutOriginal = original ? transactions.filter((item) => item.id !== original.id) : transactions;
  const baseline = safeTotalsFor(withoutOriginal, transaction.personId);
  if (!baseline) return { valid: false, message: 'The transaction totals exceed the supported safe amount.' };

  const affectedPersonIds = new Set([transaction.personId, original?.personId].filter((value): value is string => Boolean(value)));
  for (const personId of affectedPersonIds) {
    const proposed = personId === transaction.personId
      ? [...withoutOriginal, { ...transaction, id: transaction.id ?? '', createdAt: transaction.createdAt ?? '' }]
      : withoutOriginal;
    const totals = safeTotalsFor(proposed, personId);
    if (!totals) return { valid: false, message: 'The transaction totals exceed the supported safe amount.' };
    const receivablePaise = totals.lent - totals.repaymentReceived;
    const payablePaise = totals.borrowed - totals.repaymentMade;
    if (!Number.isSafeInteger(receivablePaise) || !Number.isSafeInteger(payablePaise) || !Number.isSafeInteger(receivablePaise - payablePaise)) {
      return { valid: false, message: 'The resulting outstanding balance exceeds the supported safe amount.' };
    }
  }
  return { valid: true };
}

export function validateTransactionDeletion(transactions: LendingTransaction[], transactionId: string): TransactionValidation {
  const original = transactions.find((item) => item.id === transactionId);
  if (!original || (original.type !== 'lent' && original.type !== 'borrowed')) return { valid: true };

  const remaining = transactions.filter((item) => item.id !== transactionId);
  const totals = safeTotalsFor(remaining, original.personId);
  if (!totals) return { valid: false, message: 'The transaction totals exceed the supported safe amount.' };
  if (original.type === 'lent' && totals.lent - totals.repaymentReceived < 0) {
    return { valid: false, message: 'Cannot delete this lending transaction because repayments received would exceed the remaining amount lent.' };
  }
  if (original.type === 'borrowed' && totals.borrowed - totals.repaymentMade < 0) {
    return { valid: false, message: 'Cannot delete this borrowing transaction because repayments made would exceed the remaining amount borrowed.' };
  }
  return { valid: true };
}
