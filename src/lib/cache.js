import { createClient } from 'redis';
import { createHash } from 'node:crypto';

const client = createClient();
let connected = false;

async function ensureConnected() {
  if (!connected) {
    await client.connect();
    connected = true;
  }
}

function keyFor(parts) {
  return 'support-copilot:' + createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}

/**
 * Cost-efficiency lever: identical (experiment state + ticket symptom class)
 * shouldn't pay for a fresh Claude call every time. TTL is short (10 min)
 * because experiment telemetry changes — same reasoning ExperimentOps's own
 * analytics cache uses.
 */
async function cachedReply(cacheKeyParts, computeFn, ttlSeconds = 600) {
  await ensureConnected();
  const key = keyFor(cacheKeyParts);
  const hit = await client.get(key);
  if (hit) return { reply: hit, cacheHit: true };
  const reply = await computeFn();
  await client.set(key, reply, { EX: ttlSeconds });
  return { reply, cacheHit: false };
}

async function close() {
  if (connected) await client.quit();
}

export { cachedReply, close };
