import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import {
  transformerMetaHighlight,
  transformerNotationDiff,
  transformerNotationErrorLevel,
  transformerNotationFocus,
  transformerNotationHighlight,
} from '@shikijs/transformers';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeKatex from 'rehype-katex';
import rehypeSlug from 'rehype-slug';
import { groupIconVitePlugin } from 'vitepress-plugin-group-icons';

import { config } from './src/config';
import { markdown } from './src/markdown.config';
import {
  rehypeAutolinkHeadingsOptions,
  rehypeExternalLinks,
  rehypeVitePressCode,
  remarkReadingTime,
  sharedRemarkPlugins,
  sharedRemarkRehype,
} from './src/utils/markdown';

export default defineConfig({
  site: config.url,
  output: 'static',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (url) => !url.endsWith('/404/') })],
  markdown: {
    processor: unified({
      remarkPlugins: [...sharedRemarkPlugins, remarkReadingTime],
      remarkRehype: sharedRemarkRehype,
      rehypePlugins: [
        rehypeKatex,
        rehypeSlug,
        [rehypeAutolinkHeadings, rehypeAutolinkHeadingsOptions],
        rehypeExternalLinks,
        rehypeVitePressCode,
      ],
    }),
    shikiConfig: {
      defaultColor: false,
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      transformers: [
        {
          name: 'markdown-code-fence',
          pre(node) {
            node.properties.dataCodeFence = this.options.meta?.__raw;
          },
        },
        transformerMetaHighlight(),
        transformerNotationDiff(),
        transformerNotationErrorLevel(),
        transformerNotationFocus({
          classActivePre: 'has-focused-lines',
          classActiveLine: 'has-focus',
        }),
        transformerNotationHighlight(),
      ],
    },
  },
  vite: {
    plugins: [
      tailwindcss(),
      groupIconVitePlugin({ defaultLabels: [...markdown.codeIconLabels] }),
    ],
  },
});
