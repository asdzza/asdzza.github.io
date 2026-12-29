'use strict';
// Each numbered lesson owns a single ordered set of paragraphs, examples and activities.
const lessonBlocks=l=>l.groups.flatMap(g=>g.blocks);
const lessonSources=l=>Array.from(new Map([...l.refs,...(l.accounts||[]).map(([name,url])=>["候选人面经 · "+name,url]),...lessonBlocks(l).flatMap(b=>b.flow?flows[b.flow].refs:[])].map(r=>[r[1],r])).values());
function jumpLink(id,g){return '#read/'+id+(g?'/'+g:'')}
function courseCopy(l){
 const pieces=[];
 l.groups.forEach((g,i)=>{
   const text=g.blocks.map(b=>[b.title,b.text,b.flow&&flows[b.flow].title,b.flow&&flows[b.flow].tag].filter(Boolean).join(' ')).join(' ');
   pieces.push({id:'g'+i,heading:g.heading,text:g.heading+' '+text+' '+(l.accounts||[]).filter(r=>r[2]===i).map(r=>r[0]+' '+r[3]).join(' ')});
 });
 return pieces
}
function inLessonResults(q,row){
 const found=[];
 for(const l of lessons){
   const exact=matches(q,l.title+' '+titles[l.c]);
   const parts=courseCopy(l),hit=parts.find(p=>matches(q,p.heading))||parts.find(p=>matches(q,p.text));
   if(exact||hit||matches(q,l.topics+' '+l.lead+' '+l.take+' '+l.tip+' '+l.check.join(' '))){
     const target=exact?null:hit;
     found.push([exact?0:1,row('课程',l.id+' · '+(target?target.heading:l.title),jumpLink(l.id,target?.id).slice(1))]);
   }
 }
 return found.sort((a,b)=>a[0]-b[0]).map(x=>x[1])
}
function sources(){
 main.innerHTML=intro('参考资料','按课程顺序查找原始论文、厂商报告、模型配置和开源代码。正文标注了示例假设，计算量估算与设备实测分开阅读。')+
 `<details class="lineage"><summary>${icon('next',15)}模型版本与资料范围</summary><p>资料核对至 2026 年 12 月 27 日。DeepSeek-V4.1-Flash 的架构与训练采用首发报告，后续变化参照 1017、1214 版模型卡和官方更新记录。未披露的训练集群配置与完整数据配方保持未知。</p></details>${dsTimeline()}${chapters.map(c=>`<h2>${pad(c)} · ${titles[c]}</h2>${inCh(c).map(l=>`<details class="dsrefs"><summary>${icon('next',15)}${l.id} · ${esc(l.title)}</summary><p class="hint">面经链接指向求职者的公开回忆，文中转述提问方向。解答和教学算例另行编写，具体岗位与轮次会有差异。</p>${refs(lessonSources(l))}<a class="link" href="#read/${l.id}">回到课程 ${icon('right',15)}</a></details>`).join('')}`).join('')}<h2>案例与延伸阅读</h2>${refs([['LLM Atlas · 阅读索引','https://zhoujx4.github.io/llm-atlas/'],...cases.flatMap(x=>x.refs||[[x.title,x.url]])])}</div>`;
}
function renderBlock(l,b){
 if(b.lab)return `<div id="demo">${experiment(labs.find(a=>a.id===l.id))}</div>`;
 if(b.flow)return `<div class="inlineFlow fwrap" id="motion-${b.flow}" data-animation="${b.flow}"></div>`;
 if(b.timeline)return dsTimeline();
 if(b.example!==undefined){
 const a=cases[b.example],org=storyInfo[b.example]?.[0]||a.org;
 return `<div class="fieldexample" id="ex${b.example}"><div>${icon('book',15)} ${esc(org)}</div><h3>${esc(b.title)}</h3>${markdown(b.text)}<details><summary>${icon('next',15)}查看案例细节与原始资料</summary>${a.sections.map(([h,s])=>`<h4>${esc(h)}</h4>${markdown(s)}`).join('')}${refs(a.refs||[[a.title,a.url]])}</details></div>`;
 }
 const anchor=b.key?' id="'+(b.key.startsWith('b')?'s'+b.key.slice(1):b.key)+'"':'';
 const h=b.title?`<h3>${esc(b.title)}</h3>`:'';
 const body=markdown(b.text)+(b.review?b.review.map(([id,k,q,a])=>`<details class="dscheck"><summary>${icon('next',16)}<span><small>${esc(titles[byId(id).c])}</small>${inline(q)}</span></summary>${markdown(a)}<a class="link" href="${jumpLink(id,k)}">回看第 ${id} 节的推导 ${icon('right',15)}</a></details>`).join(''):'');
 if(b.optional)return `<details class="optBlock"${anchor}><summary>${icon('next',15)}选读 · ${esc(b.title)}</summary>${body}</details>`;
 return `<div${anchor} class="studytext${b.compare?' compared':''}">${h}${body}${b.figure?dsVisual(l.id):''}</div>`;
}
const activePlayers=new Set();
// Keep the same working example when a reader switches between inline and wide views.
const flowPosition=new Map();
function clearPlayers(){activePlayers.forEach(stop=>stop());activePlayers.clear()}
function mountAnimation(root){
 const key=root.dataset.animation,model=flows[key],last=flowPosition.get(key);
 const v=Object.fromEntries(model.controls.map(x=>[x.key,last?.v[x.key]??x.value]));
 let a=model.build(v),i=last?.step||0,timer,auto=false;
 const find=s=>$(s,root);
 root.innerHTML=`<div class="animtitle"><span>${playMark(false,15)} 随堂演示　${esc(model.tag)}</span><a class="expandanim" href="#flow/${key}">宽屏查看 ${icon('ext',14)}</a></div><h3>${esc(model.title)}</h3><div class="fparams">${model.controls.map(c=>`<label><span>${esc(c.name)}</span><select data-choose="${c.key}">${c.options.map(([x,label])=>`<option value="${x}" ${v[c.key]===x?'selected':''}>${esc(label)}</option>`).join('')}</select></label>`).join('')}<button data-restart aria-label="重置动画">${icon('rotate',15)} 重置</button></div>
 <details class="fintrotext"><summary>${icon('next',16)}读图说明和计算条件</summary><p>${inline(model.intro)}</p>${model.controls.filter(c=>c.hint).map(c=>`<p>${inline(c.hint)}</p>`).join('')}<button class="link" data-explain>形状 [1, 8, 512] 怎样读？</button></details>
 <div class="fplayer"><div class="incontrols"><div class="foperate"><button data-run></button><button data-back aria-label="上一步">${icon('left',17)}</button><button data-forward aria-label="下一步">${icon('right',17)}</button></div><select aria-label="选择动画步骤" data-pickstep>${a.steps.map((s,n)=>`<option value="${n}">${n+1} / ${a.steps.length}　${s.name}</option>`).join('')}</select></div>
 <div class="frun"><i></i></div><div class="explainstep"></div>
 <details class="insidecode"><summary>${icon('next',14)}对照这一步的代码和开销</summary><div></div></details></div>
 <details class="incalc"><summary>${icon('next',14)}改参数，比较两种做法的开销</summary><div class="fscene"></div><div class="calcparams fparams"></div><p class="inlimit"></p><div class="fmetrics"></div><div class="inpaper"></div><details class="dscheck quickquiz"></details></details>`;
 find('.calcparams').innerHTML=find('.fparams').innerHTML.replaceAll('data-choose=', 'data-again=');
 const play=find('[data-run]'),from=find('[data-back]'),to=find('[data-forward]'),pick=find('[data-pickstep]'),bar=find('.frun i');
 const pause=()=>{clearTimeout(timer);auto=false;bar.style.animation='none';root.classList.remove('isplaying');play.innerHTML=playMark()+(i===a.steps.length-1?'重播':'播放')};
 activePlayers.add(pause);
 const draw=()=>{
  flowPosition.set(key,{step:i,v:{...v}});
  const s=a.steps[i];from.disabled=i===0;to.disabled=i===a.steps.length-1;pick.value=i;
  find('.explainstep').innerHTML=`<h4 aria-live="polite">${esc(s.title)}</h4>${fGraph(s,key,i,v)}<div class="fwhy">${inline(s.why)}</div>`;
  find('.insidecode>div').innerHTML=fDetail(s).replace(/^<div class="fwhy">[\s\S]*?<\/div>/,'');
  const params=new URLSearchParams();for(const c of model.controls)if(c.value!==v[c.key])params.set(c.key,v[c.key]);
  find('.expandanim').href='#flow/'+key+'/'+(i+1)+(params.size?'?'+params:'');
  if(!auto||to.disabled){pause();return}
  play.innerHTML=playMark(true)+'暂停';root.classList.add('isplaying');
  bar.style.animation='none';void bar.offsetWidth;bar.style.animation='fprogress 10s linear';
  timer=setTimeout(()=>{if(!root.isConnected||document.hidden||dialog.open||to.disabled){pause();return}i++;draw()},10000)
 };
 function refresh(){
  pause();a=model.build(v);i=Math.min(i,a.steps.length-1);
  pick.innerHTML=a.steps.map((s,n)=>`<option value="${n}">${n+1} / ${a.steps.length}　${esc(s.name)}</option>`).join('');
  find('.quickquiz').innerHTML=`<summary>${icon('next',15)}<span><small>根据演示回答</small>${inline(a.check[0])}</span></summary>${markdown(a.check[1])}`;
  find('.inlimit').innerHTML=inline(a.limit);
  const was=$$('.fmeter details',root).map(d=>d.open);
  find('.fmetrics').innerHTML=a.metrics.map(fMetric).join('');
  $$('.fmeter details',root).forEach((d,n)=>d.open=!!was[n]);
  find('.inpaper').innerHTML=flowResearch(key);
  customScene(key,a,v,find('.fscene'));draw();
 }
 root.onchange=e=>{
 const k=e.target.dataset.choose||e.target.dataset.again;
 if(k){
   const y=e.target.getBoundingClientRect().top;
   v[k]=+e.target.value;sync();refresh();
   if(e.target.dataset.again)window.scrollBy(0,e.target.getBoundingClientRect().top-y);
 }
 if(e.target===pick){pause();i=+pick.value;draw()}
 };
 root.onclick=e=>{
  const b=e.target.closest('button');if(!b){if(e.target.closest('summary'))pause();return}
  const d=b.dataset;
  if(d.run!==undefined){if(auto){pause();return}activePlayers.forEach(stop=>stop());if(to.disabled)i=0;auto=true;draw();return}
  pause();
  if(d.explain!==undefined)flowHelp();
  if(d.restart!==undefined){i=0;model.controls.forEach(c=>v[c.key]=c.value);sync();refresh()}
  if(d.back!==undefined||d.forward!==undefined){i+=d.back!==undefined?-1:1;draw()}
  if(d.cnt){const box=b.closest('.fnode'),old=$('em',box);if(old)old.remove();else box.insertAdjacentHTML('beforeend','<em>'+esc(d.cnt)+'</em>');b.setAttribute('aria-expanded',String(!old))}
 };
 function sync(){for(const c of model.controls)for(const field of ['choose','again'])find('[data-'+field+'="'+c.key+'"]').value=v[c.key]}
 sync();refresh()
}
// The same question is used in its lesson, in search results and in interview practice.
function probe(l,idx,inLesson){
 const [q,a,group]=l.followups[idx];
 const extra=inLesson?'':'<a class="link" href="'+jumpLink(l.id,'g'+group)+'">回看推导 · '+l.id+'　'+esc(l.groups[group].heading)+' '+icon('right',14)+'</a>';
 return '<details class="probe"'+(inLesson?' id="probe'+idx+'"':'')+'><summary><span class="probeTag">'+(inLesson?'面试追问':'追问 '+(idx+2))+'</span><span>'+inline(q)+'</span>'+icon('next',16)+'</summary><div class="explanation">'+markdown(a)+extra+'</div></details>';
}
function sourceLines(l,i){
 return (l.accounts||[]).filter(r=>r[2]===i).map(([name,url,group,topic])=>
   '<p class="sourceLine"><a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">面经 · '+esc(name)+' '+icon('ext',13)+'</a>'+esc(topic)+'</p>').join('');
}
function probesHere(l,group){
 return l.followups.map((a,i)=>a[2]===group?probe(l,i,true):'').join('');
}
function followupReview(l){
 if(!current)return l.followups.map((a,i)=>probe(l,i,false)).join('');
 return '<div class="probeList"><strong>回到本节推导</strong>'+l.followups.map(([q,a,n],i)=>'<button data-review="'+i+'"><small>'+pad(n+1)+'</small><span>'+inline(q)+'</span>'+icon('right',14)+'</button>').join('')+'</div>';
}
function lesson(l){
 data.last=l.id;save();
 const n=lessons.indexOf(l),prev=lessons[n-1],next=lessons[n+1],lab=labs.find(v=>v.id===l.id);
 const nav=l.groups.flatMap((g,i)=>[['g'+i,g.heading,pad(i+1)],...g.blocks.flatMap(b=>b.flow?[['motion-'+b.flow,flowGroups[b.flow][1]+' 演示','play']]:b.lab?[['demo',lab.title,'lab']]:[])]);
 nav.push(['practiceHere','本节复习'],['interview','面试追问'],['memo','我的笔记'],['lookup','术语和资料']);
 const links=nav.map(([k,t,n])=>`<button data-jump="${k}"${n==='play'||n==='lab'?' class="subjump"':''}>${n?`<span>${n==='play'?playMark(false,12):n==='lab'?icon('lab',13):n}</span>`:''}<span class="linkname">${esc(t)}</span></button>`).join('');
 main.innerHTML=`<div class="readline"></div><div class="wrap reader">
 <aside class="sidenav"><a href="#home">${icon('left',17)} 学习地图</a>${progress()}${toc(l.c)}</aside>
 <article class="bodytext">
 <div class="readhead"><a href="#chapter/${l.c}">${titles[l.c]}</a>${icon('next',14)} 第 ${l.i} 节 <button data-do="toc">${icon('list',16)} 目录</button><button data-do="pin" class="${data.pins[l.id]?'marked':''}">${icon('pin',16)} ${data.pins[l.id]?'已收藏':'收藏'}</button></div>
 <h1>${esc(l.title)}</h1><p class="lead">${inline(l.lead)}</p>
 <details class="touchNav"><summary>${icon('list',16)} 本节导航 ${icon('next',15)}</summary>${links}</details>
 ${l.groups.map((g,i)=>`<section class="coursepart" id="g${i}"><h2><span>${pad(i+1)}</span>${esc(g.heading)}</h2>${g.blocks.map(b=>renderBlock(l,b)).join('')}${sourceLines(l,i)}${probesHere(l,i)}</section>`).join('')}
 <section class="wrapup" id="practiceHere"><h2>本节复习</h2>${markdown(l.take)}
 <div class="tip">${icon('light',21)}<div><strong>记住这一点</strong>${markdown(l.tip)}</div></div>
 <div id="quiz" class="panel">${quiz(l)}</div>
 <details class="dscheck"><summary>${icon('next',16)}<span><small>用刚才的例子解释</small>${inline(l.check[0])}</span></summary>${markdown(l.check[1])}</details></section>
 <section id="interview"><h2>面试追问</h2>${question(l)}</section>
 <section id="memo"><h2>我的笔记</h2>${notepad(l)}</section>
 <section id="lookup"><details class="extras"><summary>${icon('next',16)} 本节术语</summary>${gloss(terms.filter(t=>t.l===l),false)}</details></section>
 <section id="refs"><details class="extras"><summary>${icon('next',16)} 参考资料与代码</summary><p class="hint">面经链接指向求职者的公开回忆，文中转述提问方向。解答和教学算例另行编写，具体岗位与轮次会有差异。</p>${refs(lessonSources(l))}</details></section>
 <div class="finish"><button class="btn ${data.done[l.id]?'':'primary'}" data-do="done">${icon('check')} ${data.done[l.id]?'已完成 · 撤销标记':'标记为已完成'}</button></div>
 <div class="pager"><a href="${prev?'#read/'+prev.id:'#home'}">${icon('left')} ${prev?'上一节':'学习地图'}</a><a href="${next?'#read/'+next.id:'#practice'}">${next?'下一节 · '+esc(next.title):'开始面试练习'} ${icon('right')}</a></div></article>
 <aside class="local"><b>本节导航</b>${links}</aside></div>`;
 if(lab)bindLab(lab);
 bindDS();$$('.inlineFlow').forEach(mountAnimation);
}
function goLessonAnchor(l,k){
 if(k==='deep')k=lessonBlocks(l).find(b=>/^d\d+$/.test(b.key||''))?.key;
 if(k&&!/^(g\d+|s\d+|d\d+|ex\d+|probe\d+|motion-[a-z]+|lookup|quiz|interview|memo|demo|refs|practiceHere)$/.test(k))return;
 const el=k&&document.getElementById(k);
 if(el){if(el.tagName==='DETAILS')el.open=true;const more=$('.extras',el);if(more)more.open=true;el.scrollIntoView()}
}

