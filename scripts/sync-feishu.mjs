#!/usr/bin/env node
// scripts/sync-feishu.mjs — 飞书文档 → 网站文章 同步流水线
//
// 用法：
//   npm run sync:feishu            # 拉取「发布」文件夹，转换写入 src/content/articles/（不提交）
//   npm run publish:feishu         # 同上 + git commit + push（上线）
//
// 配置：
//   scripts/feishu.config.json     # folder 字段填飞书文件夹 token 或完整链接
//   .env                           # FEISHU_APP_ID / FEISHU_APP_SECRET（自建应用凭据，勿提交）
//
// 写作约定（文档正文第一个块）：
//   @geo: category=policy slug=my-post tags=政策,爬虫 draft=false
//   全部可选；缺省 category=practice、slug=文档ID、tags=[]、draft=false
//
// 状态：scripts/feishu-sync.json 记录已发布文档（revision / pubDate / slug），随仓库提交。

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const ARTICLES_DIR = path.join(ROOT, 'src/content/articles');
const IMAGES_DIR = path.join(ROOT, 'public/images');
const STATE_FILE = path.join(ROOT, 'scripts/feishu-sync.json');
const CONFIG_FILE = path.join(ROOT, 'scripts/feishu.config.json');

const API = 'https://open.feishu.cn/open-apis';
let TOKEN = '';

// ---------- 环境与配置 ----------
function loadEnv() {
  const envFile = path.join(ROOT, '.env');
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
    }
  }
}

function readConfig() {
  if (!fs.existsSync(CONFIG_FILE)) return {};
  return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
}

function folderTokenFrom(value) {
  if (!value) return '';
  const m = String(value).match(/folder\/([A-Za-z0-9]+)/);
  return m ? m[1] : String(value).trim();
}

// ---------- 飞书 API ----------
async function api(pathname, opts = {}) {
  const res = await fetch(`${API}${pathname}`, {
    ...opts,
    headers: { Authorization: `Bearer ${TOKEN}`, ...(opts.headers || {}) },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} — GET ${pathname}`);
  const json = await res.json();
  if (json.code !== 0) throw new Error(`飞书 API ${json.code} — ${pathname}: ${json.msg}`);
  return json.data;
}

async function tenantToken(appId, appSecret) {
  const res = await fetch(`${API}/auth/v3/tenant_access_token/internal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_id: appId, app_secret: appSecret }),
  }).then((r) => r.json());
  if (res.code !== 0) throw new Error(`获取 tenant_access_token 失败（${res.code}）：${res.msg}。请检查 .env 中的 App ID / App Secret。`);
  TOKEN = res.tenant_access_token;
}

async function listFolderDocs(folderToken) {
  const docs = [];
  let pageToken = '';
  for (;;) {
    const data = await api(
      `/drive/v1/files?folder_token=${folderToken}&page_size=200${pageToken ? `&page_token=${pageToken}` : ''}`
    );
    for (const f of data.files ?? []) {
      if (f.type === 'docx') docs.push({ token: f.token, name: f.name });
      else if (f.type === 'doc') console.warn(`⚠ 跳过旧版文档（docx API 不支持）：《${f.name}》，请在飞书中升级为新版文档`);
    }
    if (!data.has_more) break;
    pageToken = data.page_token;
  }
  return docs;
}

async function getDocMeta(docId) {
  const data = await api(`/docx/v1/documents/${docId}`);
  return data.document; // { document_id, revision_id, title }
}

async function getBlocks(docId) {
  const items = [];
  let pageToken = '';
  for (;;) {
    const data = await api(
      `/docx/v1/documents/${docId}/blocks?page_size=500${pageToken ? `&page_token=${pageToken}` : ''}`
    );
    items.push(...(data.items ?? []));
    if (!data.has_more) break;
    pageToken = data.page_token;
  }
  return items;
}

async function downloadImage(fileToken, destNoExt) {
  const res = await fetch(`${API}/drive/v1/medias/${fileToken}/download`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });
  if (!res.ok) throw new Error(`图片下载失败 ${fileToken}: HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const ct = (res.headers.get('content-type') || '').split(';')[0];
  const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }[ct] || 'png';
  const dest = `${destNoExt}.${ext}`;
  fs.writeFileSync(dest, buf);
  return path.basename(dest);
}

// ---------- 块 → Markdown ----------
function inline(elements = []) {
  return elements
    .map((el) => {
      if (el.text_run) {
        let t = el.text_run.content ?? '';
        const s = el.text_run.text_element_style;
        if (s) {
          if (s.inline_code) t = `\`${t}\``;
          if (s.bold) t = `**${t}**`;
          if (s.italic) t = `*${t}*`;
          if (s.strikethrough) t = `~~${t}~~`;
          if (s.link?.url) {
            let url = s.link.url;
            try { url = decodeURIComponent(url); } catch { /* 保持原样 */ }
            t = `[${t}](${url})`;
          }
        }
        return t;
      }
      if (el.mention_doc?.url) {
        let url = el.mention_doc.url;
        try { url = decodeURIComponent(url); } catch { /* 保持原样 */ }
        return `[${el.mention_doc.title ?? '文档'}](${url})`;
      }
      if (el.mention_user) return '@成员';
      if (el.equation?.content) return `$${el.equation.content.trim()}$`;
      return '';
    })
    .join('');
}

const plain = (elements) => inline(elements).replace(/[*`~[\]]/g, '');

const SKIP_TYPES = { 18: '多维表格', 21: '画板', 30: '电子表格', 23: '附件', 26: '内嵌网页', 29: '思维笔记', 19: '标注卡' };

/**
 * 渲染块树为 Markdown
 * @param {string[]} blockIds 要渲染的块 ID 列表
 * @param {Map} map block_id → block
 * @param {object} ctx { depth, slug, images, listIndex, skip: [] }
 */
async function renderBlocks(blockIds, map, ctx) {
  const out = [];
  for (const id of blockIds ?? []) {
    const b = map.get(id);
    if (!b) continue;
    const t = b.block_type;

    if (SKIP_TYPES[t]) {
      ctx.skip.push(SKIP_TYPES[t]);
      continue;
    }

    if (t === 2 || t === 17) {
      // 文本 / 待办
      const src = t === 17 ? b.todo : b.text;
      const prefix = t === 17 ? (b.todo.style?.done ? '- [x] ' : '- [ ] ') : '';
      out.push(prefix + inline(src?.elements ?? []));
    } else if (t >= 3 && t <= 11) {
      // heading1-9
      out.push('#'.repeat(t - 2) + ' ' + inline(b[`heading${t - 2}`]?.elements ?? []));
    } else if (t === 12 || t === 13) {
      // 列表（支持嵌套）
      const isOrdered = t === 13;
      const marker = isOrdered ? `${ctx.listIndex}.` : '-';
      if (isOrdered) ctx.listIndex += 1;
      const line = `${'  '.repeat(ctx.depth)}${marker} ${inline((isOrdered ? b.ordered : b.bullet)?.elements ?? [])}`;
      const sub = await renderBlocks(b.children, map, { ...ctx, depth: ctx.depth + 1 });
      out.push([line, ...sub].filter(Boolean).join('\n'));
    } else if (t === 14) {
      // 代码块
      out.push('```\n' + inline(b.code?.elements ?? []) + '\n```');
    } else if (t === 15) {
      // 引用段落
      out.push('> ' + inline(b.quote?.elements ?? []));
    } else if (t === 34) {
      // 引用容器：子块每行加 >
      const sub = await renderBlocks(b.children, map, { ...ctx, depth: 0 });
      out.push(sub.filter(Boolean).map((l) => `> ${l}`).join('\n>\n'));
    } else if (t === 22) {
      out.push('---');
    } else if (t === 27) {
      // 图片：下载本地化
      const token = b.image?.token;
      if (token) {
        ctx.images.n += 1;
        const dir = path.join(IMAGES_DIR, ctx.slug);
        fs.mkdirSync(dir, { recursive: true });
        const name = await downloadImage(token, path.join(dir, String(ctx.images.n)));
        out.push(`![image](/images/${ctx.slug}/${name})`);
      }
    } else if (t === 31) {
      // 表格
      const cells = b.table?.cells ?? [];
      const cols = b.table?.property?.column_size ?? 0;
      if (cols > 0) {
        const rows = [];
        for (let i = 0; i < cells.length; i += cols) {
          const row = cells.slice(i, i + cols).map(async (cellId) => {
            const cell = map.get(cellId);
            const sub = await renderBlocks(cell?.children, map, { ...ctx, depth: 0 });
            return sub.filter(Boolean).join(' ').replace(/\|/g, '\\|').trim() || ' ';
          });
          rows.push((await Promise.all(row)).map((c) => c.replace(/\n/g, ' ')));
        }
        const lines = rows.map((r) => `| ${r.join(' | ')} |`);
        const sep = `| ${Array(cols).fill('---').join(' | ')} |`;
        lines.splice(1, 0, sep);
        out.push(lines.join('\n'));
      }
    } else {
      continue;
    }

    // 非列表块之后重置有序列表计数
    if (t !== 12 && t !== 13) ctx.listIndex = 1;
  }
  return out.filter((s) => s !== undefined);
}

// ---------- frontmatter 与主流程 ----------
function parseMetaLine(text) {
  const m = text.match(/^\s*@geo:\s*(.+)$/);
  if (!m) return null;
  const meta = {};
  for (const pair of m[1].trim().split(/\s+/)) {
    const i = pair.indexOf('=');
    if (i > 0) meta[pair.slice(0, i)] = pair.slice(i + 1);
  }
  return meta;
}

function slugify(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'post';
}

const yamlStr = (s) => JSON.stringify(String(s));

async function main() {
  loadEnv();
  const appId = process.env.FEISHU_APP_ID;
  const appSecret = process.env.FEISHU_APP_SECRET;
  if (!appId || !appSecret) {
    console.error('✗ 未配置飞书应用凭据。请复制 .env.example 为 .env 并填入 FEISHU_APP_ID / FEISHU_APP_SECRET。');
    process.exit(1);
  }
  const config = readConfig();
  const folderToken = folderTokenFrom(config.folder);
  if (!folderToken) {
    console.error('✗ 未配置发布文件夹。请在 scripts/feishu.config.json 的 folder 字段填入飞书文件夹链接或 token。');
    process.exit(1);
  }

  await tenantToken(appId, appSecret);

  const state = fs.existsSync(STATE_FILE) ? JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) : { docs: {} };
  const docs = await listFolderDocs(folderToken);
  if (docs.length === 0) {
    console.log('发布文件夹中没有新版文档（docx）。把要发布的文档放进该文件夹即可。');
    return;
  }
  console.log(`发现 ${docs.length} 篇文档，开始转换…\n`);

  const today = new Date().toLocaleDateString('sv-SE'); // 本地时区 YYYY-MM-DD
  const published = [];

  for (const doc of docs) {
    try {
      const meta = await getDocMeta(doc.token);
      const prev = state.docs[doc.token];
      if (prev && prev.revision === meta.revision_id) {
        console.log(`· 无变化，跳过：《${meta.title}》`);
        continue;
      }

      const blocks = await getBlocks(doc.token);
      const map = new Map(blocks.map((b) => [b.block_id, b]));
      const page = blocks.find((b) => b.block_type === 1);
      if (!page) throw new Error('未找到页面根块');

      // 解析正文首行 @geo: 约定
      const firstChild = map.get(page.children?.[0]);
      let metaLine = null;
      let bodyIds = page.children ?? [];
      if (firstChild?.block_type === 2) {
        const firstText = inline(firstChild.text?.elements ?? []);
        metaLine = parseMetaLine(firstText);
        if (metaLine) bodyIds = bodyIds.slice(1);
      }

      const slug0 = slugify(metaLine?.slug || prev?.slug || doc.token.toLowerCase());
      let slug = slug0;
      const otherSlugs = new Set(
        Object.entries(state.docs).filter(([k]) => k !== doc.token).map(([, v]) => v.slug)
      );
      if (otherSlugs.has(slug)) slug = `${slug}-${doc.token.slice(0, 6).toLowerCase()}`;

      // 图片目录重建
      fs.rmSync(path.join(IMAGES_DIR, slug), { recursive: true, force: true });

      const ctx = { depth: 0, slug, images: { n: 0 }, skip: [], listIndex: 1 };
      const mdBody = (await renderBlocks(bodyIds, map, ctx)).filter(Boolean).join('\n\n').replace(/\n{3,}/g, '\n\n');

      if (metaLine?.draft === 'true') {
        console.log(`· 草稿（draft=true），跳过写入：《${meta.title}》`);
        state.docs[doc.token] = { ...prev, slug, revision: meta.revision_id };
        continue;
      }

      // 描述：取第一段正文纯文本（去除 Markdown 标记）
      const firstPara = mdBody.split('\n').find((l) => l.trim() && !l.startsWith('#') && !l.startsWith('![')) ?? '';
      const desc0 = metaLine?.description || firstPara.replace(/[*`~[\]!]/g, '') || meta.title;
      const description = String(desc0).slice(0, 80);

      const front = [
        '---',
        `title: ${yamlStr(metaLine?.title || meta.title)}`,
        `description: ${yamlStr(description)}`,
        `pubDate: ${prev?.pubDate ?? today}`,
        ...(prev && prev.revision !== meta.revision_id ? [`updatedDate: ${today}`] : []),
        `category: ${metaLine?.category || prev?.category || 'practice'}`,
        `tags: [${(metaLine?.tags || '').split(',').filter(Boolean).map((t) => yamlStr(t.trim())).join(', ')}]`,
        `author: "WayToGeo 编辑部"`,
        '---',
        '',
      ].join('\n');

      fs.mkdirSync(ARTICLES_DIR, { recursive: true });
      fs.writeFileSync(path.join(ARTICLES_DIR, `${slug}.md`), front + mdBody.trim() + '\n');

      state.docs[doc.token] = {
        slug,
        category: metaLine?.category || prev?.category || 'practice',
        pubDate: prev?.pubDate ?? today,
        revision: meta.revision_id,
        title: meta.title,
      };
      published.push({ slug, title: meta.title });
      console.log(`✓ 已转换：《${meta.title}》 → /articles/${slug}/${ctx.skip.length ? `（跳过不支持的块：${[...new Set(ctx.skip)].join('、')}）` : ''}`);
    } catch (err) {
      console.error(`✗ 《${doc.name}》转换失败：${err.message}`);
    }
  }

  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2) + '\n');

  console.log(`\n完成：新增/更新 ${published.length} 篇。`);
  for (const p of published) console.log(`   预览 → http://127.0.0.1:4321/articles/${p.slug}/`);

  const doPush = process.argv.includes('--push');
  if (published.length === 0) return;
  if (!doPush) {
    console.log('\n确认无误后执行：npm run publish:feishu（转换 + 构建部署上线 + git 备份）');
    return;
  }

  // 1) 构建并直传部署到 Cloudflare Pages（本项目为 wrangler 直传模式）
  try {
    execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });
    execSync('npx -y wrangler@latest pages deploy dist --project-name=waytogeo --branch=main --commit-dirty=true', {
      cwd: ROOT,
      stdio: 'inherit',
    });
    console.log('\n✅ 已部署，https://waytogeo.org 约 1 分钟内全网生效。');
  } catch (err) {
    console.error('\n✗ 部署失败：' + err.message + '（Markdown 已写入，可手动执行 npm run build && npx wrangler pages deploy dist --project-name=waytogeo）');
  }

  // 2) git 提交推送（版本备份；直传模式下 push 不触发部署）
  if (!fs.existsSync(path.join(ROOT, '.git'))) {
    console.log('（尚未 git init，跳过版本备份。）');
    return;
  }
  try {
    const msg = `发布(飞书): ${published.map((p) => p.title).join('、')}`;
    execSync('git add -A', { cwd: ROOT, stdio: 'inherit' });
    execSync(`git commit -m ${JSON.stringify(msg)}`, { cwd: ROOT, stdio: 'inherit' });
    execSync('git push', { cwd: ROOT, stdio: 'inherit' });
    console.log('已推送 GitHub 备份。');
  } catch (err) {
    console.error('git 提交/推送失败：' + err.message + '（文件已写入并部署，可手动提交）');
  }
}

main().catch((err) => {
  console.error('✗ 同步失败：' + err.message);
  process.exit(1);
});
