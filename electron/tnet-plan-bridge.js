// electron/tnet-plan-bridge.js
//
// Transformaiton addition (not in upstream Sokuji).
//
// ALO's brain on the customer's own Claude or ChatGPT plan, with no API key: chat completions are answered by the
// official command-line apps the customer has installed and signed in to on this computer, Claude Code (`claude -p`)
// and OpenAI's Codex (`codex exec`, signed in with ChatGPT).
//
// The app's text-model client speaks OpenAI's chat-completions protocol to a "compatible service". This file serves
// that protocol at the reserved address http://alo.plan/v1 without opening any network port: the main process's
// text-model handler (text-model-request.js) is given `planAwareFetch`, which answers requests to that host here and
// hands every other request to the real fetch. So the translation, the live notes and the meeting recap all run on
// the customer's plan through the code paths Sokuji already has, and ALO's chat panel asks through `tnet:alo`.
//
// Nothing here stores or prints a key. API-key variables are removed from the child's environment, so the apps use
// the plan the customer signed in with, never a key that happens to be set.
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const PLAN_HOST = 'alo.plan';
const PLAN_BASE_URL = `http://${PLAN_HOST}/v1`;

/** The models offered, each run by one app. */
const MODELS = Object.freeze({
  'claude-haiku': { app: 'claude', model: 'haiku', label: 'Claude Haiku (fastest)' },
  'claude-sonnet': { app: 'claude', model: 'sonnet', label: 'Claude Sonnet (best quality)' },
  chatgpt: { app: 'codex', model: null, label: 'ChatGPT (via Codex)' },
});
const DEFAULT_MODEL = 'claude-haiku';

const CALL_TIMEOUT_MS = 170_000;
/** At most this many runs of one app at a time; the rest wait their turn. */
const MAX_PARALLEL = 2;

const isWin = process.platform === 'win32';

/** Where the apps' installers put them: a desktop shortcut starts the app without the shell's PATH. */
function extraPathDirs() {
  const home = os.homedir();
  const dirs = [path.join(home, '.local', 'bin'), path.join(home, '.claude', 'local'), path.join(home, '.npm-global', 'bin'), path.join(home, '.volta', 'bin'), path.join(home, '.bun', 'bin')];
  if (isWin) {
    const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');
    const local = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
    dirs.push(path.join(appData, 'npm'), path.join(local, 'Programs', 'claude'), path.join(local, 'Microsoft', 'WinGet', 'Links'), 'C:\\Program Files\\nodejs');
  } else {
    dirs.push('/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin');
    // nvm keeps each Node version's global packages beside it.
    const nvm = path.join(home, '.nvm', 'versions', 'node');
    try { for (const v of fs.readdirSync(nvm)) dirs.push(path.join(nvm, v, 'bin')); } catch { /* no nvm */ }
  }
  return dirs;
}

function searchPath() {
  const seen = new Set();
  const out = [];
  for (const d of [...(process.env.PATH || '').split(path.delimiter), ...extraPathDirs()]) {
    const clean = d.replace(/^"|"$/g, '');
    if (clean && !seen.has(clean)) { seen.add(clean); out.push(clean); }
  }
  return out;
}

function which(names) {
  for (const dir of searchPath()) {
    for (const name of names) {
      const target = path.join(dir, name);
      try { if (fs.statSync(target).isFile()) return target; } catch { /* not here */ }
    }
  }
  return null;
}

/**
 * The command that runs an app: [executable, ...leading args], or null when it is not installed. On Windows an npm
 * install leaves a .cmd shim, which cannot be spawned without a shell; the shim's own script is run with Node instead.
 */
function commandFor(app) {
  if (!isWin) {
    const p = which([app]);
    return p ? [p] : null;
  }
  const exe = which([`${app}.exe`]);
  if (exe) return [exe];
  const shim = which([`${app}.cmd`]);
  if (!shim) return null;
  const node = which(['node.exe']);
  const pkgScript = app === 'codex'
    ? path.join(path.dirname(shim), 'node_modules', '@openai', 'codex', 'bin', 'codex.js')
    : path.join(path.dirname(shim), 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js');
  if (node && fs.existsSync(pkgScript)) return [node, pkgScript];
  return null;
}

function childEnv() {
  const env = { ...process.env, PATH: searchPath().join(path.delimiter) };
  // The plan, never a key that happens to be set.
  for (const k of ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'OPENAI_API_KEY', 'CODEX_API_KEY']) delete env[k];
  // Electron sets this for its own child processes; a Node-based CLI must not inherit it.
  delete env.ELECTRON_RUN_AS_NODE;
  return env;
}

/** A scratch folder with nothing in it, so no project file (CLAUDE.md, AGENTS.md) is read into the conversation. */
function scratchDir() {
  const dir = path.join(os.tmpdir(), 'tnet-live-translator-alo');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function run(cmd, args, { input = '', timeoutMs = CALL_TIMEOUT_MS, cwd = scratchDir(), signal } = {}) {
  return new Promise((resolve) => {
    let proc;
    try {
      proc = spawn(cmd[0], [...cmd.slice(1), ...args], { cwd, env: childEnv(), windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    } catch (error) {
      resolve({ code: -1, stdout: '', stderr: String(error && error.message || error) });
      return;
    }
    let stdout = '';
    let stderr = '';
    let done = false;
    const finish = (r) => { if (!done) { done = true; clearTimeout(timer); resolve(r); } };
    const timer = setTimeout(() => { try { proc.kill(); } catch { /* gone */ } finish({ code: -1, stdout, stderr, timedOut: true }); }, timeoutMs);
    if (signal) signal.addEventListener('abort', () => { try { proc.kill(); } catch { /* gone */ } finish({ code: -1, stdout, stderr, cancelled: true }); }, { once: true });
    proc.stdout.on('data', (b) => { stdout = (stdout + b).slice(-4_000_000); });
    proc.stderr.on('data', (b) => { stderr = (stderr + b).slice(-8000); });
    proc.on('error', (e) => finish({ code: -1, stdout, stderr: String(e && e.message || e) }));
    proc.on('close', (code) => finish({ code, stdout, stderr }));
    proc.stdin.on('error', () => {});
    proc.stdin.end(input);
  });
}

// --- a small queue per app ---------------------------------------------------------------------------------------
const queues = { claude: { running: 0, waiting: [] }, codex: { running: 0, waiting: [] } };
function queued(app, job) {
  const q = queues[app];
  return new Promise((resolve, reject) => {
    const start = () => {
      q.running += 1;
      Promise.resolve().then(job).then(resolve, reject).finally(() => {
        q.running -= 1;
        const next = q.waiting.shift();
        if (next) next();
      });
    };
    if (q.running < MAX_PARALLEL) start(); else q.waiting.push(start);
  });
}

// --- status ------------------------------------------------------------------------------------------------------
let codexAuthCache = { at: 0, value: null };
async function codexSignedIn() {
  if (Date.now() - codexAuthCache.at < 60_000 && codexAuthCache.value !== null) return codexAuthCache.value;
  const cmd = commandFor('codex');
  if (!cmd) return false;
  const r = await run(cmd, ['login', 'status'], { timeoutMs: 15_000 });
  const value = /chatgpt/i.test(`${r.stdout}\n${r.stderr}`);
  codexAuthCache = { at: Date.now(), value };
  return value;
}

/** What is installed: { claude: boolean, codex: boolean, codexSignedIn: boolean }. */
async function planStatus() {
  const claude = commandFor('claude') !== null;
  const codex = commandFor('codex') !== null;
  return { claude, codex, codexSignedIn: codex ? await codexSignedIn() : false };
}

// --- one completion ----------------------------------------------------------------------------------------------
class PlanError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const NOT_INSTALLED = {
  claude: 'Claude Code is not installed on this computer. Install it from claude.com/product/claude-code, sign in with your Claude plan, then press Check again.',
  codex: 'The Codex app is not installed on this computer. Install it from developers.openai.com/codex/cli, run "codex login" and sign in with ChatGPT, then press Check again.',
};

/** The conversation as one prompt, for apps that take a single message. */
function flatten(messages) {
  const parts = [];
  for (const m of messages) {
    if (m.role === 'system') continue;
    parts.push(`${m.role === 'assistant' ? 'ASSISTANT' : 'USER'}:\n${m.content}`);
  }
  return parts.join('\n\n');
}

function systemOf(messages) {
  return messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
}

const JSON_ONLY = 'Answer with one JSON object only: no code fences, no words before or after it.';

function stripFences(text) {
  const m = /^\s*```(?:json)?\s*\n([\s\S]*?)\n```\s*$/.exec(text);
  return m ? m[1] : text;
}

function tooManyRequests(said) {
  return /usage limit|rate limit|limit reached|too many requests|quota/i.test(said);
}

function notSignedIn(said) {
  return /not logged in|log ?in|sign ?in|authenticat|unauthori[sz]ed|invalid api key|credentials/i.test(said);
}

async function claudeComplete({ model, messages, json, signal }) {
  const cmd = commandFor('claude');
  if (!cmd) throw new PlanError(404, NOT_INSTALLED.claude);
  let system = systemOf(messages);
  if (json) system = `${system}\n\n${JSON_ONLY}`.trim();
  const prompt = flatten(messages);
  // No tools, no MCP servers, nothing saved: a plain answer, as fast as the app can give one. (Not --bare: that mode
  // reads only an API key, never the plan the customer signed in with.)
  const lean = ['--tools', '', '--strict-mcp-config', '--no-session-persistence'];
  const base = ['-p', '--output-format', 'json', '--model', model];
  let r = await run(cmd, [...base, ...lean, ...(system ? ['--system-prompt', system] : [])], { input: prompt, signal });
  // An older Claude Code that lacks one of those options: the plainest call, the instructions in the message itself.
  if (r.code !== 0 && /unknown option|unrecognized|unexpected argument/i.test(r.stderr)) {
    r = await run(cmd, base, { input: system ? `${system}\n\n${prompt}` : prompt, signal });
  }
  if (r.cancelled) throw new PlanError(499, 'The request was cancelled.');
  if (r.timedOut) throw new PlanError(504, 'Claude did not answer in time.');
  let parsed = null;
  try { parsed = JSON.parse(r.stdout.trim().split('\n').filter(Boolean).pop() || ''); } catch { /* not JSON */ }
  const said = `${parsed && parsed.result || ''}\n${r.stderr}`;
  if (!parsed || parsed.is_error || r.code !== 0) {
    if (tooManyRequests(said)) throw new PlanError(429, 'Your Claude plan has reached its usage limit for now. It resets on its own; translation on this computer keeps working.');
    if (notSignedIn(said)) throw new PlanError(401, 'Claude Code is not signed in. Open a terminal, run "claude" and sign in with your Claude plan, then press Check again.');
    throw new PlanError(502, `Claude Code could not answer: ${said.trim().slice(0, 300) || 'no reason given'}`);
  }
  return String(parsed.result || '');
}

async function codexComplete({ messages, json, signal }) {
  const cmd = commandFor('codex');
  if (!cmd) throw new PlanError(404, NOT_INSTALLED.codex);
  if (!(await codexSignedIn())) throw new PlanError(401, 'Codex is not signed in with ChatGPT. Open a terminal, run "codex login" and choose Sign in with ChatGPT, then press Check again.');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tnet-alo-'));
  try {
    const out = path.join(tmp, 'answer.txt');
    let system = systemOf(messages);
    if (json) system = `${system}\n\n${JSON_ONLY}`.trim();
    const prompt = `${system ? `INSTRUCTIONS:\n${system}\n\n` : ''}You have no tools, files or terminal here. Reply with the answer text only.\n\n${flatten(messages)}`;
    const r = await run(cmd, ['exec', '--ephemeral', '--skip-git-repo-check', '--ignore-user-config', '--sandbox', 'read-only', '-c', 'features.shell_tool=false', '-o', out, '-'], { input: prompt, cwd: tmp, signal });
    if (r.cancelled) throw new PlanError(499, 'The request was cancelled.');
    if (r.timedOut) throw new PlanError(504, 'ChatGPT did not answer in time.');
    const said = `${r.stderr}\n${r.stdout}`;
    if (r.code !== 0) {
      if (tooManyRequests(said)) throw new PlanError(429, 'Your ChatGPT plan has reached its usage limit for now. Translation on this computer keeps working.');
      if (notSignedIn(said)) throw new PlanError(401, 'Codex is not signed in with ChatGPT. Run "codex login" in a terminal, then press Check again.');
      throw new PlanError(502, `Codex could not answer: ${said.trim().slice(0, 300) || 'no reason given'}`);
    }
    return fs.existsSync(out) ? fs.readFileSync(out, 'utf8').trim() : r.stdout.trim();
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/** One chat completion on the customer's plan. `model` is one of MODELS' ids; 'auto' picks what is installed. */
async function complete({ model = DEFAULT_MODEL, messages, json = false, signal }) {
  if (!Array.isArray(messages) || messages.length === 0) throw new PlanError(400, 'Nothing to answer.');
  let id = model;
  if (id === 'auto' || !MODELS[id]) {
    id = commandFor('claude') ? DEFAULT_MODEL : commandFor('codex') ? 'chatgpt' : DEFAULT_MODEL;
  }
  const spec = MODELS[id];
  const text = await queued(spec.app, () => (spec.app === 'claude' ? claudeComplete({ model: spec.model, messages, json, signal }) : codexComplete({ messages, json, signal })));
  return { model: id, text: json ? stripFences(text) : text };
}

// --- the OpenAI-shaped endpoint ----------------------------------------------------------------------------------
function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

/** Is this the probe the app sends to check a model (one "Hi", a few tokens)? It is answered without spending the plan. */
function isProbe(body) {
  return Array.isArray(body.messages) && body.messages.length === 1 && body.messages[0].content === 'Hi' && Number(body.max_tokens || body.max_completion_tokens || 0) <= 64;
}

async function answer(url, init = {}) {
  const u = new URL(url);
  const route = u.pathname.replace(/^\/v1/, '');
  if (route === '/models' && (init.method || 'GET') === 'GET') {
    return jsonResponse(200, { object: 'list', data: Object.entries(MODELS).map(([id, m]) => ({ id, object: 'model', owned_by: m.app, name: m.label })) });
  }
  if (route === '/chat/completions' && init.method === 'POST') {
    let body;
    try { body = JSON.parse(init.body || '{}'); } catch { return jsonResponse(400, { error: { message: 'The request was not JSON.' } }); }
    const spec = MODELS[body.model];
    if (!spec) return jsonResponse(404, { error: { message: `There is no model named ${String(body.model).slice(0, 40)}. Choose Claude Haiku, Claude Sonnet or ChatGPT.`, code: 'model_not_found' } });
    try {
      let text;
      if (isProbe(body)) {
        if (!commandFor(spec.app)) throw new PlanError(404, NOT_INSTALLED[spec.app]);
        if (spec.app === 'codex' && !(await codexSignedIn())) throw new PlanError(401, 'Codex is not signed in with ChatGPT. Run "codex login" in a terminal, then press Check again.');
        text = 'Hi';
      } else {
        const json = body.response_format && body.response_format.type === 'json_object';
        text = (await complete({ model: body.model, messages: body.messages, json, signal: init.signal })).text;
      }
      return jsonResponse(200, { id: `alo-${Date.now()}`, object: 'chat.completion', model: body.model, choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: text } }] });
    } catch (error) {
      const status = error instanceof PlanError ? error.status : 500;
      return jsonResponse(status, { error: { message: String(error && error.message || error), ...(status === 404 ? { code: 'model_not_found' } : {}) } });
    }
  }
  return jsonResponse(404, { error: { message: 'Not found.' } });
}

/** A fetch that answers the plan's address here and sends everything else to `realFetch`. */
function planAwareFetch(realFetch = globalThis.fetch) {
  return (url, init) => {
    let host = '';
    try { host = new URL(url).hostname; } catch { /* not a URL: the real fetch says so */ }
    return host === PLAN_HOST ? answer(url, init) : realFetch(url, init);
  };
}

/** `tnet:plan-status` and `tnet:alo` for ALO's panel. Only the main page may ask. */
function setupPlanHandlers({ ipcMain, isTrustedSender }) {
  ipcMain.handle('tnet:plan-status', async (event) => {
    if (!isTrustedSender(event.sender)) return null;
    return planStatus();
  });
  ipcMain.handle('tnet:alo', async (event, payload) => {
    if (!isTrustedSender(event.sender)) return { ok: false, message: 'This window may not ask ALO.' };
    const messages = payload && Array.isArray(payload.messages) ? payload.messages
      .filter((m) => m && ['system', 'user', 'assistant'].includes(m.role) && typeof m.content === 'string')
      .map((m) => ({ role: m.role, content: m.content.slice(0, 40_000) })) : [];
    const model = payload && typeof payload.model === 'string' ? payload.model : 'auto';
    try {
      const r = await complete({ model, messages });
      return { ok: true, text: r.text, model: r.model };
    } catch (error) {
      return { ok: false, status: error instanceof PlanError ? error.status : 500, message: String(error && error.message || error) };
    }
  });
}

module.exports = { PLAN_HOST, PLAN_BASE_URL, MODELS, DEFAULT_MODEL, planAwareFetch, setupPlanHandlers, planStatus, complete, commandFor };
