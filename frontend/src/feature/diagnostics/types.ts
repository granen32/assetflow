/** BE 응답 계약과 일치하는 기능별 타입. */
export type ErrorEvent = { id: string; occurredAt: string; status: number; path: string; durationMs: number; testRunId: string | null };
export type ErrorRun = { id: string; occurredAt: string; memberId: number; expectedStatus: number; actualStatus: number | null; durationMs: number | null; review: "PASS" | "FAIL" | "PENDING" };
export type ErrorDashboard = { counts: { status: number; count: number }[]; events: ErrorEvent[]; total: number; page: number; size: number; latestAt: string | null; runs: ErrorRun[]; testsEnabled: boolean; daily: { date: string; actual: number; test: number }[] };
export type ErrorTestResult = { status: number; message: string; runId: string; traceId?: string };
