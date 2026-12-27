export interface Project {
  title: string;
  description: string;
  tags: string[];
  href: string;
  year: string;
  detail?: string;
  demo?: string;
  featured?: boolean;
  summary?: string;
}

export const projects: Project[] = [
  {
    title: 'Codex Fingerprint Check',
    featured: true,
    summary: '比较 Codex 输出与基线样本的统计特征，辅助判断模型是否发生变化。',
    description:
      '从 Codex 会话的临时分支采集输出样本，与 Dubias、ModelTrace 和本地基线库进行比对，辅助判断模型路由是否变化。采样过程不打断原会话。',
    tags: ['Codex', 'LLM Security', 'Node.js', 'Fingerprinting'],
    href: 'https://github.com/asdzza/Codex-fingerprint-check',
    year: '2026',
    detail: '/projects/codex-fingerprint-check/',
  },
  {
    title: 'GPTChat for Codex',
    featured: true,
    summary: '通过只读 MCP 接口，让 ChatGPT 在指定目录内查阅代码和日志。',
    description:
      '通过只读 MCP 隧道，让 ChatGPT 在指定目录下查看文件、日志和阶段交接记录。可用于讨论方案、审查代码和分析错误，再将结论交给 Codex 执行。',
    tags: ['MCP', 'ChatGPT', 'Codex', 'Python'],
    href: 'https://github.com/asdzza/GPTChat-for-Codex',
    year: '2026',
    detail: '/projects/gptchat-for-codex/',
  },
  {
    title: '撞个正着',
    demo: 'https://asdzza.github.io/h5_game/',
    summary: '一款有 50 关的滑块解谜游戏。滑动方块，让同色方块相撞消除。',
    description:
      '滑块解谜游戏。方块沿直线滑动，撞上同色方块时两者一起消除。项目包含 50 个关卡、A* 求解器和关卡设计文档。',
    tags: ['JavaScript', '游戏设计', 'H5'],
    href: 'https://github.com/asdzza/h5_game',
    year: '2026',
  },
];
