import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from '../src/core/api/http.ts';
import { transactionsApi } from '../src/feature/transactions/transactions.api.ts';
import { accountsApi } from '../src/feature/accounts/accounts.api.ts';
import { reportsApi } from '../src/feature/diagnostics/error-reports.api.ts';
import { sessionApi } from '../src/feature/auth/session.api.ts';
import { summaryApi } from '../src/feature/transactions/summary.api.ts';

test('월별 추이는 기준 월만 보내고 조회 취소와 문자열 금액을 유지한다', async t => {
  const payload = { baseline: { month: '2025-12' }, months: [{ month: '2026-01', net: '99999999999999999.99' }] };
  const controller = new AbortController();
  let signal;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/v1/summary/trend?month=2026-12');
    assert.equal(options.credentials, 'same-origin');
    signal = options.signal;
    return json(payload);
  });
  assert.deepEqual(await summaryApi.trend('2026-12', controller.signal), payload);
  controller.abort();
  assert.equal(signal.aborted, true);
});

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json', ...headers },
});

test('조회 취소 신호가 실제 fetch까지 전달된다', async t => {
  const controller = new AbortController();
  let receivedSignal;
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    receivedSignal = options.signal;
    assert.equal(options.credentials, 'same-origin');
    return new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => reject(options.signal.reason), { once: true }));
  });
  const pending = transactionsApi.listTransactions(1, 2, controller.signal);
  controller.abort();
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(receivedSignal.aborted, true);
});

test('변경 요청은 CSRF와 중복 방지 키, 문자열 금액을 보존한다', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options });
    return url.endsWith('/auth/csrf') ? json({ token: 'test-csrf', headerName: 'X-CSRF-TOKEN' }) : json({ id: 1 });
  });
  await transactionsApi.createTransaction(5, { type: 'INCOME', amount: '99999999999999999.99', occurredAt: '2026-12-11T00:00:00Z', memo: '' }, 'same-request');
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, '/api/v1/accounts/5/transactions');
  assert.equal(calls[1].options.headers['X-CSRF-TOKEN'], 'test-csrf');
  assert.equal(calls[1].options.headers['Idempotency-Key'], 'same-request');
  assert.equal(JSON.parse(calls[1].options.body).amount, '99999999999999999.99');
  assert.ok(calls.every(call => call.options.signal instanceof AbortSignal));
});

test('실제 인증 만료와 의도적 401 재현을 구분한다', async t => {
  const originalWindow = globalThis.window;
  const events = [];
  globalThis.window = { dispatchEvent: event => events.push(event.type) };
  t.after(() => { if (originalWindow === undefined) delete globalThis.window; else globalThis.window = originalWindow; });
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.endsWith('/auth/csrf')) return json({ token: 'test', headerName: 'X-CSRF-TOKEN' });
    return json({ message: '인증 필요' }, 401, url.includes('/admin/error-tests/') ? { 'X-Error-Test-Id': 'test-run' } : {});
  });
  await assert.rejects(accountsApi.listAccounts(), error => error instanceof ApiError && error.status === 401);
  assert.deepEqual(events, ['assetflow:unauthorized']);
  events.length = 0;
  const result = await reportsApi.runErrorTest(401);
  assert.equal(result.status, 401);
  assert.equal(result.runId, 'test-run');
  await assert.rejects(sessionApi.me(), { status: 401 });
  assert.deepEqual(events, []);
});
