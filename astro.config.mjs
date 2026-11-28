import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import vue from '@astrojs/vue';
export default defineConfig({site:'https://hilt21.github.io',base:'/pm-workbench',integrations:[starlight({title:'PM Workbench',defaultLocale:'root',locales:{root:{label:'简体中文',lang:'zh-CN'}},sidebar:[{label:'Reference / 方法',autogenerate:{directory:'reference'}}]}),vue()]});
