import rss from '@astrojs/rss';
import { getPosts } from '../utils';

export async function GET(context) {
  const posts = await getPosts();
  return rss({
    title: 'lxyaaada',
    description: '刘欣雨的个人主页与博客：LLM / Agent 安全、机器学习与学习笔记。',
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
