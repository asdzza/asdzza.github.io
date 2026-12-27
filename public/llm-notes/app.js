'use strict';
const $ = (s,r=document)=>r.querySelector(s), $$ = (s,r=document)=>[...r.querySelectorAll(s)];
const esc = s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const icons={
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
 right:'<path d="M4 12h16m-7-7 7 7-7 7"/>',left:'<path d="M20 12H4m7 7-7-7 7-7"/>',
 next:'<path d="m9 5 7 7-7 7"/>', close:'<path d="m5 5 14 14M5 19 19 5"/>',
 ext:'<path d="M6 18 18 6M7 6h11v11"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 moon:'<path d="M21 13.6A9 9 0 0 1 10.5 3 9.2 9.2 0 1 0 21 13.6Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 path:'<circle cx="6" cy="17.5" r="3"/><circle cx="18" cy="6" r="3"/><path d="M9 17.5h9.5a2.8 2.8 0 0 0 0-5.6h-13A2.95 2.95 0 0 1 5.5 6H15"/>',
 list:'<path d="M8.5 6H21M8.5 12H21M8.5 18H21M3 6h.5M3 12h.5M3 18h.5" stroke-width="2.25"/>',
 book:'<path d="M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
 lab:'<path d="M9 3h6m-5 0v6L3.8 19Q3 21 5.5 21h13q2.5 0 1.7-2L14 9V3M7.5 13.5h9"/>',
 note:'<path d="M13 5H6q-3 0-3 3v10q0 3 3 3h10q3 0 3-3v-6M17 4l3 3M9 12l9.5-9.5q1-1 3 1t0 2L12 15l-4 1Z"/>',
 pin:'<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 rotate:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6"/>',
 user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/>',
 light:'<path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9Zm1 4h4"/>',
 github:'<path fill="currentColor" stroke="none" d="M12 .7a11.55 11.55 0 0 0-3.65 22.5c.58.1.79-.25.79-.56v-2.16c-3.21.7-3.89-1.37-3.89-1.37-.52-1.34-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.56-.29-5.26-1.28-5.26-5.71 0-1.26.45-2.29 1.19-3.1-.12-.3-.52-1.47.11-3.06 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.06.74.81 1.19 1.84 1.19 3.1 0 4.45-2.7 5.42-5.28 5.71.42.36.79 1.06.79 2.14v3.18c0 .31.21.67.8.56A11.55 11.55 0 0 0 12 .7Z"/>'
};
const icon=(name,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const titles=['','大模型基础','预训练','后训练与对齐','推理与部署','评测与应用','Agent 智能体'];
const desc=['','从分词到 Transformer，看模型如何生成语言。','从语料清洗到多卡训练，看模型如何学到知识。','通过指令微调和偏好学习，让模型按人的意图回答。','算清显存与延迟，让模型稳定、高效地服务用户。','用评测发现问题，借助检索让回答更有依据。','让模型调用工具、制定计划，完成多步任务。'];
const chapters=[1,2,3,4,5,6],pad=n=>String(n).padStart(2,'0');
const lessons=chapters.flatMap(c=>BOOK[c].map((l,i)=>({...l,c,i:i+1,id:c+'-'+(i+1)})));
const byId=id=>lessons.find(l=>l.id===id), inCh=c=>lessons.filter(l=>l.c==c);
const terms=lessons.flatMap(l=>[...l.terms.map(([key,name,def])=>({key,name,def,l})),...dsById(l.id).terms.map(([key,name,def])=>({key,name,def,l,ds:true}))]);
const repo='https://github.com/asdzza/asdzza.github.io/tree/main/public/llm-notes';
const pages={home:'学习地图',stories:'工程案例',labs:'交互实验',practice:'面试练习',terms:'术语速查',notes:'我的笔记'};
const main=$('main'),dialog=$('dialog');
const key='llm-notes-v1', dark=()=>document.documentElement.classList.contains('dark');
let data={done:{},answers:{},notes:{},pins:{},ratings:{}},warn=false;
try{Object.assign(data,JSON.parse(localStorage.getItem(key))||{})}catch{warn=true}
let timer;
function toast(s){$('#toast').textContent=s;$('#toast').className='on';clearTimeout(timer);timer=setTimeout(()=>$('#toast').className='',2500)}
function save(){try{localStorage.setItem(key,JSON.stringify(data));warn=false}catch{warn=true;toast('浏览器无法保存，请及时导出笔记')}}
const totalDone=()=>lessons.filter(l=>data.done[l.id]).length;
function head(active='home'){
 $('#header').innerHTML=`<div class="wrap nav"><a class="brand" href="#home"><img src="mark.svg" alt="" width="37" height="37">LLM 手记</a><nav aria-label="主导航">${Object.entries(pages).map(([k,v])=>`<a href="#${k}" ${k===active?'aria-current="page"':''}>${v}</a>`).join('')}</nav>
 <div class="tools"><button aria-label="搜索全站" class="search" data-do="search">${icon('search',17)}<span>搜索知识点</span><kbd>${/Mac/.test(navigator.platform)?'⌘':'Ctrl'} K</kbd></button><button class="square" aria-label="切换${dark()?'浅':'深'}色模式" data-do="theme">${icon(dark()?'sun':'moon',21)}</button><a class="square" href="${repo}" target="_blank" rel="noopener" aria-label="GitHub 源码">${icon('github',22)}</a></div></div>`;
 $('footer').innerHTML=`<div class="wrap"><span>LLM 手记 <b>·</b> ${lessons.length} 节课</span><a href="#sources">参考资料</a><a href="https://asdzza.github.io/">个人主页 ${icon('ext',14)}</a><a href="${repo}" target="_blank" rel="noopener">GitHub ${icon('ext',14)}</a></div>`;
}
const art=c=>`<span aria-hidden="true" class="art a${c}"></span>`;
const label=c=>`<span class="badge">第 ${pad(c)} 章</span>`;
const nextLesson=()=>{let last=byId(data.last);return (last&&!data.done[last.id]?last:lessons.find(l=>!data.done[l.id]))||lessons[0]};
const progress=()=>`<div class="progress">学习进度 <span class="track"><i style="width:${totalDone()/lessons.length*100}%"></i></span> <b>${totalDone()} <em>/ ${lessons.length} 节</em></b></div>`;
function home(){
 main.innerHTML=`<section class="hero"><div class="wrap intro"><div class="welcome">
 <div class="overline">LLM FIELD NOTES</div>
 <h1>大模型<span>学习手记<svg aria-hidden="true" viewBox="0 0 260 18" preserveAspectRatio="none"><path d="M1 13Q85 -1 202 4Q274 8 254 13Q154 7 25 17Q-3 18 1 13" fill="#ffb037"/><path d="M40 14Q116 6 229 15" stroke="#ffb037" fill="none" stroke-width="2"/></svg></span></h1>
 <p>从预训练、后训练到推理部署与 Agent，<br>结合真实工程案例、交互实验和面试题，逐步学懂大模型。</p>
 <div class="actions"><a class="btn primary" href="#read/${nextLesson().id}">${totalDone()===lessons.length?'重新阅读':data.last?'继续学习':'开始学习'} ${icon('right',20)}</a><button class="btn" data-do="toc">${icon('list',19)} 全部目录</button></div>
 </div><img class="hero-art" src="notebook.webp" alt="摊开的笔记本上，一张神经网络从纸面跃起" width="1140" height="685" fetchpriority="high"></div></section>
 <section class="wrap journey"><div class="fhome">${dsStrip()}${flowTeaser()}</div><div class="section-title"><h2>${icon('path',27)}学习路线</h2>${progress()}</div>
 <div class="cards">${chapters.map(c=>{let n=inCh(c).filter(l=>data.done[l.id]).length;return `<a class="card c${c}" href="#chapter/${c}">${art(c)}${label(c)}<h3>${titles[c]}</h3><p>${desc[c]}</p>
 <div>${icon('book',16)} ${n?n+' / 5 节':'5 节课'}<span></span>${icon('lab',16)} ${labs.filter(l=>l.id.startsWith(c+'-')).length} 个实验 <i>${icon('right',18)}</i></div></a>`}).join('')}</div></section>
 <section class="wrap below"><div class="section-title"><h2>${icon('book',26)}工程案例</h2><a href="#stories">全部 ${storyIds.length} 篇 ${icon('right',16)}</a></div>${storyGrid([9,15,18])}</section>
 <section class="wrap below"><div class="section-title"><h2>${icon('lab',26)}交互实验</h2><a href="#labs">全部 ${labs.length} 个实验 ${icon('right',16)}</a></div>${labCards([labs[1],labs.find(x=>x.id==='4-3'),labs.find(x=>x.id==='6-1')])}</section>
 <section class="wrap below"><div class="section-title"><h2>${icon('book',26)}大模型技术路线</h2><a href="#practice">分岗位练习 ${icon('right',16)}</a></div>${caseList()}</section>`;
}
function lessonList(c,compact=false){
 return inCh(c).map(l=>`<a class="lesson-link ${current?.id===l.id?'active':''}" href="#read/${l.id}"><b>${data.done[l.id]?icon('check',17):pad(l.i)}</b><span>${l.title}${compact?'':`<small>${inline(l.lead)}</small>`}</span>${compact?'':icon('next')}</a>`).join('');
}
function toc(c){return `<div class="list">${chapters.map(n=>`<details ${n===c?'open':''}><summary><span>${pad(n)}</span> ${titles[n]}${icon('next',16)}</summary>${lessonList(n,true)}</details>`).join('')}</div>`}
const crumb=t=>`<div class="crumb"><a href="#home">学习地图</a>${icon('next',14)} ${t}</div>`;
function chapter(c){
 const go=inCh(c).find(l=>!data.done[l.id])||inCh(c)[0];
 main.innerHTML=`<div class="wrap narrow c${c}">${crumb(titles[c])}<section class="chapter">${art(c)}${label(c)}<h1>${titles[c]}</h1><p>${desc[c]}</p><a class="btn primary" href="#read/${go.id}">${go.i>1?'继续':'开始'}本章 ${icon('right')}</a></section><div class="section-title"><h2>本章目录</h2><span>已完成 ${inCh(c).filter(l=>data.done[l.id]).length} / 5 节</span></div><div class="panel">${lessonList(c)}</div><a class="dsjump" href="#deepseek/${c}-1">${icon('path',19)} DeepSeek 主线 · ${dsStages[c]} ${icon('right')}</a><div class="pager"><a href="#practice/${c}">本章面试题 ${icon('right')}</a><a href="${c<6?'#chapter/'+(c+1):'#home'}">${c<6?'下一章 · '+titles[c+1]:'回到学习地图'} ${icon('right')}</a></div></div>`
}
const inline=s=>esc(s).replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>');
function markdown(s){
 return s.trim().replace(/\r/g,'').split(/```[^\n]*\n([\s\S]*?)```/g).map((part,i)=>i%2?`<div class="code"><button data-do="copy">复制</button><pre><code>${esc(part.trimEnd())}</code></pre></div>`:part.trim().split(/\n\s*\n/).filter(Boolean).map(p=>{
 if(p.startsWith('|'))return '<div class="table"><table>'+p.split('\n').filter(r=>r.trim()&&!/^\|[-|: ]+$/.test(r)).map((row,j)=>'<tr>'+row.trim().replace(/^\||\|$/g,'').split('|').map(cell=>j?'<td>'+inline(cell.trim())+'</td>':'<th>'+inline(cell.trim())+'</th>').join('')+'</tr>').join('')+'</table></div>';
 return '<p>'+inline(p)+'</p>'}).join('')).join('');
}
const refs=arr=>arr.map(([name,url])=>`<a class="ref" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(name)}${icon('ext',15)}</a>`).join('');
function quiz(l){
 const [q,opts,ans,why]=l.quiz, sel=data.answers[l.id], has=sel!==undefined;
 return `<div class="eyebrow">随堂测验</div><h3>${inline(q)}</h3>${opts.map((o,i)=>`<button data-answer="${i}" class="option ${sel===i?sel===ans?'good':'bad':''}"><b>${'ABCDEF'[i]}</b>${inline(o)}</button>`).join('')}${has?`<p role="status"><strong>${sel===ans?'答对了！':'再想一想。'}</strong> ${inline(why)}</p><button class="link" data-do="resetQuiz">${icon('rotate',16)} 重新作答</button>`:''}`;
}
function lesson(l){
 data.last=l.id;save();
 const n=lessons.indexOf(l),prev=lessons[n-1],next=lessons[n+1],lab=labs.find(v=>v.id===l.id);
 const anchors=l.sections.map(a=>a[0]);if(lab)anchors.splice(Math.min(2,anchors.length),0,'动手实验');
 main.innerHTML=`<div class="readline"></div><div class="wrap reader">
 <aside class="sidenav"><a href="#home">${icon('left',17)} 学习地图</a>${progress()}${toc(l.c)}</aside>
 <article class="bodytext"><div class="readhead"><a href="#chapter/${l.c}">${titles[l.c]}</a>${icon('next',14)} 第 ${l.i} 节 <button data-do="toc">${icon('list',16)} 目录</button><button data-do="pin" class="${data.pins[l.id]?'marked':''}">${icon('pin',16)} ${data.pins[l.id]?'已收藏':'收藏'}</button></div>
 <h1>${l.title}</h1><p class="lead">${inline(l.lead)}</p><button class="dspreview" data-jump="deep">${icon('path',18)} DeepSeek 实例　${dsById(l.id).title} ${icon('next',15)}</button>
 ${flowShort(l.id)}${l.sections.map(([h,body],i)=>`<section id="s${i}"><h2>${h}</h2>${markdown(body)}</section>${i===Math.min(1,l.sections.length-1)&&lab?`<section id="demo">${experiment(lab)}</section>`:''}`).join('')}
 <section class="tip">${icon('light',22)}<div><strong>记住这一点</strong>${markdown(l.tip)}</div></section>
 ${dsInset(l)}${relatedStories(l.id)}<section id="quiz" class="panel">${quiz(l)}</section>
 <section id="interview"><h2>面试追问</h2>${question(l)}</section>
 <section id="memo"><h2>我的笔记</h2>${notepad(l)}</section>
 <section id="lookup"><h2>本节术语</h2>${gloss(terms.filter(t=>t.l===l),false)}</section>
 <section id="refs"><h2>参考与延伸阅读</h2>${refs(l.refs)}</section>
 <div class="finish"><button class="btn ${data.done[l.id]?'':'primary'}" data-do="done">${icon('check')} ${data.done[l.id]?'已完成 · 撤销标记':'标记为已完成'}</button></div>
 <div class="pager"><a href="${prev?'#read/'+prev.id:'#home'}">${icon('left')} ${prev?'上一节':'学习地图'}</a><a href="${next?'#read/'+next.id:'#practice'}">${next?'下一节 · '+next.title:'开始面试练习'} ${icon('right')}</a></div></article>
 <aside class="local"><b>本节导航</b>${anchors.map((h,i)=>`<button data-jump="${lab&&i===2?'demo':'s'+(lab&&i>2?i-1:i)}">${h}</button>`).join('')}${[['deep','DeepSeek 实例'],['quiz','随堂测验'],['interview','面试追问'],['memo','我的笔记'],['lookup','本节术语'],['refs','参考资料']].map(([k,t])=>`<button data-jump="${k}">${t}</button>`).join('')}</aside>
 </div>`;
 if(lab)bindLab(lab);bindDS();
}
function notepad(l){return `<textarea data-note="${l.id}" aria-label="${l.title} 的笔记" placeholder="试着用自己的话解释这个知识点，记下还没想通的问题……">${esc(data.notes[l.id]||'')}</textarea><small class="note-status">${warn?'当前无法保存，请导出笔记':'自动保存在此浏览器，可在「我的笔记」导出'}</small>`}
function intro(title,sub){return `<div class="wrap subpage">${crumb(title)}<h1>${title}</h1><p class="lead">${sub}</p>`}
function empty(s){return `<div class="empty">${s}</div>`}
function notes(view){
 const filters={memo:'学习笔记',pin:'收藏课程',wrong:'错题回顾',done:'已完成'}, tests={memo:l=>data.notes[l.id]?.trim(),pin:l=>data.pins[l.id],wrong:l=>data.answers[l.id]!==undefined&&data.answers[l.id]!==l.quiz[2],done:l=>data.done[l.id]};
 const selected=lessons.filter(tests[view]);
 main.innerHTML=intro('我的笔记','笔记、收藏和进度仅保存在当前浏览器。切换设备或清除浏览数据前，请先导出备份。')+`<div class="toolbar">${progress()}<button class="btn" data-do="download">导出 Markdown</button><button class="btn" data-do="backup">备份</button><button class="btn" data-do="restore">恢复</button></div><div class="filters">${Object.entries(filters).map(([k,v])=>`<a class="${view===k?'chosen':''}" href="#notes/${k}">${v} ${lessons.filter(tests[k]).length}</a>`).join('')}</div>${selected.map(l=>`<section class="panel entry"><a class="link" href="#read/${l.id}">${l.id}　${l.title} ${icon('right')}</a>${view==='memo'?notepad(l):view==='wrong'?`<p>${inline(l.quiz[0])}</p><details><summary>查看解析</summary>${markdown(l.quiz[3])}<a class="link" href="#read/${l.id}/quiz">重新练习</a></details>`:`<p>${l.lead}</p>`}</section>`).join('')||empty(`这里还没有记录。<a class="link" href="#read/${nextLesson().id}">去学习 ${icon('right')}</a>`)}</div>`
}
function download(backup){
 const content=backup?JSON.stringify(data,null,2):'# 大模型学习手记\n\n'+lessons.map(l=>`## ${l.id} ${l.title} ${data.done[l.id]?'✓':''}${data.pins[l.id]?' ★':''}\n\n${data.notes[l.id]||''}\n\n[阅读本节](https://asdzza.github.io/llm-notes/#read/${l.id})\n\n`).join('');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));a.download='LLM学习笔记.'+(backup?'json':'md');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
function restore(){
 const f=document.createElement('input');f.type='file';f.accept='.json';f.onchange=async()=>{try{
 const obj=JSON.parse(await f.files[0].text()),blank={done:{},notes:{},answers:{},pins:{},ratings:{}};
 for(const k of Object.keys(blank)){
 if(!obj[k]||typeof obj[k]!=='object')throw Error();
 for(const [id,v] of Object.entries(obj[k])){
 if(!byId(id))continue;
 if((k==='notes'&&typeof v==='string')||(k==='answers'&&Number.isInteger(v)&&byId(id).quiz[1][v])||(['pins','done'].includes(k)&&typeof v==='boolean')||(k==='ratings'&&[1,2].includes(v)))blank[k][id]=v;
 }}
 if(byId(obj.last))blank.last=obj.last;if(dsById(obj.dsLast))blank.dsLast=obj.dsLast;
 if(confirm('用这份备份替换当前浏览器的笔记、收藏、练习记录和进度？')){data=blank;save();render()}
 }catch{toast('无法读取这份备份，请选择本站导出的 JSON 文件')}};f.click()
}
function gloss(items,link=true){
 return items.map(t=>`<details class="term"><summary>${icon('next',16)} <strong>${esc(t.key)}</strong> ${esc(t.name)} <small>${t.ds?'DeepSeek · ':''}${t.l.id}</small></summary>${markdown(t.def)}${link?`<a class="link" href="#${t.ds?'deepseek':'read'}/${t.l.id}">${t.ds?dsById(t.l.id).title:t.l.title} ${icon('right',16)}</a>`:''}</details>`).join('')||empty('没有匹配的术语，试试缩写或中文名。')
}
const matches=(q,s)=>q.trim().toLowerCase().split(/\s+/).every(k=>s.toLowerCase().includes(k));
function glossary(c=0,q=''){
 main.innerHTML=intro('术语速查',`收录 ${terms.length} 条课内解释。点开词条查看含义和例子，或回到原课复习。`)+`<label class="field">${icon('search')}<input type="search" placeholder="搜索缩写、中文名或解释" aria-label="查术语" value="${esc(q)}"></label><div class="filters"><button data-c="0">全部</button>${chapters.map(c=>`<button data-c="${c}">${titles[c]}</button>`).join('')}<button id="expand">全部展开</button></div><div class="allterms"></div></div>`;
 const refresh=()=>{$$('[data-c]').forEach(b=>b.classList.toggle('chosen',+b.dataset.c===c));$('.allterms').innerHTML=gloss(terms.filter(t=>(!c||t.l.c===c)&&matches($('.field input').value,t.key+' '+t.name+' '+t.def)));$('#expand').textContent='全部展开'};
 refresh();if(q)$$('.term').forEach(d=>d.open=true);if(q)$('#expand').textContent='全部收起';$('.field input').oninput=refresh;$$('[data-c]').forEach(b=>b.onclick=()=>{c=+b.dataset.c;refresh()});$('#expand').onclick=()=>{let yes=$$('.term:not([open])').length>0;$$('.term').forEach(d=>d.open=yes);$('#expand').textContent=yes?'全部收起':'全部展开'}
}
function sources(){
 main.innerHTML=intro('参考资料','每节课末尾附有对应论文、技术报告或官方文档。案例与数字演算用于教学，实际结果取决于数据、模型和设备。')+`<h2>DeepSeek 报告精读</h2><p>每篇均标明对应资料和章节，部分链接指向同一份报告的不同页面。</p>${dsEntries.map(e=>`<details class="dsrefs"><summary>${icon('next',15)}${e.id} · ${e.title}</summary>${refs(e.refs.concat(dsExtra[e.id]?.refs||[]))}<a class="link" href="#deepseek/${e.id}">阅读本篇 ${icon('right',15)}</a></details>`).join('')}<h2>阅读地图</h2>${refs([['LLM Atlas · 主题索引与延伸阅读','https://zhoujx4.github.io/llm-atlas/'],...cases.flatMap(x=>x.refs||[[x.title,x.url]])])}${chapters.map(c=>`<h2>${pad(c)} · ${titles[c]}</h2>${inCh(c).map(l=>`<a class="link" href="#read/${l.id}">${l.title}</a>${refs(l.refs)}<br>`).join('')}`).join('')}</div>`
}
function modal(html,title){dialog.setAttribute('aria-label',title);dialog.innerHTML=`<div class="modal-title"><b>${title}</b><button class="square" data-do="close" aria-label="关闭">${icon('close',22)}</button></div>${html}`;dialog.showModal();dialog.scrollTop=0}
function search(){
 modal(`<label class="field">${icon('search')}<input type="search" aria-label="输入关键词" placeholder="搜索课程、术语、实验和面试题…" autocomplete="off"></label><div id="results"></div>`,'搜索知识点');
 const field=$('input',dialog);field.focus();
 const row=(type,t,url)=>`<a href="#${url}"><small>${type}</small><span>${esc(t)}</span>${icon('next',16)}</a>`;
 field.oninput=()=>{const q=field.value.trim();
 const res= q?[
 ...(matches(q,'DeepSeek V4.1 Flash 1214 V4.1-Flash 主线 精读')?[row('系列','DeepSeek V4.1-Flash · 从训练到上线','deepseek')]:[]),
 ...lessons.filter(l=>matches(q,l.title+' '+titles[l.c])).map(l=>row('课程',l.title,'read/'+l.id)),
 ...flowIds.filter(k=>matches(q,flowGroups[k].join(" ")+" 动画 张量 演示 "+flows[k].tag+" "+flows[k].title+" "+flows[k].sub)).map(k=>row("动画",flowGroups[k][1]+" · "+flowGroups[k][2],"flow/"+k)),
 ...terms.filter(t=>matches(q,t.key+' '+t.name)).map(t=>row('术语',t.key+' · '+t.name,'terms/'+t.l.c+'/'+encodeURIComponent(t.key))),
 ...dsEntries.filter(e=>matches(q,e.title+' '+e.summary+' '+e.sections.flat().join(' ')+' '+(dsExtra[e.id]?.body||''))).map(e=>row('主线',e.id+' · '+e.title,'deepseek/'+e.id)),
 ...cases.flatMap((t,i)=>matches(q,JSON.stringify(t))?[row('专题',t.title,'case/'+i)]:[]),
 ...labs.filter(t=>matches(q,t.title+' '+t.desc)).map(t=>row('实验',t.title,'labs/'+t.id)),
 ...lessons.filter(l=>matches(q,l.interview.join(' '))).map(l=>row('面试',l.interview[0],'read/'+l.id+'/interview')),
 ...lessons.filter(l=>!matches(q,l.title+' '+titles[l.c])&&matches(q,JSON.stringify(l))).map(l=>row('正文',l.title,'read/'+l.id))]:
 [row('续读',nextLesson().title,'read/'+nextLesson().id),...['Transformer','LoRA','KV Cache','RAG','Agent'].map(t=>row('推荐',t,'terms/0/'+encodeURIComponent(t)))];
 $('#results').innerHTML=res.join('')||empty('没有匹配结果，请换个关键词。')};
 field.oninput();field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#results a')?.click()};
}
let current=null;
function render(){
 stopFlow();
 if(dialog.open)dialog.close();dialog.innerHTML='';let [page,id,anchor]=location.hash.slice(1).split('/');current=null;
 if(page==='read'&&byId(id))current=byId(id);
 head(page==='flow'?'labs':page==='case'?(storyIds.includes(+id)?'stories':'practice'):Object.keys(pages).includes(page)?page:'home');
 let title=current?.title||pages[page]||'';
 if(current)lesson(current);
 else if(page==='flow'){title=flowIds.includes(id)?flows[id].title:'分步动画';flowPage(id,anchor)}
 else if(page==='deepseek'){const e=dsById(id);title=e?.title||'DeepSeek V4.1-Flash';e?dsArticle(e):dsHub()}
 else if(page==='chapter'&&chapters.includes(+id)){chapter(+id);title=titles[+id]}
 else if(page==='stories')stories(/^[0-2]$/.test(id)?id:undefined);
 else if(page==='labs')labPage(id);
 else if(page==='practice')practice(id);
 else if(page==='notes')notes(['pin','wrong','done'].includes(id)?id:'memo');
 else if(page==='terms'){let q='';try{q=decodeURIComponent(anchor||'')}catch{}glossary(+id||0,q)}
 else if(page==='sources'){sources();title='参考资料'}
 else if(page==='case'&&/^(0|[1-9]\d*)$/.test(id)&&cases[id]?.sections){casePage(id);title=cases[id].title}
 else {home();title=''}
 document.title=(title?title+' · ':'')+'大模型学习手记';
 main.focus({preventScroll:true});window.scrollTo(0,0);
 if(current&&anchor==='deep')$('.dsfold').open=true;
 if(current&&anchor&&/^(s\d+|lookup|quiz|interview|memo|demo|refs|deep)$/.test(anchor))document.getElementById(anchor)?.scrollIntoView();
 updateReading();
}
function updateReading(){
 if(!current)return;
 $('.readline').style.width=100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+'%';
 const links=$$('.local button');let active=links.filter(el=>document.getElementById(el.dataset.jump)?.getBoundingClientRect().top<=165).at(-1)||links[0];links.forEach(a=>a.classList.toggle('here',a===active))
}
document.addEventListener('click',e=>{
 if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}
 const a=e.target.closest('a');if(a&&dialog.contains(a))dialog.close();
 if(a?.hash&&a.href===location.href){e.preventDefault();render();return}
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.jump==='deep')$('.dsfold').open=true;
 if(d.jump)document.getElementById(d.jump)?.scrollIntoView({behavior:'smooth'});
 if(d.answer!==undefined&&current){data.answers[current.id]=+d.answer;save();$('#quiz').innerHTML=quiz(current)}
 if(d.rate){data.ratings[d.rate]=+d.score;save();b.parentElement.querySelectorAll('button').forEach(t=>t.classList.toggle('chosen',t===b));toast(+d.score===2?'已标为掌握':'已加入待复习');if(dialog.open){const card=document.querySelector('#pool [data-rate="'+d.rate+'"]');if(card)card.parentElement.querySelectorAll('button').forEach(t=>t.classList.toggle('chosen',t.dataset.score===d.score))}if(['#practice/master','#practice/review'].includes(location.hash)&&!dialog.open){const y=scrollY;practice(location.hash.split('/')[1]);scrollTo(0,y)}}
 switch(d.do){
 case 'theme':document.documentElement.classList.toggle('dark');try{localStorage.setItem('llm-skin',dark()?'dark':'light')}catch{}b.innerHTML=icon(dark()?'sun':'moon',21);b.setAttribute('aria-label','切换'+(dark()?'浅':'深')+'色模式');break;
 case 'toc':modal('<a class="dsjump" href="#deepseek">DeepSeek V4.1-Flash 主线 →</a><a class="dsjump" href="#flow">张量与数据流 · 9 组分步动画 →</a>'+toc(current?.c||nextLesson().c),'全部目录');break;
 case 'search':search();break;
 case 'close':dialog.close();break;
 case 'pin':{let pin=data.pins[current.id]=!data.pins[current.id];save();b.innerHTML=icon('pin',16)+(pin?'已收藏':'收藏');b.classList.toggle('marked',pin);toast(pin?'已收藏到「我的笔记」':'已取消收藏');break}
 case 'copy':navigator.clipboard?.writeText($('code',b.parentNode).textContent).then(()=>toast('已复制代码')).catch(()=>toast('请选中代码手动复制'));break;
 case 'resetQuiz':delete data.answers[current.id];save();$('#quiz').innerHTML=quiz(current);break;
 case 'done':{let done=data.done[current.id]=!data.done[current.id];save();b.classList.toggle('primary',!done);b.innerHTML=icon('check')+(done?' 已完成 · 撤销标记':' 标记为已完成');$('.progress').outerHTML=progress();$('.sidenav .active b').innerHTML=done?icon('check',17):pad(current.i);toast(done?'本节已完成，进度已更新':'已撤销完成标记');break}
 case 'backup':download(true);break;case 'download':download(false);break;case 'restore':restore();break;
 }
});
document.addEventListener('input',e=>{if(e.target.dataset.note){data.notes[e.target.dataset.note]=e.target.value;save();e.target.nextElementSibling.textContent=warn?'保存失败，请导出笔记':'已保存在此浏览器'}});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(dialog.open)dialog.close();search()}
 if(dialog.open&&$('#results')&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const rows=[$('input',dialog),...$$('#results a')],i=rows.indexOf(document.activeElement);rows[(i+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length].focus()}
});
window.addEventListener('hashchange',render);window.addEventListener('scroll',updateReading,{passive:true});
history.scrollRestoration='manual';render();
