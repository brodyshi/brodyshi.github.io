---
title: Markdown 语法支持
description: 本博客使用 Astro 构建，配合 VitePress 的配色和排版样式进行开发，并集成了 GFM、提示框、Shiki 代码高亮与 KaTeX 数学公式。这篇文章既是写作速查手册，也可直接对照各项语法的实际渲染效果。
published: 2026-11-13T19:25:25+08:00
updated: 2026-12-08T10:59:00+08:00
tags: [Markdown, VitePress]
draft: false
---

本博客使用 [Astro](https://astro.build/) 构建，配合 [VitePress](https://vitepress.dev/zh/) 的配色和排版样式进行开发，并集成了 GFM、提示框、Shiki 代码高亮与 KaTeX 数学公式。这篇文章既是写作速查手册，也可直接对照各项语法的实际渲染效果。

## 标题与目录

文章标题本身占一级标题，正文建议从二级标题 `##` 开始。页面会自动收集 `##` 和 `###` 生成「本页目录」，并为所有标题添加可点击复制的 `#` 锚点（例如[跳转到本节标题](#标题与目录)）。

## 基础排版

支持常见 Markdown 与 GFM 扩展语法，包括文本样式、引用、列表、任务列表、链接、图片与脚注。站外链接默认在新标签页打开，独立图片支持点击放大预览，脚注会自动汇总到文末并附带返回链接。

**写法**

```md
支持 **粗体**、_斜体_、~~删除线~~、`行内代码`、站内链接如[归档](/posts/)，以及脚注[^footnote]。

> 这是一段引用，适合摘录观点或补充背景。

- 无序列表项
  - 嵌套子项
- [x] 已完成任务
- [ ] 待办任务

![分享封面](/og.jpg)

[^footnote]: 脚注定义可放在段落后或文末，渲染时会自动编号并归集到底部。
```

**效果**

支持 **粗体**、_斜体_、~~删除线~~、`行内代码`、站内链接如[归档](/posts/)，以及脚注[^footnote]。

> 这是一段引用，适合摘录观点或补充背景。

- 无序列表项
  - 嵌套子项
- [x] 已完成任务
- [ ] 待办任务

![分享封面](/og.jpg)

## 表格

使用 `|` 分隔各列，表头下方的分隔线控制对齐方式：`---` 默认左对齐，`:---:` 居中，`---:` 右对齐。

**写法**

```md
| Fruit  | Color  | Quantity |
| ------ | :----: | -------: |
| Apple  |  Red   |       12 |
| Banana | Yellow |        8 |
```

**效果**

| Fruit  | Color  | Quantity |
| ------ | :----: | -------: |
| Apple  |  Red   |       12 |
| Banana | Yellow |        8 |

## 提示框与折叠块

这类容器以 `:::类型` 开头、另起一行用 `:::` 结尾，内部支持列表、链接、代码等任意 Markdown 语法。

### 提示框

支持 `note`（说明）、`info`（信息）、`tip`（提示）、`warning`（注意）和 `danger`（警告）五种类型。在类型后加 `[自定义标题]` 可替换默认标题，加 `{no-title}` 可隐藏标题。

**写法**

```md
:::tip
使用默认标题的提示框。
:::

:::tip[自定义标题]
方括号内的文字会替换默认标题。
:::

:::note{no-title}
加上 `{no-title}` 后仅展示正文内容。
:::
```

**效果**

:::note
补充背景信息或解释概念，默认标题为「说明」。
:::

:::info
展示一般性参考信息，内部支持 **粗体**、[链接](/posts/)和 `行内代码`。
:::

:::tip
分享实用技巧或推荐做法，默认标题为「提示」。
:::

:::warning
提醒容易忽略的边界条件或注意事项，默认标题为「注意」。
:::

:::danger
警示不可逆操作或高风险变更，默认标题为「警告」。
:::

<!-- eslint-disable markdown/no-missing-label-refs -- This label is a directive title. -->

:::tip[自定义标题]
方括号内的文字会替换默认标题。
:::

<!-- eslint-enable markdown/no-missing-label-refs -->

:::note{no-title}
加上 `{no-title}` 后仅展示正文内容。
:::

### 折叠块

使用 `:::details` 收起较长的补充说明或命令输出，默认标题为「展开查看」。支持用 `[自定义标题]` 修改标题，或追加 `{open}` 使其默认展开。

**写法**

```md
:::details
默认收起的折叠内容，点击标题即可展开或收起。
:::

:::details[默认展开]{open}

- 方括号内为折叠块标题。
- 追加 `{open}` 可在页面加载时默认展开。

:::
```

**效果**

:::details
默认收起的折叠内容，点击标题即可展开或收起。
:::

<!-- eslint-disable markdown/no-missing-label-refs -- This label is a directive title. -->

:::details[默认展开]{open}

- 方括号内为折叠块标题。
- 追加 `{open}` 可在页面加载时默认展开。

:::

<!-- eslint-enable markdown/no-missing-label-refs -->

## 代码块

代码块由 [Shiki](https://shiki.style/) 提供语法高亮，随站点浅色 / 深色主题自动切换，右上角支持一键复制。

### 文件名、行号与高亮

在代码围栏开头注明语言后，可按需组合以下元数据选项：

- `{2,4-5}`：高亮指定行（按代码块内实际行数计算，不受自定义起始行号影响）
- `:line-numbers` / `:line-numbers=7`：显示行号，可指定起始行号
- `[文件名]`：显示文件名标题栏，常见后缀与文件名（如 `.ts`、`.json`、`.yaml`、`package.json`）会自动匹配图标

**写法**

````md
```ts{2}:line-numbers=7 [src/add.ts]
function add(a: number, b: number) {
  return a + b;
}

console.log(add(1, 2));
```
````

**效果**

```ts{2}:line-numbers=7 [src/add.ts]
function add(a: number, b: number) {
  return a + b;
}

console.log(add(1, 2));
```

### 行内注释标记

在代码行尾添加特殊注释即可标记对应行，渲染后注释文本会自动隐藏。其中聚焦模式在鼠标悬停时会恢复显示其余行，删除行在复制代码时会自动跳过：

| Marker                            | Effect                    |
| --------------------------------- | ------------------------- |
| `// [!code highlight]`            | Highlight line            |
| `// [!code focus]`                | Focus line and dim others |
| `// [!code ++]` / `// [!code --]` | Mark added / removed line |
| `// [!code warning]`              | Mark warning line         |
| `// [!code error]`                | Mark error line           |

**写法**

````text
```ts
const host = 'localhost'; // [!code highlight]
const port = 3000; // [!code --]
const port = 4321; // [!code ++]
console.warn('Deprecated'); // [!code warning]
console.error('Failed'); // [!code error]
```

```ts
const a = 1;
const b = 2; // [!code focus]
console.log(a + b);
```
````

**效果**

```ts
const host = 'localhost'; // [!code highlight]
const port = 3000; // [!code --]
const port = 4321; // [!code ++]
console.warn('Deprecated'); // [!code warning]
console.error('Failed'); // [!code error]
```

```ts
const a = 1;
const b = 2; // [!code focus]
console.log(a + b);
```

### 代码组

用 `:::code-group` 与 `:::` 包裹多个代码块即可生成标签切换卡片（组内只放代码块）。方括号内为标签名，省略时显示语言名，支持匹配包管理器与常见文件图标。

对于 `sh`、`bash`、`zsh` 等 Shell 代码块，点击复制按钮会自动去掉行首的 `$ ` 或 `> ` 提示符。

**写法**

````md
:::code-group

```sh [pnpm]
$ pnpm add katex
```

```sh [npm]
$ npm install katex
```

:::
````

**效果**

:::code-group

```sh [pnpm]
$ pnpm add katex
```

```sh [npm]
$ npm install katex
```

:::

## 数学公式

数学公式由 [KaTeX](https://katex.org/) 渲染：行内公式用单组 `$ ... $` 包裹，独立公式用独占首尾行的 `$$` 包裹，支持 `aligned` 等 LaTeX 多行对齐环境，过宽时可横向滚动。

**写法**

```md
前 $n$ 个正整数的和 $S_n = 1 + 2 + \cdots + n$ 可由等差数列求和公式得到：

$$
S_n = \sum_{k=1}^{n} k = \frac{n(n + 1)}{2}
$$

取 $n = 100$，代入展开如下：

$$
\begin{aligned}
S_{100} &= \frac{100 \times (100 + 1)}{2} \\
        &= 50 \times 101 = 5050
\end{aligned}
$$
```

**效果**

前 $n$ 个正整数的和 $S_n = 1 + 2 + \cdots + n$ 可由等差数列求和公式得到：

$$
S_n = \sum_{k=1}^{n} k = \frac{n(n + 1)}{2}
$$

取 $n = 100$，代入展开如下：

$$
\begin{aligned}
S_{100} &= \frac{100 \times (100 + 1)}{2} \\
        &= 50 \times 101 = 5050
\end{aligned}
$$

## 参考资料

- [VitePress Markdown 扩展文档](https://vitepress.dev/zh/guide/markdown)
- [Shiki Transformers 文档](https://shiki.style/packages/transformers)
- [KaTeX 支持的函数列表](https://katex.org/docs/supported.html)

[^footnote]: 脚注定义可放在段落后或文末，渲染时会自动编号并归集到底部。
