/** BE 응답 계약과 일치하는 기능별 타입. */
export type TransactionType = "INCOME" | "EXPENSE" | "TRANSFER_IN" | "TRANSFER_OUT";
export type TransactionInput = { type: "INCOME" | "EXPENSE"; amount: string; occurredAt: string; memo: string };
export type Transaction = Omit<TransactionInput, "type"> & { id: number; accountId: number; type: TransactionType; transferId: string | null; createdAt: string; version: number };
export type TransactionPage = { content: Transaction[]; page: number; size: number; totalElements: number; totalPages: number };
export type TransferInput = { fromAccountId: number; toAccountId: number; amount: string; occurredAt: string; memo: string };
export type Transfer = { transferId: string; outgoing: Transaction; incoming: Transaction };
export type MonthlySummary = { month: string; income: string; expense: string; net: string; timezone: string };
export type CashflowTrend = { baseline: MonthlySummary; months: MonthlySummary[] };
