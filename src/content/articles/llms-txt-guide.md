---
title: "llms.txt：给你的网站配一份 AI 可读说明书"
description: "llms.txt 是 2024 年提出的站点规范，用一份 Markdown 文件告诉大模型你的网站有什么、在哪里。本文介绍格式、争议与本站的实现。"
pubDate: 2026-12-07
category: practice
tags: [llms.txt, GEO, 实操, 规范]
---

## 为什么需要 llms.txt

AI 引擎抓取网页时面对的是为人类设计的页面：导航、广告、弹窗、层层嵌套的 JS 渲染。对大模型来说，一个站点的「知识」散落在几百个页面里，很难低成本地建立全貌。

`llms.txt` 的思路很简单：在网站根目录放一份 Markdown 文件，用标题 + 链接列表说明「本站有什么、值得看哪里」。它类似 robots.txt（面向爬虫规则）与 sitemap.xml（面向 URL 清单），但内容是**面向语言模型的导览与摘要**。

## 文件格式

规范由 [Answer.AI 的 Jeremy Howard](https://llmstxt.org/) 等人于 2024 年提出，格式极简：

```markdown
# 站点名称

> 一段站点简介（blockquote），说明定位与许可。

## 板块一

- [页面标题](URL): 一句话说明
- [页面标题](URL): 一句话说明

## 板块二

- ...
```

关键约束：H1 只有站点名，blockquote 是摘要，其余是分节的链接列表。模型可以在一次读取中决定下一步抓取什么。

进阶做法有两种：

1. **llms-full.txt**：把全站核心内容拼成一个大文本文件，让模型一次抓完，不必逐页访问。
2. **每页 Markdown 原文**：为每篇文章提供 `.md` 端点，AI 与转载者都能拿到干净文本。

## 本站的实现

本站自上线起就按这套规范实现，可以直接查看：

- [`/llms.txt`](/llms.txt) —— LLM 站点导览；
- [`/llms-full.txt`](/llms-full.txt) —— 全站文章与报告的 Markdown 全文，构建时自动生成；
- `/articles/<slug>.md` —— 每篇文章的 Markdown 原文；
- 全文 RSS（[`/rss.xml`](/rss.xml)）—— 对传统阅读器同样友好。

## 给现有网站加上 llms.txt 的最快路径

1. 静态站点：在 `public/`（或等价目录）放一份手写的 `llms.txt`，先覆盖最重要的 20 个页面。
2. CMS 站点：从 CMS API 拉取标题、摘要、URL，构建时生成一份。
3. 内容多的站点：再做 `llms-full.txt`，按板块分节，控制在模型可接受的长度内。
4. 同步更新 `robots.txt`：确认没有误封 GPTBot、ClaudeBot、PerplexityBot 等爬虫（见本站《主流 AI 爬虫名单》一文）。

## 一点争议

llms.txt 目前仍是社区提案（proposal），Google 已公开表示搜索爬虫不会使用它，各 AI 引擎的采纳程度也在持续变化。本站的判断是：它的成本极低（一份 Markdown），而收益是让愿意遵守的引擎零成本理解你——**对内容站是稳赚的默认配置**。协议的采纳动态，本站将在「行业政策」板块持续跟踪。
