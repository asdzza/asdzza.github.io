export interface Project {
  title: string;
  description: string;
  tags: string[];
  href: string;
  year: string;
  detail?: string;
}

export const projects: Project[] = [
  {
    title: 'GPTChat for Codex',
    description:
      '让 ChatGPT 通过只读 MCP 隧道，直接读取 Codex 运行环境里的文件、日志和阶段交接，用 Chat 模式做规划与审查，再把结论交给 Codex 执行。',
    tags: ['MCP', 'ChatGPT', 'Codex', 'Python'],
    href: 'https://github.com/asdzza/GPTChat-for-Codex',
    year: '2026',
    detail: '/projects/gptchat-for-codex/',
  },
  {
    title: '撞个正着',
    description:
      '一个 2D 滑块解谜 H5 游戏：拖动方块后它会一直滑到底，撞上同色方块时两块一起消失。包含玩法验证、A* 求解器、50 关难度曲线与完整设计文档。',
    tags: ['JavaScript', '游戏设计', 'H5'],
    href: 'https://github.com/asdzza/h5_game',
    year: '2026',
  },
];
