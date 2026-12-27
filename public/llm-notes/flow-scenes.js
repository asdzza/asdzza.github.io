'use strict';
// A second, manipulable view separates model-sized counts from small numerical examples.
function customScene(id,res,v,box){
 const btn=(i,selected,text,cls='')=>`<button type="button" class="${cls}" data-pick="${i}" aria-pressed="${i===selected}">${text}</button>`;
 const n=flowNum;
 const open=(heading,desc)=>`<div class="fscenehead"><span>动手推演</span><h2>${heading}</h2></div><p>${desc}</p>`;
 const row=(heading,inside)=>`<div class="fsrow"><b>${heading}</b><div>${inside}</div></div>`;
 const summary=t=>`<div class="fsresult">${t}</div>`;
 const arrow=`<div class="fstransfer"><i></i></div>`;
 let paint=null;
 if(id==='mla'){
  const h=128/v.P;
  paint=idx=>{
   const heads=Array.from({length:h},(_,i)=>btn(i,idx,`<span>${i+1}</span><i></i><i></i><i></i>`,'fthead')).join('');
   const width=576/(h*320)*100;
   box.innerHTML=open('切换一个头，找出它要读取的记录','每格是这个进程上的一个本地注意力头。点一个头，对照两种缓存怎样保存同一个历史位置。下方两条横条按元素个数等比绘制。')+
   row('本地头',`<div class="fheads ${h>16?'many':''}">${heads}</div>`)+
   row('展开存',`<div class="fsegments" style="--h:${h}">${Array.from({length:h},(_,i)=>`<i class="${i===idx?'sel':''}"></i>`).join('')}</div><small>${h} 份，每头的键 192 维，值 128 维，共 ${n(h*320)} 个数。</small>`)+
   row('压缩存',`<div class="fsegments fpacked"><i style="width:${width*512/576}%"></i><i style="width:${width*64/576}%"></i></div><small>全部头共享 512 维的内容与 64 维的位置，共 576 个数。</small>`)+summary(`本地第 ${idx+1} 头在展开布局中读自己那份 K 和 V。与其他头一样，它在压缩布局中读同一份 C 和 R，再用自己的矩阵做变换。每个历史位置、每层、每进程少存 <b>${n(2*(h*320-576))} 字节</b>。`);
  }
 }else if(id==='engram'){
  const t=res.scene;
  paint=i=>{
   const headrow=t.addresses.map((x,j)=>btn(j,i,`<small>头 ${j+1}</small><span>${x}</span>`)).join('');
   box.innerHTML=open('这 8 个哈希头，各自查哪一行？','这里跟踪第 '+t.layer+' 号层最后一个位置的 '+t.gram+' 元组合。上方可以换输入和层号，下方点任一查表头，手算它的行号。')+
    row('词元与编号',`<div class="fschars">${t.chars.map((c,j)=>`<div class="${j>=4-t.gram?'selected':''}"><b>${esc(c)}</b><span>${t.ids[j]} → ${t.normalized[j]}</span></div>`).join('')}</div><small>原编号 → 归一化编号。蓝色位置共同决定这组查表地址。</small>`)+arrow+
    row('8 个查表头',`<div class="faddress">${headrow}</div>`)+
    summary(`<b>头 ${i+1}　→　行 ${n(t.addresses[i])}</b><br>混合值 ${t.rolling} 除以 ${n(t.moduli[i])}，余数为 ${n(t.addresses[i]-t.offsets[i])}。加上分区起点 ${n(t.offsets[i])}，就是这一行。这里算到地址为止，每行的 256 个训练值仍保留在权重文件里。`)
  }
 }else if(id==='csa'){
  paint=i=>{
   const base=[.11,.55,.15,.22,.84,.33,.28,.24,.75,.36,.42,.23,.17,.13,.29,.16],now=[.51,.91,.39,.72,.18,.42,.34,.25,.33,.17,.87,.48,.29,.38,.31,.73];
   base[i]=.99;
   const maxima=Array.from({length:4},(_,k)=>Math.max(...base.slice(k*4,k*4+4)));
   const keep=maxima.map((_,k)=>k).sort((a,b)=>maxima[b]-maxima[a]).slice(0,2),allowed=base.map((_,j)=>j).filter(j=>keep.includes(j>>2));
   const winners=allowed.slice().sort((a,b)=>now[b]-now[a]).slice(0,3);
   const lists=[base,now].map((a,k)=>`<div class="fsblocks">${maxima.map((m,j)=>`<div class="${keep.includes(j)?'picked':''}"><small>${k?keep.includes(j)?'留在池中':'整块排除':'最大 '+m}</small><div>${a.slice(j*4,j*4+4).map((h,x)=>{let z=j*4+x;return k?`<span class="${winners.includes(z)?'win':''}"><i style="height:${h*100}%"></i><b>${keep.includes(j)?h:'×'}</b></span>`:btn(z,i,`<i style="height:${h*100}%"></i><b>${h}</b>`)}).join('')}</div></div>`).join('')}</div>`);
   const isNew=v.layer>=24;
   const full=v.layer<20?Math.floor(v.T/2):v.T;
   box.innerHTML=open('跟踪一次候选筛选','手算版模拟第 20 号层给第 24 号层提供候选。16 个位置分成 4 块，先留 2 块，再按新分数选 3 个位置。点第一排任意一根柱子，把那一项的分数改为 0.99。')+
    row('第一轮',lists[0])+arrow+row('重新打分',lists[1])+
    summary(`第 ${keep.map(x=>x+1).join('、')} 块进入候选。第二轮只在这 8 项里选，最终位置为 <b>${winners.map(x=>x+1).join('、')}</b>（从 1 起）。${!allowed.includes(1)?'位置 2 虽然能得 0.91 分，所在块先被排除了。':'第一轮只决定资格，并不决定第二轮的名次。'}`)+
    `<p>回到上方实际配置。第 ${v.layer} 号层可见 ${n(full)} 条全局记录。${isNew?'解码器重选时每 8 项一块，最多留 2,048 块，再选至多 512 个位置。'+([25,39].includes(v.layer)?'所选层复用前面生成的清单。':'')+(v.mode?'参考代码会算全表，再屏蔽未入池的项。':'按有效候选量估计，此处不超 16,384 个位置。'):'此层对应的第一次选择直接看全局记录，无需借用手算里的候选池。'}近处窗口单独计算。</p>`;
  }
 }else if(id==='replay'){
  const r=v.debug?v.T:Math.min(128,v.T);
  box.innerHTML=open('两段网络，哪些地方不用继续向前算？','横向是位置，纵向是网络深度。调整上方输入长度和调试选项，比较两段网络。')+
   row('前 20 层',`<div class="fsreplay"><i style="width:100%"></i></div><small>每层 ${n(v.T)} 个位置</small>`)+row('后 20 层',`<div class="fsreplay"><i style="width:${100*r/v.T}%"></i></div><small>每层 ${n(r)} 个位置，保留末尾 ${n(100*r/v.T)}%</small>`)+summary('浅灰区域表示这段跳过的查询位置。全长的共享全局记录仍然保留。');return;
 }else{box.replaceChildren();box.onclick=null;return}
 const start=id==='csa'?4:0;
 let selected=Number(box.dataset.pick??start);
 if(id==='mla'&&selected>=128/v.P)selected=0;
 paint(selected);if(id==='mla')fAbsorb(box);
 box.onclick=e=>{const x=e.target.closest('button[data-pick]');if(!x)return;box.dataset.pick=x.dataset.pick;paint(+x.dataset.pick);if(id==='mla')fAbsorb(box);$('button[data-pick="'+x.dataset.pick+'"]',box).focus({preventScroll:true})};
}

