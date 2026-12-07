// 每篇文章的 Markdown 原文端点：/articles/<slug>.md
// 让 AI 引擎、RSS 阅读器与转载者拿到干净文本（GEO 友好性核心机制之一）
import { getCollection } from 'astro:content';

export async function getStaticPaths() {
  const articles = await getCollection('articles', ({ data }) => !data.draft);
  return articles.map((a) => ({
    params: { slug: a.id },
    props: { body: a.body ?? '' },
  }));
}

export function GET({ props }) {
  return new Response(props.body, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}
