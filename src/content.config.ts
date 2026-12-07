import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// 板块 1、2：文章（学术基础 / 行业政策 / 生态观察 / 实战方法）
const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    category: z.enum(['basics', 'policy', 'observation', 'practice']),
    tags: z.array(z.string()).default([]),
    author: z.string().default('WayToGeo 编辑部'),
    // 可选视频：B 站 / YouTube BV 号或视频 ID，页面会同时渲染两端嵌入
    video: z
      .object({
        bilibili: z.string().optional(),
        youtube: z.string().optional(),
      })
      .optional(),
    draft: z.boolean().default(false),
  }),
});

// 板块 3：出海 GEO 监测洞察
const insights = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/insights' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    industry: z.string(), // 例如：建筑设备、消费级硬件
    period: z.string(), // 例如：2026-12
    keyMetrics: z
      .array(
        z.object({
          label: z.string(),
          value: z.string(),
          note: z.string().optional(),
        })
      )
      .default([]),
    // 开放数据集下载链接（GEO 友好：AI 引擎爱引用有数据来源的内容）
    dataset: z
      .object({
        url: z.string(),
        license: z.string().default('CC BY 4.0'),
      })
      .optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

// 板块 4：GEO 工具库（结构化数据，每个工具独立页面便于被引用）
const tools = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/tools' }),
  schema: z.object({
    name: z.string(),
    url: z.string(),
    description: z.string(),
    category: z.enum(['visibility', 'audit', 'content', 'distribution', 'analytics']),
    origin: z.enum(['global', 'china']),
    pricing: z.string(),
    status: z.enum(['观察中', '已评测', '待评测']).default('观察中'),
    verdict: z.string().optional(),
    evaluatedDate: z.coerce.date().optional(),
  }),
});

export const collections = { articles, insights, tools };
