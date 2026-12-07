// 站点全局常量：所有页面与结构化数据统一从这里取值
export const SITE = {
  name: 'WayToGeo',
  url: 'https://waytogeo.org',
  title: 'WayToGeo · GEO / AEO 出海智库',
  description:
    '公正、专业、及时的 GEO（生成式引擎优化）与 AEO 研究阵地：学术与政策追踪、中外生态观察、中国产品出海的 AI 可见性监测洞察、GEO 工具评测。',
  author: 'WayToGeo 编辑部',
  lang: 'zh-CN',
  // 推送到 GitHub 后填入仓库地址，例如 'https://github.com/yourname/waytogeo'
  repo: 'https://github.com/TODD-WOO/waytogeo',
  license: {
    name: 'CC BY-NC-SA 4.0',
    url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
  },
  dataLicense: {
    name: 'CC BY 4.0',
    url: 'https://creativecommons.org/licenses/by/4.0/',
  },
} as const;

// 文章分类（板块 1、2）
export const ARTICLE_CATEGORIES: Record<
  string,
  { label: string; desc: string }
> = {
  basics: { label: '学术基础', desc: 'GEO/AEO 的原理、论文与概念演进' },
  policy: { label: '行业政策', desc: 'AI 平台与搜索引擎的政策变化跟踪' },
  observation: { label: '生态观察', desc: '出海 GEO 生态与中国 GEO 生态的双向观察' },
  practice: { label: '实战方法', desc: '可直接上手的 GEO/AEO 打法' },
};

// 工具库分类（板块 4）
export const TOOL_CATEGORIES: Record<string, { label: string }> = {
  visibility: { label: 'AI 可见性监测' },
  audit: { label: '智能体友好性评测' },
  content: { label: '语料与内容生产' },
  distribution: { label: '投放与分发' },
  analytics: { label: '爬虫与流量分析' },
};

export const TOOL_ORIGINS: Record<string, string> = {
  global: '海外生态',
  china: '中国生态',
};

export function fmtDate(d: Date): string {
  return d.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
