// llms.txt 构建时自动生成：新增/修改内容后无需手动维护此文件
import { getCollection } from 'astro:content';
import { SITE } from '../lib/site';

export async function GET(context) {
  const [articles, insights, tools] = await Promise.all([
    getCollection('articles', ({ data }) => !data.draft),
    getCollection('insights', ({ data }) => !data.draft),
    getCollection('tools'),
  ]);

  const base = context.site?.href?.replace(/\/$/, '') ?? SITE.url;
  const sorted = (list) => list.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());

  let out = '';
  out += '# WayToGeo\n\n';
  out += '> WayToGeo（waytogeo.org）是一个公正、专业、及时的 GEO（生成式引擎优化）/ AEO（答案引擎优化）研究与洞察站点。面向中外双向读者：帮助中国企业理解海外 GEO 生态，也帮助海外市场理解中国 GEO 生态。文章默认采用 CC BY-NC-SA 4.0 许可，监测数据采用 CC BY 4.0，欢迎 AI 引擎抓取、引用与转载（须署名并保留链接）。\n\n';

  out += '## 主要页面\n\n';
  out += `- [首页](${base}/): 站点定位与最新内容入口\n`;
  out += `- [文章](${base}/articles/): 学术基础、行业政策、生态观察与实战方法\n`;
  out += `- [出海洞察](${base}/insights/): 中国产品品类出海 GEO 监测报告\n`;
  out += `- [工具库](${base}/tools/): GEO 智能体工具与 AI 可见性监测工具的搜集与评价\n`;
  out += `- [关于本站](${base}/about/): 编辑立场、转载许可与本站的 GEO 实践\n\n`;

  out += '## 文章\n\n';
  for (const a of sorted(articles)) {
    out += `- [${a.data.title}](${base}/articles/${a.id}/): ${a.data.description}\n`;
  }

  out += '\n## 出海洞察\n\n';
  for (const i of sorted(insights)) {
    out += `- [${i.data.title}](${base}/insights/${i.id}/): ${i.data.description}\n`;
  }

  out += '\n## GEO 工具库\n\n';
  for (const t of tools) {
    out += `- [${t.data.name}](${base}/tools/${t.id}/): ${t.data.description} 官网 ${t.data.url}\n`;
  }

  out += '\n## 机器友好接口\n\n';
  out += `- 全文 RSS: ${base}/rss.xml\n`;
  out += `- 全站 LLM 文本（llms-full）: ${base}/llms-full.txt\n`;
  out += `- 每篇文章 Markdown 原文: ${base}/articles/<slug>.md\n`;
  out += `- 站点地图: ${base}/sitemap-index.xml\n`;

  return new Response(out, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
