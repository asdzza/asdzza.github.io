'use strict';
const dsEntries=[...dsField,...dsArch,...dsTrain,...dsServe,...dsInteractions].sort((a,b)=>a.id.localeCompare(b.id));
const dsById=id=>dsEntries.find(e=>e.id===id);
const dsStages=['','从文字、图片到一次预测','从随机初始化到基础权重','从基座到能完成任务的助手','从权重文件到并发服务','从一张成绩表到上线判断','从一次工具调用到交付'];
const dsGoals=['','说清一个词元走过哪些模块，为什么读和写的成本不同。','画出训练时间线，指出数据、数值和跨卡通信各自的瓶颈。','区分监督、奖励和教师分布，选对能纠正错误的训练信号。','盘点冷启动、显存、缓存与排队，给慢请求找到原因。','控制版本、预算和执行环境，解释一次分数变化。','用回执和环境状态验收，再把失败带回下一轮评测。'];
const dsExtra=window.dsOther||{};
const dsVersions=[
 ['V2','先缩小每个位置','多个头的键和值共用压缩表示。先学清「每条记录多宽」。','1-4','https://arxiv.org/abs/2405.04434'],
 ['V3','提高训练效率','稀疏专家、低精度、计算通信重叠与多词元辅助目标协同工作。','2-2','https://arxiv.org/abs/2412.19437'],
 ['R1','让结果可以验证','用可判定的任务给模型反馈，比较冷启动、强化学习与蒸馏。','3-4','https://arxiv.org/abs/2501.12948'],
 ['V3.2','只精读一部分历史','先给位置打粗分，再把大部分注意力计算花在候选里。','1-4',dsv32[1]],
 ['V4','沿长度压缩','在不同层用不同压缩率。远处看摘要，附近仍保留细节。','1-4',dsv4[1]],
 ['V4.1-Flash','让读入比逐词写出更轻','前后各 20 层分工，多层共享缓存和索引。可从首发报告复核训练细节。','4-3',dsHF],
 ['1017','独立的更新版本','配合 12 月的同表对照看进步，注意不同版本的基准测试。','5-1',dsHF+'-1017'],
 ['1214','减少工具往返','同样要写不少文字，让互不依赖的工具一起运行，缩短任务等待。','6-2',dsHF+'-1214']
];
const dsMark=()=>`<svg aria-hidden="true" width="38" height="38" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="m4 26 18 10 18-10v5L22 41 4 31Z" fill="#8ab4ff"/><path d="m4 18 18 10 18-10v5L22 33 4 23Z" fill="#c6dcff"/><path d="m4 13 18-10 18 10-18 10z" fill="var(--paper)"/><circle cx="22" cy="13" r="3.4" fill="#ffb031"/></svg>`;
function dsStrip(){
 return `<a class="dsstrip" href="#deepseek">${dsMark()}<span><small>贯穿案例</small><strong>DeepSeek V4.1-Flash</strong></span><span class="stripdesc">从零开始训练，一路追踪到推理部署与 Agent</span><b>读主线 ${icon('right',17)}</b></a>`
}
function dsTimeline(){
 return `<details class="lineage"><summary>${icon('next',16)} 各代模型解决了什么问题？<small>V2 → 1214</small></summary><p>这里按技术演进排列。每行是一项阅读重点，各代训练配方不能直接相加。</p>${dsVersions.map(([v,t,exp,id,url])=>`<div><b>${v}</b><div><a href="#deepseek/${id}">${t} ${icon('right',15)}</a><p>${exp}</p></div><a target="_blank" rel="noopener" href="${url}">原文 ${icon('ext',13)}</a></div>`).join('')}</details>`
}
function dsHub(){
 const last=dsById(data.dsLast);
 main.innerHTML=`<div class="wrap dshub">${crumb('DeepSeek 主线')}<header class="dstitle"><div class="eyebrow">${dsMark()} 技术报告精读　/　30 节</div>
 <h1>DeepSeek V4.1-Flash</h1><p>一个能读长文、看截图、调用工具的模型，是怎样训练和部署的？<br>从一次具体请求开始，追踪每个阶段的输入、技术选择和代价。</p>
 <div class="actions"><a class="btn primary" href="#deepseek/${last?.id||'1-1'}">${last?'继续读 '+last.id:'从第一节读起'} ${icon('right')}</a><a href="#read/1-1" class="btn">${icon('book')} 先学基础课</a></div></header>
 <div class="dswhy"><b>版本说明 · 2026 年 12 月 27 日核对</b><p>架构和训练以 9 月的<a target="_blank" rel="noopener" href="${dsHF}">首发报告</a>为依据。后续变化对照 <a target="_blank" rel="noopener" href="${dsHF+'-1017'}">1017</a> 和 <a target="_blank" rel="noopener" href="${dsHF+'-1214'}">1214</a> 两份模型卡及<a target="_blank" rel="noopener" href="${changeLog[1]}">官方更新日志</a>。未披露的机器规模与完整数据配方不做反推。</p></div>
 ${flowTeaser()}${dsTimeline()}
 <div class="dstabs">${chapters.map(c=>`<button data-jump="stage${c}">${pad(c)} ${titles[c]}</button>`).join('')}</div>
 ${chapters.map(c=>`<section class="stage c${c}" id="stage${c}"><div>${label(c)}<h2>${dsStages[c]}</h2><p>${dsGoals[c]}</p></div><div>${inCh(c).map(l=>`<a href="#deepseek/${l.id}"><span>${l.c}.${l.i}</span><b>${dsById(l.id).title}</b>${icon('next',16)}</a>`).join('')}</div></section>`).join('')}
 <details class="lineage"><summary>本版复查 · 四个容易读错的地方</summary><p>用四道题检查是否把报告读成了可以迁移的知识。括号里的链接可以回到原课查证。</p>
 <p>① V3 用过 2,048 张 H800，能照此报价 V4.1 吗？<a class="link" href="#deepseek/2-4">对照训练条件</a></p>
 <p>② 两张同尺寸截图交换顺序，编号相同就代表输入相同吗？<a class="link" href="#deepseek/4-1">检查图像输入</a></p>
 <p>③ 890 MB 能放下一整套模型吗？缓存命中还要重算什么？<a class="link" href="#deepseek/4-3">拆开显存账单</a></p>
 <p>④ 论文里的强度 25 和接口里的 low 相同吗？<a class="link" href="#deepseek/5-2">核对调用版本</a></p></details>
 <div class="dswhy"><b>读完整条线后</b><p>用一张纸画出从图文样本、基础模型、后训练到模型服务和工具回执的全过程。每条箭头旁写明一个可能的失败原因、一个指标和一种验证办法。</p><a class="link" href="#practice">分岗位练习 ${icon('right')}</a></div></div>`;
}
function dsVisual(id){
 if(id==='1-1')return `<figure class="dsfig"><figcaption>一次提问会经过哪些地方？</figcaption><div class="dsflow">${['图文资料','编码成数字','模型预测','程序查库存','带回结果','生成答复'].map((t,i)=>`${i?icon('right',15):''}<span>${t}</span>`).join('')}</div><p>训练改变模型里的数字。查询库存发生在用户提问之后，由外部程序执行。</p></figure>`;
 if(id==='1-4')return `<figure class="dsfig"><figcaption>同一套网络，两种计算路径</figcaption><div class="ced"><b>读长输入</b><span>前 20 层</span><span>末尾重放 ≤ 128 个位置</span><b>逐词生成</b><span>前 20 层</span><span>后 20 层</span></div><p>长输入的大量旧位置省去逐层运行后半段。后半段需要的全局记录从编码器末层输出构造，近期局部状态单独处理。列宽表示层数，不能当成实际耗时。</p></figure>`;
 if(id==='2-3')return `<figure class="dsfig" data-interact="schedule"><figcaption>把训练进度拖到 28T、34T 和 40T</figcaption><label>已读词元数 <output></output><input aria-label="主干已读万亿词元数" type="range" min="0" max="45" value="34" step="0.1"></label><div class="dstime"><i></i><span style="width:62.222%">预热与平台期</span><span style="width:26.667%">衰减</span><span style="width:11.111%">收尾</span></div><div class="dsresult" aria-live="polite"></div><p>1T 是一万亿。时间轴按累计训练词元等比例绘制。前 2,000 步约为 0.20T，处于左侧短暂预热区。</p></figure>`;
 if(id==='4-3')return `<figure class="dsfig" data-interact="cache"><figcaption>只算全局 KV，先别把权重加进来</figcaption><label>每条请求的词元数 <output></output><input type="range" min="10000" max="1000000" step="10000" value="1000000"></label><label>等长、无共享请求 <output></output><input type="range" min="1" max="64" value="1"></label><div class="dsresult" aria-live="polite"></div><p>采用首发报告的 890 字节口径与十进制容量单位。未计最近窗口、分配余量、权重和工作区。</p></figure>`;
 if(id==='4-5')return "<figure class=\"dsfig\" data-interact=\"route\"><figcaption>下一条请求还该交给 A 吗？</figcaption><label>A 正处理的请求数 <output></output><input type=\"range\" min=\"0\" max=\"48\" step=\"1\" value=\"13\"></label><label>B 正处理的请求数 <output></output><input type=\"range\" min=\"0\" max=\"32\" step=\"1\" value=\"8\"></label><div class=\"dsresult\" aria-live=\"polite\"></div><p>假设只有 A 的前缀命中达到要求，两台都能接入，本次候选为 B。请求数为教学输入。试试把 A 从 13 调到 12。</p></figure>";
 if(id==='5-2')return `<figure class="dsfig"><figcaption>同一任务，对照两个思考强度下的成功率</figcaption><div class="dslegend"><span>强度 25</span><span>强度 100</span></div>${[['八项推理平均',67.1,76.3],['DeepSWE v1.1',66,74.2],['Terminal-Bench 2.1',82.4,90.6]].map(([t,lo,hi])=>`<div class="dsbars"><b>${t}</b>${[lo,hi].map(x=>`<div><i style="width:${x}%"></i>${x.toFixed(1)}%</div>`).join('')}</div>`).join('')}<p>柱长从 0% 起算。数据来自首发报告图 9 及第 34 页说明，未对中间强度做插值。</p></figure>`;
 if(id==='6-2')return `<figure class="dsfig" data-interact="wait"><figcaption>哪条依赖决定了等待时间？</figcaption><label class="dsdep"><input type="checkbox"> 只有东馆满了才允许查西馆</label><div class="dsresult" aria-live="polite"></div><p>演算假定东馆确实已满，步行查询独立，只统计工具等待，不含排队和模型计算时间。</p></figure>`;
 return '';
}
function drawDS(f){
 const fields=$$('input',f),[x,y]=fields.map(el=>+el.value);
 $$('output',f).forEach((o,i)=>o.textContent=Number(fields[i].value).toLocaleString('zh-CN')+(f.dataset.interact==='schedule'?' T':''));
 const out=$('.dsresult',f);
 if(f.dataset.interact==='schedule'){
 $('.dstime i',f).style.left=x/45*100+'%';
 out.innerHTML=`<strong>${x<34?'64K':'1M'} 窗口 · ${x<28?'视觉编码器主体冻结':'视觉编码器参与更新'}</strong><span>${x<.2012?'学习率线性上升':x<28?'基础学习率维持 0.00026':x<40?'基础学习率从峰值做余弦衰减':'基础学习率维持 0.000026'}。还剩 ${+(45-x).toFixed(1)}T 训练词元。</span>`;
 }else if(f.dataset.interact==='route'){
 const send=x>1.5*y&&x>y+4;
 out.innerHTML='<strong>prefer 选 A　·　balanced 选 '+(send?'B':'A')+'</strong><span>门槛一　'+y+' × 1.5 = '+(1.5*y)+'　'+(x>1.5*y?'超过':'未超过')+'</span><span>门槛二　'+y+' + 4 = '+(y+4)+'　'+(x>y+4?'超过':'未超过')+'</span><span>'+(send?'两个条件都满足，给 B 重新计算前缀。':'尚未同时超过两道门槛，留在 A 复用前缀。')+'</span>';
 }else if(f.dataset.interact==='cache'){
 const bytes=x*y*890;out.innerHTML=`<strong>${(bytes/1e6).toLocaleString('zh-CN',{maximumFractionDigits:2})} MB · ${(bytes/2**30).toFixed(3)} GiB</strong><span>${x.toLocaleString('zh-CN')} × ${y} × 890 = ${bytes.toLocaleString('zh-CN')} 字节</span>`
 }else{
 const blocked=fields[0].checked;
 out.innerHTML=`<strong>全部返回需 ${blocked?'2.0':'1.2'} 秒</strong>${[['东馆',0,1.2],['西馆',blocked?1.2:0,.8],['步行',0,.5]].map(([t,start,d])=>`<div class="dswait"><b>${t}</b><div><i style="margin-left:${start*50}%;width:${d*50}%">${d}s</i></div></div>`).join('')}<span>${blocked?'西馆等东馆返回后才能开始，步行查询可以先做。':'三项同时出发，最后等的是东馆。'}</span>`
 }
}
function bindDS(){
 $$('[data-interact]').forEach(f=>{drawDS(f);f.oninput=()=>drawDS(f)});
 const root=$('.dsarticle article,.dsinset');
 if(root)dsInlineTerms(root);
}
function dsInlineTerms(root){
 const id=location.hash.split('/')[1], seen=new Set(),dict=new Map();
 const local=t=>t.l.id===id?2:t.l.c===Number(id?.[0])?1:0;
 for(const t of terms){
   for(const key of [...t.key.split(' / '),t.name]){
     if(!key||key.length<2||key.length>21||/[（(，；。]/.test(key)||/^[a-z]{2,3}$/.test(key))continue;
     const k=key.toLowerCase();
     if(!dict.has(k)||local(dict.get(k))<local(t))dict.set(k,t);
   }
 }
 const keys=[...dict.keys()].sort((a,b)=>b.length-a.length);
 const tokens=new RegExp(keys.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'gi');
 for(const p of $$('section>p,.dsother>p',root)){
   const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);let node;
   scan:while(node=walker.nextNode()){
     if(node.parentElement.closest('code,button,a'))continue;
     for(const m of node.data.matchAll(tokens)){
       const word=m[0],t=dict.get(word.toLowerCase());
       if(seen.has(t.key.toLowerCase())||word==='Zero')continue;
       if(/^[a-z0-9]/i.test(word)&&(/[a-z0-9_]/i.test(node.data.charAt(m.index-1))||/[a-z0-9_]/i.test(node.data.charAt(m.index+word.length))))continue;
       if(!/^[a-z0-9]/i.test(word)&&word.length===2&&local(t)<2)continue;
       const btn=document.createElement('button');btn.className='dsword';btn.textContent=word;
       btn.setAttribute('aria-label','解释术语 '+word);btn.setAttribute('aria-haspopup','dialog');
       btn.onclick=()=>modal('<div class="dsdefinition"><strong>'+esc(t.name)+'</strong>'+markdown(t.def)+'</div>','术语速查 · '+esc(t.key));
       const part=node.splitText(m.index);part.splitText(word.length);part.replaceWith(btn);seen.add(t.key.toLowerCase());break scan;
     }
   }
 }
}
function dsIndex(id){return dsEntries.findIndex(e=>e.id===id)}
const dsType=id=>({'3-2':'下游适配推演','3-3':'方法对照','5-1':'版本对照','5-2':'报告数据解读','5-3':'1214 开源实现','5-4':'跨模型对照','5-5':'边界测试设计','6-2':'1214 服务更新','6-5':'综合验收'}[id]||'首发报告精读');
function dsHeading(e,level){
 return `<div class="dslabel"><a href="#deepseek">DeepSeek 主线</a><span>${pad(dsIndex(e.id)+1)} / 30</span><small>${dsType(e.id)}</small></div><h${level}>${e.title}</h${level}><p class="dssummary">${inline(e.summary)}</p>`
}
function dsBody(e,standalone){
 const more=dsExtra[e.id],level=standalone?2:3,insert={'4-3':2,'4-5':2,'1-4':2,'5-2':1,'6-2':1,'2-3':1}[e.id]??0;
 const html=e.sections.map(([t,s],i)=>`<section><h${level}>${t}</h${level}>${markdown(s)}${i===insert?dsVisual(e.id):''}</section>`).join('');
 return html+(more?`<div class="dsother"><div class="eyebrow">同题异解</div><h${level}>${more.title}</h${level}>${markdown(more.body)}${refs(more.refs)}</div>`:'')+
 `<details class="dscheck"><summary>${icon('next',16)}<span><small>合上报告，试着回答</small>${inline(e.check[0])}</span></summary>${markdown(e.check[1])}</details><p class="dstake">${inline(e.take)}</p>
 <details class="dsrefs" ${standalone?'open':''}><summary>${icon('next',16)}查看依据 · ${e.refs.length} 处引用</summary>${refs(e.refs)}</details>`;
}
function dsInset(l){
 const e=dsById(l.id);
 return `<section id="deep" class="dsinset">${dsHeading(e,2)}${flowShort(e.id)}<details class="dsfold"><summary>${icon('next',17)} <span>在本节展开精读</span></summary>${dsBody(e,false)}</details><a class="link dsalone" href="#deepseek/${e.id}">沿主线单独阅读 ${icon('right',16)}</a></section>`
}
function dsArticle(e){
 data.dsLast=e.id;save();
 const index=dsIndex(e.id),l=byId(e.id),pr=dsEntries[index-1],nx=dsEntries[index+1];
 main.innerHTML=`<div class="wrap dsarticle prose">${crumb('<a href="#deepseek">DeepSeek 主线</a>　/　'+titles[l.c])}
 <article>${dsHeading(e,1)}<a class="dsbasic" href="#read/${l.id}">${icon('book',17)} 先补基础　${l.id} · ${l.title} ${icon('right',16)}</a>
 ${flowShort(e.id)}${dsBody(e,true)}<details class="dsrefs"><summary>${icon('next',16)} 本篇术语</summary>${gloss(terms.filter(t=>t.l===l),false)}</details>
 <details class="dsrefs"><summary>${icon('next',16)} 我的笔记 · 与基础课共享</summary>${notepad(l)}</details>
 <div class="pager"><a href="${pr?'#deepseek/'+pr.id:'#deepseek'}">${icon('left')} ${pr?'上一篇':'主线目录'}</a><a href="${nx?'#deepseek/'+nx.id:'#practice'}">${nx?'下一篇 · '+nx.title:'面试练习'} ${icon('right')}</a></div></article></div>`;
 bindDS();
}
