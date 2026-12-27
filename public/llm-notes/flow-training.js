(() => {
  'use strict';
  const fmt = n=>n.toLocaleString('zh-CN',{maximumFractionDigits:4});
  const z='https://github.com/deepspeedai/DeepSpeed/blob/a181cbfcddf8b24bdb33e1ad130181de167ddab8/deepspeed/runtime/zero/stage_1_and_2.py';
  const zref=(l,r)=>({source:`stage_1_and_2.py · 第 ${l}–${r} 行（流程伪码）`,url:z+`#L${l}-L${r}`});
  const adam=['ZeRO 论文 · 第 10–11 页，混合精度 Adam 状态与分片','https://arxiv.org/pdf/1910.02054#page=10'];
  window.flows.zero={
    tag:'V3 · ZeRO',
    title:'卡数翻倍，为什么每张卡的训练显存没有减半？',
    sub:'跟着第 0 张卡做一次参数更新。分给同伴的可以是优化器记录，也可以是梯度，前向计算时仍然要用到整个参数组。',
    intro:'V3 报告披露了 ZeRO-1 数据并行，同时用了流水线并行和专家并行。下面按 ZeRO 论文和 DeepSpeed 开源实现做**独立演算**，不假设 V3 的内部代码、优化器精度或每组卡数。\n数据并行（DP）让 D 张卡看不同样本，共同训练同一组 N 个参数。把这组数字摊成一排，形状写作 [N]。只看同一个数据并行组内的一次更新，每张卡对应一个进程。',
    controls:[
      {key:'S',name:'分片阶段',value:1,options:[[1,'ZeRO-1'],[2,'ZeRO-2']]},
      {key:'D',name:'组内卡数 D',value:8,options:[[4,'4 张'],[8,'8 张'],[16,'16 张']]},
      {key:'N',name:'组内参数 N',value:1000000000,options:[[128000000,'1.28 亿'],[1000000000,'10 亿'],[7500000000,'75 亿']],hint:'取同一数据并行组需要维护的参数量。这里的 N 不能直接用混合专家模型的激活参数量代替。'}
    ],
    refs:[
      ['DeepSeek-V3 技术报告 · 第 12 页，训练并行方案','https://arxiv.org/pdf/2412.19437#page=12'],
      adam,
      ['ZeRO 论文 · 第 13–14 页，规约与收集的通信量','https://arxiv.org/pdf/1910.02054#page=13'],
      ['DeepSpeed · ZeRO 第 1 和第 2 阶段实现',z+'#L273'],
      ['NVIDIA NCCL 测试文档 · 三种集合通信的带宽系数','https://github.com/NVIDIA/nccl-tests/blob/master/doc/PERFORMANCE.md#allreduce']
    ],
    build({S,D,N}){
      const n=N/D, shard=S===2, part=`[${n}]`, whole=`[${N}]`;
      const full=Array.from({length:D},(_,i)=>i),cells=full.map(i=>'片'+i);
      const NGB=N/1e9, g=shard?n:N, opt=12*n, each=2*NGB*(D-1)/D;
      const tag='ZeRO-'+S, labels={left:'普通 DP',right:tag};
      const slots=(label,active,note)=>({label,cells,active,note});
      return {
        steps:[
          {name:'同权重',title:'每张卡读不同材料，先用相同的权重',
           why:`假设第 0 张卡读开馆公告，第 1 张读临时通知。普通数据并行、ZeRO-1 和 ZeRO-2 都要给每张卡准备同一组完整的低精度权重。程序把许多不同形状的张量排进一段连续内存，按 ${D} 份标记归属，方便后面一起通信。`,
           nodes:[['参数组',whole,'原有各层摊平'],['按归属分段',`[${D}, ${n}]`,'逻辑视图'],['本卡可读权重',whole,'所有片段都在']],
           op:'标记边界',code:'W = flatten(parameters)\nparts = split_equal(W, D)\nmy_view = parts[0]',...zref(515,551),
           cost:`每个低精度权重用 2 字节，完整一份 ${fmt(2*NGB)} GB。视图只是指向原数据的一段，不能把它当第二份权重重复计费。`,
           strip:slots('第 0 张卡能读取哪些低精度参数？',full,'一格代表 '+fmt(n)+' 个参数。')},
          {name:'分账本',title:'谁负责记住上次往哪里调了多少？',
           why:'Adam 优化器为每个参数维护两项历史统计，一项跟踪梯度的方向和大小，一项跟踪梯度平方。再保留一份高精度主权重，避免很小的更新被低精度舍入吞掉。普通 DP 每张卡各记全部，ZeRO-1 和 ZeRO-2 都只记自己的一片。',
           nodes:[['本卡负责',part,'取第 0 片'],['高精度主权重',part,'每项 4 字节'],['两项统计',`[2, ${n}]`,'各 4 字节'],['三份记录合计',`[3, ${n}]`,'逻辑合计']],
           op:'建立状态',code:'master = float32(copy(parts[0]))\nm = zeros_like(master)\nv = zeros_like(master)',...zref(569,596),
           cost:`每卡三份记录从 12 × ${fmt(N)} 字节降到 12 × ${fmt(n)} 字节。实际的历史统计可以等到第一次更新时才创建。`,
           strip:slots('第 0 张卡要给哪些片段记优化器状态？',[0],'其他卡分头负责余下各片。')},
          {name:'收梯度',title:shard?'梯度算好一批，就送往负责的卡':'先备齐本地梯度，再分给负责的卡',
           why:`梯度告诉我们改变某个权重会让误差怎么变。各卡看到的样本不同，所以要汇总。假设每卡样本一样多，先对相同位置的梯度求和，再除以 ${D}。各卡只拿回自己负责的那段平均梯度，叫做规约分散（Reduce-Scatter）。\n${shard?'ZeRO-2 把梯度分批汇总，释放不归本卡负责的部分。即使每卡都参与了全部梯度的计算，也无需始终保留全部梯度。':'ZeRO-1 只分优化器状态。按论文的存储口径，先为本地梯度预留完整空间，到更新时才只用自己负责的那段。'}`,
           nodes:[['每卡产生梯度',whole,'可逐批生成'],['本卡梯度预算',`[${g}]`,shard?'分批后保留':'全量预留'],['送给本卡更新',part,'取各卡平均']],
           op:'汇总分发',code:shard?'for bucket in backward_buckets():\n    keep_local(reduce_scatter_sum(bucket) / D)\n    release_other_parts(bucket)':'G = backward_all_local_gradients()\ng0 = reduce_scatter_sum(G) / D',...zref(2365,2398),
           cost:`${tag} 的梯度预算为每卡 ${fmt(g*2/1e9)} GB。张量刚产生时仍可能有整层梯度和通信缓冲区同时存在。图中是理想分片流程，源码可用多种通信操作组合出同样的结果。`,
           strip:slots('第 0 张卡按哪几片预留梯度空间？',shard?[0]:full,'切换 ZeRO 阶段，观察这一排。')},
          {name:'局部更新',title:'每张卡只算自己负责的权重更新',
           why:'第 0 张卡拿到第 0 片平均梯度，用它更新对应的两份历史统计和高精度主权重，再把新权重转为低精度，覆盖本卡权重的第 0 片。其余卡也在同时做各自那一片。此时每张卡上都还有旧数字。',
           nodes:[['平均梯度',part],['主权重和统计',`[3, ${n}]`],['更新后的第 0 片',part,'转回 16 位']],
           op:'Adam 更新',code:'master, m, v = adam_step(master, m, v, g0)\nparts[0].copy_(cast16(master))',...zref(3343,3362),
           cost:`本卡执行优化器更新的参数从 ${fmt(N)} 减到 ${fmt(n)}。模型前向、反向仍要在本卡处理自己的全部样本，整步时间不能按 ${D} 倍去除。`,
           strip:slots('哪些低精度片段已经换新？',[0],'此时先别开始下一轮前向。')},
          {name:'拼回权重',title:'收到其他卡的新片段，才能读下一批',
           why:'每张卡把自己更新的低精度权重交给其他卡，同时收回别人的新片段。这叫全收集（All-Gather）。它只同步前向需要的权重。高精度主权重和优化器历史仍留在各自负责的设备。',
           nodes:[['本卡更新',part],['其余卡更新',`[${D-1}, ${n}]`],['完整新权重',whole,'下一步可用']],
           op:'全收集',code:'all_gather_dp_groups(parts)\nW_next = flatten_view(parts)',...zref(3369,3377),
           cost:`按理想环形传输，每卡发送 ${D-1} 段，共 ${fmt(each)} GB，且接收同样多。普通 DP 在这个位置对应的是把平均梯度发给每张卡，再各自更新全部权重。`,
           strip:slots('哪些低精度片段已经换新？',full,'回到第 1 步，所有卡又持有一致的权重。')}
        ],
        metrics:[
          {name:'每卡训练状态 · 静态估算',a:16*NGB,b:(2*N+2*g+opt)/1e9,unit:'GB',...labels,
           formula:`普通 DP 每参数 16 字节 = 2 字节权重 + 2 字节梯度 + 12 字节主权重与两份历史。1 GB 为十亿字节。\nZeRO-1　(4 + 12 ÷ ${D}) × ${fmt(NGB)} = ${fmt((4+12/D)*NGB)} GB\nZeRO-2　(2 + 14 ÷ ${D}) × ${fmt(NGB)} = ${fmt((2+14/D)*NGB)} GB\n当前 ${tag} 每卡比普通 DP 少约 ${fmt((16*N-2*N-2*g-opt)/1e9)} GB。`},
          {name:'每卡负责更新的参数',a:N,b:n,unit:'个',...labels,
           formula:`每卡负责 ${fmt(N)} ÷ ${D} = ${fmt(n)} 个。两阶段都把优化器工作分出去。前向权重依然每卡 ${fmt(N)} 个，若这部分也超预算，要另看参数分片或模型并行。`},
          {name:'每次更新的每卡发送量 · 理想环形',a:2*each,b:2*each,unit:'GB',...labels,
           formula:`一轮规约分散或全收集，每卡发送 (D − 1) ÷ D 份完整数组，即 ${D-1} ÷ ${D} × ${fmt(2*NGB)} = ${fmt(each)} GB。\n普通 DP 的全规约（All-Reduce）可拆成规约分散梯度、全收集梯度。优化后的 ZeRO 路径把后半换成全收集权重。两者各发两轮，接收量另计。\n若某实现先全规约梯度，再收集权重，就有三轮，约 ${fmt(3*each)} GB。要用通信跟踪确认实际路径。`}
        ],
        limit:'以理想均分、16 位权重和梯度、32 位主权重与 Adam 两份统计为例。每步只同步一次，按单卡发送量计。未计激活、梯度累积、临时转换、填充和通信缓冲。实际峰值还受分桶大小及计算和通信重叠影响。传输字节相同也可能因为等待时间不同而速度不同。',
        check:['从 ZeRO-1 切到 ZeRO-2，这一组配置每张卡能再省多少？',`差别只在梯度这一项。每卡从 N 个梯度变为 N ÷ D 个，节约 2 × ${fmt(N)} × (1 − 1/${D}) 字节，即 ${fmt(each)} GB。若显存峰值出现在长序列前向，还需检查中间激活。`]
      };
    }
  };

  const layer='https://github.com/microsoft/LoRA/blob/c4593f060e6a368d7bb5af5273b8e42810cdef90/loralib/layers.py';
  const ds='https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/314113f8a7dadb388215396ba5fbee2c610a04d6/inference/';
  const lref=(l,r)=>({source:`loralib/layers.py · 第 ${l}–${r} 行（等价伪码）`,url:layer+`#L${l}-L${r}`});
  window.flows.lora={
    tag:'V4.1 · LoRA',
    title:'只调一小部分参数，原来的矩阵还要算吗？',
    sub:'借 DeepSeek-V4.1-Flash 真实的查询投影尺寸，给它接一条低秩适配支路。先数参数，再算一次前向和训练存储。',
    intro:'这里只改一个线性层，演示微软 LoRA 方法如何迁移到它，**不代表 DeepSeek 用过这套微调方案**。T 是一次送入的词元总数，先把批次和序列合成一轴。矩阵按 [行数，列数] 写，ᵀ 表示行列交换。\n原有权重叫 W。新增的两个小矩阵叫 A 和 B，r 是它们之间的窄通道宽度，也限制了改动矩阵的秩。α 控制改动的缩放。演示不丢弃输入元素。',
    controls:[
      {key:'R',name:'适配秩 r',value:16,options:[[4,'4'],[8,'8'],[16,'16'],[64,'64'],[256,'256']]},
      {key:'T',name:'词元总数 T',value:128,options:[[1,'1'],[128,'128'],[1024,'1,024'],[4096,'4,096']]},
      {key:'A',name:'缩放参数 α',value:32,options:[[8,'8'],[16,'16'],[32,'32'],[64,'64']],hint:'保持 A 和 B 的值不变时，改变 α 只改支路贡献的幅度。'}
    ],
    refs:[
      ['DeepSeek-V4.1-Flash · wq_a 的定义',ds+'model.py#L641'],
      ['首发推理配置 · dim 与 q_lora_rank',ds+'config.json#L3-L20'],
      ['LoRA 原论文 · 第 4 页，式 (3) 和权重合并','https://arxiv.org/pdf/2106.09685#page=4'],
      ['微软 loralib · 线性层定义、初始化与前向',layer+'#L90-L152'],
      adam
    ],
    build({R,T,A}){
      const n=1280*5120, m=R*(1280+5120), s=A/R;
      const x=`[${T}, 5120]`, y=`[${T}, 1280]`, a=`[${R}, 5120]`, b=`[1280, ${R}]`, mid=`[${T}, ${R}]`;
      const labels={left:'全层微调',right:'LoRA'};
      return {
        steps:[
          {name:'原路径',title:'先算原有的查询投影',
           why:'假设小舟需要学会用固定格式给出预约结果。可以保留原来的线性变换，只训练一个改动量。先看原路径。V4.1-Flash 的 \`wq_a\` 接收每个词元的 5120 个数，输出 1280 个数，再交给归一化和下一次投影。',
           nodes:[['输入 X',x],['原权重 W','[1280, 5120]','输出宽 × 输入宽'],['原输出 Y₀',y,'X 乘 Wᵀ']],
           op:'原层投影',code:'wq_a = Linear(5120, 1280)\nY0 = X @ W.T',source:'DeepSeek model.py · 第 641 行（尺寸代入伪码）',url:ds+'model.py#L641',
           cost:'W 本身有 5120 × 1280 = 6,553,600 个数。配置里的 q_lora_rank = 1280 描述模型已有的查询中间宽度。稍后选择的适配秩 r 是另加的训练参数，两个数字各有用途。'},
          {name:'锁定权重',title:'把想学习的改动拆成两个小矩阵',
           why:`全层微调允许修改 W 的每个数。LoRA 冻结 W，让 **ΔW = (α ÷ r) × BA**。矩阵 B 的列数与 A 的行数都为 ${R}，两者相乘恰好能得到与 W 同形的矩阵。训练中不用真的把它们乘成大矩阵。`,
           nodes:[['B',b,'向外展开'],['A',a,'向内压缩'],['等效改动 ΔW','[1280, 5120]','只看形状']],
           op:'按秩分解',code:'freeze(W)\nA = kaiming_uniform([r, 5120])\nB = zeros([1280, r])\nscale = alpha / r',...lref(108,125),
           cost:`微软示例的线性层将 A 随机初始化、B 置零，起步时 ΔW 为零。这里只训练 ${fmt(R*5120)} + ${fmt(R*1280)} = **${fmt(m)} 个数**。秩至多为 ${R}，因此无法表达任意满秩改动。`},
          {name:'压窄',title:'同一份输入，再走一条更窄的路',
           why:`支路仍然从原始 X 出发。先与 A 的转置相乘。左边最后一轴是 5120，右边第一轴也是 5120，两个轴配对相乘后求和，于是留下 ${T} 行、每行 ${R} 个数。`,
           nodes:[['同一份 X',x],['Aᵀ',`[5120, ${R}]`],['窄表示 U',mid,'X 乘 Aᵀ']],
           op:'向下投影',code:'U = X @ A.T',...lref(144,150),
           cost:`这一步有 ${fmt(T*5120*R)} 次标量乘法。若把 U 用 16 位数暂存一份，大小为 ${fmt(2*T*R)} 字节。词元数影响临时激活，A 的参数量不变。`},
          {name:'展开',title:'再变回 1280 维，才能和原结果相加',
           why:`用 B 的转置把每排 ${R} 个数映射到 1280 个数。此时支路与原路径的输出行数、列数都一样。当前 α ÷ r = ${A} ÷ ${R} = ${fmt(s)}，若某个支路分量在训练后为 0.25，缩放后贡献为 ${fmt(s*0.25)}。`,
           nodes:[['窄表示 U',mid],['Bᵀ',`[${R}, 1280]`],['支路输出 ΔY',y,`缩放 × ${fmt(s)}`]],
           op:'向上投影',code:'delta = (U @ B.T) * (alpha / r)',...lref(144,150),
           cost:`额外的 ${fmt(T*R*1280)} 次乘法和上一步都要执行。单独改 α 不会改变参数数目或矩阵乘法量。`},
          {name:'相加',title:'把原答案与修正量按位置相加',
           why:'将 Y₀ 和 ΔY 对应位置的数相加，再走模型原有的归一化和后续计算。反向传播时，误差会告诉 A 和 B 该往哪个方向调。W 保持固定，但如果更早的层也要训练，梯度仍可通过 W 传回输入。',
           nodes:[['原结果 Y₀',y],['改动 ΔY',y],['新结果 Y',y,'仍接原归一化层']],
           op:'逐元素相加',code:'Y = Y0 + delta\nreturn Y',...lref(144,152),
           cost:'第一步反向传播时 B 还全为零，经 B 传给 A 的损失梯度也为零。B 自己却可能收到非零梯度。待 B 更新后，A 也能从任务误差中学习。'},
          {name:'合并',title:'模型定版后，还要每次单跑支路吗？',
           why:'如果只部署这一种适配器，且精度与框架允许，可以先算 W′ = W + (α ÷ r) × BA。之后每次只乘一次 W′ 的转置。若多个场馆各有自己的适配器，保留支路可共享同一份 W，按请求切换更方便。',
           nodes:[['原权重 W','[1280, 5120]'],['缩放后的 BA','[1280, 5120]'],['合并后 W′','[1280, 5120]']],
           op:'一次性合并',code:'W_merged = W + (alpha / r) * (B @ A)\nY = X @ W_merged.T',...lref(137,152),
           cost:'合并后前向主矩阵乘法量恢复到原层水平。若部署权重经过量化，需要核对框架的反量化、合并和重新量化支持，用相同输入比较误差。不能把这段伪码直接用于低位存储。'}
        ],
        metrics:[
          {name:'单层可训练参数',...labels,a:n,b:m,unit:'个',
           formula:`全层　5120 × 1280 = ${fmt(n)}\nLoRA　${R} × (5120 + 1280) = ${fmt(m)}\n训练的参数少了 ${fmt(n-m)} 个，原矩阵还在内存里。`},
          {name:'单层训练状态 · 静态估算',...labels,a:16*n/2**20,b:(2*n+16*m)/2**20,unit:'MiB',
           formula:`每个可训练参数占 16 字节，含 16 位参数和梯度、32 位主权重及 Adam 的两份 32 位统计。冻结的 W 仅留 16 位权重。\n全层　16 × ${fmt(n)} ÷ 2²⁰ = ${fmt(16*n/2**20)} MiB\nLoRA　(2 × ${fmt(n)} + 16 × ${fmt(m)}) ÷ 2²⁰ = ${fmt((2*n+16*m)/2**20)} MiB\n1 MiB = 2²⁰ 字节。`},
          {name:'未合并时单次前向矩阵乘加',...labels,a:2*T*n/1e6,b:2*T*(n+m)/1e6,unit:'MFLOPs',
           formula:`乘加算两次浮点运算。全层前向为 2 × ${fmt(T)} × ${fmt(n)} 次，未合并 LoRA 保留这项，另外加 2 × ${fmt(T)} × ${fmt(m)} 次。\n每百万次浮点运算计 1 MFLOP。未合并的两次额外投影共增加 ${fmt(2*T*m/1e6)} MFLOPs。训练中还能省下对 W 求梯度的工作，这里只比较前向。`}
        ],
        limit:'范围仅为一个无偏置线性层。训练状态采用教学假设，不推测厂商的训练精度。未计激活、反向计算、逐元素加法、缩放、通信和合并时的临时空间。改变 r 后还要用相同数据和训练预算比较任务效果。',
        check:['把 r 翻倍，为什么训练显存和前向计算都没有翻倍？','矩阵 A、B 的参数数目及其乘法量翻倍，但冻结的 W 仍占同样的存储，原路径的乘法量也不变。若 α 不变，支路缩放系数还会减半。']
      };
    }
  };
})();

