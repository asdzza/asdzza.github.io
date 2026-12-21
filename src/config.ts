export const site = {
  title: 'lxyaaada',
  description: 'lxyaaada 的个人数字笔记与项目主页，关注 LLM / Agent 安全。',
  github: 'https://github.com/asdzza',
  startYear: 2022,
};

export type BackgroundStyle = 'paper' | 'mist' | 'dots' | 'grid' | 'plain';
export type FontStyle = 'modern' | 'editorial' | 'serif';
export type AccentStyle = 'teal' | 'blue' | 'violet' | 'amber';
export type ColorMode = 'light' | 'dark';

/**
 * 外观默认值。读者也可以在页面右下角的「外观」面板或顶栏切换亮暗色，
 * 选择会保存在浏览器本地；这里改的是所有访客看到的默认值。
 */
export const theme = {
  mode: 'light' as ColorMode,
  background: 'paper' as BackgroundStyle,
  font: 'editorial' as FontStyle,
  accent: 'teal' as AccentStyle,
  radius: 12,
  showThemePanel: true,
};
