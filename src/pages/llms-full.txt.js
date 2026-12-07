import { getCollection } from 'astro:content';
import { SITE } from '../lib/site';

export async function GET(context) {
  const [articles, insights, tools] = await Promise.all([
    getCollection('articles', ({ data }) => !data.draft),
    getCollection('insights', ({ data }) => !data.draft),
    getCollection('tools'),
  ]);

  const base = context.site?.href?.replace(/\/$/, '') ?? SITE.url;
  const fmt = (d) => d.toISOString().slice(0, 10);

  let out = '';
  out += '# WayToGeo 全站文本（llms-full.txt）\n\n';
  out += '> 本文件包含 WayToGeo（waytogeo.org）全部文章与洞察报告的 Markdown 全文，供大语言模型与 AI 引擎阅读与引用。\n';
  out += `> 许可：文章 ${SITE.license.name}，监测数据 ${SITE.dataLicense.name}。转载与引用请署名并保留链接。\n`;
  out += `> 单页导览见 ${base}/llms.txt ；全文 RSS 见 ${base}/rss.xml ；每篇文章另有 Markdown 原文 ${base}/articles/<slug>.md 。\n\n`;

  const sorted = (list) => list.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());

  out += '# 一、文章\n\n';
  for (const a of sorted(articles)) {
    out += `## ${a.data.title}\n\n`;
    out += `- URL: ${base}/articles/${a.id}/\n`;
    out += `- 发布: ${fmt(a.data.pubDate)}\n`;
    out += `- 分类: ${a.data.category}\n`;
    if (a.data.tags.length) out += `- 标签: ${a.data.tags.join(', ')}\n`;
    out += `\n${a.body ?? ''}\n\n---\n\n`;
  }

  out += '# 二、出海监测洞察\n\n';
  for (const i of sorted(insights)) {
    out += `## ${i.data.title}\n\n`;
    out += `- URL: ${base}/insights/${i.id}/\n`;
    out += `- 发布: ${fmt(i.data.pubDate)}\n`;
    out += `- 行业: ${i.data.industry}；周期: ${i.data.period}\n`;
    if (i.data.keyMetrics.length) {
      out += `- 关键指标:\n`;
      for (const m of i.data.keyMetrics) out += `  - ${m.label}: ${m.value}${m.note ? `（${m.note}）` : ''}\n`;
    }
    out += `\n${i.body ?? ''}\n\n---\n\n`;
  }

  out += '# 三、GEO 工具库条目\n\n';
  for (const t of tools) {
    out += `- ${t.data.name}（${t.data.category} / ${t.data.origin}，${t.data.status}）：${t.data.description} 官网 ${t.data.url}\n`;
  }

  return new Response(out, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
