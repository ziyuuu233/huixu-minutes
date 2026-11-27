#!/usr/bin/env node
/**
 * 通过 GitHub REST API 发布本仓库（沙箱内 github.com 的 git 协议被代理拦截，
 * 只有 api.github.com 可达，因此改用 Git Data API 一次性建库并提交）。
 *
 * 用法：
 *   GITHUB_TOKEN=xxx node publish-github.mjs [--repo huixu-minutes] [--private]
 */
import fs from 'node:fs';
import path from 'node:path';

const API = 'https://api.github.com';
const TOKEN = process.env.GITHUB_TOKEN;
if (!TOKEN) {
  console.error('缺少 GITHUB_TOKEN 环境变量');
  process.exit(1);
}

const argv = process.argv.slice(2);
const arg = (k, d) => {
  const i = argv.indexOf(k);
  return i > -1 ? argv[i + 1] : d;
};
const REPO = arg('--repo', 'huixu-minutes');
const PRIVATE = argv.includes('--private');

const ROOT = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const FILES = ['index.html', 'styles.css', 'app.js', 'README.md', 'config.example.js', '.gitignore'];

async function api(method, url, body) {
  const res = await fetch(url.startsWith('http') ? url : API + url, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      'User-Agent': 'huixu-publish'
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
  if (!res.ok) {
    const err = new Error(`${method} ${url} -> ${res.status} ${data?.message || text.slice(0, 200)}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

const say = (s) => console.log(s);

(async () => {
  // 1. 确认身份
  const me = await api('GET', '/user');
  say(`账号：${me.login} (${me.name || '未设置昵称'})`);

  // 2. 建仓库（已存在则复用）
  let repo;
  try {
    repo = await api('POST', '/user/repos', {
      name: REPO,
      description: '把会议讨论转成规范纪要、可跟踪待办与甘特排期 · 社团/项目组会议纪要与任务跟踪助手',
      private: PRIVATE,
      has_issues: true,
      has_wiki: false,
      auto_init: false
    });
    say(`仓库已创建：${repo.html_url}`);
  } catch (e) {
    if (e.status === 422 && /already exists/i.test(e.data?.errors?.[0]?.message || e.data?.message || '')) {
      repo = await api('GET', `/repos/${me.login}/${REPO}`);
      say(`仓库已存在，复用：${repo.html_url}`);
    } else {
      throw e;
    }
  }

  const owner = repo.owner.login;
  const repoName = repo.name;

  // 3. 逐文件建 blob
  const tree = [];
  for (const rel of FILES) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) { say(`跳过（不存在）：${rel}`); continue; }
    const content = fs.readFileSync(abs).toString('base64');
    const blob = await api('POST', `/repos/${owner}/${repoName}/git/blobs`, { content, encoding: 'base64' });
    tree.push({ path: rel, mode: '100644', type: 'blob', sha: blob.sha });
    say(`  + ${rel}  (${(fs.statSync(abs).size / 1024).toFixed(1)} KB)`);
  }

  // 4. 建 tree / commit / ref
  const newTree = await api('POST', `/repos/${owner}/${repoName}/git/trees`, { tree });
  const message = [
    'feat: 会序 · 会议纪要与任务跟踪助手',
    '',
    '- 三路录入：文字粘贴、实时语音转写、白板照片 OCR',
    '- 中文规则解析引擎：议题切分、结论抽取、待办双门槛判定、相对日期换算',
    '- 云端模型增强：OpenAI 兼容接口，失败自动回退本地规则，含 JSON 修复器',
    '- 五个视图：录入、纪要（可导出 Word/Markdown/PDF）、看板、甘特图、逾期提醒',
    '- 数据本地化：localStorage + JSON 备份恢复，密钥走 config.local.js 不入库'
  ].join('\n');

  const commit = await api('POST', `/repos/${owner}/${repoName}/git/commits`, {
    message,
    tree: newTree.sha,
    parents: []
  });

  await api('POST', `/repos/${owner}/${repoName}/git/refs`, {
    ref: 'refs/heads/main',
    sha: commit.sha
  });

  // 5. 设为默认分支
  try {
    await api('PATCH', `/repos/${owner}/${repoName}`, { default_branch: 'main' });
  } catch { /* 无妨 */ }

  // 6. 校验：远端文件清单里不能出现密钥文件
  const list = await api('GET', `/repos/${owner}/${repoName}/contents/`);
  const names = list.map((f) => f.name);
  say('');
  say(`远端文件：${names.join(', ')}`);
  say(`密钥文件泄露检查：${names.includes('config.local.js') ? '!! 发现 config.local.js' : '干净'}`);

  say('');
  say(`完成 → ${repo.html_url}`);
  say(`提交：${commit.sha.slice(0, 7)}`);
})().catch((e) => {
  console.error('失败：' + e.message);
  process.exit(1);
});
