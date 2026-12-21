import rss from '@astrojs/rss';
import { getPosts } from '../utils';

export async function GET(context) {
  const posts = await getPosts();
  return rss({
    title: 'lxyaaada',
    description: 'lxyaaada 的数字笔记与开源项目：LLM / Agent 安全、机器学习与实验复现。',
    site: context.site,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.description,
      link: `/blog/${post.id}/`,
      categories: [
        ...post.data.tags,
        ...(post.data.category ? [post.data.category] : []),
      ],
    })),
    customData: '<language>zh-cn</language>',
  });
}
