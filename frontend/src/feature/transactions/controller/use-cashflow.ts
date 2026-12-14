import { useState } from "react";
import { minor } from "@/core/utils/money";
import type { CashflowTrend } from "../types";

export function useCashflow(summary: CashflowTrend | undefined) {
  const [period, setPeriod] = useState<6 | 12>(6);
  const [selection, select] = useState<string>();
  const months = summary?.months.slice(-period) ?? [];
  const current = months.find(row => row.month === selection) ?? months.at(-1);
  const index = summary?.months.findIndex(row => row.month === current?.month) ?? -1;
  const previous = index > 0 ? summary?.months[index - 1] : summary?.baseline;

  const maximum = months.reduce((max, row) => {
    const income = minor(row.income);
    const expense = minor(row.expense);
    const largest = income > expense ? income : expense;
    return largest > max ? largest : max;
  }, 0n);

  function height(value: string) {
    if (maximum === 0n) return "0%";
    return `${Number(minor(value) * 10000n / maximum) / 100}%`;
  }

  function changePeriod(next: 6 | 12) {
    if (next !== period) {
      setPeriod(next);
      select(undefined);
    }
  }

  return { months, current, previous, period, changePeriod, select, height, empty: maximum === 0n };
}
