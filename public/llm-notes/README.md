# 大模型学习手记

[学习地图](https://asdzza.github.io/llm-notes/) · [工程案例](https://asdzza.github.io/llm-notes/#stories) · [交互实验](https://asdzza.github.io/llm-notes/#labs) · [面试练习](https://asdzza.github.io/llm-notes/#practice) · [术语速查](https://asdzza.github.io/llm-notes/#terms)

面向初学者和准备大模型面试的读者。按 6 章 30 节学习，再按岗位练习。课程正文、图解和计算器均在本地浏览器运行，不需要 API 密钥或远程模型。技术讲解以文内原始论文、配置、代码与官方技术文章为依据。主题编排也参考了 [LLM Atlas](https://zhoujx4.github.io/llm-atlas/)。

## 如何更新网页

本目录位于个人主页仓库的 `public/llm-notes/`。直接在 GitHub 里打开对应文件，点击铅笔编辑，预览改动后提交至 `main`。个人主页已有的 GitHub Actions 工作流会自动把静态目录一起发布。可在仓库 Actions 查看进度。页面均用相对路径，网址中 `#` 后面的内容决定打开哪一节。

|要改的地方|文件|
|---|---|
|六章内容与复习题|`01.js` 至 `06.js`。按课程序号排列|
|首页、阅读、搜索、笔记|`app.js` 和 `index.html`|
|技术报告、岗位路径与问答界面|`practice.js`|
|真实厂商案例与分类|`stories.js`、`cases-app.js`|
|训练与推理资源规划|`train-resource.js`、`infer-resource.js`|
|交互实验|`labs.js`、`budget.js`|
|手写代码、系统设计、进阶原理|`coding.js`、`system-design.js`、`advanced.js`|
|配套 Python 文件|`attention.py`、`train_mini.py`、`mini_rag.py`。修改后同步代码块|
|样式与字体|`style.css`、`reading.css`、`type.css`|
|个人主页入口和主页搜索|仓库根目录下的 `src/pages/index.astro` 和 `src/pages/search-index.json.ts`|

每课对象中 `title` 是标题，`lead` 是开场问题，`sections` 是多对小标题和正文，`tip` 是总结。`quiz` 依次为问题、选项、从零开始的正确下标和解析。`interview` 依次为面试题、参考作答、追问和解析。`terms` 每项为简称、中文名、定义，`refs` 每项为来源名和完整的 HTTPS 链接。

正文支持空行分段、双星号加粗、单反引号行内代码、三反引号独立代码块。表格每行用竖线开头和结尾，第一行为表头。编辑 JavaScript 字符串时保留引号与转义符。为保留读者进度，建议保留现有课程序号和案例顺序。新增课时同步检查章节数量、相关案例和实验索引。

## 本地预览与练习

解压后可直接用现代浏览器打开 `index.html`。若浏览器对本地存储或字体有限制，在本目录执行 `python -m http.server 8000 --bind 127.0.0.1`，访问 [本地预览](http://127.0.0.1:8000/)。同一浏览器下的本地地址与线上站点不共享笔记。笔记只保存在当前浏览器的 localStorage，建议在「我的笔记」导出 JSON 备份。Markdown 用于阅读，JSON 用于恢复。

- `python mini_rag.py` 使用 Python 3.9+ 标准库，在小型固定测试集上比较四种检索策略。
- 安装与本机匹配的 [PyTorch](https://pytorch.org/get-started/locally/) 后，依次执行 `python attention.py` 和 `python train_mini.py`。两个文件放在同一文件夹，第二个会导入第一个。
- 教学算例用小数字展示数学过程。厂商公开数据、示例假设和本地验证有各自的适用范围。面试练习的自评记录仅供复习。

## 资源说明

插画由内置图像生成工具为本站生成。站内字体为 Noto Sans SC 可变字体的课程字符子集，随站点托管，采用 SIL Open Font License 1.1，见 [OFL.txt](OFL.txt)。新增文本中未收录的字符使用本机字体回退。


## DeepSeek 技术报告精读

[精读目录](https://asdzza.github.io/llm-notes/#deepseek) 收录 30 篇独立案例，按同一编号插入基础课。例如 `#read/2-4/deep` 直接展开第 2 章第 4 节中的技术细节，`#deepseek/2-4` 打开同一篇独立文章。两条路线共享笔记。每一篇的 `check` 都是一道自测和参考答案。术语速查同时收录基础课解释和案例中的专门释义，部分词有多个语境。

|需要调整的内容|对应文件|
|---|---|
|主线总览、代际对照、图解、交互计算与就地查词|`deepseek.js`、`deepseek.css`|
|开篇、下游适配、偏好训练、版本比较、强度和模板|`ds-field.js`|
|分词、图像、条件记忆、注意力、专家与残差|`ds-arch.js`|
|预训练与部分后训练|`ds-train.js`|
|部署、推测解码、缓存、资源与双引擎路由|`ds-serve.js`|
|长上下文和工具调用、智能体|`ds-agents.js`|
|其他厂商的对照补充|`ds-other.js`|

### 每版发布前复查

1. 从首页用空白进度从头学习。新术语应在正文、可点击词条或同节基础课里解释。每课能回答问题为何出现、技术具体做什么、付出什么、如何验收。
2. 对照发布日志、权重仓库、技术报告与推理框架，记录核对日期。分清首发版、修订权重与托管服务别名。新公告未披露的训练设置不要照搬旧版本。
3. 手算一次训练进度、缓存占用、请求分配和工具依赖。对照图表检查量纲、分母、边界条件。区分官方实测、教学估算和未验证项目。
4. 在桌面和窄屏依次检查 30 个入口、折叠内容、自测、前后篇、术语、暗色模式、笔记恢复与搜索。正式发布后从个人主页进入，检查正式网址与离线包的版本。

本版核对至 2026-12-27。浏览器中的交互为本地演算，不连接计费接口。文中的推理命令供具备相应硬件的读者参考。
