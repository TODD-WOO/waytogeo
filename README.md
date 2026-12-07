# WayToGeo（waytogeo.org）

公正、专业、及时的 GEO（生成式引擎优化）/ AEO 研究与出海洞察站点。

技术路线：**Astro 5 + Tailwind 4 + 全静态输出**，内容以 Markdown 存放于 Git，托管于 Cloudflare Pages（全球 CDN，零服务器、零月费）。整站按 GEO 最佳实践构建：对 AI 爬虫全量开放、llms.txt / llms-full.txt、全文 RSS、每篇文章 Markdown 原文端点、Schema.org 结构化数据。

## 本地开发

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # 输出到 dist/
npm run preview    # 本地预览构建产物
```

## 部署

**当前模式：Wrangler 直传（已上线）**——项目 `waytogeo` 已通过 wrangler 创建并部署，线上地址 https://waytogeo.org （自定义域）与 https://waytogeo.pages.dev 。

日常发布 = `npm run publish:feishu`（飞书转换 + 构建 + wrangler 部署 + git 备份推送）。
不经过飞书的手动发布：

```bash
npm run build
npx -y wrangler@latest pages deploy dist --project-name=waytogeo --branch=main
```

注意：直传模式下 `git push` 仅作版本备份，**不会触发部署**。如需「push 即上线」，可在 dashboard 将 Pages 项目切换为 Git 集成，或在 GitHub Actions 用 wrangler-action 自动部署（仓库 Secrets 配置 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID`）。

## 内容写作指南

| 目录 | 板块 | Frontmatter 关键字段 |
|---|---|---|
| `src/content/articles/` | 文章（学术/政策/生态/实战） | `title, description, pubDate, category(basics/policy/observation/practice), tags, video(bilibili/youtube 可选)` |
| `src/content/insights/` | 出海监测洞察 | `title, description, pubDate, industry, period, keyMetrics[], dataset 可选` |
| `src/content/tools/` | GEO 工具库 | `name, url, description, category, origin(global/china), pricing, status, verdict 可选` |

新增一篇文章 = 在 `articles/` 下新建 `my-post.md`，写好 frontmatter 即可；URL 为 `/articles/my-post/`，Markdown 原文自动出现在 `/articles/my-post.md`，无需其他配置。

## 发布一篇文章：分步操作（日常流程）

> 前提（已完成）：GitHub 仓库 TODD-WOO/waytogeo + Cloudflare Pages 项目 `waytogeo`（wrangler 直传模式）+ 自定义域 waytogeo.org。之后每次发文只走 5 步。

1. **定内容**：确定三件事——标题；分类（`basics` 学术基础 / `policy` 行业政策 / `observation` 生态观察 / `practice` 实战方法）；slug（英文小写 + 短横线，如 `geo-for-b2b-exporters`，**发布后不要改**，文件名即永久 URL）。
2. **建文件**：在 `src/content/articles/` 下新建 `<slug>.md`，按模板填：

   ```markdown
   ---
   title: "文章标题"
   description: "一两句摘要（显示在卡片、RSS、llms.txt）"
   pubDate: 2026-12-07
   category: basics        # basics | policy | observation | practice
   tags: [GEO, 出海]
   # 可选视频双端嵌入：
   # video:
   #   bilibili: "BVxxxxxxxx"
   #   youtube: "xxxxxxxxxxx"
   # 有实质修改时追加一行：updatedDate: 2026-12-08
   ---

   正文用 Markdown 书写，页面/引用块/原文端点全自动生成。
   ```

3. **本地预览**：浏览器打开 `http://127.0.0.1:4321/articles/<slug>/`，检查排版、标题层级、引用块。
4. **发布**：

   ```bash
   npm run publish:feishu
   ```

   自动完成：构建 + wrangler 部署到 Cloudflare Pages + git 备份推送。约 1 分钟全网生效。不用飞书时手动执行 `npm run build && npx -y wrangler@latest pages deploy dist --project-name=waytogeo --branch=main`。
5. **确认**：访问 `https://waytogeo.org/articles/<slug>/`。全文 RSS、llms.txt、llms-full.txt、sitemap、Markdown 原文端点已全部自动更新——没有任何手动同步步骤。

**变更类操作**：修改 = 编辑同一文件（实质修改加 `updatedDate`）；草稿 = frontmatter 加 `draft: true`（页面/RSS/llms 全部隐藏），发布时删掉该行；删除 = 删文件（外链会 404，过时内容建议改文首说明而非删除）。

**AI 代办**：把第 1 步的内容决策（标题/分类/要点）告诉 ZCode，第 2–4 步可全部代办，你只做内容判断。

## 飞书写作流水线（一条命令发布，已配置完成 ✅）

在飞书里写文章，本地跑一条命令即抓取、转换、发布：

```bash
npm run sync:feishu      # 只转换，本地预览确认（draft=true 的文档会跳过）
npm run publish:feishu   # 转换 + 构建 + wrangler 部署上线 + git 备份推送
```

### 当前配置（已完成，无需重做）

- **凭据**：`.env` 中已填入自建应用「WaytoGEO发布助手」的 App ID / App Secret（版本 1.0.1，含 `docx:document:readonly`、`drive:drive:readonly`、`drive:drive` 权限，已管理员审核发布）；
- **发布文件夹**：应用在其自有云空间创建了「GEO发布」文件夹，并以**可编辑**身份共享给 todd wu——在飞书左侧「共享文件夹」中打开即可写文档。应用作为文件夹所有者天然可读，无需逐篇「添加文档应用」；
- 文件夹 token 已写入 `scripts/feishu.config.json`。

### 写作约定

- 文档标题 = 文章标题；放进「GEO发布」文件夹即视为待发布；
- 正文第一个块可写元信息（全部可选，不写用默认值）：

  ```text
  @geo: category=policy slug=ai-crawlers-2026 tags=政策,爬虫 draft=false
  ```

  - `category`：basics / policy / observation / practice（默认 practice）
  - `slug`：默认用文档 ID（URL 稳定）；建议指定英文短横线
  - `draft=true` 表示仅同步不发布（本地可预览、页面与 RSS 隐藏）
- 图片自动下载到 `public/images/<slug>/`（飞书图床有鉴权，必须本地化）；
- 不支持的飞书块（画板、多维表格、电子表格、附件等）会跳过并在控制台提示，标题/正文/表格/代码/图片/列表均正常转换；
- 已发布文档的 `pubDate` 与 slug 记录在 `scripts/feishu-sync.json`（随仓库提交）；文档有修改再次同步会自动追加 `updatedDate`；
- 应用权限变更需企业管理员审核（当前管理员即开发者本人，后台「应用审核」一键通过）。

## 部署后待办

- [ ] `src/lib/site.ts` 中填入 GitHub 仓库地址（`repo` 字段），启用「查看源文」链接
- [ ] 设置 `PUBLIC_ANALYTICS_SRC` / `PUBLIC_ANALYTICS_ID`（Umami 等）启用隐私友好统计，观察 chatgpt.com / perplexity.ai 的引荐流量
- [ ] 在 Cloudflare 开启 Bot 分析，核对 AI 爬虫抓取情况（本站第三板块的数据源之一）
- [ ] 上线后把 sitemap 提交到 Google Search Console
- [ ] 后续路线：Pagefind 全文搜索 → 中英双语 i18n → 邮件订阅（Buttondown）→ 播客 RSS
