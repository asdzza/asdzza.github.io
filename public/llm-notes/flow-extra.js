(() => {
'use strict';
const hf='https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash',root=hf+'/blob/314113f8a7dadb388215396ba5fbee2c610a04d6/';
const model=root+'inference/model.py',config=root+'inference/config.json',report=hf+'/blob/main/DeepSeek_V41_Tech_Report.pdf';
const sg='https://github.com/sgl-project/sglang/blob/main/docs/cookbook/autoregressive/DeepSeek/DeepSeek-V4_1.mdx';
const opt=(key,name,values,value)=>({key,name,options:values.map(x=>Array.isArray(x)?x:[x,String(x)]),value});
const nums=x=>x.toLocaleString('zh-CN',{maximumFractionDigits:3});
const S=(...axes)=>'['+axes.join(', ')+']';
const make=(name,title,why,nodes,op,code,source,url,cost,strip)=>({name,title,why,nodes,op,code,source,url,cost,strip});
const ref=(line,fn)=>['model.py · '+fn+' · L'+line+' · 等价伪码',model+'#L'+line];
const metric=(name,left,a,right,b,unit,formula)=>({name,left,a,right,b,unit,formula});
const cells=(label,list,active,note)=>({label,cells:list,active,note});
const conf=['DeepSeek-V4.1-Flash · 首发推理配置',config];
window.flows.moe={
 tag:'V4.1 · MoE',title:'384 个候选专家，谁来处理这个词？',
 sub:'先给专家排序，再决定每个人贡献多少。调一下路由偏置，看被选中的人和最后的混合权重如何一起变化。',
 intro:'**混合专家（MoE）**把前馈网络分成许多可选择的小网络。这个示例看首发 V4.1-Flash 的主干层，每次还有一个共享专家参与。B 为批大小，T 为每条输入的词元数，N = B × T。图中把多张卡合在一起看。\n为观察第一个词元，给 8 个候选手设正分数，余下 376 个得分都更低且偏置为零。切换的偏置模拟已学到的参数，实际由模型按图文类型选择。没有运行真实权重。',
 controls:[opt('T','每条词元 T',[1,128,4096],128),opt('B','同时请求 B',[1,4,8],1),opt('bias','第 1 个候选的偏置',[[0,'0 · 保持原分'],[-28,'−0.28 · 降低优先级'],[-50,'−0.50 · 跌出前六']],-50)],
 refs:[conf,['首发模型 · Gate 选择与混合权重',model+'#L794'],['首发模型 · Expert、MoE 与跨卡求和',model+'#L832'],['V4.1 技术报告 · 图文负载均衡',report+'#page=8'],['V4.1 技术报告 · 专家规模与中间维度',report+'#page=22']],
 build({T,B,bias}){
  const n=T*B,raw=[.90,.85,.80,.75,.70,.65,.60,.55],scores=raw.map((x,i)=>x+(i?0:bias/100)),sel=scores.map((x,i)=>i).sort((a,b)=>scores[b]-scores[a]).slice(0,6);
  const sum=sel.reduce((s,i)=>s+raw[i],0),mix=raw.map((x,i)=>sel.includes(i)?x/sum*1.5:0);
  const step=(label,a,caption)=>cells(label,a.map(x=>x.toFixed(2)),sel,caption);
  const d=5120,h=2304,w=3*d*h,f=2*n*w/1e9;
  return {steps:[
    make('摊平','把每个词元变成待分配的一行','进入前馈模块前，四路残差已经混成一路。把批次和序列长度合并，仍然能靠行号找回每个词元。',[['输入',S(B,T,d),'批次 × 位置 × 宽度'],['待分配的词元',S(n,d),'每行选自己的专家']],'合并前两维','shape = x.size()\nx = x.view(-1, self.dim)',...ref(893,'MoE.forward'),'改变形状本身没有训练新参数。'),
    make('打分','先用一张小矩阵问遍所有候选','每个词元的 5,120 个特征变成 384 个分数。首发配置把原始输出经过 softplus（即 ln(1 + exp(x))）再开平方，得到正数。这时还没有执行 384 个专家。',[['词元',S(n,d)],['路由矩阵转置',S(d,384)],['正分数',S(n,384),'每个位置一套分数']],'矩阵乘法与激活','s = linear(x, W) / temperature\nscores = sqrt(softplus(s))',...ref(813,'Gate.forward'),'路由矩阵也有计算成本，单层这一步约 '+nums(2*n*d*384/1e6)+' MFLOPs。',cells('第一个位置 · 只画 8 个候选',raw.map(x=>x.toFixed(2)),[],'从左到右编号 1 至 8。')),
    make('选六个','偏置能改变入选名单','只在排名时加偏置。第一个专家的原分是 0.90，加完是 '+scores[0].toFixed(2)+'。当前入选顺序为 '+sel.map(x=>x+1).join('、')+' 号。',[['正分数',S(n,384)],['按输入类型选偏置',S(n,384),'广播后的逻辑形状'],['入选专家编号',S(n,6)]],'按行取前六名','indices = (scores + bias).topk(6, dim=-1)[1]',...ref(824,'Gate.forward'),'每个位置只派给 6 位路由专家。热门专家可能收到过多词元，让其他卡等待。',step('加偏置后 · 高亮入选者',scores,'试着把偏置改成 0，观察 1 号和 7 号。')),
    make('算比例','回到原始分数，决定混合比例','再按刚才的编号从原分数里取数。入选者原分之和是 '+nums(sum)+'。例如 '+(sel[0]+1)+' 号的系数约为 '+raw[sel[0]]+' ÷ '+nums(sum)+' × 1.5 = '+nums(mix[sel[0]])+'。',[['原分数',S(n,384)],['入选编号',S(n,6)],['混合系数',S(n,6),'每行合计约 1.5']],'取原分、归一化和缩放','w = scores.gather(1, indices)\nw = w / (w.sum(-1, keepdim=True) + 1e-20)\nw = w * 1.5',...ref(825,'Gate.forward'),'偏置只影响名次。某个专家入选名次变了，但名单没变时，其混合系数不会改变。',step('还原到原编号 · 未选者用 0 表示',mix,'显示值四舍五入。共享专家不参加这次归一化。')),
    make('专家计算','每位专家各自处理分给它的行','假设某位专家收到 m 行。两条上投影把每行变成 2,304 个数，一条经过 SiLU 激活（让输入乘上一个由它自身决定的 0 到 1 之间的系数）后与另一条逐元素相乘。乘入路由系数，再映射回 5,120。',[['一路门控',S('m',h)],['一路内容',S('m',h)],['混合系数',S('m',1)],['专家贡献',S('m',d)]],'逐项相乘后做下投影','a = clamp_max(W1(x), 10)\nb = clamp(W3(x), -10, 10)\ny = W2(w * silu(a) * b)',...ref(845,'Expert.forward'),'m 由整批路由决定，所有路由专家的 m 相加是 '+nums(n*6)+'。不需要将每一行交给每一位专家。'),
    make('合并','按原行号求和，再加上共享专家','每张卡只计算它拥有的路由专家。参考实现把各卡的部分结果逐个位置相加，然后加上每个词元都会经过的共享专家。',[['跨卡求和后',S(n,d)],['共享专家',S(n,d)],['还原形状',S(B,T,d)]],'相加与恢复批次','if world_size > 1: dist.all_reduce(y)\ny += self.shared_experts(x)\nreturn y.view(shape)',...ref(891,'MoE.forward'),'虽然每次只动用 7 位专家，不同输入仍可能需要其他专家。只留下这 7 位的权重会改变模型。')
   ],metrics:[
    metric('单层专家矩阵乘加','全部 385 位',385*f,'选 6 加共享',7*f,'GFLOPs','人为设定所有专家都参与的上界。单个专家 3 次投影，每次乘加按 2 FLOPs。每位处理全部词元需 2 × '+nums(n)+' × 3 × 5,120 × 2,304 次浮点运算。实际派发总量是 7 份，未计路由、激活和通信。这里按逻辑任务量只算一次共享专家。参考实现先跨卡求和，再在各进程分别执行共享专家，实际可能重复计算。'),
    metric('需保留的专家权重总量','全部参与',385*w/1e9,'稀疏路由',385*w/1e9,'十亿参数','即使路由稀疏，仍有 385 × 3 × 5,120 × 2,304 个权重。存储位宽和分片方式才决定每卡字节数。'),
    metric('路由专家纯权重载荷','假设全 BF16',384*w*2/2**30,'FP4 数值位',384*w/2/2**30,'GiB','只看一层的 384 位路由专家。BF16 每项 2 字节，FP4 数值部分每项半字节，尚需尺度和对齐。共享专家单算。这是压低位宽带来的变化。')
   ],limit:'第一个对照用于隔离稀疏路由的作用。全算 385 位是一条假想基线，无法用它预测相同质量的稠密模型会慢几倍。参数量也不等于显存峰值。',check:['把 1 号的偏置从 0 改为 −0.28，排名和权重会发生什么？','1 号变成 0.62，排在第六，仍胜过第七名的 0.60。入选名单未变，使用原始分数计算的权重也不变。可以再试 −0.50，观察名单真正变化。']};
 }
};
window.flows.replay={
 tag:'V4.1 · CED',title:'一段长输入，后 20 层到底读了多少？',
 sub:'跟一条没有前缀缓存的请求走完预填充。比较完整前向与末尾重放，再检查调试开关怎样改变执行路径。',
 intro:'**因果编码器与解码器（CED）**把 40 层语言主干分作前后两段。这里是一条长度为 T 的纯文本输入，前 20 层运行全部位置，后 20 层取决于推理引擎。SWA 指局部滑动窗口注意力。\nDeepSeek 开源的 Transformer.forward 按层执行。有限重放以报告和 SGLang 文档为准，代码框里写明两种来源。示例假设引擎支持重放，其他条件已经满足。',
 controls:[opt('T','输入词元数',[64,128,256,4096,65536,1000000],4096),opt('debug','需要的输出',[[0,'续写下一个词'],[1,'还要输入位置的对数概率']],0)],
 refs:[conf,['DeepSeek · 第 20 页，Decoder SWA Bounded Replay',report+'#page=20'],['DeepSeek · 参考实现 Transformer.forward',model+'#L1261'],['SGLang · SWA bounded replay 的适用条件',sg]],
 build({T,debug}){
  const r=debug?T:Math.min(T,128),m=20*T+20*r;
  const link=['报告 第 3.2.2 节 · 算法示意',report+'#page=20'];
  return{steps:[
   make('嵌入','读取所有位置的编号','先查词表得到每个位置的一排数。为进行多路残差混合，参考代码把这一排复制成四路。',[['编号',S(1,T)],['查表后',S(1,T,5120)],['层间状态',S(1,T,4,5120)]],'查表，再展开四路','h = self.embed(input_ids)\nh = h.unsqueeze(2).repeat(1, 1, 4, 1)',...ref(1261,'Transformer.forward'),'张量形状描述逻辑数据。生产引擎可以分块执行，未必整块常驻。'),
   make('前半程','先把每个位置读一遍','编码器的 20 层都要处理完整输入。每个位置只允许使用它当时能见到的内容。末层输出还将提供后半段共享的全局信息。',[['输入长度',S(1,T,4,5120)],['编码器末层',S(1,T,4,5120)]],'前 20 层','h = encoder(h)  # 全长',...link,'这一段固定需要 '+nums(T*20)+' 个层位置。一个位置经过一层记一次。'),
   make('留下全局','保留可以跨越整篇资料的记录','从编码器末层产生 5,120 维的混合输入，对每个位置投影出 512 维全局主记录。后半段共享这份历史。这里展示的是全局主 KV，不包括索引键。',[['混合输入',S(1,T,5120)],['全局主记录',S(1,T,512)]],'压缩通道，保留长度','global_kv = project(encoder_output)',...link,'就算后半段只重放 128 个位置，早先的全局信息仍然可以参与检索。'),
   make('局部重放','哪些位置还得走过后半段？',debug?'你选了输入对数概率。为了给每个输入位置打分，SGLang 文档说明这类请求走完整的后半段。':T<=128?'输入没有超过窗口，所有位置都在最近 128 个之内，没有位置可以省。':'保留最后 128 个位置送进后半段，逐层建立局部记录，供接下来的生成使用。每层只在截断后的窗口里重建局部状态。',[['完整输入',S(1,T,4,5120)],['后半段输入',S(1,r,4,5120)]],'选取末尾 '+nums(r)+' 个位置','r = T if need_prompt_logprobs else min(T, 128)\nlate = decoder(h[:, -r:], global_kv)','SGLang · 路径选择示意',sg,'有限重放截断了多层局部依赖，不能保证与完整前向逐值相等。',cells('末尾 8 个等长区间 · 高亮示意触及的区间',Array.from({length:8},(_,i)=>i===7?'尾':String(i+1)),Array.from({length:Math.ceil(r*8/T)},(_,i)=>7-i),'高亮一个格子也可能只取其中一小段，实际取 '+nums(r)+' 个位置。')),
   make('开始写','用最后的位置预测下一枚词元','混合最后的残差状态，投影到词表。真正开始逐词生成后，每个新词仍要经过两段网络。这里仅画采样所需的最后一行。',[['最后一行',S(1,5120)],['候选分数',S(1,129280)],['新词元',S(1)]],'词表投影与采样','logits = self.head(self.norm(h))\noutput_ids = sample(logits, temperature)',...ref(1272,'Transformer.forward'),'这项优化作用在读输入的阶段。用户生成长文时的逐词间隔仍需另外测。')
  ],metrics:[
   metric('整次预填充的层位置','完整前向',T*40,'当前策略',m,'次','完整路径为 40 × '+nums(T)+'。当前路径为 20 × '+nums(T)+' + 20 × '+nums(r)+'。它反映经过的层数与位置数，不代表各层成本完全一致。'),
   metric('后半段单次 5120 → 1280 查询投影','处理全长',2*T*5120*1280/1e9,'当前策略',2*r*5120*1280/1e9,'GFLOPs','以一个后半段层的 wq_a 为例。每个位置 2 × 5,120 × 1,280 次浮点运算，分别乘 '+nums(T)+' 和 '+nums(r)+'。不含全局投影。'),
   metric('后半段全局主 KV 的逻辑元素','完整前向',T*512,'当前策略',T*512,'个','两种路径都要保存 '+nums(T)+' × 512 个主记录分量。量化打包和共享策略另算。')
  ],limit:'这里没有复用前一轮前缀，也没有把所有算子折算成统一时间。重放的局部记录只用于接下来的解码。真实系统还受引擎版本、并行方式和算子兼容性影响。',check:['开启有限重放、只续写且 T 很大时，为什么后半段几乎省完了，整次预填充却只省下约一半层位置？','前面的 20 层仍要读全部 T 个位置。节约比例为 (20T − 20r) ÷ 40T，r 远小于 T 时趋近 50%。']};
 }
};
})();
