'use strict';
// Controls are [label, initial value, min, max, step] or [label, index, options].
function softmax(z){const m=Math.max(...z),v=z.map(x=>Math.exp(x-m)),s=v.reduce((a,b)=>a+b,0);return v.map(x=>x/s)}
const pct=x=>(100*x).toFixed(1)+'%';
const stats=(...values)=>'<div class="stats">'+values.map(([k,v])=>`<span><b>${v}</b>${k}</span>`).join('')+'</div>';
const bar=(label,x,v=pct(x),color='var(--blue)')=>`<div class="bar"><span>${label}</span><i style="width:${Math.min(100,100*x)}%;background:${color}"></i><b>${v}</b></div>`;
const flow=(...items)=>'<div class="flow">'+items.map(x=>'<b>'+x+'</b>').join(' → ')+'</div>';
const labs=[
{id:'1-1',title:'预测下一个词元',desc:'每次选一个词，看前文怎样改变下一步的概率。',tip:'每条路径都是事先给定的教学分布。真实模型会根据全部可见前文算出分数，再转成概率。选择低概率词也可能得到合理的句子。',interactive:'next'},
{id:'1-2',title:'学合并规则，再给新句子编码',desc:'先保留两轮规则，试试重复三次的「书馆」。再改成四轮，比较同一句话的编号。',tip:'每条短语单独计数。训练轮数决定加载哪一版分词器，换例句只会使用这版规则。这里按字起步，编号沿用课内的自编词表。',controls:[['训练轮数',2,0,4,1]],draw(round,selected=0){
 const phrases=['图书馆','图书馆','图书馆','图书室','图书室','书馆'];
 const samples=['书馆书馆书馆','图书馆开吗？','图书室','图书馆书馆'];
 const ids={图:0,书:1,馆:2,开:5,吗:6,'？':7,室:8};
 const merge=(row,pair)=>{
   const out=[];
   for(let k=0;k<row.length;k++){
     if(row[k]+'＋'+row[k+1]===pair)out.push(row[k]+row[++k]);
     else out.push(row[k]);
   }
   return out;
 };
 let corpus=phrases.map(x=>[...x]),rules=[];
 for(let i=0;i<round;i++){
   const counts=new Map();
   for(const line of corpus)for(let k=1;k<line.length;k++){
     const p=line[k-1]+'＋'+line[k];
     counts.set(p,(counts.get(p)||0)+1);
   }
   const [pair,freq]=[...counts].sort((a,b)=>b[1]-a[1])[0];
   const token=pair.replace('＋','');
   ids[token]=[3,4,9,10][i];rules.push({pair,token,freq});
   corpus=corpus.map(line=>merge(line,pair));
 }
 // Replay the snapshot on a fresh input. No frequency information is used here.
 let row=[...samples[selected]];
 const tokens=xs=>xs.map(x=>'<span>'+x+'</span>').join('');
 const trace=['<div><small>起始</small>'+tokens(row)+'</div>'];
 rules.forEach(({pair},i)=>{
   const result=merge(row,pair);
   if(result.length<row.length)trace.push('<div><small>规则 '+(i+1)+'</small>'+tokens(result)+'</div>');
   row=result;
 });
 const steps=rules.map(({pair,token,freq},i)=>'↳ '+(i+1)+'　'+pair+' → <b>'+token+'</b>　'+freq+' 次').join('<br>');
 return `<div class="bpe">
  <div class="bpeLearn"><strong>① 从六条短语学规则</strong><div class="bpeTrain">图书馆 × 3　图书室 × 2　书馆 × 1</div>
  <div class="bpeRules">${steps||'还没有合并规则，保留单字。'}</div>
  <div class="bpeCount">总符号数 ${corpus.flat().length}　·　已固定 ${round} 条规则</div></div>
  <div class="bpeApply"><strong>② 用这版规则编码</strong>
  <div class="bpeChoices">${samples.map((s,i)=>'<button type="button" data-bpe="'+i+'" aria-pressed="'+(selected===i)+'">'+s+'</button>').join('')}</div>
  <div class="bpeTrace">${trace.join('')}<div><small>编号</small><b>[${row.map(w=>ids[w]).join(', ')}]</b></div></div>
  <div class="bpeWhy">${row.length} 个词元。${trace.length===1?'没有匹配的规则。即使「书馆」出现三次，也不会临时新增规则。':(selected===0?'第 4 条才允许合并「书＋馆」，每一处都用同一条规则。':'合并后再查编号。已合成一块的字，后面的规则不能把它拆开。')}</div></div></div>`;
}},

{id:'1-4',title:'看懂注意力热力图',desc:'切换因果掩码，看看哪些词可以彼此传递信息。',tip:'横向读每一行。每个查询位置把权重分给可见的键，整行约为 100%。灰色格子被屏蔽。分数是教学设定，颜色不等于因果解释。',controls:[['可见范围',0,['因果掩码','不加掩码']],['匹配分数的倍率',1,.2,3,.1]],draw(mask,scale){
 const words=['图书馆','今天','几点','开','门'],scores=[[2,1,1,0,0],[1,2,2,0,0],[1,3,1,1,2],[3,1,1,1,2],[1,0,1,3,1]];
 return '<div class="heat"><small>Q ↓ K →</small>'+words.map(w=>'<span>'+w+'</span>').join('')+scores.map((r,i)=>'<span>'+words[i]+'</span>'+softmax(r.map((x,j)=>mask||j<=i?x*scale:-Infinity)).map(p=>p?`<span style="background:rgba(45,99,237,${.08+.92*p});${p>.57?'color:white':''}">${Math.round(p*100)}%</span>`:'<span class="locked">×</span>').join('')).join('')+'</div><p>'+(mask?'现在「今天」能看到后面的「几点」。若用它预测下一个词，训练会泄露答案。':'对角线右上方被遮住。「今天」只能读到自己和「图书馆」。')+'</p>'
}},
{id:'2-2',title:'动一次参数，损失怎么变？',desc:'调学习率，观察训练曲线在谷底收敛或来回震荡。',tip:'固定前文，只在两个候选中选择。样本里 A 占 80%，B 占 20%。每一步用全部样本更新一个分数 z，梯度为 p(A) − 0.8。这里的学习率只适用于这个算例。',controls:[['学习率 η',2,.1,24,.1],['训练步数',12,1,40,1]],draw(eta,n){
 let z=-2,p,L=[];for(let i=0;i<=n;i++){p=1/(1+Math.exp(-z));L.push(Math.log1p(Math.exp(z))-.8*z);if(i<n)z-=eta*(p-.8)}
 let max=Math.max(...L)*1.1,points=L.map((v,i)=>(20+460*i/n)+','+(135-120*v/max)).join(' ');
 return stats(['预测 A',pct(p)],['平均交叉熵',L.at(-1).toFixed(3)],['当前梯度',(p-.8).toFixed(3)])+`<svg viewBox="0 0 500 160" role="img" aria-label="各步的交叉熵变化"><path d="M20 8V135H485" fill="none" stroke="var(--muted)"/><path d="M20 ${135-120*.5004024/max}h460" stroke="#ef9329" stroke-dasharray="4 5"/><polyline points="${points}" stroke="var(--blue)" stroke-width="3" stroke-linejoin="round" fill="none"/><g fill="var(--muted)" font-size="13"><text x="25" y="12">损失</text><text x="16" y="154">0</text><text x="430" y="154">第 ${n} 步</text></g></svg><p>橙色虚线是理论最低值，约 0.500。把学习率调到 20，观察更新跨过最佳位置时会发生什么。</p>`
}},
{id:'2-4',title:'多卡训练显存预算',desc:'同样的参数量，切分优化器、梯度或权重会省多少？',tip:'按十进制 GB 估算 16 位参数、16 位梯度、32 位主副本和 Adam 两组 32 位状态。假设完全均分，忽略激活值、临时聚合、通信缓存等开销，结果是静态下界。',controls:[['模型参数量（十亿）',7,1,80,1],['数据并行卡数',3,['1','2','4','8','16','32','64']]],draw(n,i){
 const d=2**i;return [16,4+12/d,2+14/d,16/d].map((x,j)=>bar(['副本','ZeRO-1','ZeRO-2','ZeRO-3'][j],x/16,(n*x).toFixed(2)+' GB')).join('')+`<p>每卡一份完整副本要 ${16*n} GB。ZeRO-3 需要在计算前临时取回一层的参数，按 ${d} 卡平分后的数字不能直接当峰值。</p>`
}},
{id:'3-2',title:'LoRA 参数计算器',desc:'试试增大秩，看看一个大矩阵要更新多少个数字。',tip:'一个输出维度 m、输入维度 n 的线性层，增量矩阵 BA 只有 r(m+n) 个可训练参数。忽略偏置。底座仍占内存，激活值和推理工作量也不能按这个比例缩小。',controls:[['输入维度 n',4096,1024,12288,1024],['输出维度 m',4096,1024,12288,1024],['秩 r',16,4,512,4]],draw(n,m,r){
 const full=n*m,delta=r*(m+n);return stats(['全量参数',full.toLocaleString('en-US')],['可训练增量',delta.toLocaleString('en-US')],['增量占比',(100*delta/full).toFixed(3)+'%'])+flow('输入 '+n,'A 压缩到 '+r,'B 映射到 '+m,'加回原输出')+'<p>试把秩翻倍。可训练参数翻倍，能表达的增量方向更多，任务效果还要靠验证集判断。</p>'
}},
{id:'3-3',title:'DPO 在比较什么？',desc:'改变偏好差距，观察参考模型怎样影响训练信号。',tip:'差距是整段首选回答与落选回答的对数概率之差。标准 DPO 单对损失为 log(1 + exp(−β × 相对差距))。它衡量的是相对于参考模型的变化。',controls:[['策略模型差距',2,-8,8,.5],['参考模型差距',0,-8,8,.5],['系数 β',.5,.1,2,.1]],draw(a,b,beta){
 const t=(a-b)*beta;return stats(['相对差距',(a-b).toFixed(1)],['偏好模型概率',pct(1/(1+Math.exp(-t)))],['单对损失',Math.log1p(Math.exp(-t)).toFixed(3)])+'<p>保持策略模型不动，将参考模型差距调成与它一致。此时概率为 50%，即使两个模型都给首选回答更高的分数。</p>'
}},
{id:'4-2',title:'温度与 Top-p 采样',desc:'调整温度和候选范围，比较生成下一个词的概率。',tip:'对同一组候选分数先除以温度，再用 softmax 转成概率。取累计概率达到 Top-p 的最短降序前缀，最后重新归一化。固定教学分数仅为演示。',controls:[['温度 T',1,.1,2,.1],['Top-p',.95,.1,1,.01]],draw(t,top){
 let p=softmax([2.3,1.8,1,.2,-.7].map(x=>x/t)),sum=0;
 let keep=p.map(x=>{if(sum>=top)return 0;sum+=x;return x});
 return '<p>图书馆里很……</p>'+keep.map((x,i)=>bar(['安静','安逸','热闹','凉快','遥远'][i],x/sum)).join('')+'<p>保留 '+keep.filter(Boolean).length+' 个候选。降低温度后，高分词更占优势。提高温度也不会补充模型缺失的事实。</p>'
}},
{id:'4-3',title:'KV Cache 显存计算器',desc:'改变上下文长度与并发量，估算缓存的实际大小。',tip:'以 Qwen2.5-7B-Instruct 的 28 层、每头 128 维、BF16 为基准。实际架构有 4 个 KV 头。其余头数是假想对照。假设等长请求、无前缀共享，不计权重和工作区。',controls:[['每条已缓存词元',4096,512,32768,512],['并发请求',16,1,64,1],['KV 头数',1,['1 · MQA','4 · GQA','28 · MHA']]],draw(s,b,h){
 const heads=[1,4,28][h],bytes=2*28*heads*128*2;
 return stats(['每个词元',bytes/1024+' KiB'],['单请求',bytes*s/2**20+' MiB'],['全部缓存',(bytes*s*b/2**30).toFixed(3)+' GiB'])+`<p>2 份键值 × 28 层 × ${heads} 头 × 128 维 × 2 字节 × ${s} 个位置 × ${b} 条请求。把并发量翻倍，再把头数从 4 改为 28，比较两次增长。</p>`
}},
{id:'5-1',title:'准确率会骗人吗？',desc:'调节判定门槛，在误报与漏报之间做一次取舍。',tip:'模拟 100 个问题，其中 10 个需要人工复核。把需要复核视为正类。分数是假设值。选阈值要考虑漏报、误报的代价，并在独立测试集复验。',controls:[['送人工的最低分',.6,0,1,.05]],draw(t){
 const need=[95,92,90,81,77,73,64,59,47,29],normal=Array.from({length:90},(_,i)=>Math.floor(i*.8));let tp=need.filter(x=>x>=Math.round(100*t)).length,fp=normal.filter(x=>x>=Math.round(100*t)).length;
 return stats(['准确率',pct((tp+90-fp)/100)],['精确率',tp+fp?pct(tp/(tp+fp)):'无预测正例'],['召回率',pct(tp/10)])+bar('送审', (tp+fp)/100,tp+fp+' 题')+bar('漏报',(10-tp)/10,10-tp+' / 10','#ee8d26')+`<p>其中误报 ${fp} 题。把门槛拉到 1，看看一个需要复核的问题都抓不到时，准确率仍有多高。</p>`
}},
{id:'5-4',title:'检索到的就是证据吗？',desc:'切换过滤和重排，追查一条错误开放时间的来源。',tip:'这里用固定的模拟检索分和人工相关性分解释顺序。真实系统用检索器和重排模型算分。时效、权限等硬约束需要单独校验。',controls:[['候选数量 K',2,1,4,1],['策略',0,['按相似度','先过滤过期文档','过滤后取 K 条再重排']]],draw(k,mode){
 let docs=[['去年 · 新馆周日 18 点闭馆',.96,.05],['本月 · 老馆周日 20 点闭馆',.91,.1],['本月 · 新馆周日 21 点闭馆',.83,.99],['本月 · 新馆周六 22 点闭馆',.77,.3]];
 let rows=docs.slice(mode?1:0).slice(0,k);if(mode===2)rows.sort((a,b)=>b[2]-a[2]);return '<p><b>本月新馆周日几点闭馆？</b></p>'+rows.map((r,i)=>`<p>${i+1}. ${r[0]}　${r[mode===2?2:1].toFixed(2)}</p>`).join('')+`<p>${rows[0]===docs[2]?'首条直接支持 21 点，仍需把日期和馆名写入引用。':rows.includes(docs[2])?'正确证据已召回。试试重排，观察首位结果。':'候选里没有答案。扩大 K 或改进检索，单靠重排无法找回。'}</p>`
}},
{id:'6-1',title:'单步运行 Agent',desc:'模拟读者查书的请求，逐步观察选择、工具返回和停止条件。',tip:'这是可重复的状态机演示。真实系统中模型提出下一步，程序负责校验与执行。没有查到书时，系统不能凭空生成预约号。',interactive:'agent'},
{id:'6-2',title:'工具调用的权限关卡',desc:'换一组授权条件，看哪些操作会被执行器拦住。',tip:'场景为模拟预约。读取公开目录和写入预约有不同权限。真实服务还需防重复提交、记录结果、处理并发冲突，权限在服务端逐次核验。',controls:[['拟调用工具',1,['查目录','提交预约']],['身份',0,['游客','本人已登录','登录但非本人']],['本次预约确认',0,['未确认','已明确确认']],['库存',0,['可借','已借完']]],draw(tool,user,confirm,stock){
 const vals=['检查工具'],checks=[[user===1,'身份匹配','拒绝，缺少本人授权'],[confirm,'用户确认','等待用户确认'],[!stock,'库存可借','停止，库存不足']];
 if(!tool)return flow(...vals,'只读查询',stock?'已借完':'可借')+'<p>只读工具不会改动借阅记录。</p>';
 for(const [ok,yes,no] of checks){if(!ok)return flow(...vals,no)+'<p>本次没有写入。调整条件，看看下一关检查什么。</p>';vals.push(yes)}
 return flow(...vals,'模拟写入成功')+'<p>唯一的写入路径。订单结果应来自工具回执，不能由模型自行编造。</p>'
}}
];
function labCards(arr){return '<div class="mini-grid">'+arr.map(l=>`<a class="mini c${l.id[0]}" href="#labs/${l.id}"><div class="eyebrow">${icon('lab',18)} LAB ${pad(labs.indexOf(l)+1)}</div><h3>${l.title}</h3><p>${l.desc}</p><span class="link">动手试试 ${icon('right',16)}</span></a>`).join('')+'</div>'}
function experiment(l){
 return `<div class="box"><div class="eyebrow">${icon('lab')}交互实验 ${pad(labs.indexOf(l)+1)}</div><h3>${l.title}</h3><p>${l.desc}</p>${l.controls?`<div class="controls">${l.controls.map(([t,x,min,max,step])=>`<label>${t} ${Array.isArray(min)?`<select>${min.map((o,i)=>`<option value="${i}" ${i===x?'selected':''}>${o}</option>`).join('')}</select>`:`<output>${x}</output><input type="range" value="${x}" min="${min}" max="${max}" step="${step}">`}</label>`).join('')}</div>`:''}<div class="chart" aria-live="polite"></div><button class="link reset">${icon('rotate',16)} 重置实验</button><p class="hint">${l.tip}</p></div>`
}
function bindLab(l){
 const chart=$('.chart'),ctrl=$$('.controls input,.controls select');let step=0,branch=0;
 function draw(){
 if(l.interactive==='next'){
 const history=chart.history||[],i=history.length;
 const seq=[['二','三','日'],['来','再','上午'],[['。','馆','借书'],['来','来借','来还书'],['来','来馆','来借书']][history[1]??0]];
 const dist=[[.60,.25,.15],[[.80,.15,.05],[.42,.50,.08],[.22,.08,.70]][history[0]??0],[[.70,.20,.10],[.55,.25,.20],[.36,.24,.40]][history[1]??0]];
 const probs=history.map((v,k)=>dist[k][v]);
 const result='图书馆周一闭馆，想借书请周'+history.map((v,j)=>seq[j][v]).join('');
 chart.innerHTML='<p><b>'+result+(i===3?'':'___')+'</b></p>'+
 (i?'<p class="trail">路径概率　'+probs.map(pct).join(' × ')+' = <b>'+pct(probs.reduce((x,y)=>x*y,1))+'</b></p>':'')+
 (i===3?'<p>已选三步。重置后换个开头，看看第二行的概率怎样变化。</p>':seq[i].map((s,j)=>bar(s,dist[i][j])).join('')+'<div class="choice">'+seq[i].map((s,j)=>'<button data-word="'+j+'">选「'+s+'」</button>').join('')+'</div>');
 $$('[data-word]').forEach(b=>b.onclick=()=>{chart.history=[...history,+b.dataset.word];draw()});return
 }
 if(l.interactive==='agent'){
 const steps=['读者想知道《算法图解》能否借到。','模型提出查询馆藏，执行器校验书名和读权限。',branch?'目录工具返回超时，没有得到库存。':'目录工具返回书号 B17，可借 2 本。',branch?'按策略重试一次，仍然超时。':'根据 B17 的回执，回答「目前可借 2 本，库存可能变化」。',branch?'达到重试上限，说明暂时无法确认，建议稍后重试。':'已回答查询，停止。读者没有要求预约。'];
 chart.innerHTML=`<div class="choice"><button class="${branch?'':'chosen'}">查询成功</button><button class="${branch?'chosen':''}">模拟超时</button></div>${steps.slice(0,step+1).map((s,i)=>`<p><strong>${['任务','决策','观察','响应','停止'][i]}</strong>　${s}</p>`).join('')}<button class="btn primary" id="step" ${step===4?'disabled':''}>${step===4?'已结束':'执行下一步'} ${icon('right')}</button>`;
 $$('.choice button',chart).forEach((b,i)=>b.onclick=()=>{branch=i;step=0;draw()});$('#step').onclick=()=>{step++;draw()};return
 }
 if(l.id==='1-2'){
   const e=ctrl[0];e.previousElementSibling.value=e.value;
   chart.innerHTML=l.draw(+e.value,branch);
   $$('[data-bpe]',chart).forEach(b=>b.onclick=()=>{
      branch=+b.dataset.bpe;draw();$('[data-bpe="'+branch+'"]',chart).focus({preventScroll:true})
   });return
 }
 chart.innerHTML=l.draw(...ctrl.map(el=>{if(el.tagName==='INPUT')el.previousElementSibling.value=el.value;return +el.value}));
 }
 ctrl.forEach(el=>el.oninput=draw);$('.reset').onclick=()=>{step=branch=0;chart.history=[];ctrl.forEach((el,i)=>el.value=l.controls[i][1]);draw()};draw()
}
function labPage(id){
 const l=labs.find(x=>x.id===id);
 if(l){main.innerHTML=`<div class="wrap narrow">${crumb('<a href="#labs">交互实验</a>')}${experiment(l)}<div class="pager"><a href="#labs">${icon('left')}所有实验</a><a href="#read/${l.id}/demo">对应课程 · ${byId(l.id).title} ${icon('right')}</a></div></div>`;bindLab(l)}
 else main.innerHTML=intro('交互实验',`${labs.length} 个可重复的小实验。先预测结果，再动手改一个参数，最后试着解释观察到的变化。计算都在浏览器内完成。`)+flowTeaser()+chapters.map(c=>`<h2>${pad(c)} · ${titles[c]}</h2>${labCards(labs.filter(l=>l.id[0]==c))}`).join('')+'</div>'
}
