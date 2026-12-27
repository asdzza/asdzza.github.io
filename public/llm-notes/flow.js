'use strict';
window.flows=Object.create(null);
const flowIds=['mla','csa','engram','moe','zero','lora','replay','rag','tools'];
const flowGroups={
 mla:['1-4','MLA','把多头的历史压成一份'],csa:['1-4','CSA2','从百万位置里挑出重点'],
 engram:['1-3','Engram','用短语查出 24 行向量'],moe:['1-5','MoE','跟踪一次专家分配'],
 zero:['2-4','ZeRO','多张卡怎样分摊训练状态'],lora:['3-2','LoRA','低秩支路如何改变输出'],
 replay:['4-3','CED','长输入只在末尾重放'],rag:['5-4','RAG','先过滤还是先取前几名'],tools:['6-2','工具调用','谁决定最后的等待时间']
};
const flowFor=lessonId=>flowIds.filter(k=>flowGroups[k][0]===lessonId);
const fsvg=(d,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const playMark=(playing=false,size=16)=>fsvg(playing?'<path d="M6 5h4v14H6zm8 0h4v14h-4z" fill="currentColor" stroke="none"/>':'<path d="M6 4v16l13-8z" fill="currentColor" stroke="none"/>',size);
const flowNum=n=>n===0?'0':Math.abs(n)<.0001?Number(n.toPrecision(4)).toExponential():n.toLocaleString('zh-CN',{maximumFractionDigits:Math.abs(n)<1?6:3});
function flowLogo(id){
 const colors=['#3472ed','#0ba891','#ef9624'],i=flowIds.indexOf(id),a=colors[i%3],b=colors[(i+1)%3];
 let body='';
 if(i%3===0)body=[0,1,2].map(j=>`<path d="M5 ${7+j*12}h14q8 0 11 ${12-j*12}h9" fill="none" stroke="${a}" stroke-width="2"/><rect x="2" y="${3+j*12}" width="14" height="8" rx="2" fill="${a}"/>`).join('')+`<rect x="35" y="11" width="10" height="16" rx="3" fill="${b}"/>`;
 if(i%3===1)body=Array.from({length:20},(_,j)=>`<rect x="${3+j%5*8.5}" y="${3+Math.floor(j/5)*8.5}" width="7" height="7" rx="1.8" fill="${j===7||j===17?b:a}" opacity="${[0,6,7,11,17,19].includes(j)?1:.19}"/>`).join('');
 if(i%3===2)body=[0,1,2].map(j=>`<path d="m5 ${23-j*7} 18 -9 18 9 -18 10Z" fill="${j===1?b:a}" stroke="var(--paper)" stroke-width="1.5"/>`).join('');
 return `<svg width="45" height="38" viewBox="0 0 47 38" aria-hidden="true">${body}</svg>`
}
function flowShort(id){
 const list=flowFor(id);
 return list.length?`<div class="fquick">${list.map(k=>`<a href="#flow/${k}">${playMark()}${flowGroups[k][1]} 分步演示</a>`).join('')}<a href="#flow">全部动图 ${icon('right',14)}</a></div>`:'';
}
function flowTeaser(){
 return `<a class="flaunch" href="#flow">${flowLogo('mla')}<span><strong>看懂张量怎么流动</strong><small>MLA · CSA2 · Engram · 训练与部署</small></span><b>9 个动画 ${icon('right',16)}</b></a>`
}
function flowCards(keys){
 return `<div class="fcards">${keys.map(k=>{const [id,tag,desc]=flowGroups[k];return `<a href="#flow/${k}"><div>${flowLogo(k)}<span>${id} · ${esc(flows[k].tag)}</span>${playMark(false,21)}</div><h3>${desc}</h3><p>${esc(flows[k].sub)}</p></a>`}).join('')}</div>`
}
function flowHub(){
 main.innerHTML=`<div class="wrap fwrap">${crumb('<a href="#labs">交互实验</a>　/　分步动画')}<div class="fintro"><div class="eyebrow">代码与数据流　/　09 组</div><h1>看懂张量怎么流动</h1><p>把模型停在任意一行，跟着数字看输入如何变成输出。换一个参数，再算算哪部分开销发生了变化。</p><button class="btn" data-fhelp>读图入门　[1, 8, 512] 是什么意思？</button></div><h2>三条核心路径</h2>${flowCards(flowIds.slice(0,3))}<h2>从网络结构到应用</h2>${flowCards(flowIds.slice(3))}<div class="dswhy"><b>如何核对一次演算</b><p>先看源码版本、张量所在设备和基准条件。逐步图展示逻辑形状，图标大小仅用于示意。开销图用真实比例，每一项都能展开公式。全部在本地计算，无需下载模型。</p></div></div>`;
 $('[data-fhelp]').onclick=flowHelp;
}
function flowHelp(){
 modal(`<article class="fhelp"><h3>先按括号把数据摆好</h3><p>张量就是按多个方向排列的数。形状里的每个数字描述一个方向，称为一个轴。<b>[1, 8, 512]</b> 在下面这个例子里表示一条请求，八个位置，每个位置有 512 个数。</p>
 <div class="fhelpgrid">${Array.from({length:8},(_,i)=>`<div><small>位置 ${i+1}</small><span>${Array.from({length:12},()=>'<i></i>').join('')}</span>512 个数</div>`).join('')}</div><p>因此一共 1 × 8 × 512 = 4,096 个数。用 BF16 存储，每个数占 2 字节，总计 8,192 字节，即 8 KiB。图里的小格只表示分组。</p>
 <h3>维度变了，数据就变多了吗？</h3><p>把最后的 512 拆成 8 × 64，得到 [1, 8, 8, 64]，元素总数没变。若拿每行与一张 [512, 128] 的矩阵相乘，结果变成 [1, 8, 128]，这里真的做了计算。</p>
 <p>不同模型的轴顺序可能不同。看每篇的读图说明，再点带下划线的形状，展开它的元素个数。共享、分片和量化都会影响实际字节数。</p>
 <h3>怎样读开销图</h3><p>MAC 是一次乘法与累加，常按 2 次浮点运算（FLOPs）估算。1 MFLOP 为一百万次，1 GFLOP 为十亿次。GB 按 10⁹ 字节计，GiB 按 2³⁰ 字节计。运算量与存储量无法单独决定耗时。</p></article>`,'读图入门')
}
const fPlain=t=>esc(t??'');
function fMetric(m){
 const max=Math.max(m.a,m.b),pct=m.a>0?100*Math.abs(m.b-m.a)/m.a:0;
 const verb=m.b>m.a?'增加':'减少';
 const ratio=m.a===m.b?'不变':m.a===0?'增加 '+flowNum(m.b)+' '+m.unit:pct>1000?'变为 '+flowNum(m.b/m.a)+' 倍':verb+' '+(pct>=99.995&&pct<100?flowNum(pct):+pct.toFixed(pct<.1?5:2))+'%';
 return `<section class="fmeter"><h3>${inline(m.name)}<span>${ratio}</span></h3>${[[m.left,m.a],[m.right,m.b]].map(([lab,n])=>`<div class="fbar"><label>${fPlain(lab)}</label><b>${flowNum(n)} ${fPlain(m.unit)}</b><div><i style="width:${max?n/max*100:0}%"></i></div></div>`).join('')}<details><summary>${icon('next',15)} 查看计算过程</summary><p>${inline(m.formula)}</p></details></section>`;
}
function fMatrix(seed){
 const nx=seed===0?5:seed===1?4:6,ny=seed===0?3:4;
 return `<svg aria-hidden="true" width="51" height="42" viewBox="0 0 52 42"><g transform="translate(${(51-nx*7)/2},${(43-ny*7)/2}) skewY(-10)">${[2,1].map(i=>`<rect x="${2*i}" y="${2*i}" rx="3" width="${nx*7-1}" height="${ny*7-1}" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-opacity=".5"/>`).join('')}<rect width="${nx*7}" height="${ny*7}" rx="2" fill="var(--paper)"/>${Array.from({length:nx*ny},(_,i)=>`<rect style="--ci:${i%nx}" x="${i%nx*7}" y="${Math.floor(i/nx)*7}" width="6" height="6" rx="1" fill="currentColor" opacity="${.38+(i*7+seed)%5*.15}"/>`).join('')}</g></svg>`
}
function fNode(node,i,count){
 const [title,shape,note]=node,out=i===count-1;
 const axes=String(shape).trim().match(/^\[\s*(\d+(?:\s*,\s*\d+)*)\s*\]$/);
 let countLabel='';
 if(axes){
 const dims=axes[1].split(/,\s*/).map(Number),prod=dims.reduce((p,n)=>p*n,1);
 if(Number.isSafeInteger(prod))countLabel=dims.join(' × ')+' = '+flowNum(prod)+' 个元素';
 }
 return `<div class="fnode${out?' fout':''}" style="--i:${i}">${fMatrix(out?2:i%2)}<div><strong>${inline(title)}</strong>${note?`<small>${inline(note)}</small>`:''}</div>${countLabel?`<button class="fshape" aria-expanded="false" title="计算元素数" data-cnt="${countLabel}">${fPlain(shape)}</button>`:`<span class="fshape">${fPlain(shape)}</span>`}</div>`
}
function fStrip(s){
 if(!s)return '';
 return `<div class="fstrip"><b>${inline(s.label)}</b><div style="--cols:${s.cells.length}">${s.cells.map((val,i)=>`<span class="${s.active?.includes(i)?'lit':''}" style="--ci:${i}">${fPlain(val)}</span>`).join('')}</div>${s.note?`<small>${inline(s.note)}</small>`:''}</div>`
}
function fGraph(s,id,at,v){
 return `<div class="fgraph"><div class="ftiny"><span>${s.nodes.length>2?'输入与中间量':'输入'}</span><small>点形状算元素数</small></div>${s.nodes.slice(0,-1).map((n,i)=>fNode(n,i,s.nodes.length)).join('')}${fTransfer(id,at,s.op,v)}${fNode(s.nodes.at(-1),s.nodes.length-1,s.nodes.length)}${fStrip(s.strip)}</div>`;
}
function fDetail(s){
 return `<div class="fwhy">${inline(s.why)}</div><div class="fcode"><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${fPlain(s.source)} ${icon('ext',14)}</a><pre><code>${fPlain(s.code)}</code></pre></div><div class="fcost">${icon('light',19)}<p>${inline(s.cost)}</p></div>`
}
let stopFlow=()=>{};
function flowPage(id,pos){
 const def=flows[id],config=flowGroups[id];
 if(!def||!config||!flowIds.includes(id)){flowHub();return}
 const [from,tag]=config;
 const [step,query]=String(pos||'1').split('?'),params=new URLSearchParams(query);
 const v=Object.fromEntries(def.controls.map(c=>[c.key,c.options.find(o=>String(o[0])===params.get(c.key))?.[0]??c.value]));
 let res=def.build(v),at=Math.min(Math.max(0,(parseInt(step)||1)-1),res.steps.length-1),playing=false,timer=0;
 const next=flowIds[(flowIds.indexOf(id)+1)%flowIds.length];
 main.innerHTML=`<div class="wrap fwrap fpage">
 ${crumb('<a href="#flow">分步动画</a>　/　'+esc(def.tag))}
 <div class="fheading"><h1>${esc(def.title)}</h1><button data-fhelp>${icon('book',16)} 读图入门</button></div><p class="fsub">${inline(def.sub)}</p>
 <div class="fparams">${def.controls.map(c=>`<label><span>${fPlain(c.name)}</span><select data-control="${c.key}">${c.options.map(([x,label])=>`<option value="${x}" ${v[c.key]===x?'selected':''}>${fPlain(label)}</option>`).join('')}</select></label>`).join('')}<button data-freset>${icon('rotate',15)} 重置</button></div>
 <details class="fintrotext"><summary>${icon('next',16)} 读图约定与模型版本</summary><p>${inline(def.intro)}</p>${def.controls.filter(c=>c.hint).map(c=>`<p><strong>${esc(c.name)}</strong>　${inline(c.hint)}</p>`).join('')}</details>
 <div id="fplayer" class="fplayer">
 <div class="ftimeline">${res.steps.map((x,i)=>`<button data-step="${i}"><i>${i+1}</i><span>${fPlain(x.name)}</span></button>`).join('')}</div>
 <div class="fdeck">
 <div class="foperate"><button data-play></button><button data-prev aria-label="上一步">${icon('left',17)}</button><button data-next aria-label="下一步">${icon('right',17)}</button><label><select aria-label="每步停留时间" id="finterval"><option value="3000">3 秒</option><option value="7000" selected>7 秒</option><option value="14000">14 秒</option></select></label></div>
 <div class="fposition"><span></span><h2 aria-live="polite"></h2></div></div>
 <div class="frun"><i></i></div>
 <div class="fbody"></div>
 </div>
 <div class="funder"><span>连线仅示意流向，形状以数字为准。代码按教学步骤节选或改写。</span><button data-jump="faccount">比较开销 ${icon('next',14)}</button></div>
 <div class="fscene"></div>
 <div id="faccount"><h2>换一种做法，开销怎样变？</h2><div class="fmirror"></div><p class="fintrocalc"></p><div class="fmetrics"></div></div>
 ${flowResearch(id)}
 <details class="dscheck fcheck"></details>
 <details class="dsrefs" open><summary>${icon('next',16)} 源码与依据</summary>${refs(def.refs)}</details>
 <div class="fback"><a href="#read/${from}">${icon('book',16)} 回到基础课 · ${from}</a><a href="#deepseek/${from}">对应精读</a><a href="#flow">全部动画</a><a href="#flow/${next}">下一组 · ${flowGroups[next][1]} ${icon('right',15)}</a></div>
 </div>`;
 const root=$('.fpage'),q=s=>$(s,root),play=q('[data-play]'),prev=q('[data-prev]'),advance=q('[data-next]');
 q('.fmirror').innerHTML='<div class="fparams">'+q('.fparams').innerHTML.replaceAll('data-control=', 'data-mirror=')+'</div>';
 const stop=()=>{clearTimeout(timer);timer=0;playing=false;root.classList.remove('isplaying');q('.frun i').style.animation='none';play.innerHTML=playMark()+(at===res.steps.length-1?'重播':'播放')};
 stopFlow=()=>{stop();stopFlow=()=>{}};
 root.addEventListener('focusin',e=>{if(e.target.closest('.fscene,.fmetrics'))stop()});
 function updateURL(){
 const values=new URLSearchParams();
 for(const c of def.controls)if(v[c.key]!==c.value)values.set(c.key,v[c.key]);
 const str=values.toString();history.replaceState(null,'','#flow/'+id+'/'+(at+1)+(str?'?'+str:''));
 }
 function stepView(){
  const s=res.steps[at];q('.fposition span').textContent=pad(at+1)+' / '+pad(res.steps.length);
  q('.fposition h2').textContent=s.title;
  q('.fbody').innerHTML=fGraph(s,id,at,v)+`<div class="fdetail">${fDetail(s)}</div>`;
  prev.disabled=at===0;advance.disabled=at===res.steps.length-1;
  $$('[data-step]',root).forEach((el,i)=>{el.classList.toggle('past',i<at);if(i===at){el.setAttribute('aria-current','step');const bar=el.parentElement;bar.scrollLeft=el.offsetLeft-bar.clientWidth/2+el.offsetWidth/2}else el.removeAttribute('aria-current')});
  if(!playing)stop();
  else {play.innerHTML=playMark(true)+'暂停';root.classList.add('isplaying')}
  updateURL();
 }
 function renderAll(){
  stop();res=def.build(v);at=Math.min(at,res.steps.length-1);
  const expanded=$$('.fmeter details',root).map(d=>d.open);
  q('.fintrocalc').innerHTML=inline(res.limit);
  q('.fmetrics').innerHTML=res.metrics.map(fMetric).join('');
  $$('.fmeter details',root).forEach((d,i)=>d.open=!!expanded[i]);
  q('.fcheck').innerHTML=`<summary>${icon('next',16)}<span><small>关掉演示，试着回答</small>${inline(res.check[0])}</span></summary>${markdown(res.check[1])}`;
  customScene(id,res,v,q('.fscene'));stepView()
 }
 function run(){
  clearTimeout(timer);
  const ms=+q('#finterval').value,bar=q('.frun i');
  bar.style.animation='none';void bar.offsetWidth;bar.style.animation='fprogress '+ms+'ms linear';
  timer=setTimeout(()=>{if(!root.isConnected||document.hidden||dialog.open||at===res.steps.length-1){stop();return}at++;stepView();if(at===res.steps.length-1)stop();else run()},ms)
 }
 root.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.play!==undefined){if(playing){stop();return}if(q('#fplayer').getBoundingClientRect().bottom>innerHeight)q('#fplayer').scrollIntoView({block:'start'});if(at===res.steps.length-1)at=0;playing=true;stepView();run();return}
 stop();
 if(d.fhelp!==undefined)flowHelp();
 if(d.freset!==undefined){at=0;for(const c of def.controls){v[c.key]=c.value;q('[data-control="'+c.key+'"]').value=c.value;q('[data-mirror="'+c.key+'"]').value=c.value}renderAll()}
 if(d.prev!==undefined||d.next!==undefined||d.step!==undefined){at=d.step!==undefined?+d.step:at+(d.next===undefined?-1:1);stepView()}
 if(d.cnt){const box=b.closest('.fnode'),old=$('em',box);if(old)old.remove();else box.insertAdjacentHTML('beforeend','<em>'+esc(d.cnt)+'</em>');b.setAttribute('aria-expanded',String(!old))}
 };
 root.onchange=e=>{const key=e.target.dataset.control||e.target.dataset.mirror;if(key){let top=e.target.getBoundingClientRect().top;v[key]=+e.target.value;q('[data-control="'+key+'"]').value=v[key];q('[data-mirror="'+key+'"]').value=v[key];renderAll();if(e.target.dataset.mirror)window.scrollBy(0,e.target.getBoundingClientRect().top-top)}else if(e.target.id==='finterval'&&playing)run()};
 root.onkeydown=e=>{if(e.target.closest('select,input,textarea')||e.metaKey||e.ctrlKey||e.altKey)return;if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();(e.key==='ArrowLeft'?prev:advance).click()}};
 renderAll();
}

