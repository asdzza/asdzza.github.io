---
title: "用 Astro 重建个人主页"
date: 2026-12-09
category: "折腾"
tags: ["Astro", "GitHub Actions"]
description: "旧博客只剩生成后的静态页面，Hexo 源码和配置都丢了。这次把源码搬进 GitHub，用 Astro + Markdown 重写，并交给 Actions 自动构建部署。"
---

旧博客最早是在本地用 Hexo 搭的，配置和 Markdown 原文都只留在那台电脑上。后来再打开 GitHub 仓库，发现里面只有 `hexo generate` 之后的静态页面：主题配置没了，文章源文件也没了，想改点东西只能直接改生成后的 HTML。

这次干脆推倒重来，顺便解决几个老问题。

## 为什么换掉 Hexo

- **源码不在仓库里**：换电脑就没法更新，这和把博客挂在 GitHub 上的初衷相反。
- **主题太重**：原来的 ParticleX 主题自带加载动画、live2d 看板娘、视差背景和页面转场，好看但太吵了。
- **改样式受主题限制**：想调整布局得先读懂主题的模板和构建链。

新的方案是 [Astro](https://astro.build)：文章写成 Markdown，页面和样式都在自己手里，构建产物是纯静态文件，可以直接放在 GitHub Pages 上。

## 现在的结构

```text
src/
  content/blog/     文章（Markdown）
  data/projects.ts  项目列表
  pages/            首页、文章、标签、分类、项目、关于
  layouts/          页面骨架
  styles/global.css 全站样式
  config.ts         站点信息与外观默认值
public/             头像、favicon、文章图片
```

每次向 `main` 分支推送，GitHub Actions 就会安装依赖、执行 `astro build`，再把 `dist/` 发布到 Pages。不需要在本地装任何环境，用 GitHub 网页版或者 `github.dev` 改完 Markdown 提交即可。

## 写一篇新文章

在 `src/content/blog/` 下新建一个 `.md` 文件，文件名就是 URL 的一部分，例如 `my-post.md` 对应 `/blog/my-post/`：

```yaml
---
title: "文章标题"
date: 2026-12-09
category: "折腾"
tags: ["Astro"]
description: "一句话摘要，会显示在列表和 RSS 里。"
---
```

正文就是普通的 GitHub Flavored Markdown，代码块会自动高亮。图片放到 `public/posts/<slug>/` 下，然后在文章里用 `/posts/<slug>/xxx.png` 引用。

## 迁移时的小损失

- 用友 OA 那篇文章的截图和 D2L 笔记里的三张配图，在旧仓库里本来就不存在（线上也是 404），迁移时只能去掉图片、保留文字。
- 旧文章的 URL 全部变了，不过旧地址都留了跳转页，书签和外部链接不会直接 404。

就这样，博客重新开张。
