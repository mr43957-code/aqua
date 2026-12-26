// lib/team/tools/index.ts — جسر آمن بين مهام الفريق والأدوات المثبّتة محليًا
// يعمل على السيرفر فقط (Node runtime). كل أداة اختيارية: إن لم تكن مثبّتة تُتجاهل بلا فشل.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';

const execFileAsync = promisify(execFile);

export interface ToolResult {
  ok: boolean;
  available: boolean;
  stdout: string;
  stderr: string;
  error?: string;
}

const root = process.cwd();
const userHome = process.env.USERPROFILE || process.env.HOME || '';

export const TOOL_PATHS = {
  agentReach:
    process.env.AGENT_REACH_BIN ||
    path.join(root, '.team-tools', 'venv-agent-reach', 'Scripts', 'agent-reach.exe'),
  impeccable:
    process.env.IMPECCABLE_BIN ||
    path.join(userHome, '.impeccable', 'bin', '0.1.56', 'impeccable.exe'),
  mempalace:
    process.env.MEMPALACE_BIN ||
    path.join(root, '.team-tools', 'venv-mempalace', 'Scripts', 'mempalace.exe'),
  palace: process.env.MEMPALACE_PALACE || path.join(root, '.team-tools', 'palace'),
  uipro: process.env.UIPRO_BIN || path.join(root, '.team-tools', 'uipro-cli', 'node_modules', '.bin', 'uipro.cmd'),
};

export async function runBinary(
  bin: string,
  args: string[],
  options: { cwd?: string; timeoutMs?: number } = {}
): Promise<ToolResult> {
  if (!fs.existsSync(bin)) {
    return { ok: false, available: false, stdout: '', stderr: '', error: `binary not found: ${bin}` };
  }
  try {
    const { stdout, stderr } = await execFileAsync(bin, args, {
      cwd: options.cwd || root,
      timeout: options.timeoutMs || 45_000,
      maxBuffer: 4 * 1024 * 1024,
      windowsHide: true,
    });
    return { ok: true, available: true, stdout: String(stdout || ''), stderr: String(stderr || '') };
  } catch (err) {
    const e = err as { stdout?: string; stderr?: string; message?: string };
    return {
      ok: false,
      available: true,
      stdout: String(e.stdout || ''),
      stderr: String(e.stderr || ''),
      error: e.message || 'tool execution failed',
    };
  }
}

export async function runAgentReach(args: string[]): Promise<ToolResult & { json?: unknown }> {
  const res = await runBinary(TOOL_PATHS.agentReach, args, { timeoutMs: 60_000 });
  let json: unknown;
  try {
    json = JSON.parse(res.stdout);
  } catch {
    json = undefined;
  }
  return { ...res, json };
}

export async function runImpeccableDetect(targets: string[]): Promise<ToolResult> {
  return runBinary(TOOL_PATHS.impeccable, ['detect', ...targets], { timeoutMs: 60_000 });
}

export async function runMempalace(args: string[]): Promise<ToolResult> {
  return runBinary(TOOL_PATHS.mempalace, ['--palace', TOOL_PATHS.palace, ...args], {
    timeoutMs: 90_000,
  });
}

export async function postAutomationWebhook(
  payload: Record<string, unknown>,
  url = process.env.N8N_WEBHOOK_URL
): Promise<{ sent: boolean; error?: string }> {
  if (!url) return { sent: false };
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.TEAM_CRON_SECRET ? { 'x-team-secret': process.env.TEAM_CRON_SECRET } : {}),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok ? { sent: true } : { sent: false, error: `HTTP ${res.status}` };
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : 'webhook failed' };
  }
}

export function toolAvailability() {
  return {
    agentReach: fs.existsSync(TOOL_PATHS.agentReach),
    impeccable: fs.existsSync(TOOL_PATHS.impeccable),
    mempalace: fs.existsSync(TOOL_PATHS.mempalace),
    palace: fs.existsSync(path.join(TOOL_PATHS.palace, 'chroma.sqlite3')),
    n8nWebhook: Boolean(process.env.N8N_WEBHOOK_URL),
    openclawGateway: Boolean(process.env.OPENCLAW_GATEWAY_URL),
  };
}
