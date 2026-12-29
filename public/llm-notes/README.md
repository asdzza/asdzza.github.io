# 大模型学习手记

[学习地图](https://asdzza.github.io/llm-notes/) · [工程案例](https://asdzza.github.io/llm-notes/#stories) · [交互实验](https://asdzza.github.io/llm-notes/#labs) · [面试练习](https://asdzza.github.io/llm-notes/#practice) · [术语速查](https://asdzza.github.io/llm-notes/#terms)

面向初学者和准备大模型面试的读者。跟着校园助手小舟，在 6 章 30 节课中学习 DeepSeek 与其他开源模型的技术选择，再按岗位练习。课程正文、图解和计算器均在本地浏览器运行，不需要 API 密钥或远程模型。技术讲解以文内原始论文、配置、代码与官方技术文章为依据。主题编排也参考了 [LLM Atlas](https://zhoujx4.github.io/llm-atlas/)。

## 如何更新网页

本目录位于个人主页仓库的 `public/llm-notes/`。直接在 GitHub 里打开对应文件，点击铅笔编辑，预览改动后提交至 `main`。个人主页已有的 GitHub Actions 工作流会自动把静态目录一起发布。可在仓库 Actions 查看进度。页面均用相对路径，网址中 `#` 后面的内容决定打开哪一节。

|要改的地方|文件|
|---|---|
|六章内容与复习题|`01.js` 至 `06.js`。按课程序号排列|
|首页、阅读、搜索、笔记|`app.js`、`course.js` 和 `index.html`|
|技术报告、岗位路径与问答界面|`practice.js`|
|真实厂商案例与分类|`stories.js`、`cases-app.js`|
|训练与推理资源规划|`train-resource.js`、`infer-resource.js`|
|交互实验|`labs.js`、`budget.js`|
|手写代码、系统设计、进阶原理|`coding.js`、`system-design.js`、`advanced.js`|
|配套 Python 文件|`attention.py`、`train_mini.py`、`mini_rag.py`。修改后同步代码块|
|样式与字体|`style.css`、`reading.css`、`type.css`、`deepseek.css`、`flow.css`、`course.css`|
|个人主页入口和主页搜索|仓库根目录下的 `src/pages/index.astro` 和 `src/pages/search-index.json.ts`|

每课对象中 `title` 是标题，`lead` 是开场问题，`groups` 是按阅读顺序排列的教学段落。每组有 `heading` 和 `blocks`。每个文字块用 `title` 和 `text` 写概念或案例。已发布段落的 `key` 用于定位，保留旧值即可。带 `figure` 的段落会插入本节配图，`example` 关联工程案例编号，`lab` 放入本节实验，`flow` 指定逐步动画。`take` 是本节回顾，`tip` 是易错点，`check` 是一道开源模型自测及参考答案。`quiz` 依次为问题、选项、从零开始的正确下标和解析。`interview` 依次为面试题、参考作答、追问和解析。`terms` 每项为简称、中文名、定义，`refs` 每项为来源名和完整的 HTTPS 链接。

每节的 `followups` 按 [题目, 解答, 分组序号] 排列，分组序号从 0 开始，对应该课 `groups` 数组的位置。题目在相关正文后直接出现，同步供面试练习、随机抽题和搜索使用。`#read/1-4/probe1` 直接定位到第 1 章第 4 课的第二道课内追问。重排分组时记得核对题目的分组序号。

正文支持空行分段、双星号加粗、单反引号行内代码、三反引号独立代码块。表格每行用竖线开头和结尾，第一行为表头。编辑 JavaScript 字符串时保留引号与转义符。为保留读者进度，建议保留现有课程序号和案例顺序。新增课时同步检查章节数量、相关案例和实验索引。

## 本地预览与练习

解压后可直接用现代浏览器打开 `index.html`。若浏览器对本地存储或字体有限制，在本目录执行 `python -m http.server 8000 --bind 127.0.0.1`，访问 [本地预览](http://127.0.0.1:8000/)。同一浏览器下的本地地址与线上站点不共享笔记。笔记只保存在当前浏览器的 localStorage，建议在「我的笔记」导出 JSON 备份。Markdown 用于阅读，JSON 用于恢复。

- `python mini_rag.py` 使用 Python 3.9+ 标准库，在小型固定测试集上比较四种检索策略。
- 安装与本机匹配的 [PyTorch](https://pytorch.org/get-started/locally/) 后，依次执行 `python attention.py` 和 `python train_mini.py`。两个文件放在同一文件夹，第二个会导入第一个。
- 教学算例用小数字展示数学过程。厂商公开数据、示例假设和本地验证有各自的适用范围。面试练习的自评记录仅供复习。

## 资源说明

插画由内置图像生成工具为本站生成。站内字体为 Noto Sans SC 可变字体的课程字符子集，随站点托管，采用 SIL Open Font License 1.1，见 [OFL.txt](OFL.txt)。新增文本中未收录的字符使用本机字体回退。


## 怎样更新一个例子

[从第一课读起](https://asdzza.github.io/llm-notes/#read/1-1)。例如更新 KV Cache，请在 `04.js` 的第 3 节改写原理、工程例子、数字和引用。`deepseek.js` 负责模型版本对照、图解、计算器和就地查词。旧链接 `#deepseek/4-3` 会进入同一节，`#read/4-3/deep` 定位到课内的第一个 DeepSeek 案例。进度、笔记、题目与收藏沿用原编号。

### 每版发布前复查

1. 从首页用空白进度从头学习。新术语应在正文、可点击词条或本节术语表里解释。每课能回答问题为何出现、技术具体做什么、付出什么、如何验收。
2. 对照发布日志、权重仓库、技术报告与推理框架，记录核对日期。分清首发版、修订权重与托管服务别名。新公告未披露的训练设置不要照搬旧版本。
3. 手算一次训练进度、缓存占用、请求分配和工具依赖。对照图表检查量纲、分母、边界条件。区分官方实测、教学估算和未验证项目。
4. 在桌面和窄屏依次检查 30 个入口、折叠内容、自测、前后节、术语、暗色模式、笔记恢复与搜索。正式发布后从个人主页进入，检查正式网址与离线包的版本。

本版核对至 2026-12-27。浏览器中的交互为本地演算，不连接计费接口。文中的推理命令供具备相应硬件的读者参考。

## 源码与张量动画

[9 组分步动画](https://asdzza.github.io/llm-notes/#flow) 共有 58 步和 27 组开销对照。宽屏播放器会把选中的步骤及非默认参数放进网址。分享浏览器地址可以复现当前场景，例如 [百万词元的候选重选](https://asdzza.github.io/llm-notes/#flow/csa/6?T=1000000)。历史进度和个人笔记不会放进链接里。

- flow.js 和 flow.css 负责导航、播放、暂停、形状换算、参数、开销对比和复习。flow-scenes.js 与 flow-trace.js 包含可操作的细节图、路径示意和论文对照。
- flow-mla.js、flow-csa.js、flow-engram.js 保存主案例与源码版本。flow-extra.js 保存 MoE 和 CED。flow-training.js 保存 ZeRO 和 LoRA。flow-apps.js 保存检索及工具调度。
- 每课正文中的 flow 字段决定演示位置，flowGroups 中的课程序号用于从宽屏动画返回。检索源码可以按模型文件、函数和版本核对。代码框内为节选或等价伪码。主站更新时可在 index.html 里调整脚本版本以刷新浏览器缓存。

每次改动先用浏览器验证默认路径及所有选项组合。检查张量轴顺序、每进程和全模型口径、形状乘积、量化尺度、紧凑存储与预分配的区别。用站点目录中的 verify-flows.cjs 测试时，在本目录执行 `node verify-flows.cjs`，只需 Node.js 18 或更高版本。打开页面本身无需安装 Node.js。

各个动画可以单独播放。在宽屏播放器中用左右键切换步骤，点击带虚线的形状计算元素个数，按暂停后可停在当前步骤读代码。图表用浮点运算或乘加次数、有效字节、时间等独立口径。论文报告结果另列，教学算例与真实模型运行速度分开。

## 面经与课程的对应

每节课的 `accounts` 数组按「发帖人描述的公司和岗位、公开原帖 URL、从 0 起算的课内分组序号、问题转述」填写。分组末尾显示来源，站内搜索也可输入公司名。面经用于校准学习深度，勿据此推断企业统一题库或出题频率。技术依据另存于 `refs`，课程演算独立编写。第 1-2 节的 BPE 演示在 `labs.js`，例句只改变编码输入，训练轮数决定规则版本。更新课文后也要同步核对演示与词表编号。
