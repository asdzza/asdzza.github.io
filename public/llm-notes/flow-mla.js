(() => {
  'use strict';
  const root = 'https://github.com/deepseek-ai/DeepSeek-V3/blob/9b4e9788e4a3a731f7567338ed15d3ec549ce03b/';
  const py = (lo, hi) => root+'inference/model.py#L'+lo+'-L'+hi;
  const from = (lo,hi) => ({source:`model.py · MLA.forward · 第 ${lo}–${hi} 行（等价伪码）`,url:py(lo,hi)});
  const fmt = x => x.toLocaleString('zh-CN',{maximumFractionDigits:3});
  const shape = (...axis) => '['+axis.join(', ')+']';
  window.flows.mla = {
    title:'MLA 怎样把一整排键和值，换成一份共享记录？',
    tag:'V3 · MLA',
    sub:'同一份 DeepSeek-V3 权重有两种推理写法。跟着一个新词元走一遍，看看为什么要多做一些乘法，来少读一些历史数据。',
    intro:'**多头潜在注意力（MLA）**让多个注意力头共用一份压缩表示。这里追踪生成时的一步，每条请求刚读入 1 个新词元，T 包含它。B 是同时处理的等长请求数，P 是分摊 128 个头的进程数，每个进程负责 H = 128 ÷ P 个头。图中展示一个进程。\n形状从左往右读，常见顺序是 [请求数，本步位置数，本地头数，每头宽度]。不分头的向量省掉头数。第 3、4 步是同一输入的两个备选分支，实际只执行其一。',
    controls:[
      {key:'T',name:'可见位置 T',value:8192,options:[[1024,'1,024'],[4096,'4,096'],[8192,'8,192'],[16384,'16,384']]},
      {key:'P',name:'张量并行 P',value:16,options:[[1,'不分片 · 理论'],[8,'8 路'],[16,'16 路 · 官方示例']],hint:'每个进程对应一张卡。单路仅推算形状，不保证一张卡能装下全部权重。'},
      {key:'B',name:'同时请求 B',value:1,options:[[1,'1 条'],[4,'4 条'],[8,'8 条']]}
    ],
    refs:[
      ['DeepSeek-V3 报告 §2.1.1 · 图 2 与式 (1)–(11)','https://arxiv.org/pdf/2412.19437#page=7'],
      ['V3-671B 配置 · 61 层、128 头与低秩维度',root+'inference/configs/config_671B.json#L3-L21'],
      ['V3 开源推理 · 两种缓存的预分配与前向计算',py(414,497)],
      ['V3 默认批量和窗口 · ModelArgs',py(54,57)],
      ['生成入口 · 默认数据类型 BF16',root+'inference/generate.py#L100-L116'],
      ['官方启动示例 · 两个节点各八个进程',root+'README.md#L287-L302'],
      ['输出投影 · RowParallelLinear 跨进程求和',py(242,267)]
    ],
    build({T,P,B}){
      const H=128/P, expanded=H*320, latent=512+64;
      const x=shape(B,1,7168), q=d=>shape(B,1,H,d), c=shape(B,1,512);
      const scale=2*61/2**20, live=scale*B*T, reserved=scale*8*16384;
      const pair=2*B*H*T;
      // Multiply-add = 2 FLOPs. Both paths have an equal number of projection MACs.
      const common=7168*1536+1536*H*192+7168*576+H*128*7168;
      const projection=2*B*(common+H*512*256);
      const historyA=pair*320, historyB=pair*1088;
      const labels={left:'展开存',right:'压缩存'};
      return {
        steps:[
          {name:'做查询',title:'读同一个词，每个头各问一个问题',
           why:`小舟刚读到「闭馆」，要回头查日期和场馆。模型用查询向量 Q 表示想找什么。输入先从 7168 维投影到 1536 维，归一化以控制数值尺度，再展开为本地 ${H} 个头。每头 192 维分成 **128 维内容和 64 维位置**，只给后者做旋转位置编码（RoPE）。`,
           nodes:[['输入 x',x,'每个词一排数字'],['查询中间量',shape(B,1,1536),'先缩窄'],['各头查询 Q',q(192),'每头 128 + 64']],
           op:'低秩投影',code:'u = q_norm(wq_a(x))\nq = view(wq_b(u), B, 1, H, 192)\nq_c, q_r = split(q, [128, 64])\nq_r = RoPE(q_r)',...from(464,467),
           cost:`本地投影一次产生 ${H} × 192 = ${fmt(H*192)} 个数，重新分头不改变总数。后面的位置用它们自己的 Q 查找，旧 Q 不用存进 KV 缓存。`,
           strip:{label:'看一个头的 192 维查询',cells:['内容','内容','内容','内容','位置','位置'],active:[4,5],note:'每格代表 32 维，亮起的最后两格做旋转。'}},
          {name:'做记录',title:'同一个输入还要留给以后查',
           why:'沿另一条支路，从原来的 x 同时得到两部分。前 512 个数经归一化后记作 C，它们能生成所有头需要的内容键和值。另 64 个数单独旋转，得到所有头共用的位置键 R。**键用来匹配，值用来取回内容。**',
           nodes:[['同一个 x',x],['键值投影',shape(B,1,576),'wkv_a'],['共享记录',shape(B,1,576),'内容 512 ＋ 位置 64']],
           op:'切分与旋转',code:'kv, r = split(wkv_a(x), [512, 64])\nC = kv_norm(kv)\nR = RoPE(unsqueeze_head(r))',...from(468,470),
           cost:`这里把后续的归一化提前写出来。C 的形状是 ${c}，旋转时 R 暂时保留一个头轴 ${shape(B,1,1,64)}。图里 576 是两部分合计的宽度。`,
           strip:{label:'576 维里谁承担位置信息？',cells:['C','C','C','C','C','C','C','C','R'],active:[8],note:'每格 64 维。8 格内容加 1 格位置，与头数无关。'}},
          {name:'方案甲',title:'展开存，给每个头备好完整的键和值',
           why:`先看源码的 \`naive\` 分支。每个头用自己的投影矩阵，从 C 还原 128 维内容键和 128 维值。再给每个内容键拼上同一个 64 维位置键 R。这样每个头可以直接查自己那份历史。`,
           nodes:[['共享内容 C',c],['各头内容键和值',q(256),'128 ＋ 128'],['另取 R',shape(B,1,1,64),'广播给各头'],['当前键 K',q(192),'另写值 V '+q(128)]],
           op:'展开再拼接',code:'k_c, V = split_heads(wkv_b(C), H, [128, 128])\nK = concat(k_c, broadcast_heads(R, H))\nk_cache[:B, T-1:T] = K\nv_cache[:B, T-1:T] = V',...from(471,479),
           cost:`每层每请求的一个位置写入 ${H} × (192 + 128) = **${fmt(expanded)} 个数**。累积到 T 时，两个有效缓存分别为 ${shape(B,T,H,192)}、${shape(B,T,H,128)}。这是 MLA 自己的展开路径，与通用多头注意力的头宽未必相同。`},
          {name:'方案乙',title:'压缩存，所有头只留一份 C 和一份 R',
           why:`回到第 2 步，改走默认的 \`absorb\` 分支。直接把 C 和 R 写进两张表，不在缓存里给每个头复制一份键和值。下一次读历史时，再让各头带着自己的问题来查。`,
           nodes:[['内容 C',c],['位置 R',shape(B,1,1,64)],['内容表 C',shape(B,T,512),'另存位置表 R '+shape(B,T,64)]],
           op:'按位置写入',code:'kv_cache[:B, T-1:T] = C\npe_cache[:B, T-1:T] = squeeze_head(R)',...from(484,485),
           cost:`每层每请求每位置只写 512 + 64 = **576 个数**。本进程的缓存有效载荷缩至展开时的 ${(latent/expanded*100).toFixed(2)}%。把 P 调大，方案甲会因本地头数减少而变小。方案乙的两张表在每个进程各有一份，宽度不变。`,
           strip:{label:'追加一个新位置，旧位置不用重写',cells:['…','T−4','T−3','T−2','T−1','T'],active:[5],note:'从第 1 个位置起数。末格对应代码从 0 开始的下标 T−1。'}},
          {name:'吸收矩阵',title:'键没有展开，怎样做点积？',
           why:'把矩阵乘法换个顺序。设一个头的内容键为 WₖC。查询 q 和它的匹配分数是 qᵀ(WₖC)，等于 (Wₖᵀq)ᵀC。于是用这个头的 Wₖ 先变换**当前查询**，再用结果直接匹配压缩历史。ᵀ 表示把矩阵的行列互换。',
           nodes:[['内容查询',q(128)],['键投影 Wₖ',shape(H,128,512),'每个头一块'],['变换后查询',q(512),'可以直接与 C 匹配']],
           op:'变换查询',code:'W = view(dequant_if_needed(wkv_b.weight), H, 256, 512)\nWk = W[:, :128, :]\nq_abs = einsum("bshd,hdc->bshc", q_c, Wk)',...from(481,483),
           cost:'手算验一下。取 q = [1, 2]，C = [4, 5]，Wₖ 两行为 [1, 3] 和 [2, 1]。先算键得 [19, 13]，再点积得 45。先算查询得 [5, 5]，再与 C 点积也得 45。真实矩阵更大，浮点舍入会带来小差异。'},
          {name:'查历史',title:'内容和位置各给一份分数',
           why:`每个头把 512 维的新查询与每个 C 做点积，再把 64 维的位置查询与对应 R 做点积。把两项相加、乘上模型的缩放系数，最后沿 ${fmt(T)} 个位置做 Softmax，让每个头自己的权重之和等于 1。`,
           nodes:[['内容分数',shape(B,1,H,T),'点积宽度 512'],['位置分数',shape(B,1,H,T),'点积宽度 64'],['注意力权重',shape(B,1,H,T),'最后一轴为历史位置']],
           op:'相加再归一',code:'a = einsum("bshc,btc->bsht", q_abs, kv_cache[:B, :T])\nb = einsum("bshr,btr->bsht", q_r, pe_cache[:B, :T])\np = softmax((a + b) * softmax_scale, dim=-1)',...from(486,490),
           cost:`头数和被查的位置数都没减少。每对查询与位置的打分宽度从 192 变成 512 + 64 = 576，点积乘法增为 3 倍。缩放沿用原始查询的 192 维及长上下文修正，不能改用 576。`},
          {name:'合并值',title:'先在压缩空间里求和，最后才展开值',
           why:'设权重为 p，值投影为 Wᵥ。因为同一个头在不同位置使用同一个 Wᵥ，所以 Σ pₜ(WᵥCₜ) = Wᵥ(Σ pₜCₜ)。先把多条历史 C 加权汇总成一条，再将这条 512 维结果变回每头 128 维。',
           nodes:[['权重 p',shape(B,1,H,T)],['内容历史',shape(B,T,512)],['加权内容',q(512)],['每头输出',q(128)]],
           op:'加权再投影',code:'mix = einsum("bsht,btc->bshc", p, kv_cache[:B, :T])\nWv = W[:, 128:, :]\nout = einsum("bshc,hdc->bshd", mix, Wv)',...from(491,495),
           cost:'展开存时，对历史值做加权的宽度是 128。压缩存时宽度是 512，乘法数增为 4 倍。加上前一步打分，两项合计从每对 320 次乘法变成 1088 次。'},
          {name:'送回主干',title:'两条路线都交回一排 7168 个数',
           why:`合并本地 ${H} 个头，把每头 128 个数拼成一排。输出投影 \`wo\` 将本地这部分映射回 7168 维。${P===1?'这里没有分片，直接得到完整结果。':`${P} 个进程再逐元素相加，让每个进程得到完整结果。这次跨卡求和叫 All-Reduce。`}`,
           nodes:[['每头输出',q(128)],['拼成一排',shape(B,1,H*128)],['送回主干',x,'与输入同宽']],
           op:'输出投影',code:'local = flatten_heads(out)\ny = wo(local)  # 内部按需跨进程求和',...from(494,497),
           cost:'压缩存让需要保留的历史小了，但部分矩阵乘法更多。若设备原来大多在等显存读数，少搬数据可能很有价值。若计算资源已饱和，就要实测这笔交换是否划算。'}
        ],
        metrics:[
          {name:'61 层有效 KV 载荷 · 每进程',...labels,a:live*expanded,b:live*latent,unit:'MiB',
           formula:`每个数按 BF16 的 2 字节计。1 MiB = 2²⁰ 字节。\n展开　${B} × ${fmt(T)} × 61 × ${H} × (192 + 128) × 2 ÷ 2²⁰ = ${fmt(live*expanded)} MiB\n压缩　${B} × ${fmt(T)} × 61 × (512 + 64) × 2 ÷ 2²⁰ = ${fmt(live*latent)} MiB\n每进程少 ${fmt(live*(expanded-latent))} MiB。${P===1?'这是去掉分片后的理论比较。':`本例 ${P} 个进程合计少 ${fmt(P*live*(expanded-latent))} MiB，压缩表按 ${P} 份计。`}`},
          {name:'参考代码预留的 KV 空间 · 每进程',...labels,a:reserved*expanded,b:reserved*latent,unit:'MiB',
           formula:`\`register_buffer\` 在初始化时按上限创建缓存。上面的有效数据已经包含在内，不能再加一次。\n把上式 B、T 换成默认上限 8 和 16,384，得到 ${fmt(reserved*expanded)} 和 ${fmt(reserved*latent)} MiB。调小实际请求数或长度不会缩小已分配张量。分页引擎的行为可能不同。`},
          {name:'打分与加权求和 · 单层单步',...labels,a:historyA/1e6,b:historyB/1e6,unit:'MFLOPs',
           formula:`一次乘加算 2 次浮点运算，1 MFLOP 为一百万次浮点运算。\n展开　2 × ${B} × ${H} × ${fmt(T)} × (192 + 128)\n压缩　2 × ${B} × ${H} × ${fmt(T)} × (512 + 64 + 512)\n这两项合计是原来的 **3.4 倍**，每进程多约 ${fmt((historyB-historyA)/1e6)} MFLOPs。`},
          {name:'再计入投影矩阵 · 单层单步',...labels,a:(historyA+projection)/1e6,b:(historyB+projection)/1e6,unit:'MFLOPs',
           formula:`每进程每请求共有的投影乘法为 7168 × 1536 + 1536 × ${H} × 192 + 7168 × 576 + ${H} × 128 × 7168。\n展开分支为新位置生成键和值，增加 ${H} × 512 × 256 次乘法。压缩分支变换查询并还原输出，增加 ${H} × (128 × 512 + 512 × 128) 次乘法。两者相同。\n各自给上一项加上 2 × ${B} × ${fmt(common+H*512*256)} 次浮点运算。历史越短，固定投影的影响越大。`}
        ],
        limit:'比较 V3-671B 参考实现的两种 MLA 路径，按单个进程核算。前两项只算缓存张量，不含权重、临时分数、显存分配余量。配置里的 FP8 描述权重，示例缓存按生成入口的 BF16 默认类型。后两项只算注意力矩阵乘加，略去归一化、位置旋转、缩放、Softmax、反量化和通信。这里没有测量硬件延迟，也不能将结果套用到 V4.1 的 CSA2。',
        check:['为什么网上常见的 71 倍，在官方 16 路示例里只剩约 4.44 倍？','不分片时展开缓存与压缩缓存的元素数之比为 128 × 320 ÷ 576 ≈ 71.11。分成 16 路后，展开缓存每进程只负责 8 个头，压缩缓存每进程仍保留 576 个数，比值变为 8 × 320 ÷ 576 ≈ 4.44。这两组数都只描述 KV 载荷，不能当作推理速度比。']
      };
    }
  };
})();

