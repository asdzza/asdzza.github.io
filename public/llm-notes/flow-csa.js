(() => {
  'use strict';
  const root = 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/314113f8a7dadb388215396ba5fbee2c610a04d6/';
  const impl = root + 'inference/';
  const report = root + 'DeepSeek_V41_Tech_Report.pdf';
  const src = (name, from, to, file = 'model.py') => ({
    source: `${file} · ${name} · L${from}–${to}`, url: impl + file + '#L' + from
  });
  const n = x => x.toLocaleString('zh-CN', {maximumFractionDigits: 4});
  const mm = x => n(x / 1e6);
  const mib = x => n(x / (2 ** 20));
  window.flows.csa = {
    title: 'CSA2 怎样从长文里挑出重点？',
    sub: '跟着一个新词元，看哪些记录每层都要写，哪些只写一次，哪些连挑选结果也能共享。',
    tag: 'V4.1 · CSA2',
    intro: '用 DeepSeek-V4.1-Flash 首发权重的配置，追踪**逐词生成**。T 包含刚读入的词元，一次处理一条请求、一个新位置。形状从左到右是 [批量, 位置数, 头数, 宽度]，共享的向量省去头轴。头是并行查找信息的一组通道。下图合并所有设备的逻辑形状，层号从 0 起。代码框是按所列函数改写的伪码。读到共享数据时会追溯其来源。',
    controls: [
      {key:'T', name:'可见词元数 T', options:[256,1023,1024,8192,16384,65536,131072,1000000].map(t=>[t,n(t)]), value:65536, hint:'试试 1,023 与 1,024，观察编码器最后一对能否写入。'},
      {key:'layer', name:'观察哪一层', options:[[2,'2 · 编码器 Full'],[3,'3 · 编码器 Reuse'],[14,'14 · 编码器 Full'],[20,'20 · 解码器 Full'],[21,'21 · 解码器 Reuse'],[24,'24 · 解码器 Reindex'],[25,'25 · 解码器 Reuse'],[36,'36 · 解码器 Reindex'],[39,'39 · 解码器 Reuse']], value:24, hint:'Full 建记录并选位置，Reindex 换清单，Reuse 沿用清单。'},
      {key:'mode', name:'重选怎样计算', options:[[0,'仅计算候选 · 报告算法'],[1,'全算后遮挡 · 参考代码']], value:0, hint:'切换观察第 6 步和解码器索引开销。两者允许入选的范围相同。'}
    ],
    refs: [
      ['首发 inference/config.json · 层分组、窗口和头数',impl+'config.json'],
      ['model.py · Compressor、Indexer 与 Attention',impl+'model.py#L429'],
      ['kernel.py · 原地量化会写回还原值',impl+'kernel.py#L184'],
      ['首发报告 §2.3 · 三种共享方式和分层索引',report+'#page=10'],
      ['首发报告 §4.2.1 · 网络配置与分组',report+'#page=22'],
      ['首发报告 §6 · 全局 KV 每词元 890 字节及 V4 对比',report+'#page=37']
    ],
    build({T,layer,mode}) {
      const enc=layer<20, ratio=enc?2:1;
      const owner=enc?2+6*Math.floor((layer-2)/6):20;
      const pick=enc?owner:20+4*Math.floor((layer-20)/4);
      const full=owner===layer, reuse=pick!==layer, reselected=pick!==owner;
      const m=Math.floor(T/ratio), k=Math.min(m,512), width=k+128;
      const cap=Math.min(T,16384), scan=mode?T:cap;
      const incomplete=enc && T%2;
      const savedRows=3*Math.floor(T/2)+T, unshared=18*Math.floor(T/2)+20*T;
      const denseMain=(m+128)*64*512*2, sparseMain=width*64*512*2;
      const denseIx=T*5*32*128, currentIx=(T+4*scan)*32*128;
      const route=full?'Full':reuse?'Reuse':'Reindex';
      const branch=full?'这一层自己建全局记录、选位置。':reuse?`这一层沿用 ${owner} 号层的全局记录，也沿用 ${pick} 号层选出的位置。`:`这一层沿用 20 号层的全局记录，换一份位置清单。`;
      const domain=reselected?cap:m;
      const now=full?m:reuse?0:scan;
      return {
        steps:[
          {
            name:'提问', title:`${layer} 号层 · ${route} 也要提出自己的问题`,
            why:`想在几万字的手册中查「429 代表什么」。即使共用同一份资料，每层也可能从不同角度提问。${branch}主查询 Q 始终用本层的输入。先压到 1,280 维，再展开成 64 个头，每头 512 维。最后 64 维加入旋转位置编码，让匹配能感知相对位置。`,
            nodes:[['本层输入','[1,1,5120]','多路残差已混合'],['压低宽度','[1,1,1280]','中间表示 qr'],['主查询 Q','[1,1,64,512]','保留给精读']],
            op:'两次投影', code:'qr = norm(WqA(x))\nq = heads(WqB(qr), 64, 512)\nrotate_last_64(q, T - 1)',
            ...src('Attention.forward',771,775),
            cost:'64 × 512 = 32,768 个查询分量。它们只服务当前这次提问，无需为所有旧位置永久保存。'
          },
          {
            name:'看近处', title:'给刚读过的 128 个位置留一条直接通路',
            why:'局部窗口保留最近的细节，例如刚出现的错误码。每层把新输入投影成一条 512 维记录，归一化并旋转末尾 64 维。窗口写满后循环覆盖最老的一条。所有主查询头共享这些记录。',
            nodes:[['本层输入','[1,1,5120]'],['新局部 KV','[1,1,512]','含位置信息'],['本层窗口','[1,128,512]','固定容量']],
            op:'写入窗口', code:'local = rotate(norm(Wlocal(x)))\nwindow[(T - 1) % 128] = fp8_roundtrip(local)',
            ...src('Attention._window_kv',701,721),
            cost:`当前覆盖的逻辑位置为 ${n(T-128)} 到 ${n(T-1)}，最新一条落在槽位 ${(T-1)%128}。仅按 FP8 数值算，每层 128 × 512 = 65,536 字节，另计缩放信息。`,
            strip:{label:'把窗口缩成 8 格看最新一次写入',cells:Array.from({length:8},(_,i)=>String(i)),active:[(T-1)%8],note:`示意槽号为 (${n(T)} − 1) 对 8 取余。真实窗口有 128 格。`}
          },
          {
            name:'建全局表', title:`追到 ${owner} 号层，${enc?'两枚词元合成一条':'每枚词元各写一条'}`,
            why:enc?
              '编码器的 0、1 号层只做局部注意力。之后每六层共用一份全局表。建表层把相邻两个位置的输入投影成两排值和两排打分，每排 512 个数。在每一列，给两项打分做 softmax 得到和为 1 的权重，再对两项值加权求和。每一对都凑齐才可见。':
              '解码器 20 到 39 号层共享一份全局表。20 号层接过因果编码器最后的输出，用一层投影和归一化得到每个位置的 512 维表示。压缩比是 1，没有合并相邻位置。这里主要靠跨层共享来省空间。',
            nodes:enc?[['一对输入','[1,2,5120]'],['值','[1,2,512]'],['分数','[1,2,512]'],['每对的结果','[1,1,512]','合并后归一化']]:[['源层输入','[1,1,5120]'],['每位置结果','[1,1,512]','投影后归一化']],
            op:enc?'按列加权':'投影',
            code:enc?'state.append(Wkv(x), Wgate(x))\nif pair_complete:\n    h = norm(sum_pair(values * softmax_pair(scores)))':'h = norm(Wkv(x))',
            ...src('Compressor.forward',enc?476:460,enc?485:462),
            cost:`当前已有 ${n(m)} 条完整记录。${incomplete?'T 是奇数，最后一枚暂存在配对缓冲区，不能提前生成下一条记录。':enc?'本次正好填满最后一对，新写一条。':'20 层共用这份记录，各自的局部窗口仍独立。'}${full?'':'这一步发生在前面的建表层，本层不用重算。'}`,
            strip:enc?{label:'手算一列 · 给两项值分配权重',cells:['2','×.25','+','6','×.75','=','5'],active:[0,3,6],note:'示意值为 2 和 6，加权后得到 5，随后还要归一化。'}:
              {label:'解码器的 5 组共用同一张表',cells:['20','24','28','32','36'],active:[0],note:'每格标出一组的起始层号。只有 20 号层写表。'}
          },
          {
            name:'做索引键', title:'一条 512 维记录，配一把 128 维检索键',
            why:'先快速定位，再仔细阅读。建表层从尚未旋转的全局表示 h 投影出索引键 K，给它加入位置信息。主 KV 的位置旋转和量化单独进行。编码器合并时取每组第一个位置的编号。这里展示两张累计表，实际脚本先跑索引，再写入本次的主 KV。',
            nodes:[['完整记录 h',`[1,${m},512]`,'累计逻辑形状'],['检索键 K',`[1,${m},128]`,'索引用的小表']],
            op:'缩短检索键',code:'index_K = rotate(norm(Wk(h)))\nstore_index(round_fp4(index_K, group=32))\n# 主 KV 在选好下标后写入\nstore_main(round_fp4(rotate(h), group=16))',
            ...src('Indexer.forward',537,549),
            cost:`按报告中的紧凑存储，两个 FP4 数占 1 字节，每组还有 1 字节缩放系数。主 KV 用 512 ÷ 2 + 512 ÷ 16 = 288 字节，索引键用 128 ÷ 2 + 128 ÷ 32 = 68 字节。这组的两张表共 ${n(m)} × 356 = ${n(m*356)} 字节。`
          },
          {
            name:'先粗读', title:`${owner} 号层要先扫过 ${n(m)} 条键`,
            why:'从建表层自己的中间表示 qr 投影出 32 个较小的索引查询。每个查询与每把检索键做 128 维点积，负分归零，再用该层输入算出的权重把 32 份分数合成一份。现在每条记录只有一个分数，64 个精读头稍后会共用位置清单。',
            nodes:[['索引查询','[1,1,32,128]'],['索引键 K',`[1,${m},128]`],['逐头点积',`[1,1,32,${m}]`],['各位置得分',`[1,1,${m}]`,'合并 32 头']],
            op:'合并分数',code:'iq = index_query(qr)\nraw = dot_each_head(iq, index_K)\nscores = sum_heads(relu(raw) * scaled_weights(x))',
            ...src('Indexer.forward',551,560),
            cost:`首次扫描花 ${n(m)} × 32 × 128 = ${n(m*4096)} 次乘加。一次乘加记作 1 MAC。${full?'这是当前层自己的开销。':'这笔账计入建表层，本层开销见下一步。'}`
          },
          {
            name:'缩小范围',title:enc?'编码器直接按全表得分选择':reselected?`${pick} 号层在候选池中重选`:'20 号层一边自选，一边给后层圈范围',
            why:enc?
              `编码器不使用解码器的候选池。${owner} 号层从全部 ${n(m)} 条记录中选出高分项，同组其他层沿用这份清单。改变「重选怎样计算」只影响解码器。`:
              `20 号层先从全表选出自己的清单。另将每 8 个连续位置编成一块，用块内最高分代表这一块，最多选 2,048 块。参考代码会保留最新的一块。这样 24、28、32、36 号层能用各自的新查询，在最多 16,384 个候选内各选一份清单。${reselected?'当前清单来自这次受限搜索。':'当前清单来自首轮全表搜索。'}`,
            nodes:enc?[['建表层得分',`[1,1,${m}]`],['可选记录',`[1,1,${m}]`,'无二次筛选']]:
              [['全表得分',`[1,1,${T}]`],['连续块',`[1,1,${Math.ceil(T/8)}]`,'每 8 项取最大'],['候选掩码',`[1,1,${T}]`,`${n(cap)} 项可选`]],
            op:enc?'沿用范围':'保留高分块',
            code:enc?'allowed = all_complete_pairs\nif reuse: return shared_positions':
              'blocks = max_per_block(scores, size=8)\nkeep = take_best(blocks, 2048, include_last=True)\nmask = expand_to_positions(keep)\n'+(mode?'later = mask_outside(score_all(), mask)':'later = score_only_candidates(mask)'),
            ...(enc?src('Attention._compress_topk_idxs',723,739):src('select_candidate_blocks',584,611)),
            cost:`${layer} 号层本身对 ${n(now)} 项做索引点积。${reuse?'本层只拿清单。':''}${enc?'':mode?'参考代码第 557 行已算完所有位置，直到第 576 行才遮住候选之外的分数。可以核对选择结果，但没省下那些点积。':T<=16384?'历史还装得进候选池，重选没有减少点积。':'这里按报告中的稀疏路径估算。若首轮漏掉一个区块，后面四次重选都无法把它找回来。'}`
          },
          {
            name:'合并清单',title:`本层收到 ${width} 个地址，远近一起读`,
            why:`${pick} 号层从 ${n(domain)} 个允许的位置里保留最多 512 个高分下标，再按位置排序。${reuse?'本层直接沿用这份全局清单。':''}脚本把 128 条窗口记录放在存储区前面，全局表接在后面，所以全局下标要先加 128。窗口与全局可能覆盖相同原文位置，但表示不同。`,
            nodes:[['窗口下标','[1,1,128]'],['全局下标',`[1,1,${k}]`,'整体加 128'],['合并下标',`[1,1,${width}]`,'供所有主查询头共享']],
            op:'拼接下标',code:'global_ids = sort_by_position(top_indices(scores, 512))\nids = concat(window_ids, global_ids + 128)\nkv = concat(window, global_table)',
            ...src('Attention.forward',775,781),
            cost:`完整 KV 视作 [1,${m+128},512]，精读只取其中 ${width} 条。${k===m?'本例所有记录都能入选，Top-K 还没有节省精读计算。':'被略过的记录仍须保存，下个词元可能要用。'}`
          },
          {
            name:'精读', title:'64 个头读同一批记录，给出的权重可以不同',
            why:'每个头用自己的主查询给选中的 512 维记录打分，分数除以 √512 后做 softmax，再用权重加权这些记录。分母还含一个可学习的空选项 attn_sink，它分到的权重不会带回内容。内核按块处理，不必一次展开所有头读取的全部记录。',
            nodes:[['主查询 Q','[1,1,64,512]'],['按地址读取',`[1,${width},512]`,'逻辑视图'],['精读分数',`[1,1,64,${width}]`,'按块归一化'],['各头输出','[1,1,64,512]']],
            op:'加权求和',code:'for tile in gather_blocks(kv, ids):\n    scores = q @ tile.T / sqrt(512)\n    update_online_softmax(scores, tile)\no = normalize_with_sink()',
            ...src('sparse_attn_kernel',311,390,'kernel.py'),
            cost:`每个地址，每头要做一次 512 维点积和一次 512 维加权累加。${width} × 64 × 512 × 2 = ${n(sparseMain)} MAC。这里没有包括索引打分、投影或 softmax。`
          },
          {
            name:'送回主干',title:'把 64 个头的结果送回 5,120 维主干',
            why:'先反向旋转各头末尾的 64 维，再把每 8 个头合成一组。每组有 8 × 512 = 4,096 个分量，分别投影到 1,024 维。拼成 8,192 维后再映射回主干宽度，才能接入残差通路。',
            nodes:[['按头分组','[1,1,8,4096]'],['各组投影','[1,1,8,1024]'],['拼接','[1,1,8192]'],['本层注意力输出','[1,1,5120]']],
            op:'分组后投影',code:'groups = reshape(inverse_rotate(o), 8, 4096)\ncompressed = project_each_group(groups, 1024)\ny = WoB(flatten(compressed))',
            ...src('Attention.forward',781,791),
            cost:'这两次输出投影仍需 8 × 4,096 × 1,024 + 8,192 × 5,120 = 75,497,472 MAC。精读开销变小后，其他投影可能占去更多时间。'
          }
        ],
        metrics:[
          {name:`${layer} 号层 · 主注意力乘加`,a:denseMain/1e6,b:sparseMain/1e6,unit:'百万 MAC',left:'全表精读',right:'只读入选项',
           formula:`固定本层的压缩方式和 128 项窗口，仅改变全局读取数。每项 2 × 64 × 512 次乘加。\n全读 (${n(m)} + 128) 项，筛后读 (${k} + 128) 项，省 ${mm(denseMain-sparseMain)} 百万 MAC。${reuse?'本层复用了清单，索引点积为零。':`本层另花 ${mm(now*4096)} 百万 MAC 做索引点积。`}`},
          {name:'解码器 · 五次索引点积',a:denseIx/1e6,b:currentIx/1e6,unit:'百万 MAC',left:'五次全扫',right:mode?'先算后遮挡':'候选内重选',
           formula:`固定 20 个解码器层，仅 5 层运行索引器。每项 32 × 128 次乘加。\n对照为 5 × ${n(T)} 项。本方案为 ${n(T)} + 4 × ${n(scan)} 项，省 ${mm(denseIx-currentIx)} 百万 MAC。${mode?'脚本为每一项计算分数，候选池只限制入选范围。':'只计算有效候选，首轮全扫仍会随 T 增长。'}`},
          {name:'全模型 · 跨层共享省多少',a:unshared*356/2**20,b:savedRows*356/2**20,unit:'MiB',left:'各层各存',right:'只存四份表',
           formula:`固定每条紧凑记录 356 字节。假设有全局分支的每层独立保存，需 18 × ⌊T/2⌋ + 20 × T = ${n(unshared)} 条。实际共享后为 3 × ⌊T/2⌋ + T = ${n(savedRows)} 条，省 ${mib((unshared-savedRows)*356)} MiB。\n⌊T/2⌋ 表示完整的词元对数。偶数长度平均每个词元 (3 ÷ 2 + 1) × 356 = 890 字节。`},
          {name:'全模型 · 紧凑量化再省多少',a:savedRows*1280/2**20,b:savedRows*356/2**20,unit:'MiB',left:'BF16 存储',right:'紧凑 FP4',
           formula:`这次固定共享后的 ${n(savedRows)} 条记录。BF16 每条 (512 + 128) × 2 = 1,280 字节，按 FP4 打包并带缩放后为 288 + 68 = 356 字节，省 ${mib(savedRows*924)} MiB。\n两张显存对比图的终点相同，节省量不能直接相加。`}
        ],
        limit:'每次只改变一个条件。前两项估计单词元生成时指定算子的乘加量，未计筛选、量化、通信等费用。后两项只计单请求的全局 KV 有效载荷，未计滑窗、配对缓冲、临时张量、设备副本或预分配余量。1 MiB = 1,048,576 字节。\n参考脚本用原地量化再还原，不能靠运行它直接得到紧凑存储的显存数。官方报告第 37 页给出的整代对照是全局 KV 约为 V4-Flash 的四分之一，其中多项设计同时发生了变化。以上估算不能换算成端到端提速倍数。',
        check: ['T 为一百万时，把每层精读上限从 512 减半，全局缓存会随之减半吗？','不会。精读只缩短了本次清单，后续问题仍可能用到其他记录。共享方式和存储精度不变，全局表仍约 890 MB。精读还包含 128 项局部窗口，读取项数从 640 降至 384，相关乘加量减少 40%。']
      };
    }
  };
})();
