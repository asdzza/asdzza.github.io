window.coding = [
  {
    "title": "手写因果多头自注意力",
    "lead": "面试题：给定形状为 (B, T, C) 的输入，不能在实现中调用现成注意力层。请写出返回同形状结果的因果多头自注意力，并证明它不会偷看未来。最后用 PyTorch 原生实现验算前向和反向。",
    "sections": [
      [
        "先把验收条件写在白板上",
        "设 B 是一批包含的序列数，T 是序列长度，C 是每个词元携带的特征数。把 C 分成 H 个注意力头，每头宽度 D = C ÷ H。要求 C 能整除 H。先约定只处理没有补齐空位的等长序列，不加偏置，也不随机丢弃连接。这里的因果关系允许当前位置读取自己，因为它要预测的是下一个词元。\n\n|动手前先预测|若 B=2，T=7，C=32，H=4|\n|一次线性变换得到 Q、K、V|2 × 7 × 96|\n|每一种拆成四个头|2 × 4 × 7 × 8|\n|每个头内两两打分|2 × 4 × 7 × 7|\n|按权重汇总 V|2 × 4 × 7 × 8|\n|换回位置优先，合并头|2 × 7 × 32|\n\n同一份输入经过三套不同投影，得到查询 Q、键 K 和值 V。Q 表示当前位置想找什么，K 表示每个位置可以用什么特征被找到，V 提供实际取回的内容。把三次线性投影合成一次大矩阵乘法，参数量没变，代码只需一次调用。"
      ],
      [
        "一行公式，三个常见错误",
        "每个头执行 **softmax(QKᵀ ÷ √D + M) V**。第 i 行代表正在查询的位置，第 j 列代表候选信息来源。掩码 M 在 j 大于 i 的地方填负无穷，其他地方加 0。\n\n**缩放除以 √D。** 若 Q、K 的分量彼此独立、均值为 0、方差为 1，D 个乘积相加的方差为 D。除以 √D 让分数量级比较稳定，避免 softmax 过早偏向单个位置。这里的宽度是单头宽度。\n\n**先屏蔽，再按最后一维归一化。** 每个查询对应一行，未来的位置应分到零概率。直接用 0 替换未来分数会出错，因为 exp(0) = 1。若一整行都是负无穷，普通 softmax 还会遇到未定义值，所以这道题保留对角线。\n\n**先换轴，再合并。** 输出此时是 (B,H,T,D)。直接强行改成 (B,T,C) 可能把不同位置的片段接在一起。先交换 H 与 T，再用 reshape 合并最后两维。"
      ],
      [
        "准备可复现环境",
        "以下命令适合 Windows 上装有 Python 3.12 的新目录，用虚拟环境隔离依赖，CPU 就能完成。两道练习共用这份环境。已有对应 PyTorch 环境时，可直接用该环境的 Python。\n\n```\npython -m venv .venv\n.venv\\Scripts\\python.exe -m pip install torch==2.7.1 --index-url https://download.pytorch.org/whl/cpu\n```\n\n将下一节整段代码另存为 `attention.py`。在同一目录下运行 `.venv\\Scripts\\python.exe attention.py`。测试函数单独调用原生注意力层作对照，手写模块自身只使用线性层和基本张量运算。"
      ],
      [
        "完整实现和自动测试",
        "```python\nimport torch\nfrom torch import nn\n\nclass CausalMHA(nn.Module):\n    def __init__(self, width, heads):\n        super().__init__()\n        if heads < 1 or width < 1 or width % heads:\n            raise ValueError(\"width must be divisible by heads\")\n        self.h, self.d = heads, width // heads\n        self.qkv = nn.Linear(width, 3 * width, bias=False)\n        self.proj = nn.Linear(width, width, bias=False)\n\n    def forward(self, x):\n        b, t, c = x.shape\n        # (B,T,3C) -> (B,T,3,H,D) -> three (B,H,T,D)\n        packed = self.qkv(x).reshape(b, t, 3, self.h, self.d)\n        q, k, v = packed.permute(2, 0, 3, 1, 4).unbind(0)\n        score = (q @ k.transpose(-2, -1)) / self.d**0.5\n        future = torch.ones(t, t, dtype=torch.bool,\n                            device=x.device).triu(1)\n        score = score.masked_fill(future, float(\"-inf\"))\n        weights = score.softmax(dim=-1)\n        y = weights @ v\n        return self.proj(y.transpose(1, 2).reshape(b, t, c))\n\ndef check():\n    torch.manual_seed(42)\n    torch.set_num_threads(1)\n    c, h = 32, 4\n    own = CausalMHA(c, h).double()\n    ref = nn.MultiheadAttention(c, h, dropout=0.0,\n                                bias=False, batch_first=True).double()\n    with torch.no_grad():\n        ref.in_proj_weight.copy_(own.qkv.weight)\n        ref.out_proj.weight.copy_(own.proj.weight)\n    close = lambda a,b: torch.testing.assert_close(\n        a, b, atol=1e-10, rtol=1e-8)\n    for t in (1, 7, 13):\n        own.zero_grad()\n        ref.zero_grad()\n        x = torch.randn(2, t, c, dtype=torch.double,\n                        requires_grad=True)\n        x_ref = x.detach().clone().requires_grad_()\n        mask = torch.ones(t, t, dtype=torch.bool).triu(1)\n        y = own(x)\n        z, _ = ref(x_ref, x_ref, x_ref, attn_mask=mask,\n                   need_weights=False)\n        close(y, z)\n        g = torch.randn_like(y)\n        y.backward(g)\n        z.backward(g)\n        close(x.grad, x_ref.grad)\n        close(own.qkv.weight.grad, ref.in_proj_weight.grad)\n        close(own.proj.weight.grad, ref.out_proj.weight.grad)\n        if t > 1:\n            cut = t // 2\n            changed = x.detach().clone()\n            changed[:, cut:] = torch.randn_like(changed[:, cut:])\n            with torch.no_grad():\n                close(own(changed)[:, :cut], y[:, :cut])\n        print(\"PASS\", tuple(y.shape))\n\nif __name__ == \"__main__\":\n    check()\n```"
      ],
      [
        "怎样证明代码真的对了",
        "本例在 Python 3.12、PyTorch 2.7.1 的 CPU 上运行，三个输入长度全部通过。浮点比较用了双精度和误差容限，不要求不同算法逐位相同。\n\n```\nPASS (2, 1, 32)\nPASS (2, 7, 32)\nPASS (2, 13, 32)\n```\n\n**前向。** 两个模块复制同一套投影权重，关闭偏置和随机失活，再比较输出。若分别随机初始化，计算再正确也很难一致。长度 1 能捕捉错误遮住对角线的实现。\n\n**反向。** 令随机张量 g 与输出 y 同形状。调用 `y.backward(g)` 等价于对所有 yᵢ × gᵢ 之和求导。使用相同的 g，比较两边的输入梯度、QKV 权重梯度和输出投影梯度。只看输出无法发现某层误用了 detach 导致梯度断开。\n\n**因果性。** 把序列后半段全部换成随机值，前半段输出必须保持不变。它独立于原生层，避免两边因传入同一个错误掩码而一起通过。\n\n试着把 `triu(1)` 改成 `triu(0)`，第一行就没有可读位置了。还要留意接口差异，PyTorch 2.7 的 MultiheadAttention 布尔掩码中 True 表示禁止读取，函数式 scaled_dot_product_attention 中 True 表示允许读取。"
      ],
      [
        "追问：序列变长，代价在哪儿",
        "QKV 和输出投影的总计算量为 O(BTC²)。两次注意力矩阵乘法合计为 O(BHT²D)，即 O(BT²C)。参数量为 4C²，与序列长度无关。本实现显式保留的分数矩阵有 BHT² 个元素。B=1、H=32、T=4096 时，仅一张 16 位分数张量就要约 1 GiB，还没算归一化后的权重。\n\nFlashAttention 通过分块和在线更新 softmax 的归一化量，避免把完整注意力矩阵反复写回显存。精确稠密注意力的两两计算仍随 T 的平方增长。\n\n**训练和预填充**可以一次计算整段已知输入。**逐词解码**若保存各层过去的 K、V，每个新位置只需一个查询对过去及当前的键打分，注意力部分单步降到 O(BTC)，同时多出历史缓存。投影部分仍需 O(BC²)。\n\n如果已缓存 6 个位置，只为第 7 个位置算一个查询，矩阵是 1 × 7。直接对它套左上角对齐的下三角遮罩只会留下第一列。此时 7 个键都合法。批量追加多个新位置时，可用「键位置 ≤ 已缓存长度 + 当前查询的局部下标」来构造掩码。"
      ]
    ],
    "refs": [
      [
        "Transformer 原论文",
        "https://arxiv.org/abs/1706.03762"
      ],
      [
        "PyTorch 2.7 · 多头注意力",
        "https://docs.pytorch.org/docs/2.7/generated/torch.nn.MultiheadAttention.html"
      ],
      [
        "PyTorch 2.7 · 缩放点积注意力",
        "https://docs.pytorch.org/docs/2.7/generated/torch.nn.functional.scaled_dot_product_attention.html"
      ],
      [
        "FlashAttention 论文",
        "https://arxiv.org/abs/2205.14135"
      ],
      [
        "PyTorch · 安装版本",
        "https://pytorch.org/get-started/previous-versions/"
      ]
    ]
  },
  {
    "title": "从零训练一个微型 Transformer",
    "lead": "面试题：只用基本神经网络层，搭建一个仅含解码器的语言模型。从随机权重开始训练，留出没见过的样本，最后逐个词元生成。怎样解释验证损失仍接近 0.93，任务却已经全部答对？",
    "sections": [
      [
        "把语言建模缩成一项可验收的任务",
        "先训练一个会复述编号的模型。给它 `^0059:`，要求它接着写出 `0059.`。开头符号 ^、分隔符和句号各占一个词元，加上十个数字，词表恰好 13 项。所有 0000 到 9999 的编号各造一条完整序列，随机取 9,000 条训练，另 1,000 条验证。相同编号不会同时进入两边。\n\n为什么选这个任务？要写对冒号后的第一位，模型得回头读取先前的数字。每一位都能验算，保留前导零还能发现数字转型的错误。样本很小，普通 CPU 就能演示整个学习过程。任务只能验证固定长度的复制能力，无法证明模型已经学会自然语言或能处理更长编号。\n\n|位置，从 0 开始|模型读入|用于计分的下一项|\n|0 到 3|^ 0 0 5|0 0 5 9|\n|4|9|冒号|\n|5 到 8|冒号 0 0 5|0 0 5 9|\n|9|9|句号|\n\n代码取整行的前十项为输入、后十项为目标。模型内部不再移位。计分时十个位置全部参与，正好能看到随机数字和可预测数字的区别。"
      ],
      [
        "把网络从输入接到输出",
        "每个整数编号先查出一个 64 维词元向量，再加上当前位置的可学习向量。这样相同的数字出现在第一个和第三个位置时，模型就有显式的位置线索。两个 Transformer 块依次处理序列。每块含两个子层。\n\n**因果自注意力负责跨位置读取。** 第一题的多头注意力让每个位置从允许的前文取回信息。这个模型没有额外编码器，没有对另一段编码结果的交叉注意力，属于仅解码器架构。\n\n**前馈网络负责加工每个位置。** 同一组线性层把各个位置的向量从 64 维展开到 256 维，经过平滑的非线性函数 GELU，再投回 64 维。两次线性运算之间如果没有非线性，可以合成一次，表达方式会受限。\n\n每个子层都先用 LayerNorm 对单个位置的特征做归一化，再把子层输出加回原输入。这种写法叫 Pre-LN。相加的残差路径能让原信息和梯度直接通过。最后再归一化并投影，得到形状为 (批量, 10, 13) 的词表原始分数。交叉熵接口接收原始分数，类别维要移到第 2 个维度。"
      ],
      [
        "准备两个文件并启动",
        "使用上一题的 Python 3.12 和 PyTorch 2.7.1 环境。把上一题完整代码保存为 `attention.py`，把下面整段保存为同一目录的 `train_mini.py`。导入注意力模块时，文件末尾的主程序判断会让测试函数保持待命。这里省去了外部数据、预训练权重和 GPU 依赖。\n\n```\n.venv\\Scripts\\python.exe attention.py\n.venv\\Scripts\\python.exe train_mini.py\n```\n\n第一次阅读可先跳到文件末尾。每步抽 64 条数据，清除旧梯度，前向计算每个位置的损失，取平均，反向求导，把整体梯度范数裁剪到不超过 1，最后用 AdamW 更新。训练 300 步共抽取 19,200 条序列，采用有放回抽样，某些样本会重复出现。"
      ],
      [
        "完整训练、验证与生成脚本",
        "```python\nimport torch\nfrom torch import nn\nfrom torch.nn import functional as F\nfrom attention import CausalMHA\n\ntorch.manual_seed(42)\ntorch.set_num_threads(1)\nalphabet = \"0123456789^:.\"\nV, T, C, H = len(alphabet), 10, 64, 4\n\ndef encode(text):\n    return [alphabet.index(ch) for ch in text]\n\ndef decode(ids):\n    return \"\".join(alphabet[i] for i in ids.tolist())\n\n# Every possible four-digit code, including leading zeros\ndef sample(n):\n    s = f\"{n:04d}\"\n    return encode(\"^\" + s + \":\" + s + \".\")\n\nrows = torch.tensor([sample(i) for i in range(10000)])\nrows = rows[torch.randperm(len(rows))]\ntrain, valid = rows[:9000], rows[9000:]\n\nclass Block(nn.Module):\n    def __init__(self):\n        super().__init__()\n        self.norm1 = nn.LayerNorm(C)\n        self.attn = CausalMHA(C, H)\n        self.norm2 = nn.LayerNorm(C)\n        self.ffn = nn.Sequential(\n            nn.Linear(C, 4*C), nn.GELU(), nn.Linear(4*C, C))\n\n    def forward(self, x):\n        x = x + self.attn(self.norm1(x))\n        return x + self.ffn(self.norm2(x))\n\nclass MiniLM(nn.Module):\n    def __init__(self):\n        super().__init__()\n        self.tok = nn.Embedding(V, C)\n        self.pos = nn.Embedding(T, C)\n        self.blocks = nn.Sequential(Block(), Block())\n        self.norm = nn.LayerNorm(C)\n        self.head = nn.Linear(C, V, bias=False)\n\n    def forward(self, ids):\n        t = ids.size(1)\n        assert 1 <= t <= T\n        pos = torch.arange(t, device=ids.device)\n        x = self.tok(ids) + self.pos(pos)\n        return self.head(self.norm(self.blocks(x)))\n\nmodel = MiniLM()\nopt = torch.optim.AdamW(model.parameters(), lr=0.003)\n\ndef losses(batch):\n    logits = model(batch[:, :-1])\n    target = batch[:, 1:]\n    return F.cross_entropy(logits.transpose(1, 2), target,\n                           reduction=\"none\")\n\n@torch.no_grad()\ndef generate(prefix, count=5):\n    model.eval()\n    ids = prefix.clone()\n    for _ in range(count):\n        next_id = model(ids)[:, -1, :].argmax(-1, keepdim=True)\n        ids = torch.cat([ids, next_id], dim=1)\n    return ids\n\n@torch.no_grad()\ndef report(step):\n    model.eval()\n    val = losses(valid)\n    result = generate(valid[:, :6])\n    good = (result[:, 6:] == valid[:, 6:]).all(dim=1)\n    print(step, \"val\", round(val.mean().item(), 3),\n          \"copy\", round(val[:, 5:9].mean().item(), 3),\n          \"exact\", round(good.float().mean().item(), 3),\n          decode(result[0]))\n\nprint(\"params\", sum(p.numel() for p in model.parameters()))\nreport(0)\nfor step in range(1, 301):\n    model.train()\n    batch = train[torch.randint(len(train), (64,))]\n    opt.zero_grad(set_to_none=True)\n    loss = losses(batch).mean()\n    loss.backward()\n    nn.utils.clip_grad_norm_(model.parameters(), 1.0)\n    opt.step()\n    if step in (30, 100, 300):\n        print(\"batch\", round(loss.item(), 3))\n        report(step)\n```"
      ],
      [
        "一边生成，一边验证两个不同的问题",
        "验证损失计算时给模型真实前文，所以即使第一位复述错了，第二位仍然能读到正确的第一位。生成测试只给到冒号，取最后位置得分最高的词元，拼回输入，重复五次。选择最高分叫贪心解码，取最大值前无需 softmax。四位数字和末尾句号必须全对，才算一条成功。\n\n`model.eval()` 切换模块行为，`torch.no_grad()` 停止记录梯度。二者作用不同。这个小模型没有随机失活层，仍保留标准切换流程，方便后续加层。生成时重复计算整个前缀，暂未实现 KV 缓存。\n\n这是一次本地 CPU 实跑的结果。初始参数、软件版本或计算平台变化后，具体编号和曲线可能不同。\n\n```\nparams 101888\n0 val 2.655 copy 2.664 exact 0.0 ^0059:10552\nbatch 1.061\n30 val 1.062 copy 0.25 exact 1.0 ^0059:0059.\nbatch 0.93\n100 val 0.93 copy 0.009 exact 1.0 ^0059:0059.\nbatch 0.923\n300 val 0.927 copy 0.003 exact 1.0 ^0059:0059.\n```\n\n|字段|含义|\n|batch|本次参数更新前，训练小批的平均交叉熵|\n|val|更新后，全部验证序列十个目标位置的平均交叉熵|\n|copy|验证时只看复制四位数的平均交叉熵|\n|exact|独立生成的五个词元全部正确的样本比例|\n\n第 30 步已经全部选对，但 copy 还有 0.25。最高分排第一就能选中，交叉熵还在乎第一名有多大把握。到第 300 步，选择结果相同，预测更有信心。"
      ],
      [
        "追问：为什么总损失降不到零",
        "把编号看作独立均匀抽取的四位数。第一遍出现时，前文无法预测随机数字，每个位置合理的概率分布约为十个数字各占 0.1，交叉熵约为 ln 10。冒号、复述的数字和句号都可以从位置与已知前文推断。十个目标中有四个随机位置，因此这个理想化分布的平均交叉熵约为 **4 × ln 10 ÷ 10 ≈ 0.921**。有限划分和估计误差会造成偏差。\n\n再做一个对照实验。把训练行改成 `loss = losses(batch)[:, 5:].mean()`，从相同随机初值重跑。现在只要求复述数字和句号，类似只在助手回答上计算损失。观察 copy 和 exact，再看 val。前四位没有直接监督，总体损失不必继续靠近 0.921。"
      ],
      [
        "从这段代码走向真实大模型",
        "|当前实现|下一步会改什么|为什么值得改|\n|13 个字符|语料清洗、子词分词、按文档拆分|覆盖自然语言并避免训练评测泄漏|\n|绝对位置表|引入旋转位置编码并做长文本验证|让注意力分数携带相对位置关系|\n|显式注意力矩阵|换用支持高效内核的注意力接口|减少显存读写与中间结果|\n|单机全精度|混合精度、状态分片、断点恢复|扩大模型并减少故障后的重复训练|\n|每步重读整个前缀|缓存各层的键和值|用额外存储换取更快的逐词生成|\n|固定生成五项|按结束标志逐条停止并设长度上限|处理长短不同的实际请求|\n\n真实项目应另外保留最终测试集。这里为了讲解反复查看同一验证集，适合观察学习曲线。若根据它调整超参数，就不能再当作独立测试成绩。"
      ]
    ],
    "refs": [
      [
        "PyTorch · 优化与训练循环",
        "https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html"
      ],
      [
        "Xiong 等 · Pre-LN 与 Post-LN",
        "https://arxiv.org/abs/2002.04745"
      ],
      [
        "Llama 3 · 预训练和系统扩展",
        "https://arxiv.org/html/2407.21783v1"
      ]
    ]
  }
];
