# 应用包 → 组件层 · 剩下的活

迁移表说哪些块已经搬到了组件层上。这份报告说**还剩什么**、以及每块带走多少手写 CSS —— 好让下一批是量出来的,不是挑出来的。

仪器是 `tools/own-audit.mjs`,数据来自 `schemas/app-migration.json`、`templates/app/app.css` 和 14 个应用包里的 60 屏。

## 总数

| | 数量 |
| --- | --- |
| 屏 | 60 |
| 块类型 | 48 |
| 屏里的块实例 | 596 |
| chrome 的块实例 | 180 |
| 还没搬的块类型 | 11 |
| 应用包样式表的规则 | 155 条,18387 字节 |

## 样式表的字节去了哪

样式表里的每一条规则都归一个人:还没搬的块、已经搬走但自己还画着的块、页面自己的壳,或者谁都不画的。四行加起来就是整个样式表 —— 所以这个数字不会因为某个块改了状态就自己变小。

| 谁带着 | 字节 |
| --- | --- |
| 还没搬的块 | 6995 |
| 已搬的块自己还留着的 | 10571 |
| 页面自己的壳 | 652 |
| 谁都不画的 | 169 |
| **合计** | **18387** |

## 按次数排

| 块 | 状态 | 次数 | 手写规则 | 字节 |
| --- | --- | --- | --- | --- |
| `statusbar` | own | 60 | 3 | 438 |
| `banner` | own | 13 | 7 | 1221 |
| `calendar` | own | 7 | 5 | 796 |
| `map` | own | 7 | 4 | 765 |
| `chat` | own | 3 | 5 | 736 |
| `form` | own | 3 | 1 | 70 |
| `code` | own | 2 | 4 | 552 |
| `kanban` | own | 1 | 7 | 1115 |
| `tree` | own | 1 | 6 | 605 |
| `footer` | own | 0 | 5 | 697 |
| `spacer` | own | 0 | 0 | 0 |

## 每块剩了什么

### `statusbar` —— own(60 次,438 字节)

> the phone's own furniture — the clock, the signal, the battery. A page that is not a phone has no status bar

画的类:`sb-icons` `statusbar`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.statusbar` | 291 |  |
| `.statusbar .sb-icons` | 78 |  |
| `.statusbar svg` | 69 |  |

### `banner` —— own(13 次,1221 字节)

> a picture with a headline and a call to action over it. The library has no hero, and a card is a frame rather than a banner. The picture behind the copy is a wash rather than a picture in a frame — the banner's own edge is the frame — so it is the pack's own drawing

画的类:`banner` `banner-art` `bn-body` `bn-cta` `bn-sub` `bn-title` `has-art`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.banner` | 258 |  |
| `.banner.has-art .banner-art` | 280 |  |
| `.banner.has-art::after` | 134 |  |
| `.banner .bn-body` | 113 |  |
| `.banner .bn-title` | 91 |  |
| `.banner .bn-sub` | 69 |  |
| `.banner .bn-cta` | 276 |  |

### `calendar` —— own(7 次,796 字节)

> a strip of the next few days. The library's calendar is a month grid with the browser's own date picking, and a week ahead is the app's

画的类:`active` `cal-day` `cal-strip` `cd-dot` `cd-num`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.cal-strip` | 92 |  |
| `.cal-day` | 245 |  |
| `.cal-day .cd-num` | 223 |  |
| `.cal-day.active .cd-num` | 111 |  |
| `.cal-day .cd-dot` | 125 |  |

### `map` —— own(7 次,765 字节)

> a picture of a place with a pin on it. The library ships no maps

画的类:`map` `map-pin`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.map` | 352 |  |
| `.map > svg` | 44 |  |
| `.map .map-pin` | 319 |  |
| `.map .map-pin svg` | 50 |  |

### `chat` —— own(3 次,736 字节)

> a column of bubbles. It is a conversation, and there is no conversation in the library

画的类:`b-time` `bubble` `chat-list` `out`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.bubble` | 307 |  |
| `.bubble.out` | 170 |  |
| `.bubble .b-time` | 126 |  |
| `.bubble.out .b-time` | 67 |  |
| `.chat-list` | 66 |  |

### `form` —— own(3 次,70 字节)

> a column of fields with a gap between them. The fields inside it are the library's; a form is an element, and a stylesheet cannot make one

画的类:`form`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.form` | 70 |  |

### `code` —— own(2 次,552 字节)

> a block of code with its keywords coloured. The library has no code block

画的类:`c-cmt` `c-key` `c-str` `code`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.code` | 366 |  |
| `.code .c-key` | 75 |  |
| `.code .c-str` | 52 |  |
| `.code .c-cmt` | 59 |  |

### `kanban` —— own(1 次,1115 字节)

> a board of columns of cards. It is a layout of the app's own, and there is no board in the library

画的类:`kanban` `kb-card` `kb-col` `kb-head` `kb-meta` `kb-title`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.carousel:focus-visible,
.kanban:focus-visible` | 124 | 是 |
| `.kanban` | 59 |  |
| `.kanban .kb-col` | 298 |  |
| `.kb-head` | 171 |  |
| `.kb-card` | 245 |  |
| `.kb-title` | 117 |  |
| `.kb-meta` | 101 |  |

### `tree` —— own(1 次,605 字节)

> the library's tree is a disclosure — a branch that opens and closes, and the browser keeps its state. The app's is a flat list of files with a mark and a note beside each, and a list of files is not a tree

画的类:`tr` `tr-meta` `tr-name` `tree`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.tree` | 52 |  |
| `.tree .tr` | 261 |  |
| `.tree .tr:last-child` | 46 |  |
| `.tree .tr svg` | 103 |  |
| `.tree .tr .tr-name` | 32 |  |
| `.tree .tr .tr-meta` | 111 |  |

### `footer` —— own(0 次,697 字节)

> the app's own footer: a brand, a row of links and a line of small print. It belongs to the app, not to the library

画的类:`f-brand` `f-links` `m-footer`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.m-footer` | 232 |  |
| `.m-footer .f-brand` | 173 |  |
| `.m-footer .f-links` | 66 |  |
| `.m-footer .f-links span` | 116 |  |
| `.m-footer .f-copy` | 110 |  |

### `spacer` —— own(0 次,0 字节)

> a gap of a given height. There is nothing to draw

## 搬走的块,自己还留着什么

搬走的是外壳 —— 框、标题、按钮。库不画的东西还在应用包身上:图表的柱子、地图的针、聊天的气泡。下面是已经搬过的块还带着的手写 CSS。

| 块 | 搬到 | 次数 | 自己的规则 | 字节 |
| --- | --- | --- | --- | --- |
| `sectionHead` | `page-header` | 120 | 1 | 126 |
| `card` | `card` | 73 | 2 | 449 |
| `list` | `list` | 67 | 15 | 1311 |
| `navbar` | `button` | 60 | 4 | 610 |
| `tabbar` | `menu` | 60 | 7 | 581 |
| `mediaGrid` | `card` | 30 | 5 | 799 |
| `statGrid` | `statistic` | 18 | 14 | 1124 |
| `formGroup` | `field` | 17 | 9 | 1094 |
| `chips` | `tag` | 13 | 2 | 120 |
| `search` | `input` | 13 | 1 | 63 |
| `carousel` | `card` | 11 | 4 | 629 |
| `bars` | `card` | 10 | 12 | 1210 |
| `header` | `page-header` | 10 | 1 | 70 |
| `timeline` | `timeline` | 9 | 3 | 336 |
| `filterbar` | `button` | 9 | 3 | 231 |
| `prices` | `card` | 8 | 2 | 121 |
| `progress` | `progress` | 7 | 2 | 280 |
| `sheet` | `drawer` | 7 | 2 | 179 |
| `donut` | `card` | 6 | 5 | 509 |
| `avatars` | `avatar` | 6 | 1 | 37 |
| `profile` | `avatar` | 5 | 5 | 527 |
| `scoreRing` | `progress` | 5 | 4 | 413 |
| `order` | `card` | 3 | 4 | 747 |
| `artwork` | `image` | 3 | 4 | 120 |
| `fab` | `button` | 3 | 2 | 75 |
| `slider` | `slider` | 2 | 2 | 221 |
| `empty` | `empty` | 1 | 1 | 44 |
| `skeleton` | `skeleton` | 0 | 1 | 84 |

## 页面自己画的规则

屏幕自己带着的那层壳 —— 框、底板、内边距 —— 不是任何一块的,是页面自己的。

| 选择器 | 字节 |
| --- | --- |
| `.app-frame` | 487 |
| `.app-body` | 78 |
| `.app-pad` | 87 |

## 没有屏画到的规则

这些规则现在没有人画 —— 要么是某个块留的一个还没人用的选项(比如某个高度),要么是写完就改了主意留下的。

| 选择器 | 字节 |
| --- | --- |
| `.divider` | 82 |
| `.art-h120` | 29 |
| `.art-h180` | 29 |
| `.art-h240` | 29 |

## 只有没被用过的块才画的规则

这些块在表里,但 60 屏里一处也没用 —— 规则跟着它们等着。

| 选择器 | 字节 |
| --- | --- |
| `.skeleton-row` | 84 |
| `.m-footer` | 232 |
| `.m-footer .f-brand` | 173 |
| `.m-footer .f-links` | 66 |
| `.m-footer .f-links span` | 116 |
| `.m-footer .f-copy` | 110 |

