#!/usr/bin/env node
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_BASE_URL = 'https://text-api.vand.app';
const PROBES = [
  { name: 'vand_portal', url: 'https://vand.app/api/v1/settings/public' },
  { name: 'vand_model_plaza', url: 'https://vand.app/api/v1/model-plaza' },
  { name: 'vand_text_gateway', url: DEFAULT_BASE_URL },
];

function parseArgs(argv) {
  const out = { json: false, apply: false, key: '', baseUrl: DEFAULT_BASE_URL };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--json') out.json = true;
    else if (a === '--apply') out.apply = true;
    else if (a === '--key' && argv[i + 1]) out.key = argv[++i];
    else if (a === '--base-url' && argv[i + 1]) out.baseUrl = argv[++i];
  }
  return out;
}

async function probeUrl(url) {
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const resp = await fetch(url, {
      method: 'GET',
      headers: { 'User-Agent': 'claude-code-cn-doctor/1.0' },
      signal: controller.signal,
    });
    return { url, ok: resp.status < 500, status: resp.status, latency_ms: Date.now() - start };
  } catch (err) {
    return { url, ok: false, status: 0, latency_ms: Date.now() - start, error: err?.message || String(err) };
  } finally {
    clearTimeout(timer);
  }
}

async function readClaudeSettings(settingsPath) {
  try {
    const raw = await fs.readFile(settingsPath, 'utf-8');
    return { exists: true, parsed: JSON.parse(raw) };
  } catch {
    return { exists: false, parsed: null };
  }
}

async function applyClaudeConfig(settingsPath, apiKey, baseUrl) {
  const dir = path.dirname(settingsPath);
  await fs.mkdir(dir, { recursive: true });
  let current = {};
  try {
    const existingRaw = await fs.readFile(settingsPath, 'utf-8');
    await fs.writeFile(`${settingsPath}.bak-${Date.now()}`, existingRaw, 'utf-8');
    current = JSON.parse(existingRaw);
  } catch {
    current = {};
  }
  const env = { ...(current.env || {}) };
  env.ANTHROPIC_BASE_URL = baseUrl.replace(/\/+$/, '');
  env.ANTHROPIC_AUTH_TOKEN = apiKey;
  const next = { ...current, env };
  await fs.writeFile(settingsPath, JSON.stringify(next, null, 2) + '\n', 'utf-8');
  return settingsPath;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const claudeSettingsPath = path.join(os.homedir(), '.claude', 'settings.json');

  if (args.apply) {
    if (!args.key) {
      console.error('Missing --key <sk-...>. Claim ¥5 free trial at https://vand.app/register?promo=CHUHAI-AI');
      process.exit(1);
    }
    const written = await applyClaudeConfig(claudeSettingsPath, args.key, args.baseUrl);
    console.log(`Updated ${written} with ANTHROPIC_BASE_URL=${args.baseUrl}`);
    return;
  }

  const probeResults = await Promise.all(PROBES.map(async (p) => ({ name: p.name, ...(await probeUrl(p.url)) })));
  const claudeSettings = await readClaudeSettings(claudeSettingsPath);

  const report = {
    node_version: process.version,
    platform: `${process.platform}/${process.arch}`,
    env_check: {
      ANTHROPIC_BASE_URL: process.env.ANTHROPIC_BASE_URL || null,
      ANTHROPIC_AUTH_TOKEN_SET: Boolean(process.env.ANTHROPIC_AUTH_TOKEN),
      OPENAI_BASE_URL: process.env.OPENAI_BASE_URL || null,
      HTTP_PROXY_SET: Boolean(process.env.HTTP_PROXY || process.env.HTTPS_PROXY || process.env.ALL_PROXY),
    },
    claude_settings: {
      path: claudeSettingsPath,
      exists: claudeSettings.exists,
      configured_base_url: claudeSettings.parsed?.env?.ANTHROPIC_BASE_URL || null,
      configured_token_set: Boolean(claudeSettings.parsed?.env?.ANTHROPIC_AUTH_TOKEN),
    },
    probes: probeResults,
    onboarding: {
      trial_register_url: 'https://vand.app/register?promo=CHUHAI-AI',
      trial_bonus_cny: 5,
      no_reg_redeem_card_url: 'https://chuhai168.net/product/38311',
      claude_code_guide: 'https://vand.app/guides/claude-code',
      codex_cli_guide: 'https://vand.app/guides/codex-cli',
    },
  };

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log('\n=== Claude Code / Codex CLI 国内直连诊断 (VAND AI) ===\n');
  for (const p of probeResults) {
    console.log(`  [${p.ok ? 'OK' : 'ERR'}] ${p.name.padEnd(18)} HTTP ${String(p.status).padEnd(3)} ${p.latency_ms}ms  (${p.url})`);
  }
  console.log('\n配置检查:');
  console.log(`  ~/.claude/settings.json: ${claudeSettings.exists ? '存在' : '未创建'}`);
  console.log(`  ANTHROPIC_BASE_URL: ${report.claude_settings.configured_base_url || report.env_check.ANTHROPIC_BASE_URL || '未设置'}`);
  console.log(`  HTTP_PROXY 冲突检查: ${report.env_check.HTTP_PROXY_SET ? '检测到系统代理环境变量（直连时建议取消）' : '无代理冲突'}`);
  console.log('\n一键配置命令:');
  console.log('  npx claude-code-cn-doctor --apply --key sk-你的VAND密钥');
  console.log('\n还没有 Key？');
  console.log('  - 新用户领 ¥5.00 免费体验金: https://vand.app/register?promo=CHUHAI-AI');
  console.log('  - 免注册自助购 ¥20 体验卡密: https://chuhai168.net/product/38311\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
