import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from '../src/core/api/http.ts';
import { clearQueryCache, createQueryClient, memberKey, sessionKey } from '../src/core/query/client.ts';

test('QueryClient 인스턴스 사이에 회원 캐시를 공유하지 않는다', t => {
  const first = createQueryClient(), second = createQueryClient();
  t.after(() => { first.clear(); second.clear(); });
  first.setQueryData(sessionKey, { id: 1 });
  first.setQueryData([...memberKey(1), 'accounts'], [{ id: 10 }]);
  assert.equal(second.getQueryData(sessionKey), undefined);
  assert.equal(second.getQueryData([...memberKey(1), 'accounts']), undefined);
});

test('세션 교체 시 진행 중 조회를 취소하고 늦은 응답의 캐시 복원을 막는다', async t => {
  const client = createQueryClient();
  t.after(() => client.clear());
  let finish;
  let signal;
  client.setQueryData(sessionKey, { id: 1 });
  const key = [...memberKey(1), 'accounts'];
  const pending = client.fetchQuery({ queryKey: key, queryFn: context => {
    signal = context.signal;
    return new Promise(resolve => { finish = resolve; });
  }}).catch(error => error);
  await clearQueryCache(client);
  client.setQueryData(sessionKey, { id: 2 });
  finish([{ id: 10, memberId: 1 }]);
  await pending;
  assert.equal(signal.aborted, true);
  assert.equal(client.getQueryData(key), undefined);
  assert.deepEqual(client.getQueryData(sessionKey), { id: 2 });
});

test('인증·입력 오류와 변경 요청은 자동 재시도하지 않는다', t => {
  const client = createQueryClient();
  t.after(() => client.clear());
  const { queries, mutations } = client.getDefaultOptions();
  assert.equal(queries.retry(0, new ApiError(401, 'expired')), false);
  assert.equal(queries.retry(0, new ApiError(409, 'conflict')), false);
  assert.equal(queries.retry(0, new ApiError(500, 'temporary')), true);
  assert.equal(queries.retry(1, new Error('network')), false);
  assert.equal(mutations.retry, false);
});
