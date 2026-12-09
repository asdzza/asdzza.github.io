# asdzza.github.io

个人主页与博客：<https://asdzza.github.io>

技术栈：Astro 6 + Markdown，GitHub Actions 自动构建并发布到 GitHub Pages。

## 日常更新（不需要本地环境）

内容全部在仓库里，改完提交到 `main` 就会自动发布：

- 在 GitHub 网页上直接编辑文件；
- 或者把仓库地址里的 `github.com` 换成 `github.dev`，用网页版 VS Code 编辑；
- 也可以照常 `git clone` 到任意电脑。

每次推送后，Actions 会自动执行 `npm ci` 和 `npm run build`，然后部署到 Pages（约 1 分钟）。

## 新增文章

在 `src/content/blog/` 新建 `<slug>.md`，文件名即 URL：`my-post.md` → `/blog/my-post/`。

```yaml
---
title: "文章标题"
date: 2026-12-09
category: "折腾"          # 可选
tags: ["Astro", "笔记"]
description: "一句话摘要，显示在文章列表和 RSS 中。"
draft: false               # 可选，true 则不会发布
---
```

正文使用 GitHub Flavored Markdown，代码块自动高亮。

图片放在 `public/posts/<slug>/`，正文中用绝对路径引用：

```markdown
![描述](/posts/<slug>/image.png)
```

## 修改页面

- 首页：`src/pages/index.astro`
- 关于：`src/pages/about.astro`
- 项目：`src/data/projects.ts`（列表数据）和 `src/pages/projects.astro`
- 导航/页脚：`src/components/Header.astro`、`src/components/Footer.astro`
- 全站样式：`src/styles/global.css`
- 站点信息与外观默认值：`src/config.ts`
- 站点标题/描述：`src/layouts/BaseLayout.astro`
- 部署配置：`astro.config.mjs`（`site` 为站点域名）

## 外观设置

默认外观在 `src/config.ts` 里改：

```ts
export const theme = {
  background: 'mist',   // mist | dots | grid | plain
  font: 'editorial',    // modern | editorial | serif
  accent: 'teal',       // teal | blue | violet | amber
  radius: 12,
  showThemePanel: true, // 是否显示右下角「外观」面板
};
```

`font` 的三种模式：`modern` 全部无衬线；`editorial` 正文无衬线、标题衬线（默认）；`serif` 正文和标题都用衬线。
访客也可以在页面右下角的「外观」面板里切换并本地记忆，`showThemePanel: false` 可以关闭这个入口。

## 本地预览（可选）

需要 Node.js 22+：

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # 产物在 dist/
```

## 一次性设置

仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
设置后，`main` 分支的每次推送都会由 Actions 发布；不需要再手动 deploy 或维护 `gh-pages` 分支。

## 旧站说明

旧的 Hexo 生成结果保留在本地分支 `legacy-site` 和 git 历史中，作为内容备份。
旧文章 URL 已通过 `src/pages/[...legacy].astro` 生成跳转页，指向新的 `/blog/...` 地址。
