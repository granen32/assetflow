export class ApiError extends Error {
  status: number;
  traceId?: string;
  runId?: string;

  constructor(status: number, message: string, traceId?: string, runId?: string) {
    super(message);
    this.status = status;
    this.traceId = traceId;
    this.runId = runId;
  }
}

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const signal = options?.signal
    ? AbortSignal.any([options.signal, AbortSignal.timeout(30_000)])
    : AbortSignal.timeout(30_000);
  const response = await fetch(`/api/v1${path}`, {
    ...options,
    signal,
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

export async function mutate<T>(path: string, method: "POST" | "PATCH" | "DELETE", body?: unknown, key?: string, timeoutMs?: number): Promise<T> {
  // JWT 쿠키는 브라우저가 보내고 변경 요청에는 서버가 발급한 CSRF 토큰을 추가한다.
  const csrf = await request<{ token: string; headerName: string }>("/auth/csrf", timeoutMs ? { signal: AbortSignal.timeout(timeoutMs) } : undefined);
  return request<T>(path, {
    method,
    headers: { [csrf.headerName]: csrf.token, ...(key ? { "Idempotency-Key": key } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined,
  });
}

