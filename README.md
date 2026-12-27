# asdzza.github.io

个人主页与博客：<https://asdzza.github.io>

技术栈：Astro 6 + Markdown，GitHub Actions 自动构建并发布到 GitHub Pages。

## 日常更新（不需要本地环境）

内容全部在仓库里，改完提交到 `main` 就会自动发布。

**发一篇新文章：**

1. 打开 <https://github.com/asdzza/asdzza.github.io>，进入 `src/content/blog/`；
2. 点右上角 **Add file → Create new file**；
3. 文件名用英文短横线，例如 `my-post.md`，它会生成 `/blog/my-post/`；
4. 粘贴下面的 frontmatter 和正文；
5. 点 **Commit changes** 提交到 `main`；
6. 等 Actions 跑完（约 1 分钟），刷新 <https://asdzza.github.io/blog/> 就能看到。

**修改已有文章：** 进入 `src/content/blog/` 点开对应的 `.md`，点右上角铅笔图标编辑，改完提交即可。
**改关于页：** 编辑 `src/pages/about.astro`；**改站点信息和默认外观：** 编辑 `src/config.ts`。
**多文件编辑：** 把地址里的 `github.com` 改成 `github.dev`，会打开网页版 VS Code，可以像本地一样改多个文件。
**检查构建：** 仓库顶部的 **Actions** 标签能看到每次发布的状态和报错。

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
- 项目：`src/data/projects.ts`（列表数据）和 `src/pages/projects/index.astro`
- 导航/页脚：`src/components/Header.astro`、`src/components/Footer.astro`
- 全站样式：`src/styles/global.css`
- 站点信息与外观默认值：`src/config.ts`
- 站点标题/描述：`src/layouts/BaseLayout.astro`
- 部署配置：`astro.config.mjs`（`site` 为站点域名）

## 项目与检索

首页从 `src/data/projects.ts` 取前 3 个项目，按数组顺序展示。每个项目需填写 `title`、`description`、`tags`、`href`（源码）和 `year`。可选字段如下。

- `summary` 用于首页短介绍。未填写时显示完整描述。
- `cover` 指向 `public/covers/` 中的宽幅封面，例如 `/covers/chat.webp`，推荐宽高比 3:1。
- `detail` 指向项目详情页。可直接体验的项目可填写 `demo`。卡片按详情、试玩、源码的顺序选取目标，右下角 GitHub 图标直达源码。

点击顶栏搜索或按 Ctrl / ⌘ + K，可按关键词查找笔记、项目和页面。输入多个词时需全部匹配。方向键选择，回车打开，Esc 关闭。
构建时 `src/pages/search-index.json.ts` 根据已发布笔记和项目数据生成索引。第一次打开搜索框才会加载索引，关键词在本地匹配。新增普通笔记时无需维护索引。

文章页的阅读进度、代码复制和目录由 `src/components/ReadingTools.astro` 提供。正文有至少三个一级到三级标题时显示目录，窄屏下默认收起。

## 外观设置

默认外观在 `src/config.ts` 里改：

```ts
export const theme = {
  mode: 'light',        // light | dark
  background: 'paper',  // paper | mist | dots | grid | plain
  font: 'modern',       // modern | editorial | serif
  accent: 'blue',       // teal | blue | violet | amber
  radius: 16,
  showThemePanel: true, // 是否显示顶栏「外观」面板
};
```

`font` 的三种模式：`modern` 全部无衬线（默认），`editorial` 正文无衬线、标题衬线，`serif` 正文和标题都用衬线。
访客也可以在顶栏的「外观」面板里切换并本地记忆，`showThemePanel: false` 可以关闭这个入口。

## 本地预览（可选）

推荐使用 Node.js 22.22.1 或更高的 22.x 版本。

```bash
npm ci
npm run dev      # http://localhost:4321
npm run build    # 产物在 dist/
```

## 一次性设置

仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
设置后，`main` 分支的每次推送都会由 Actions 发布；不需要再手动 deploy 或维护 `gh-pages` 分支。

## 旧站说明

旧的 Hexo 生成结果保留在本地分支 `legacy-site` 和 git 历史中，作为内容备份。
旧文章 URL 已通过 `src/pages/[...legacy].astro` 生成跳转页，指向新的 `/blog/...` 地址。
