'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { startBridge, validateForkRequest } = require('../bridge');

const token = 'a'.repeat(64);
const threadId = '123e4567-e89b-12d3-a456-426614174000';
const requestId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

test('validates a well-formed fork request', () => {
  assert.deepEqual(
    validateForkRequest(new URLSearchParams({ thread_id: threadId, cwd: '/tmp/project', request_id: requestId })),
    { threadId, cwd: '/tmp/project', requestId },
  );
});

test('rejects newlines in cwd', () => {
  assert.throws(
    () => validateForkRequest(new URLSearchParams({ thread_id: threadId, cwd: '/tmp/project\nnope', request_id: requestId })),
    /invalid cwd/,
  );
});

test('authenticates requests and deduplicates retries', async (context) => {
  const forks = [];
  const bridge = await startBridge({ token, onFork: async (request) => forks.push(request) });
  context.after(() => bridge.close());
  const body = new URLSearchParams({ thread_id: threadId, cwd: '/tmp/project', request_id: requestId });

  const unauthorized = await fetch(`${bridge.url}/fork`, { method: 'POST', body });
  assert.equal(unauthorized.status, 401);

  const options = { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body };
  const first = await fetch(`${bridge.url}/fork`, options);
  const retry = await fetch(`${bridge.url}/fork`, options);
  assert.equal(first.status, 202);
  assert.equal(retry.status, 202);
  assert.equal(forks.length, 1);
});

test('rejects oversized bodies', async (context) => {
  const bridge = await startBridge({ token, onFork: async () => {} });
  context.after(() => bridge.close());
  const response = await fetch(`${bridge.url}/fork`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: `x=${'a'.repeat(9000)}`,
  });
  assert.equal(response.status, 413);
});
