import { site } from '../config';
import { projects } from '../data/projects';
import { getPosts, isoDate } from '../utils';

export interface SearchEntry {
  kind: '页面' | '笔记' | '项目';
  title: string;
  href: string;
  description?: string;
  keywords?: string;
  body?: string;
}

// Keep the searchable prose and inline identifiers, skipping fenced code and link URLs.
function prose(markdown: string) {
  return markdown
    .replace(/^(?:```|~~~)[^\n]*\n[\s\S]*?^(?:```|~~~).*$/gm, ' ')
    .replace(/<!--[^]*?-->|<\/?[a-z][^>]*>/gi, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/^[#>]+ |\*\*|`|\\(?=\.)/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function GET() {
  const posts = await getPosts();
  const entries: SearchEntry[] = [
    { kind: '页面', title: '大模型学习手记', href: '/llm-notes/', description: '从零学习大模型训练、推理部署与智能体，附工程案例、交互实验、术语表和面试题。', keywords: 'LLM Transformer 预训练 后训练 微调 对齐 GPU 显存 推理 部署 RAG Agent 智能体 面试 学习地图 课程' },
    { kind: '页面', title: '全部笔记', href: '/blog/', keywords: '归档 blog' },
    { kind: '页面', title: '全部项目', href: '/projects/', keywords: '开源 projects' },
    { kind: '页面', title: '关于我', href: '/about/', keywords: `${site.title} asdzza 浙江大学 大语言模型 智能体 LLM Agent 安全 about` },
    { kind: '页面', title: '标签', href: '/tags/', keywords: 'tags' },
    { kind: '页面', title: '分类', href: '/categories/', keywords: 'categories' },
    { kind: '页面', title: '首页', href: '/', keywords: `${site.title} home` },
  ];
  for (const { id, data, body } of posts) {
    entries.push({
      kind: '笔记',
      title: data.title,
      href: `/blog/${id}/`,
      description: data.description,
      keywords: [...data.tags, data.category, isoDate(data.date)].join(' '),
      body: prose(body ?? ''),
    });
  }
  for (const project of projects) {
    entries.push({
      kind: '项目',
      title: project.title,
      href: project.detail ?? project.demo ?? project.href,
      description: project.description,
      keywords: [...project.tags, project.year, project.summary].join(' '),
    });
  }
  return Response.json(entries);
}
