# 库自有组件

这些组件在 Element Plus 与 Arco Design 里**都没有**对应物。它们是公开的 —— 宿主可以直接用 —— 但没有别人的 API 表可以拿来量它们,所以量它们的是**本库自己的规矩**。

有对应物的组件走另一条尺子:Element Plus 的 API 对照(`docs/ep-api-parity.md`)、Arco 的组件覆盖(`docs/arco-coverage.md`)。**「0 差距」说的是有对应物的那 81 个**,不是说这 9 个也对齐了 —— 它们没有可对齐的对象。

全部 **90** 个组件里,**9** 个是库自有组件。登记表在 `schemas/library-owned.json`。

| 组件 | 为什么是本库自己的 |
| --- | --- |
| `border` | Element Plus has a `border` — a style helper, not a component with classes — and Arco has no counterpart. This one is a border the host wraps content in, so the colour and the width are the host's to give. |
| `color` | Element Plus has a `color` — a style helper, not a component — and Arco has no counterpart. This one shows a swatch the host picked. |
| `footer` | Element Plus's `el-footer` is a slot inside `el-container` — this library's `container` is the one compared against it — not a page footer of its own; Arco's footer is a layout slot for the same reason. This one is the page footer: the panel, the rule above it, and the three places a word goes. |
| `status-bar` | Neither library has a status bar. This one is the band at the top of a phone screen: the time, the two places a word goes, and the frame the marks stand in. |
| `banner` | Neither library has a promotional strip. It came out of the app packs' own use: a panel with a headline, a line of text and an action. |
| `chat` | Neither library has a chat component. This one is the arrangement — a list of messages — while the bubbles themselves are the host's to draw. |
| `code` | Neither library has a code block. This one is the frame, the monospace face and the three word colours. |
| `date-strip` | Element Plus has a date picker and a date panel, not a row of dates laid out horizontally; Arco has neither. |
| `infinite-scroll` | Element Plus's `el-infinite-scroll` is a directive (`v-infinite-scroll`), not a component with classes, and Arco has no counterpart. This one is written as a component, so it has classes, states and a manifest. |

## 本库自己的规矩是什么

- 清单与样式表必须一致:清单声明的每个类名都要有样式表画出来,样式表多出来的也要说得清;
- 组件层不许留颜色、圆角、字号字面量;尺寸的 px 只在 `schemas/component-allowlist.json` 白名单里;
- 组件读的每个变量都得有主题定义(`var(--um-*)`);
- 浏览器量过:方向(`audit-render rtl`)、键盘(`audit-render apps-keyboard`)、无障碍(`audit-render a11y`)、像素对比度(`audit-pixel-contrast`)。

带对应物的组件**同样**要守上面这些规矩 —— 库自有不是例外,只是多了一条尺子的问题:没有别人可对。
