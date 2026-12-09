export interface Project {
  title: string;
  description: string;
  tags: string[];
  href: string;
  year: string;
}

export const projects: Project[] = [
  {
    title: '撞个正着',
    description:
      '一个 2D 滑块解谜 H5 游戏：拖动方块后它会一直滑到底，撞上同色方块时两块一起消失。包含玩法验证、A* 求解器、50 关难度曲线与完整设计文档。',
    tags: ['JavaScript', '游戏设计', 'H5'],
    href: 'https://github.com/asdzza/h5_game',
    year: '2026',
  },
];
