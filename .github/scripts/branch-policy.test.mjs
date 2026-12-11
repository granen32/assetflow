import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePromotion } from './branch-policy.mjs';

const event = (head, base, external = false) => ({ pull_request: {
  head: { ref: head, repo: { full_name: external ? 'fork/assetflow' : 'granen32/assetflow' } },
  base: { ref: base, repo: { full_name: 'granen32/assetflow' } },
} });
test('approved promotions and hotfix synchronization', () => {
  for (const [head, base] of [['feature/board', 'dev'], ['fix/login', 'dev'], ['dev', 'staging'], ['staging', 'prod'], ['hotfix/auth', 'prod'], ['prod', 'staging'], ['staging', 'dev']]) {
    assert.doesNotThrow(() => validatePromotion(event(head, base)));
  }
});
test('rejects skipped stages, legacy main and unreviewed forks', () => {
  for (const [head, base] of [['dev', 'prod'], ['feature/board', 'staging'], ['main', 'prod'], ['main', 'dev'], ['feature/board', 'prod']]) {
    assert.throws(() => validatePromotion(event(head, base)));
  }
  assert.throws(() => validatePromotion(event('staging', 'prod', true)));
});
test('push and non-release pull requests remain supported', () => {
  assert.doesNotThrow(() => validatePromotion({}));
  assert.doesNotThrow(() => validatePromotion(event('anything', 'feature/board', true)));
});
