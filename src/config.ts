export const site = {
  title: 'lxyaaada',
  name: '刘新宇',
  description: '刘新宇（lxyaaada）的个人主页与博客，浙江大学硕士在读，关注 LLM / Agent 安全。',
  github: 'https://github.com/asdzza',
  startYear: 2022,
};

export type BackgroundStyle = 'mist' | 'dots' | 'grid' | 'plain';
export type FontStyle = 'modern' | 'editorial' | 'serif';
export type AccentStyle = 'teal' | 'blue' | 'violet' | 'amber';

/**
 * 外观默认值。读者也可以在页面右下角的「外观」面板里临时切换，
 * 选择会保存在浏览器本地；这里改的是所有访客看到的默认值。
 */
export const theme = {
  background: 'mist' as BackgroundStyle,
  font: 'editorial' as FontStyle,
  accent: 'teal' as AccentStyle,
  radius: 12,
  showThemePanel: true,
};
