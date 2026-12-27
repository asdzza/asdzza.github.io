'use strict';
const cases=[
{title:'Llama 3 的稠密模型路线',sub:'为什么要先训短序列，再扩展到长上下文？',url:'https://arxiv.org/html/2407.21783v2',lead:'把一份训练报告还原成技术决策。这里讨论 Meta 技术报告中的旗舰 405B 文本模型，B 表示十亿，T 表示万亿。',sections:[
['先画出主线','多语言语料治理 → 分词和打包 → 8K 上下文预训练 → 分阶段延伸到 128K → 退火 → 多轮监督微调与直接偏好优化 → 按能力评测与发布。\n\n这是一个具体团队的配方。做笔记时，把每一步的输入、产出和验收条件写出来。前半段主要靠文本本身构造预测目标，后半段需要好的回答示范以及人对答案的偏好。'],
['一笔能在白板上复核的算力账','报告中的旗舰模型有 4050 亿参数，预训练使用约 15.6 万亿个词元。对以矩阵乘法为主的稠密 Transformer，用 C ≈ 6ND 粗估训练浮点运算量。N 是参数量，D 是训练词元数。一个参数在一次前向乘加中约贡献 2 次浮点运算，反向还要算输入梯度和权重梯度，合计约为前向的 3 倍。\n\n6 × 405 × 10⁹ × 15.6 × 10¹² ≈ 3.79 × 10²⁵ 次，与报告给出的 3.8 × 10²⁵ 同量级。它没有精确覆盖注意力随长度增长的额外开销、重计算和通信。想换成天数，需要再除以集群的**持续有效**每秒运算量，不能直接套显卡峰值。'],
['为什么不从头训练 128K','当序列长度扩大 16 倍，一条序列的全注意力位置对数量约为原来的 256 倍。同样多的训练词元能组成的序列数缩小为原来的 1/16，所以全部注意力位置对总数约增为 16 倍。线性投影和前馈层没有这一项平方增长，因此整机耗时还需要实测。\n\n先在较短上下文学通用模式，再逐步加入长序列。每次扩展后既要测远距离检索、多文档推理，也要重跑短题，确认旧能力没有掉队。最后阶段降低学习率并调整数据混合，观察高质量数据的边际收益。'],
['面试时怎样回答「模型应该多大」','先确认约束。如果预算只覆盖一次预训练，比较相同计算量下不同参数和数据组合的验证损失。如果未来会响应大量请求，体积较小但训练更久的模型也可能更划算。把训练成本摊到预计请求量，再加每次推理成本，在相同质量门槛下选择。报告也提到其较小模型的训练长度超过只追求训练算力最优的配置。']
],links:['2-5','3-1','3-3']},
{title:'DeepSeek-V3 的稀疏路线',sub:'671B 个参数，每个词元只激活 37B，显存怎么算？',url:'https://arxiv.org/html/2412.19437v1',lead:'比较架构时，把参数容量、单次计算和数据搬运分别记账。三项开销可能朝不同方向变化。',sections:[
['为什么有两种参数量','混合专家（MoE）把部分前馈计算分成多位专家。路由器根据当前词元的表示选择部分专家，有些共享部分每次都运行。DeepSeek-V3 报告给出的总参数量为 671B，每个词元激活约 37B，预训练用了 14.8T 词元。\n\n想象一个批次中的不同词元走向不同专家。同一个词元走的路很短，整批加起来却可能访问很多专家。因此不能把这一模型当成只需加载 37B 权重的稠密模型。'],
['按假设精度先验算','如果所有权重都用 BF16，每个参数按 2 字节估计，全部常驻共需约 1342 GB。假设一张卡有 80 GB，只有权重且能理想均分也至少要 17 张。实际还要留缓存、工作区、通信和冗余空间。这里是容量推演，报告中的训练使用混合精度，不能用这道题反推实际部署卡数。\n\n单词元激活占比约 5.5%，并不推出延迟降到稠密模型的 5.5%。小批次可能让每位专家分到的计算太少，跨卡搬运和同步又可能拖住最快的卡。'],
['三个不同瓶颈，三条技术线','|要解决的问题|V3 采用的思路|还要观察什么|\n|更多容量带来昂贵计算|稀疏专家与负载平衡|每位专家接到多少词，最慢一张卡等多久|\n|长请求的历史键值占用大|多头潜在注意力 MLA，缓存压缩表示和位置相关信息|缓存量、还原或等效变换的计算开销|\n|大规模训练计算和带宽吃紧|部分矩阵运算使用 FP8 等低精度，关键路径保留更高精度|数值范围、损失尖峰和吞吐|'],
['怎样查一台慢下来的专家集群','按卡记录路由数量的平均值和最大值，再跟踪跨卡分发与回收所耗时间。若少数卡负载极高，先查热点专家；若分布均匀但等待长，检查网络拓扑和计算能否与通信重叠。比较方案时固定请求分布和输出质量，报告首字、每词延迟与吞吐。']
],links:['1-5','2-4','4-3']},
{title:'DeepSeek-R1 的推理训练',sub:'冷启动、强化学习、拒绝采样与蒸馏怎样衔接？',url:'https://arxiv.org/html/2501.12948v1',lead:'读 2025 年最初的技术报告时，先区分三个名字。R1-Zero 是研究实验，R1 是多阶段方案，Distill 是利用整理后的样本训练出的学生模型。',sections:[
['R1-Zero 先回答一个研究问题','直接从已经预训练的 DeepSeek-V3-Base 出发，跳过前置监督微调，用强化学习强化可验证答对的行为。比如数学题检查最终结果，代码题运行测试，再配合格式奖励。即使没有先展示大量标准解题过程，模型也可能发展出更长的求解和复核行为。\n\n这不意味着从随机参数开始，更不能推出所有领域都能轻易设计奖励。可读性差、语言混杂，或者只满足格式却没解题，都会妨碍实用化。'],
['把 R1 四段流程画在纸上','|阶段|用什么数据或信号|希望得到什么|\n|冷启动监督微调|少量整理过的长推理示范|让出发点的表达和结构更稳定|\n|面向推理的强化学习|同题多次采样，用可验证结果等给分|提高数学、代码等任务的成功率|\n|拒绝采样与再微调|筛选生成结果，补上通用问答等数据|把好行为整理成新的监督数据|\n|面向多场景的强化学习|规则和其他奖励信号|兼顾推理、可用性与安全|\n\n一个容易被忽略的细节是，报告在第三段使用约 80 万条整理后的样本重新微调 V3-Base。知识也能通过生成并筛选的数据传给另一个起点。不要把流程画成一个模型检查点始终往前训练。'],
['做一道分组奖励题','同一个问题采出四次，分数是 1、1、0、0。均值 0.5，按总体标准差 0.5 标准化，四个相对优势是 +1、+1、−1、−1。GRPO 用组内相对表现提供学习信号。实际目标还涉及概率比、裁剪等约束。全对与全错的组都缺乏组内差异，不能仅凭平均奖励判断还能学到多少。'],
['蒸馏后如何判断是否值得部署','报告还用整理后的数据微调了 Qwen、Llama 系列的学生模型。比较教师和学生时，先固定评测集、解码设置和总生成预算，再记录首答正确率、平均输出长度、尾延迟及失败类型。把同一题尝试十次后只要有一次正确的结果，和只能尝试一次的系统直接比，会高估实际收益。']
],links:['3-4','3-5','5-1']}
];
cases.push(...window.coding,...window.systemDesign,...window.advanced);
const tracks=[
 ['预训练与模型算法',[1,2,3],'先推导注意力和交叉熵，再做数据与并行设计。闭卷写出张量形状，估算训练开销，解释损失突增的排查顺序。',[3,4,9,10,7,0,1]],
 ['后训练与对齐',[1,3,5],'给出监督样本、偏好对和可验证奖励各一例。解释三类目标优化什么，再设计一组能发现能力退化的对照。',[2,0,4]],
 ['推理与系统工程',[1,2,4],'按模型配置手算权重、缓存和并发边界。用首字、逐词延迟与吞吐定位瓶颈，给出压测、降级和回滚标准。',[5,11,12,7,1]],
 ['应用与 Agent',[1,4,5,6],'画出从检索到工具回执的时序图，指出权限校验位置。用一次失败轨迹区分召回、生成和执行错误，设计消融实验。',[6,18,19,5,8]]
];
function caseList(group=[0,1,2]){return '<div class="mini-grid">'+group.map(i=>cases[i]?`<a class="case" href="#case/${i}"><div class="eyebrow">${i<3?'技术报告':'进阶实战'} / ${pad(i+1)}</div>${icon('ext')}<h3>${cases[i].title}</h3><p>${inline(cases[i].sub||cases[i].lead)}</p></a>`:'').join('')+'</div>'}
function casePage(id){
 const a=cases[id],story=storyIds.includes(+id),arr=story?storyIds:[3,4,5,6,7],next=arr[arr.indexOf(+id)+1],back=story?'stories':'practice',caption=story?'工程案例':'面试练习';main.innerHTML=`<div class="wrap narrow prose">${crumb(`<a href="#${back}">${caption}</a>`)}${story?`<div class="eyebrow org">${storyInfo[id]?.[0]||a.org}</div>`:''}<h1>${a.title}</h1><p class="lead">${inline(a.lead)}</p>${({'3':['attention.py'],'4':['attention.py','train_mini.py'],'6':['mini_rag.py']}[id]||[]).map(file=>`<a class="btn" download href="${file}">下载 ${file}</a> `).join('')}${a.sections.map(([h,p])=>`<h2>${h}</h2>${markdown(p)}`).join('')}<h2>原文与延伸阅读</h2>${refs(a.refs||[[a.title+' · 论文原文',a.url]])}${(a.links||[]).map(k=>`<a class="ref" href="#read/${k}">回到课程 · ${byId(k).title} ${icon('right')}</a>`).join('')}<div class="pager"><a href="#${back}">${icon('left')}${caption}</a>${next!==undefined?`<a href="#case/${next}">下一篇 · ${cases[next].title} ${icon('right')}</a>`:''}</div></div>`
}
function question(l){
 let [q,a,f,b]=l.interview;return `<div class="qa"><div class="eyebrow">${l.id}　${titles[l.c]}</div><h3>${inline(q)}</h3><details><summary>参考作答</summary>${markdown(a)}</details><details><summary>继续追问</summary><h3>${inline(f)}</h3><details><summary>追问解析</summary>${markdown(b)}</details></details>${followupReview(l)}<div class="ratings">${['待复习','已掌握'].map((s,i)=>`<button data-rate="${l.id}" data-score="${i+1}" class="${data.ratings[l.id]===i+1?'chosen':''}">${s}</button>`).join('')}${current?'':`<a href="#read/${l.id}/interview" class="link">回看原课 ${icon('right',15)}</a>`}</div></div>`
}
function practice(id){
 const track=tracks.find((_,i)=>id==='job'+i),isChapter=chapters.includes(+id),all=!isChapter&&!track&&!['review','master','cases'].includes(id);
 const selected=lessons.filter(l=>track?track[1].includes(l.c):isChapter?l.c===+id:id==='review'?data.ratings[l.id]===1:id==='master'?data.ratings[l.id]===2:true);
 const chip=(slug,t)=>`<a class="${id===slug||!slug&&all?'chosen':''}" href="#practice${slug?'/'+slug:''}">${t}</a>`;
 main.innerHTML=intro('面试练习','每组从一个常见问题开始，再追问实现和取舍。先用 90 秒讲出你的判断和验证方法。遇到引用课内算例的题，点「回看推导」即可定位原题条件。')+`<div class="filters">${chip('','全部题目')}${tracks.map(([name],i)=>chip('job'+i,name)).join('')}${chip('cases','进阶专题')}${chip('review','待复习')}${chip('master','已掌握')}</div>`+
 (id==='cases'?caseList([3,4,5,6,7,8]):`<div class="role panel"><strong>${track?track[0]+' · 自测标准':'如何准备这一轮'}</strong><p>${track?track[2]:'第一轮按章节查基础，第二轮按目标岗位练追问，第三轮做手写代码和系统设计。最后用实际跑过的数据复盘一个项目，说明基线、失败原因、改动和效果。'}</p>${(track?track[3]:[3,4,5,6,7,8]).filter(i=>cases[i]).map(i=>`<a href="#case/${i}" class="link">${cases[i].title} ${icon('ext',15)}</a>`).join('')}</div>
 ${all||isChapter?`<div class="filters">${chapters.map(c=>chip(String(c),pad(c)+' '+titles[c])).join('')}</div>`:''}
 <div class="section-title"><h2>${selected.length} 组面试练习</h2>${selected.length?'<button class="btn" id="draw">随机抽题</button>':''}</div>
 <div id="pool">${selected.map(question).join('')||empty('还没有标记。先在题目下方选择「待复习」或「已掌握」。')}</div>`)+'</div>';
 if($('#draw')){let last;$('#draw').onclick=()=>{let choices=selected.length>1?selected.filter(l=>l!==last):selected;last=choices[Math.floor(Math.random()*choices.length)];modal(question(last),'随机抽题')}}
}
