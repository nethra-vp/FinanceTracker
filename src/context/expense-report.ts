import type { ExpenseRecord } from './finance-store';

export type MonthlyExpenseTotals = {
  year: number;
  month: number;
  groceries: number;
  shopping: number;
  total: number;
};

export type ExpenseReport = {
  validRange: boolean;
  months: MonthlyExpenseTotals[];
  groceries: number;
  shopping: number;
  total: number;
};

export function buildMonthlyExpenseReport(
  expenses: ExpenseRecord[],
  startYear: number,
  startMonth: number,
  endYear: number,
  endMonth: number,
): ExpenseReport {
  const startIndex = startYear * 12 + startMonth;
  const endIndex = endYear * 12 + endMonth;
  if (
    !Number.isInteger(startYear) ||
    !Number.isInteger(endYear) ||
    !Number.isInteger(startMonth) ||
    !Number.isInteger(endMonth) ||
    startMonth < 0 ||
    startMonth > 11 ||
    endMonth < 0 ||
    endMonth > 11 ||
    startIndex > endIndex
  ) {
    return { validRange: false, months: [], groceries: 0, shopping: 0, total: 0 };
  }

  const months: MonthlyExpenseTotals[] = [];
  for (let index = startIndex; index <= endIndex; index += 1) {
    const year = Math.floor(index / 12);
    const month = index % 12;
    const key = `${year}-${String(month + 1).padStart(2, '0')}`;
    const matching = expenses.filter((expense) => isValidExpenseDate(expense.date) && expense.date.slice(0, 7) === key);
    const groceries = matching
      .filter((expense) => expense.category === 'Groceries')
      .reduce((sum, expense) => sum + expense.amount, 0);
    const shopping = matching
      .filter((expense) => expense.category === 'Shopping')
      .reduce((sum, expense) => sum + expense.amount, 0);
    months.push({ year, month, groceries, shopping, total: groceries + shopping });
  }

  const groceries = months.reduce((sum, item) => sum + item.groceries, 0);
  const shopping = months.reduce((sum, item) => sum + item.shopping, 0);
  return { validRange: true, months, groceries, shopping, total: groceries + shopping };
}

function isValidExpenseDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1) return false;
  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= daysInMonth[month];
}
