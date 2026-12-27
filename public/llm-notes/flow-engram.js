(() => {
  'use strict';
  const revision = '314113f8a7dadb388215396ba5fbee2c610a04d6';
  const repo = 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/' + revision + '/';
  const hash = repo + 'inference/engram.py';
  const net = repo + 'inference/model.py';
  const report = repo + 'DeepSeek_V41_Tech_Report.pdf';
  // The first token IDs are distinct until lowercase ASCII duplicates uppercase.
  // The test strings alternate letters and isolated digits, so they require no BPE merges.
  const examples = ['A1b2', 'a1B2', 'A7b2', 'A1b3'];
  // Precomputed from compute_hash_multipliers with the released compressed vocab (99,092).
  // NumPy default_rng(10007 * layer), odd int64 multipliers, newest to oldest.
  const multipliers = [
    [76632096046245n, 4839876093313n, 35959672319349n, 73987337458391n],
    [67716810739261n, 51510806800915n, 30921347202721n, 82619226485591n]
  ];
  // EngramLayout.from_args assigns 48 successive distinct primes starting at 16M.
  // Offsets restart in each layer. All operations below except the hash fit Number exactly.
  const primes = [
    [16000057,16000079,16000081,16000097,16000121,16000129,16000133,16000183,
     16000189,16000207,16000211,16000253,16000277,16000289,16000307,16000321,
     16000339,16000381,16000393,16000399,16000403,16000409,16000447,16000463],
    [16000477,16000487,16000499,16000507,16000511,16000573,16000609,16000627,
     16000667,16000669,16000693,16000697,16000711,16000729,16000759,16000769,
     16000781,16000799,16000813,16000819,16000841,16000877,16000879,16000889]
  ];
  function sum(nums) { return nums.reduce((a,b) => a+b, 0); }
  const bases = primes.map(p => p.map((_, i) => sum(p.slice(0,i))));
  const total = sum(primes.flat());
  const fmt = x => x.toLocaleString('en-US', {maximumFractionDigits: 3});
  function addressAt(lookup, pos, layerIndex) {
    const window = [0,1,2,3].map(shift => lookup[pos-shift] ?? 2);
    const products = window.map((id,i) => BigInt(id)*multipliers[layerIndex][i]);
    let mixed = products[0];
    const words = products.slice(1).map(x => (mixed ^= x));
    const rows = primes[layerIndex].map((p,i) =>
      bases[layerIndex][i] + Number(words[Math.floor(i/8)] % BigInt(p))
    );
    return {window, words, rows};
  }
  window.flows.engram = {
    tag: 'V4.1 · Engram',
    title: '查一次短语，怎样写入四条残差通路？',
    sub: '跟着四位代号的末尾走一遍真实查表过程。把 A1b2 换成 a1B2，再把 1 换成 7，观察哪些行号会变化。',
    intro: '从 0 开始数层和行。**B** 是批内请求数，**T** 是本轮每条请求送入的位置数。读入时 T = 4，续写时前三个编号已经缓存，T = 1。图中追踪第一条请求的最后一位，其他请求只参与算量。编号、乘数、分区和查表行号来自首发配置与算法。没有加载权重，门控打分用教学数字。代码均为与所示运算对应的简化伪码。',
    controls: [
      {key:'sample',name:'输入代号',value:0,options:examples.map((s,i)=>[i,s]),hint:'不加对话模板或起始标记，直接按官方词表编码。'},
      {key:'trace',name:'追踪哪组查表头',value:13,options:[
        [12,'层 1 · 二元'],[13,'层 1 · 三元'],[14,'层 1 · 四元'],
        [142,'层 14 · 二元'],[143,'层 14 · 三元'],[144,'层 14 · 四元']
      ],hint:'仅改变观察位置。每层三组都计算，两层都有独立的表。'},
      {key:'workload',name:'本轮工作量',value:4,options:[
        [1,'续写 · 1 条 × 1'],[4,'读入 · 1 条 × 4'],[32,'读入 · 8 条 × 4'],
        [128,'续写 · 128 条 × 1'],[2048,'读入 · 512 条 × 4']
      ],hint:'批量变化用于估算，并非参考程序的默认容量。'}
    ],
    refs: [
      ['首发 inference/config.json · 表行数、层号、通路数与宽度',repo+'inference/config.json'],
      ['官方 tokenizer.json · 字母与数字的切分规则及词元编号',repo+'tokenizer.json'],
      ['engram.py · 从词表压缩到查表地址',hash+'#L17'],
      ['model.py · 分片、投影与门控',net+'#L296'],
      ['技术报告 §2.4.2 · 与原版 Engram 的差异',report+'#page=13'],
      ['技术报告 §3.1.3 · 预取、存储位置与训练',report+'#page=18']
    ],
    build({sample=0,trace=13,workload=4}) {
      const T = workload===1 || workload===128 ? 1 : 4;
      const B = workload/T;
      const layer = Math.floor(trace/10), li = layer===1 ? 0 : 1, gram = trace%10;
      const chars = Array.from(examples[sample]);
      // Only the four specified examples are supported. This maps their ASCII IDs.
      const ids = chars.map(s => s.charCodeAt(0)-30);
      const normalized = chars.map(s => s.toUpperCase().charCodeAt(0)-30);
      const perPosition = chars.map((_,pos)=>[0,1].map(i=>addressAt(normalized,pos,i)));
      const focus = perPosition[3][li];
      const both = perPosition[3].map(e=>e.rows), all = both[li];
      const from = (gram-2)*8, take = a => a.slice(from,from+8);
      const addresses = take(all), moduli = take(primes[li]), offsets = take(bases[li]);
      const rolling = String(focus.words[gram-2]);
      const rem = addresses[0] - offsets[0];
      const score = [-4,-1,1,4];
      const gates = score.map(x => 1/(1+Math.exp(-Math.sign(x)*Math.sqrt(Math.abs(x)))));
      const portion = chars.slice(-gram).join('');
      const indices = [0,1,2,3], recent = indices.slice(-gram);
      const shape = (...dims)=>'['+[B,T,...dims].join(', ')+']';
      const table8 = total*264 / 2**30, table16 = total*512 / 2**30;
      const projection = 2 * 6144 * 25600;
      const extra = 48*264*workload/1024;
      const cpu = {chars,ids,normalized,addresses,gram,layer,moduli,offsets,rolling,all,both,gates};
      const selected = T===1 ? [3] : indices;
      return {
        scene:cpu,
        steps:[
          {
            name:'压编号',title:'同一组字母，大小写算两份记忆吗？',
            why:'给小舟一个取件代号 **'+chars.join('')+'**。数字与字母交替，官方分词规则把它切成四个位置。主干仍用原始编号。Engram 单独用一张映射表，把相同规范形式归入同一行。比如大写 B 是 36，小写 b 是 68，两者压缩后都查 36。',
            nodes:[['原始编号',shape(),'每位置 1 个整数'],['压缩映射','[词表长度]','逐元素查一次'],['压缩编号',shape(),'位置数保持不变']],
            op:'按 ID 重映射',
            code:'mapped = token_map[input_ids]\nhistory.write(start_pos, mapped)',
            source:'engram.py · NgramHashState.forward · 第 164–167 行',url:hash+'#L164',
            cost:'原始编号 '+ids.join('、')+' → 压缩编号 '+normalized.join('、')+'。压缩词表有 99,092 种编号。只合并查表身份，序列不会变短。把 A1b2 改成 a1B2，两层的行号都不变，但主干仍能感知大小写。',
            strip:{label:'完整代号，亮起的是本轮送入的位置',cells:chars,active:selected,note:T===1?'前三位来自此前的输入缓存。':'四位一次送入，接下来跟踪最右一位。'}
          },
          {
            name:'回看',title:'在末尾同时读取二元、三元和四元组合',
            why:'从当前词元往左回看，最近的放在前面。沿最后一轴取前 2、3、4 个数就能得到三种长度。当前追踪 **'+portion+'**，它在计算时的顺序为 '+focus.window.slice(0,gram).join('、')+'。遇到序列开头或图片边界，就用填充编号 2 补齐更远的位置。',
            nodes:[['本轮编号',shape(),'加上已缓存的历史'],['相对距离','[4]','0、1、2、3'],['回看窗口',shape(4),'由近而远排列']],
            op:'取历史并堆叠',code:'for d in range(4):\n    cols.append(read_until_boundary(pos - d, pad=2))\ntokens = stack(cols, axis=-1)',
            source:'engram.py · NgramHashState.forward · 第 169–175 行',url:hash+'#L169',
            cost:'第一个位置的回看窗口为 ['+perPosition[0][li].window.join(', ')+']，最后一个为 ['+focus.window.join(', ')+']。续写时，历史编号来自上一轮。这里用到最近三位，参考实现仍保存更完整的编号缓存。',
            strip:{label:'按阅读顺序标出当前 '+gram+' 元组合',cells:chars,active:recent,note:'换成 A7b2，最后两位相同，三元和四元组合发生变化。'}
          },
          {
            name:'混合',title:'给距离不同的编号分别乘一个固定常数',
            why:'同一个数字出现在不同位置，应该留下不同的痕迹。每层有四个固定的奇数乘数。将编号与对应乘数相乘，再从最近一位开始做逐位异或。**异或**比较两个整数的二进制位，相异写 1，相同写 0。每多混入一个历史位置，就得到一个更长组合的整数。',
            nodes:[['回看编号',shape(4),'末轴为距离'],['两层乘数','[2, 4]','各层使用独立常数'],['乘积',shape(2,4),'层 × 距离'],['三种混合值',shape(2,3),'逻辑形状，逐次产生']],
            op:'逐位异或',code:'p = tokens[..., None, :] * multipliers\nmix2 = p[..., 0] ^ p[..., 1]\nmix3 = mix2 ^ p[..., 2]\nmix4 = mix3 ^ p[..., 3]',
            source:'engram.py · compute_hash_multipliers 与 forward · 第 64–83、179–182 行',url:hash+'#L179',
            cost:'层 '+layer+' 的当前组合按以下顺序计算，⊕ 表示异或。\n'+focus.window.slice(0,gram).map((id,i)=>'('+id+' × '+multipliers[li][i]+')').join(' ⊕ ')+' = '+rolling+'。浏览器用大整数运算，避免普通 JavaScript 位操作截成 32 位。'
          },
          {
            name:'定行号',title:'同一个混合值，为什么要查八行？',
            why:'用 **除法的余数** 把混合值映射到有限行数里。每个头分到一段独立的行，长度为不同的质数。先对长度取余，再加这段的起始行。两个短语在一段里碰巧撞行，在其他段仍有机会分开。两层的地址都可在主干计算前确定。',
            nodes:[['一种长度',shape(2,1),'每层 1 个混合值'],['分区长度','[2, 8]','每层 8 个质数'],['本阶地址',shape(2,8),'每头取一个余数'],['全部行号',shape(2,24),'三阶拼接，层内编号']],
            op:'取余并加起点',code:'local = mix[..., None] % primes_for_order\nrows = local + offsets_for_order\nids = concat([rows2, rows3, rows4], axis=-1)',
            source:'engram.py · EngramLayout 与地址计算 · 第 103–126、148–150、183–184 行',url:hash+'#L183',
            cost:'层 '+layer+' 的 '+gram+' 元第 1 头，'+rolling+' 除以 '+fmt(moduli[0])+' 余 '+fmt(rem)+'。加起始行 '+fmt(offsets[0])+' 得 **'+fmt(addresses[0])+'**。总共生成 '+fmt(workload*48)+' 个 int64 地址，若全部保留，占 '+fmt(workload*48*8)+' 字节。',
            strip:{label:'八个头的行号末四位',cells:addresses.map(x=>String(x).slice(-4).padStart(4,'0')),active:[0],note:'只追踪一组，实际每层 3 × 8 = 24 个地址。'}
          },
          {
            name:'取行',title:'取到 24 个行号，就能从大表拿出向量',
            why:'进入层 '+layer+' 前，选出这一层的 24 个行号。每行存 256 个八位浮点数（FP8），每 32 个数共用一个一字节的缩放系数。参考程序按行分给多张卡，各卡只保留自己负责的行贡献，其余置零，再跨卡求和，把数值拼回完整结果。',
            nodes:[['本层地址',shape(24),'挑出一层'],['表中数值',shape(24,256),'每项 1 字节'],['缩放系数',shape(24,8),'每组 32 项'],['还原后的行',shape(24,256),'BF16，每项 2 字节']],
            op:'取行并还原',code:'rows = gather(weight, local_ids)\ns = gather(scale, local_ids)\ny = dequantize_in_groups_of_32(rows, s)\nfull = sum_over_ranks(mask_nonlocal(y))',
            source:'model.py · ParallelEngramEmbedding.forward · 第 313–325 行',url:net+'#L313',
            cost:'每个位置、每个模块取 24 × (256 + 8) = **6,336 字节**有效表数据。还原后是 24 × 256 × 2 = 12,288 字节。表分片、越界占位读、缓存命中和跨卡通信都会改变实际流量。',
            strip:{label:'一行的 8 个数据块',cells:Array(8).fill('32'),active:indices.concat([4,5,6,7]),note:'每块对应一个缩放系数，合计 256 个数、8 个系数。'}
          },
          {
            name:'拼接',title:'把 24 个短向量依次排成长向量',
            why:'先排二元的 8 行，再排三元和四元。每种长度提供 8 × 256 = 2,048 个数。把最后两个轴展平，得到一条 6,144 维的向量。同一位置上的三种局部线索都保留下来，交给下一步变换。',
            nodes:[['每层查表结果',shape(24,256),'头 × 每行宽度'],['按长度分组',shape(3,2048),'等价视图'],['输入投影',shape(6144),'每位置一条长向量']],
            op:'展平末两轴',code:'flat = rows.flatten(start_dim=-2)',
            source:'model.py · Engram.forward · 第 353 行',url:net+'#L353',
            cost:'展平前后都是 '+fmt(workload*6144)+' 个数。若底层存储连续，改变视图即可。改变形状本身没有省下任何数值，也没有矩阵乘法。',
            strip:{label:'每格代表两个头，共 512 维',cells:['二','二','二','二','三','三','三','三','四','四','四','四'],active:indices.map(x=>x+4*(gram-2)),note:'高亮部分是刚才跟踪的 8 个头。'}
          },
          {
            name:'投影',title:'一次矩阵乘法，准备四个键和一个共享值',
            why:'主干有四条并行传递的残差通路，每条宽 5,120。对查到的长向量做一次线性变换，产生四个用来比较语境的**键**，再加一个共同的**值**。值是准备加回主干的信息，下一步要决定每条通路接收几成。',
            nodes:[['查表向量',shape(6144),'3 组 × 2,048'],['权重矩阵','[25600, 6144]','输出 × 输入'],['投影结果',shape(25600),'5 组 × 5,120']],
            op:'乘权重转置',code:'kv = flat @ Wkv.T\nK, V = split(kv, [20480, 5120], axis=-1)\nK = reshape(K, [B, T, 4, 5120])',
            source:'model.py · Engram.forward · 第 353–355 行',url:net+'#L353',
            cost:'键 K 为 '+shape(4,5120)+'，共享值 V 为 '+shape(5120)+'。每个位置每个模块需 6,144 × 25,600 次乘加。乘、加各算一次浮点运算，约合 **314.57 MFLOP**。这是查表之外的计算。',
            strip:{label:'投影结果的五段，每段 5,120 维',cells:['K1','K2','K3','K4','V'],active:[4],note:'四个键分别匹配四条通路，末段 V 共享。'}
          },
          {
            name:'门控',title:'查到同一行，为什么写入量仍能不同？',
            why:'每条通路把当前状态与自己的键逐项相乘，并乘上学到的权重再求和。两边分别按均方根归一化，得分还要除以 √5,120。随后保留符号开平方，再用 Sigmoid 函数把分数压到 0 和 1 之间。每条通路有一个独立的门，四个门不必加起来等于 1。',
            nodes:[['主干状态',shape(4,5120),'每条状态不同'],['四个键',shape(4,5120),'查表后投影得到'],['匹配分',shape(4),'沿宽度轴归约'],['门控系数',shape(4),'每条通路一个数']],
            op:'比较并归一化',code:'u = rmsnorm(h, Wq) * rmsnorm(K, Wk)\ndot = sum(u, axis=-1) / sqrt(5120)\nz = copysign(sqrt(max(abs(dot), 1e-6)), dot)\ngate = sigmoid(z)',
            source:'model.py · Engram.forward · 第 356–364 行',url:net+'#L356',
            cost:'**手设教学分数**为 −4、−1、1、4。以第一条为例，−4 变成 −2，门值为 1 ÷ (1 + exp(2)) ≈ 0.119。图像位置的门会直接置零。页面没有运行模型来生成这些分数。',
            strip:{label:'四条通路的示例门值',cells:gates.map(x=>x.toFixed(2)),active:[3],note:'第 4 条接收约 88%，第 1 条只接收约 12%。'}
          },
          {
            name:'写回',title:'把通路各自需要的那一份加回去',
            why:'共享值补上长度为 1 的通路轴，门系数补上长度为 1 的宽度轴。计算时自动沿缺少的维度重复使用同一份数据，这叫**广播**。每条通路都把自己那一份增量加到原状态上。该层后面的注意力和专家模块仍然接收原来的形状。',
            nodes:[['门系数',shape(4,1),'沿宽度广播'],['共享值',shape(1,5120),'沿通路广播'],['原状态',shape(4,5120),'保留当前语境'],['更新状态',shape(4,5120),'形状保持不变']],
            op:'缩放并相加',code:'delta = gate[..., None] * V[..., None, :]\nout = (h + delta).to(input_dtype)',
            source:'model.py · Engram.forward 与 Transformer.forward · 第 365、1266 行',url:net+'#L365',
            cost:'假设同一维原本都是 5，共享值这一维是 2。结果为 5 + 2 × 各自的门值。每个位置每层需 4 × 5,120 次乘法和相同数量的加法。V4.1 的实现省去了原始 Engram 方案中的短因果卷积。',
            strip:{label:'同一维的四个示例输出',cells:gates.map(x=>(5+2*x).toFixed(2)),active:[0,3],note:'起点相同，写回后的值不同。'}
          }
        ],
        metrics:[
          {
            name:'两张表全部驻留的容量',left:'假设 BF16',right:'FP8 含系数',unit:'GiB',a:table16,b:table8,
            formula:'表行数 384,006,168 + 384,016,682 = '+fmt(total)+'。每行从 256 × 2 = 512 字节变为 256 + 8 = 264 字节，节省 **'+(table16-table8).toFixed(2)+' GiB**。按 1 GiB = 2³⁰ 字节换算。这是同尺寸表的存储格式对照。'
          },
          {
            name:'本轮有效查表数据',left:'仅基础词表',right:'再加 Engram',unit:'KiB',a:10*workload,b:10*workload+extra,
            formula:'假定普通查表每位置读 5,120 个 BF16 数，共 10 KiB。两个 Engram 模块再取 2 × 24 × 264 = 12,672 字节。本轮共 '+fmt(workload)+' 个位置，多取 **'+fmt(extra)+' KiB**。仅算需要的行和尺度，按次累加，未扣重复命中。'
          },
          {
            name:'本轮新增的键值投影计算',left:'不加模块',right:'两处 Engram',unit:'GFLOP',a:0,b:2*projection*workload/1e9,
            formula:fmt(workload)+' 个位置 × 2 个模块 × 6,144 × 25,600 × 2 次浮点运算。每位置额外约 **0.629 GFLOP**。这是一次前向的投影运算量，未计门控、哈希、通信或多卡重复执行。'
          }
        ],
        limit:'加入 Engram 会增加容量、取数和投影成本。它让模型按需取回局部搭配的表示。比较整机速度还要固定硬件、批量与任务质量再测。表容量指全模型合计，未含分片填充、投影权重和临时张量。参考程序按卡分表，技术报告另述推理时从主机内存预取的方案。移出显存仍需主机容量和传输带宽，强化学习采样时团队又选择把表留在显存里。',
        check:['从 A1b2 换成 A7b2，末尾的二元行号和门值会怎样变？','二元组合 b2 仍查相同行号。三元与四元组合的输入都变了，主干上下文也会改变。三组合并后才算门值，因此不能推断门值相同。演示为便于手算而固定了四个示例分数。']
      };
    }
  };
})();
