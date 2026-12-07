import { getCollection } from 'astro:content';
import rss from '@astrojs/rss';
import { SITE } from '../lib/site';

export async function GET(context) {
  const [articles, insights] = await Promise.all([
    getCollection('articles', ({ data }) => !data.draft),
    getCollection('insights', ({ data }) => !data.draft),
  ]);

  // 全文 RSS：直接输出 Markdown 原文，保证「全文输出」而非摘要
  const items = [
    ...articles.map((a) => ({
      title: a.data.title,
      description: a.data.description,
      pubDate: a.data.pubDate,
      link: `/articles/${a.id}/`,
      content: a.body ?? '',
      categories: a.data.tags,
    })),
    ...insights.map((i) => ({
      title: i.data.title,
      description: i.data.description,
      pubDate: i.data.pubDate,
      link: `/insights/${i.id}/`,
      content: i.body ?? '',
      categories: [i.data.industry, ...i.data.tags],
    })),
  ].sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());

  return rss({
    title: SITE.title,
    description: SITE.description,
    site: context.site,
    items,
    customData: '<language>zh-cn</language>',
  });
}
