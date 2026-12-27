export const site = {
  title: 'lxyaaada',
  description: 'lxyaaada 的个人主页，收录大语言模型与智能体安全相关项目、实验复现和学习笔记。',
  github: 'https://github.com/asdzza',
  startYear: 2022,
};

export type BackgroundStyle = 'paper' | 'mist' | 'dots' | 'grid' | 'plain';
export type FontStyle = 'modern' | 'editorial' | 'serif';
export type AccentStyle = 'teal' | 'blue' | 'violet' | 'amber';
export type ColorMode = 'light' | 'dark';

/**
 * 外观默认值。读者也可通过顶栏的「外观」面板和亮暗开关自行设置，
 * 选择会保存在浏览器本地；这里改的是所有访客看到的默认值。
 */
export const theme = {
  mode: 'light' as ColorMode,
  background: 'plain' as BackgroundStyle,
  font: 'editorial' as FontStyle,
  accent: 'blue' as AccentStyle,
  radius: 5,
  showThemePanel: true,
};
