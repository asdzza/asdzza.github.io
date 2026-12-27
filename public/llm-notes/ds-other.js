window.dsOther = {
  "1-3": {
    "title": "Qwen4 和 DeepSeek，都给常见搭配备了一张表",
    "body": "假设「机器｜学习｜课程」恰好被切成三个词元。读到「课程」时，单词元表只查「课程」，二元表还可查「学习＋课程」，三元表能查整个组合。这就是 n-gram，n 表示连续取几个词元。查回的是训练中学到的一组数字。上文说的是选课还是退课，还要结合本次对话判断。\n\nQwen4-35B-A3B 的模型卡在第 2 层列出二元、三元嵌入，配置文件给出的基础表规模为一千万，每种长度配 8 个查表头，也就是从多个位置取回表示这个搭配的数字。模型卡把约 200 亿个组合嵌入参数单独列在 350 亿主模型参数之外。DeepSeek-V4.1-Flash 的 Engram 分布在两个位置，另查四元组合，每种长度也有 8 个哈希头。哈希头用各自的映射规则找行号。即使两个搭配在一张表碰巧落到同一行，在其他表也可能分开。查到后还要根据语境调节这些向量的影响。\n\n这类设计要分开算存储和每步工作量。假设一张表有一百万行，一次只取八行，仍得有地方放下整张表。DeepSeek 报告还说明推理时可从主机内存提前搬运需要的行。不能只凭两家的表大小就推断谁更快，也不能据此认定 Qwen 的门控和搬运细节都与 Engram 相同。",
    "refs": [
      [
        "Qwen4-35B-A3B 官方模型卡 · Model Overview",
        "https://huggingface.co/Qwen/Qwen4-35B-A3B"
      ],
      [
        "Qwen4 官方配置 · ngram_size 与 heads_per_ngram",
        "https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/config.json"
      ],
      [
        "V4.1 · §2.4.2 Engram 结构与预取（第 13 页）",
        "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/main/DeepSeek_V41_Tech_Report.pdf#page=13"
      ]
    ]
  },
  "3-5": {
    "title": "Kimi 把多门课放在一起练，DeepSeek 让学生跟多位教师学",
    "body": "假设任务是「写代码算出月度销量，再给图表配一句准确结论」。运行程序能检查计算结果，核对原表才能判断结论有没有夸大。两种能力都会影响用户能否拿到合格答案。训练团队可以从两个角度切入，决定哪些任务一起练，以及练习时由谁给反馈。\n\n月之暗面在 Kimi K3.1 Pro 的技术博客中介绍，团队以 Kimi K3 为起点，在数百个下游领域开展联合强化学习。通俗地说，让模型在多类任务里尝试，根据结果的好坏调整以后的行为。铺开领域之后，几秒钟就能检查的题与要运行很久的任务怎么排队，测试环境能否稳定重现，都会影响有效训练量。团队专门改进了轨迹调度，也就是给每次任务尝试分配执行时机和资源，还优化了隔离执行环境和共用的环境质检平台。\n\nDeepSeek-V4.1-Flash 也做强化学习，最终再用四十多位教师做全词表在策略蒸馏。学生走到某一步，相关教师给出下一词元各个候选的概率，让学生学到「还能怎样继续」。这种反馈更细，同时要调度不同教师，计算并传递大量候选分数。两份资料介绍的是不同训练环节，联合练习与最后蒸馏完全可以先后进行。仅凭 Kimi 的这段介绍，不能断定它从未采用其他蒸馏方法。\n\n智谱在 GLM-5.2 工程文章中介绍了怎样用训练框架 slime 并行组织十多位专家教师的在策略蒸馏。再读 GLM-5.3 的模型卡，会发现它沿用了 5.2 的基座，改进集中在后训练。这说明换一代产品也可以保留预训练权重。至于 5.3 是否用了同样多的教师，单凭「同一基座」无法判断。",
    "refs": [
      [
        "月之暗面 · Kimi K3.1 Pro 技术博客",
        "https://www.kimi.ai/blog/kimi-k3-1-pro"
      ],
      [
        "Kimi K3.1 Pro 官方模型卡 · 第 1 节",
        "https://huggingface.co/moonshotai/Kimi-K3.1-Pro"
      ],
      [
        "V4.1 · §5.1 后训练顺序（第 25 页）",
        "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/main/DeepSeek_V41_Tech_Report.pdf#page=25"
      ],
      [
        "V4.1 · §5.2.4 全词表在策略蒸馏（第 31 页）",
        "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/main/DeepSeek_V41_Tech_Report.pdf#page=31"
      ],
      [
        "智谱 · GLM-5.2 工程文章，slime for Agentic RL",
        "https://huggingface.co/blog/zai-org/glm-52-blog"
      ],
      [
        "智谱 · GLM-5.3 官方模型卡",
        "https://huggingface.co/zai-org/GLM-5.3"
      ]
    ]
  },
  "4-3": {
    "title": "MiniMax 的分块读取，能让缓存同步变小吗？",
    "body": "假设有十万条历史记录，每条占 100 字节，存下来需要 1,000 万字节。一次回答只读其中 2,000 条，正文读取量就降到 20 万字节。但下一轮可能问完全不同的内容，没读到的记录仍可能要保留。这个简化例子分出了两笔账，**长期要存多少、每步要搬多少**。\n\nMiniMax M3 使用的稀疏注意力 MSA 把历史键值分成连续的块。模型从多个角度查询历史，负责不同角度的查询头可以共用一组键值，这叫分组查询注意力。每组独立使用轻量的索引分支给块打分，选一小部分再细读。MSA 论文的两套约 1,090 亿参数实验中，每块 128 个位置，每次查询每组保留 16 块。装满时对应 2,048 个位置。各组可能选中不同的块，还要付出筛选成本，这个数不能当作整个 M3 服务的缓存容量。\n\nDeepSeek-V4.1-Flash 也会筛选历史，但还有跨层共用全局键值、压低存储精度和把近期窗口单独短存等措施。回看前面每词元 890 字节的估算，它回答的是全局缓存容量问题。想比较两种方案，还要在相同上下文和硬件下分别测缓存峰值、每步实际读取量、生成延迟，以及散落在长文里的证据有没有被漏掉。",
    "refs": [
      [
        "MiniMax M3 官方模型卡 · 稀疏注意力",
        "https://huggingface.co/MiniMaxAI/MiniMax-M3"
      ],
      [
        "MiniMax Sparse Attention · §5.1 实验配置，第 8–9 页",
        "https://arxiv.org/pdf/2606.13392#page=8"
      ],
      [
        "MiniMax Sparse Attention · 第 13 页分组筛选",
        "https://arxiv.org/pdf/2606.13392#page=13"
      ],
      [
        "V4.1 · §2.4.4 主缓存精度（第 14 页）",
        "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/main/DeepSeek_V41_Tech_Report.pdf#page=14"
      ],
      [
        "V4.1 · §3.2.1 两类缓存的保存策略（第 19 页）",
        "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/main/DeepSeek_V41_Tech_Report.pdf#page=19"
      ],
      [
        "V4.1 · 摘要 · 每词元 890 字节的统计范围（第 1 页）",
        "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/main/DeepSeek_V41_Tech_Report.pdf#page=1"
      ],
      [
        "V4.1 · §2.3.1 跨层共享（第 10 页）",
        "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/main/DeepSeek_V41_Tech_Report.pdf#page=10"
      ]
    ]
  }
};
