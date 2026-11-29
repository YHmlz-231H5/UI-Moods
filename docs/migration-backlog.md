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
| 还没搬的块类型 | 19 |
| 应用包样式表的规则 | 170 条,21309 字节 |
| 还留在应用包身上的 CSS | 14799 字节 |

## 按次数排

| 块 | 状态 | 次数 | 手写规则 | 字节 |
| --- | --- | --- | --- | --- |
| `navbar` | own | 60 | 7 | 1450 |
| `tabbar` | own | 60 | 7 | 1054 |
| `statusbar` | own | 60 | 3 | 438 |
| `banner` | own | 13 | 10 | 1415 |
| `bars` | own | 10 | 15 | 1746 |
| `sheet` | own | 7 | 7 | 1064 |
| `calendar` | own | 7 | 7 | 912 |
| `map` | own | 7 | 3 | 721 |
| `donut` | own | 6 | 8 | 1048 |
| `scoreRing` | own | 5 | 4 | 413 |
| `rating` | planned | 5 | 4 | 297 |
| `chat` | own | 3 | 5 | 736 |
| `artwork` | own | 3 | 8 | 590 |
| `form` | own | 3 | 1 | 70 |
| `code` | own | 2 | 4 | 552 |
| `kanban` | own | 1 | 6 | 991 |
| `tree` | planned | 1 | 6 | 605 |
| `footer` | own | 0 | 5 | 697 |
| `spacer` | own | 0 | 0 | 0 |

## 每块剩了什么

### `navbar` —— own(60 次,1450 字节)

> the app's top bar: a back mark, a title with a subtitle and one action. The library's page header is a page's heading, and it has no back mark

画的类:`nav-action` `nav-icon` `nav-title` `navbar`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.navbar` | 241 |  |
| `.navbar .nav-icon` | 354 |  |
| `.navbar .nav-icon svg` | 54 |  |
| `.navbar .nav-title` | 159 |  |
| `.navbar .nav-sub` | 152 |  |
| `.navbar .nav-action` | 302 | 是 |
| `.navbar .nav-action.ghost` | 188 | 是 |

### `tabbar` —— own(60 次,1054 字节)

> the strip along the bottom. The library's menu runs down the side and its tabs run across the top; the bottom strip is the phone's

画的类:`active` `tab` `tab-badge` `tab-label` `tabbar`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.tabbar` | 230 |  |
| `.tabbar .tab` | 199 |  |
| `.tabbar .tab svg` | 49 |  |
| `.tabbar .tab.active` | 63 | 是 |
| `.tabbar .tab.active .tab-label` | 53 | 是 |
| `.tabbar .tab-badge` | 349 |  |
| `.cal-day.active .cd-num` | 111 | 是 |

### `statusbar` —— own(60 次,438 字节)

> the phone's own furniture — the clock, the signal, the battery. A page that is not a phone has no status bar

画的类:`sb-icons` `statusbar`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.statusbar` | 291 |  |
| `.statusbar .sb-icons` | 78 |  |
| `.statusbar svg` | 69 |  |

### `banner` —— own(13 次,1415 字节)

> a picture with a headline and a call to action over it. The library has no hero, and a card is a frame rather than a banner

画的类:`banner` `bn-body` `bn-cta` `bn-sub` `bn-title` `gen` `gen-svg` `has-art`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.banner` | 258 |  |
| `.banner.has-art .gen` | 87 | 是 |
| `.banner.has-art::after` | 134 |  |
| `.banner .bn-body` | 113 |  |
| `.banner .bn-title` | 91 |  |
| `.banner .bn-sub` | 69 |  |
| `.banner .bn-cta` | 276 |  |
| `.gen` | 226 | 是 |
| `.gen .gen-svg` | 68 | 是 |
| `.li-thumb .gen` | 93 | 是 |

### `bars` —— own(10 次,1746 字节)

> a bar chart. The library ships no charts: a chart is data, and drawing it is the host's

画的类:`alt` `chart-bars` `chart-card` `chart-legend` `chart-sub` `chart-title` `col` `lg`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.chart-card` | 304 | 是 |
| `.chart-title` | 127 | 是 |
| `.chart-sub` | 108 | 是 |
| `.chart-bars` | 88 |  |
| `.chart-bars .col` | 156 |  |
| `.chart-bars .col i` | 122 |  |
| `.chart-bars .col.alt i` | 66 |  |
| `.chart-bars .col em` | 138 |  |
| `.chart-legend` | 68 |  |
| `.chart-legend .lg` | 167 |  |
| `.chart-legend .lg i` | 137 |  |
| `.chart-legend .lg.alt i` | 67 |  |
| `.chart-legend .lg.ok i` | 62 | 是 |
| `.chart-legend .lg.warn i` | 66 | 是 |
| `.chart-legend .lg.danger i` | 70 | 是 |

### `sheet` —— own(7 次,1064 字节)

> a panel that rises from the bottom with a handle on it. It is the phone's own drawer, and the library's drawer is a page's

画的类:`danger` `sh-handle` `sh-item` `sh-title` `sheet`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.chart-legend .lg.danger i` | 70 | 是 |
| `.sheet` | 247 |  |
| `.sheet .sh-handle` | 160 |  |
| `.sheet .sh-title` | 157 |  |
| `.sheet .sh-item` | 270 |  |
| `.sheet .sh-item svg` | 94 |  |
| `.sheet .sh-item.danger` | 66 | 是 |

### `calendar` —— own(7 次,912 字节)

> a strip of the next few days. The library's calendar is a month grid with the browser's own date picking, and a week ahead is the app's

画的类:`active` `cal-day` `cal-strip` `cd-dot` `cd-num`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.tabbar .tab.active` | 63 | 是 |
| `.tabbar .tab.active .tab-label` | 53 | 是 |
| `.cal-strip` | 92 |  |
| `.cal-day` | 245 |  |
| `.cal-day .cd-num` | 223 |  |
| `.cal-day.active .cd-num` | 111 | 是 |
| `.cal-day .cd-dot` | 125 |  |

### `map` —— own(7 次,721 字节)

> a picture of a place with a pin on it. The library ships no maps

画的类:`map` `map-pin`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.map` | 352 |  |
| `.map .map-pin` | 319 |  |
| `.map .map-pin svg` | 50 |  |

### `donut` —— own(6 次,1048 字节)

> a ring chart, drawn from an SVG arc. The library ships no charts

画的类:`chart-card` `chart-donut` `chart-sub` `chart-title` `dl` `dlegend` `donut`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.chart-card` | 304 | 是 |
| `.chart-title` | 127 | 是 |
| `.chart-sub` | 108 | 是 |
| `.chart-donut` | 71 |  |
| `.chart-donut .donut` | 41 |  |
| `.chart-donut .dlegend` | 93 |  |
| `.chart-donut .dlegend .dl` | 210 |  |
| `.chart-donut .dlegend .dl b` | 94 |  |

### `scoreRing` —— own(5 次,413 字节)

> a ring with a number in the middle, drawn from an SVG arc. The library ships no charts, and a score ring is one

画的类:`score-ring` `score-ring-body` `sr-label` `sr-num`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.score-ring` | 66 |  |
| `.score-ring .score-ring-body` | 72 |  |
| `.score-ring .sr-num` | 145 |  |
| `.score-ring .sr-label` | 130 |  |

### `rating` —— planned → `rate`(5 次,297 字节)

> the library's rate is a group of radios the reader rates with, and a rate that is only read has to be dimmed to say so. The app's is the product's score — a figure the reader reads, not a control they work — so it stays the pack's own

画的类:`off` `rating` `rating-text`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.rating` | 98 |  |
| `.rating svg` | 43 |  |
| `.rating .off` | 51 |  |
| `.rating-text` | 105 |  |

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

### `artwork` —— own(3 次,590 字节)

> a generated picture. The library ships no images: every picture is drawn from the mood's own tokens, by the app pack's own artwork generator

画的类:`art-frame` `art-h144` `art-h160` `art-h200` `gen` `gen-svg`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.banner.has-art .gen` | 87 | 是 |
| `.gen` | 226 | 是 |
| `.gen .gen-svg` | 68 | 是 |
| `.art-frame` | 29 |  |
| `.art-h144` | 29 |  |
| `.art-h160` | 29 |  |
| `.art-h200` | 29 |  |
| `.li-thumb .gen` | 93 | 是 |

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

### `kanban` —— own(1 次,991 字节)

> a board of columns of cards. It is a layout of the app's own, and there is no board in the library

画的类:`kanban` `kb-card` `kb-col` `kb-head` `kb-meta` `kb-title`

| 选择器 | 字节 | 共用 |
| --- | --- | --- |
| `.kanban` | 59 |  |
| `.kanban .kb-col` | 298 |  |
| `.kb-head` | 171 |  |
| `.kb-card` | 245 |  |
| `.kb-title` | 117 |  |
| `.kb-meta` | 101 |  |

### `tree` —— planned → `tree`(1 次,605 字节)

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

