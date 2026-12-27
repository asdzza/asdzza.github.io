export interface Project {
  title: string;
  description: string;
  tags: string[];
  href: string;
  year: string;
  detail?: string;
  demo?: string;
  cover?: string;
  summary?: string;
}

export const projects: Project[] = [
  {
    title: 'Codex Fingerprint Check',
    cover: '/covers/fingerprint.webp',
    summary: '比对模型指纹，检查 Codex 实际调用的模型是否与声明一致。',
    description:
      '非侵入式 Codex 模型指纹比对与静默路由检测工具：通过纯内存临时分叉采样，联合 Dubias (lmfpd)、ModelTrace 与本地基线库交叉验证 Codex 实际使用的底层模型，零 Hook、零阻塞。',
    tags: ['Codex', 'LLM Security', 'Node.js', 'Fingerprinting'],
    href: 'https://github.com/asdzza/Codex-fingerprint-check',
    year: '2026',
    detail: '/projects/codex-fingerprint-check/',
  },
  {
    title: 'GPTChat for Codex',
    cover: '/covers/chat.webp',
    summary: '通过只读 MCP 隧道，让 ChatGPT 查看 Codex 工作区的代码和日志。',
    description:
      '让 ChatGPT 通过只读 MCP 隧道，直接读取 Codex 运行环境里的文件、日志和阶段交接，用 Chat 模式做规划与审查，再把结论交给 Codex 执行。',
    tags: ['MCP', 'ChatGPT', 'Codex', 'Python'],
    href: 'https://github.com/asdzza/GPTChat-for-Codex',
    year: '2026',
    detail: '/projects/gptchat-for-codex/',
  },
  {
    title: '撞个正着',
    cover: '/covers/blocks.webp',
    demo: 'https://asdzza.github.io/h5_game/',
    summary: '一款有 50 关的滑块解谜游戏。滑动方块，让同色方块相撞消除。',
    description:
      '一个 2D 滑块解谜 H5 游戏：拖动方块后它会一直滑到底，撞上同色方块时两块一起消失。包含玩法验证、A* 求解器、50 关难度曲线与完整设计文档。',
    tags: ['JavaScript', '游戏设计', 'H5'],
    href: 'https://github.com/asdzza/h5_game',
    year: '2026',
  },
];
