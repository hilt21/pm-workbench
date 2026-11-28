import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import vue from '@astrojs/vue';

export default defineConfig({
  site: 'https://hilt21.github.io',
  base: '/pm-workbench',
  outDir: process.env.PMW_REVIEW_PREVIEW === '1' ? './dist-review' : './dist',
  integrations: [
    starlight({
      title: 'PM Workbench',
      customCss: ['./src/styles/search.css'],
      defaultLocale: 'root',
      locales: { root: { label: '简体中文', lang: 'zh-CN' } },
      sidebar: [
        { label: '知识地图', link: '/map/' },
        { label: '工具', link: '/tools/' },
        { label: 'Playbooks', link: '/playbooks/' },
        { label: 'For Agents', link: '/for-agents/' },
        { label: 'Reference / 方法', collapsed: true, items: [{ autogenerate: { directory: 'reference' } }] },
      ],
    }),
    vue(),
  ],
});
