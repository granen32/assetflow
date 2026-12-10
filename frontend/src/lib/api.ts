/** BE의 DTO와 일치하는 FE 타입. API 변경 시 양쪽 타입을 함께 수정한다. */
export type Member = { id: number; email: string; nickname: string; role: "USER" | "ADMIN" };
export type AccountType = "CHECKING" | "SAVINGS" | "CASH";
export type Account = {
  id: number;
  memberId: number;
  name: string;
  type: AccountType;
  balance: string;
  currency: string;
};

export class ApiError extends Error {
  constructor(public status: number, message: string, public traceId?: string, public runId?: string) {
    super(message);
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
    cache: "no-store",
    credentials: "same-origin",
  });

  if (!response.ok) {
    // BE가 제공하는 {message}를 우선 사용하고, 예상치 못한 응답은 기본 오류로 처리한다.
    const body = await response.json().catch(() => null) as { message?: string } | null;
    const runId = response.headers.get("X-Error-Test-Id") ?? undefined;
    if (response.status === 401 && !path.startsWith("/auth/") && !runId) {
      window.dispatchEvent(new Event("assetflow:unauthorized"));
    }
    throw new ApiError(response.status, body?.message ?? `요청 실패 (${response.status})`, response.headers.get("X-Trace-Id") ?? undefined, runId);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

async function mutate<T>(path: string, method: "POST" | "PATCH" | "DELETE", body?: unknown, key?: string, timeoutMs?: number): Promise<T> {
  // JWT 쿠키는 브라우저가 보내고 변경 요청에는 서버가 발급한 CSRF 토큰을 추가한다.
  const csrf = await request<{ token: string; headerName: string }>("/auth/csrf", timeoutMs ? { signal: AbortSignal.timeout(timeoutMs) } : undefined);
  return request<T>(path, {
    method,
    headers: { [csrf.headerName]: csrf.token, ...(key ? { "Idempotency-Key": key } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined,
  });
}

export const assetApi = {
  boardList: (page = 0, deleted = false) => request<BoardPage<BoardItem>>(`/board/posts?page=${page}&deleted=${deleted}`),
  boardGet: (id: number) => request<BoardDetail>(`/board/posts/${id}`),
  boardCreate: (body: {title:string;body:string}) => mutate<BoardDetail>("/board/posts", "POST", body),
  boardUpdate: (id: number, body: {title:string;body:string;version:number}) => mutate<BoardDetail>(`/board/posts/${id}`, "PATCH", body),
  boardDelete: (id: number, version: number) => mutate<void>(`/board/posts/${id}?version=${version}`, "DELETE"),
  boardHistory: (id: number, page = 0) => request<BoardPage<BoardHistory>>(`/board/posts/${id}/history?page=${page}`),
  changePassword: (currentPassword: string, newPassword: string) => mutate<void>("/auth/password", "PATCH", { currentPassword, newPassword }),
  errorDashboard: (days: number, status: string, source: string, page: number) => request<ErrorDashboard>(`/admin/errors?days=${days}&source=${encodeURIComponent(source)}&page=${page}${status ? `&status=${encodeURIComponent(status)}` : ""}`, { signal: AbortSignal.timeout(15000) }),
  runErrorTest: async (status: number): Promise<ErrorTestResult> => {
    try {
      const body = await mutate<{ message: string; runId: string }>(`/admin/error-tests/${status}`, "POST", undefined, undefined, 15000);
      return { status: 200, message: body.message, runId: body.runId };
    } catch (error) {
      if (error instanceof ApiError && error.runId) return { status: error.status, message: error.message, runId: error.runId, traceId: error.traceId };
      throw error;
    }
  },
  reviewErrorTest: (id: string, review: "PASS" | "FAIL" | "PENDING") => mutate<void>(`/admin/error-tests/${encodeURIComponent(id)}`, "PATCH", { review }, undefined, 15000),
  demo: () => mutate<Member>("/auth/demo", "POST"),
  listTransactions: (accountId: number, page = 0) => request<TransactionPage>(`/accounts/${accountId}/transactions?page=${page}&size=10`),
  createTransaction: (accountId: number, body: TransactionInput, key: string) => mutate<Transaction>(`/accounts/${accountId}/transactions`, "POST", body, key),
  updateTransaction: (accountId: number, id: number, body: TransactionInput & { version: number }, key: string) => mutate<Transaction>(`/accounts/${accountId}/transactions/${id}`, "PATCH", body, key),
  transfer: (body: TransferInput, key: string) => mutate<Transfer>("/transfers", "POST", body, key),
  getTransfer: (id: string) => request<Transfer>(`/transfers/${id}`),
  updateTransfer: (id: string, body: Omit<TransferInput, "fromAccountId" | "toAccountId"> & { outgoingVersion: number; incomingVersion: number }, key: string) => mutate<Transfer>(`/transfers/${id}`, "PATCH", body, key),
  monthly: (month: string) => request<MonthlySummary>(`/summary/monthly?month=${encodeURIComponent(month)}`),
  updateNickname: (nickname: string) => mutate<Member>("/members/me", "PATCH", { nickname }),
  register: (email: string, nickname: string, password: string) =>
    mutate<Member>("/auth/register", "POST", { email, nickname, password }),
  login: (email: string, password: string) => mutate<Member>("/auth/login", "POST", { email, password }),
  logout: () => mutate<void>("/auth/logout", "POST"),
  me: () => request<Member>("/auth/me"),
  listAccounts: () => request<Account[]>("/accounts"),
  createAccount: (name: string, type: AccountType, openingBalance: string) =>
    mutate<Account>("/accounts", "POST", { name, type, openingBalance, currency: "KRW" }),
  renameAccount: (accountId: number, name: string) => mutate<Account>(`/accounts/${accountId}`, "PATCH", { name }),
};

export type TransactionType = "INCOME" | "EXPENSE" | "TRANSFER_IN" | "TRANSFER_OUT";
export type TransactionInput = { type: "INCOME" | "EXPENSE"; amount: string; occurredAt: string; memo: string };
export type Transaction = Omit<TransactionInput, "type"> & { id: number; accountId: number; type: TransactionType; transferId: string | null; createdAt: string; version: number };
export type TransactionPage = { content: Transaction[]; page: number; size: number; totalElements: number; totalPages: number };
export type TransferInput = { fromAccountId: number; toAccountId: number; amount: string; occurredAt: string; memo: string };
export type Transfer = { transferId: string; outgoing: Transaction; incoming: Transaction };
export type MonthlySummary = { month: string; income: string; expense: string; net: string; timezone: string };

export type ErrorEvent = { id: string; occurredAt: string; status: number; path: string; durationMs: number; testRunId: string | null };
export type ErrorRun = { id: string; occurredAt: string; memberId: number; expectedStatus: number; actualStatus: number | null; durationMs: number | null; review: "PASS" | "FAIL" | "PENDING" };
export type ErrorDashboard = { counts: { status: number; count: number }[]; events: ErrorEvent[]; total: number; page: number; size: number; latestAt: string | null; runs: ErrorRun[]; testsEnabled: boolean; daily: { date: string; actual: number; test: number }[] };
export type ErrorTestResult = { status: number; message: string; runId: string; traceId?: string };

export type BoardItem = {id:number;authorId:number;authorName:string;title:string;createdAt:string;updatedAt:string;version:number};
export type BoardDetail = BoardItem & {body:string;canEdit:boolean};
export type BoardHistory = {id:number;actorId:number;actorName:string;action:"CREATE"|"UPDATE"|"DELETE";title:string;body:string;postVersion:number;occurredAt:string};
export type BoardPage<T> = {content:T[];page:number;size:number;totalElements:number;totalPages:number};
