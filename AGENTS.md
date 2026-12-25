# Site conventions

- Follow Occam's razor. Choose the simplest solution that meets the current requirements, reusing or extending existing code and conventions before introducing new abstractions, configuration, or styles.
- Write developer-facing text in English and keep user-facing text in configuration or locale files so translations never require changes to logic or styles.
- Use Astro for static pages and native TypeScript for browser interactions. Use Tailwind for layout, VitePress for the palette and prose CSS, and `@tabler/icons-astro` for interface icons.
- Keep the semantic colors in `src/styles/theme.css` backed by VitePress variables. The root `.dark` class drives both Tailwind and VitePress. Scope article overrides to `.vp-doc` in `src/styles/typography.css`.
