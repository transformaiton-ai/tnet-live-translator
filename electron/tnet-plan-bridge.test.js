// @vitest-environment node
// Transformaiton addition: tests for the plan bridge (electron/tnet-plan-bridge.js).
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const bridge = require('./tnet-plan-bridge.js');

describe('tnet-plan-bridge', () => {
  it('serves its reserved address and offers Claude and ChatGPT', () => {
    expect(bridge.PLAN_BASE_URL).toBe('http://alo.plan/v1');
    expect(Object.keys(bridge.MODELS)).toEqual(['claude-haiku', 'claude-sonnet', 'chatgpt']);
    expect(bridge.MODELS[bridge.DEFAULT_MODEL].app).toBe('claude');
  });

  it('hands every other address to the real fetch, untouched', async () => {
    const real = vi.fn(async () => new Response('ok'));
    const f = bridge.planAwareFetch(real);
    await f('https://example.com/a', { method: 'GET' });
    expect(real).toHaveBeenCalledWith('https://example.com/a', { method: 'GET' });
  });

  it('lists the models in OpenAI shape without calling anything', async () => {
    const real = vi.fn();
    const res = await bridge.planAwareFetch(real)(`${bridge.PLAN_BASE_URL}/models`);
    expect(real).not.toHaveBeenCalled();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.map((m) => m.id)).toContain('claude-haiku');
  });

  it("answers the settings probe without spending the customer's plan", async () => {
    const res = await bridge.planAwareFetch(vi.fn())(`${bridge.PLAN_BASE_URL}/chat/completions`, {
      method: 'POST',
      body: JSON.stringify({ model: 'claude-haiku', max_tokens: 16, messages: [{ role: 'user', content: 'Hi' }] }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.choices[0].message.role).toBe('assistant');
  });
});
