'use strict';

const crypto = require('node:crypto');
const http = require('node:http');

const MAX_BODY_BYTES = 8 * 1024;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function secureTokenMatches(actual, expected) {
  const actualBuffer = Buffer.from(actual || '', 'utf8');
  const expectedBuffer = Buffer.from(expected, 'utf8');
  return actualBuffer.length === expectedBuffer.length
    && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

function send(response, statusCode, message = '') {
  response.writeHead(statusCode, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(message);
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;

    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (tooLarge) {
        reject(Object.assign(new Error('request body is too large'), { statusCode: 413 }));
      } else {
        resolve(Buffer.concat(chunks).toString('utf8'));
      }
    });
    request.on('error', reject);
  });
}

function validateForkRequest(params) {
  const threadId = params.get('thread_id') || '';
  const cwd = params.get('cwd') || '';
  const requestId = params.get('request_id') || '';

  if (!UUID_PATTERN.test(threadId)) throw Object.assign(new Error('invalid thread_id'), { statusCode: 400 });
  if (!UUID_PATTERN.test(requestId)) throw Object.assign(new Error('invalid request_id'), { statusCode: 400 });
  if (!cwd || cwd.length > 4096 || /[\0\r\n]/.test(cwd)) {
    throw Object.assign(new Error('invalid cwd'), { statusCode: 400 });
  }

  return { threadId, cwd, requestId };
}

async function startBridge({ onFork, host = '127.0.0.1', token = crypto.randomBytes(32).toString('hex') }) {
  const recentRequestIds = new Map();
  const server = http.createServer(async (request, response) => {
    try {
      if (request.method !== 'POST' || request.url !== '/fork') {
        send(response, 404, 'not found');
        return;
      }

      const authorization = request.headers.authorization || '';
      if (!secureTokenMatches(authorization, `Bearer ${token}`)) {
        send(response, 401, 'unauthorized');
        return;
      }

      const body = await readBody(request);
      const forkRequest = validateForkRequest(new URLSearchParams(body));
      const now = Date.now();

      for (const [id, timestamp] of recentRequestIds) {
        if (now - timestamp > 10_000) recentRequestIds.delete(id);
      }
      if (recentRequestIds.has(forkRequest.requestId)) {
        send(response, 202);
        return;
      }

      await onFork(forkRequest);
      recentRequestIds.set(forkRequest.requestId, now);
      send(response, 202);
    } catch (error) {
      const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
      send(response, statusCode, statusCode === 500 ? 'failed to create Codex fork terminal' : error.message);
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, host, resolve);
  });

  const address = server.address();
  return {
    url: `http://${host}:${address.port}`,
    token,
    close: () => new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  };
}

module.exports = { startBridge, validateForkRequest };
