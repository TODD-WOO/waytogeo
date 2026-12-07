---
title: "主流 AI 爬虫名单：你的 robots.txt 该放行谁"
description: "GPTBot、ClaudeBot、PerplexityBot……梳理主流 AI 引擎爬虫的用途差异与放行策略，并说明 WayToGeo 为什么选择全量开放。本文持续更新。"
pubDate: 2026-12-07
updatedDate: 2026-12-07
category: policy
tags: [robots.txt, 爬虫, 政策, AI搜索]
---

> 本文为政策跟踪型文章，各平台 User-Agent 与策略会变化，我们将持续更新并标注更新日期。

## 先分清三种「AI 爬虫」

讨论 robots.txt 策略前，必须先分清三种角色——它们的商业含义完全不同：

1. **训练爬虫**：抓取内容用于训练下一代模型（如 GPTBot、Google-Extended）。
2. **搜索/检索爬虫**：为实时搜索与 RAG 检索抓取索引（如 OAI-SearchBot、PerplexityBot）。
3. **用户代理爬虫**：当用户在对话中粘贴一个链接让 AI「去看这个页面」时使用的 UA（如 ChatGPT-User）。

对内容站的可见性而言，**第二类最重要**——不放行它们，等于主动退出 AI 搜索的候选池；第三类影响单次对话中的引用；第一类影响长期「模型内知识」。

## 主流 User-Agent 一览

| User-Agent | 运营方 | 用途 | 典型文档 |
|---|---|---|---|
| GPTBot | OpenAI | 模型训练抓取 | platform.openai.com |
| OAI-SearchBot | OpenAI | ChatGPT 搜索索引 | platform.openai.com |
| ChatGPT-User | OpenAI | 用户请求的即时抓取 | platform.openai.com |
| ClaudeBot | Anthropic | 模型训练抓取 | anthropic.com |
| Claude-User / Claude-SearchBot | Anthropic | 用户代取 / 搜索索引 | anthropic.com |
| PerplexityBot | Perplexity | 搜索与 RAG 检索 | docs.perplexity.ai |
| Perplexity-User | Perplexity | 用户代取 | docs.perplexity.ai |
| Google-Extended | Google | 控制 Gemini/App 训练使用 | developers.google.com |
| Googlebot | Google | 传统搜索索引（含 AI Overviews 的基础） | developers.google.com |
| Applebot / Applebot-Extended | Apple | Siri/Apple Intelligence 检索 / 训练 | support.apple.com |
| Bytespider | 字节跳动 | 豆包/TikTok 相关抓取 | 各平台公告 |
| meta-externalagent | Meta | AI 模型训练抓取 | developers.facebook.com |
| Amazonbot | Amazon | Alexa/AI 相关抓取 | Amazon 文档 |

> 上表为常见用途归类，个别平台的用途边界（训练 vs 检索）时有调整，以各家官方文档为准。

## 放行策略建议

**出海品牌官网**：至少放行检索类与用户代理类（OAI-SearchBot、PerplexityBot、ChatGPT-User 等）。这是「被 AI 引用」的前提。训练类是否放行，建议结合内容资产策略与法务评估决定——但要知道：封了 GPTBot，你的品牌知识在下一代模型中的密度会随时间下降。

**研究与内容站**（如本站）：建议全量开放。可见性与引用就是你的商业模式，任何封禁都与目标相悖。

**同时检查**：Cloudflare、CDN 的 WAF 规则和「AI 爬虫拦截」一键开关——很多站点是托管层在默认拦截 AI 爬虫，而站长并不知情。这也是我们做「智能体友好性评测」（工具库板块）时首先检查的一项。

## WayToGeo 的立场

本站对上述所有爬虫全量开放，并提供每篇文章的 Markdown 原文与全站文本（`/llms-full.txt`）。我们相信：**对 AI 引擎开放引用，是内容站新时代的默认生存策略**；而「可被引用」本身就是一门正在成形的手艺——这正是 GEO 的全部内容。

欢迎用本文核对你自己网站的 robots.txt。发现新的爬虫 UA 或政策变化？欢迎来信补充。
