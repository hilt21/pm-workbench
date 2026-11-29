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
      customCss: ['./src/styles/search.css', './src/styles/workbench.css'],
      components: {
        Header: './src/components/WorkbenchHeader.astro',
        Hero: './src/components/HomeHero.astro',
      },
      defaultLocale: 'root',
      locales: { root: { label: '简体中文', lang: 'zh-CN' } },
      sidebar: [
        { label: '方法索引', items: [{ autogenerate: { directory: 'reference' } }] },
      ],
    }),
    vue(),
  ],
});
