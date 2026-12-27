'use strict';
// The lanes illustrate the direction of a transformation, not the absolute widths of matrices.
function fTransfer(id,i,op,v){
 const shapes={
  mla:[[1,4],[1,2],[2,6],[2,2],[2,1],[2,1],[2,1],[4,1]],
  csa:[[1,4],[1,1],[v.layer<20?2:1,1],[1,1],[4,1],[6,3],[2,1],[3,1],[4,1]],
  engram:[[4,4],[1,4],[4,3],[1,6],[4,4],[6,1],[1,5],[4,4],[4,4]],
  moe:[[3,1],[1,6],[6,4],[2,1],[3,1],[2,1]],
  zero:[[1,4],[1,3],[4,1],[2,1],[4,1]],lora:[[4,2],[1,2],[5,1],[1,4],[2,1],[2,1]],
  replay:[[1,4],[4,4],[4,1],[6,v.debug||v.T<=128?6:1],[1,4]],
  rag:[[1,2],[4,v.early?2:4],[4,2],[2,1],[2,1]],tools:[[1,3],[1,1],[3,1],[3,3],[3,1]]
 };
 const [a,b]=shapes[id][i];
 const lanes=(count,left)=>Array.from({length:count},(_,j)=>{
   const y=35+(j-(count-1)/2)*Math.min(14,49/Math.max(1,count-1));
   let path=left?`M36 ${y} C82 ${y} 85 35 130 35`:`M270 35 C315 35 316 ${y} 364 ${y}`;
   return `<g class="${left?'from':'to'}" style="--lag:${(left ? .02 : .67)+j*.065}s"><rect x="${left?12:364}" y="${y-3.4}" width="24" height="6.8" rx="2"/><path class="ftwire" d="${path}"/><path class="ftpacket" d="${path}" pathLength="100"/></g>`
 }).join('');
 return `<div class="ftmove" aria-label="操作示意，${esc(op)}"><svg viewBox="0 0 400 70" aria-hidden="true">${lanes(a,true)}${lanes(b,false)}</svg><b>${esc(op)}</b></div>`
}
function fAbsorb(box){
 const desk=document.createElement('div');desk.className='fabsorb';
 desk.innerHTML=`<h3>亲手验证，换一个乘法顺序分数会变吗？</h3><p>使用第 5 步的手算例。这里只看一个注意力头的内容匹配，省去位置项和缩放。拖动查询的第一个分量，同时看两条路径。</p><label>查询 q = [<output>1</output>, 2]<input type="range" aria-label="查询第一个分量" min="-3" max="5" step="1" value="1"></label><div class="faexpr"></div>`;
 box.append(desk);
 const x=$('input',desk);
 function recompute(){
 const a=+x.value; $('output',desk).textContent=a;
 const key=[1*4+3*5,2*4+1*5],q=[a+4,3*a+2];
 const path=(label,eq,r,out)=>`<div><small>${label}</small><span>${eq}</span><span>${r}</span><b>得分　${out}</b></div>`;
 $('.faexpr',desk).innerHTML=`<p>矩阵 Wₖ 的两行是 [1, 3] 和 [2, 1]。压缩内容 C = [4, 5]。</p><div>${path('先展开历史键 WₖC','[1×4 + 3×5, 2×4 + 1×5] = [19, 13]','('+a+') × 19 + 2 × 13',a*key[0]+2*key[1])}${path('先变换当前查询 Wₖᵀq','[1×('+a+') + 2×2, 3×('+a+') + 1×2] = ['+q.join(', ')+']','('+q[0]+') × 4 + ('+q[1]+') × 5',q[0]*4+q[1]*5)}</div><p>计算顺序能互换，是因为中间只有线性变换。把它移到查询侧，就可以直接拿共享的 C 做点积。真实网络中，两种路径的点积宽度不同，开销看下方按模型维度计算的对照。</p>`
 }
 x.oninput=recompute;recompute();
}


function flowResearch(id){
const r={
 mla:['为什么论文里的百分比和这里不同？','DeepSeek-V2 论文以 DeepSeek 67B 为参照，报告 KV 缓存减少 93.3%，最高生成吞吐达到 5.76 倍。两代模型的架构和实现都发生了变化。上面的演算固定在 V3 的同一份权重里，只切换两种缓存路径。比较时还要检查头数有没有分摊，共享记录有没有在各设备复制。','DeepSeek-V2 论文 · 摘要','https://arxiv.org/abs/2405.04434'],
 csa:['报告里的四分之一和八分之一，分别量的是什么？','首发报告与相同序列长度的 V4-Flash 对比。V4.1-Flash 的全局 KV 占用约为前者的四分之一，这部分放在显卡的高带宽内存中。为跨请求复用而保留在固态盘或主机内存中的持久化缓存，则约为前者的八分之一。后一个数字还包含有限重放带来的收益。两者不能连乘。','V4.1 技术报告 · 第 37 页','https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/314113f8a7dadb388215396ba5fbee2c610a04d6/DeepSeek_V41_Tech_Report.pdf#page=37'],
 engram:['把表放在主机内存，吞吐会怎样？','Engram 论文表 4 有一项单独的硬件实验。在 H800 上处理 512 条长度分布在 100 至 1,024 之间的序列，研究者为 8B 稠密基座增加一个 100B 规模的 Engram 层，把整张表放在主机内存，并用第一层计算掩盖部分传输。每秒处理的词元从 6,315.52 降到 6,140.02，约下降 2.8%。这是该实验的基座、表规模和负载下的观察值。V4.1-Flash 使用不同的主干与两张表，部署时还要测带宽和能提前搬运多少数据。','Engram 论文 · 第 18 页表 4','https://arxiv.org/pdf/2601.07372#page=18']
}[id];
return r?'<section class="dswhy"><b>'+r[0]+'</b><p>'+r[1]+'</p>'+refs([[r[2],r[3]]])+'</section>':''
}
