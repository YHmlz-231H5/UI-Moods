# Element Plus · API 对照

这份对照不是拿 Element Plus 的文档散文比出来的,是拿它**自己发布的两样东西**比出来的:

- `web-types.json` —— Element Plus 的文档构建为编辑器生成的元数据,逐个组件列出属性、插槽与事件;
- 发布包里的 TypeScript 声明 —— `interface XxxProps`、`interface XxxOptions`、`declare const xxxProps` 与 `declare const xxxEmits`,属性与事件都是声明,不是描述。

两样东西的分工是固定的:**元数据优先,声明兜底**。八个组件的元数据里一个属性都没写 —— 锚点、统计、引导都在其中 —— 拿一张空表去比,等于什么都没比,所以这些组件的属性由声明补上。事件则是两边的并集:声明里写着的 `update:modelValue` 一族,和元数据自己那张事件表,都是 Element Plus 发出的事件。

表里的「来源」写的是**属性**那份清单的出处:属性来自元数据就是 `web-types`,来自声明就是 `declarations`。事件两边都有,不另立一列。

对照的是 **element-plus 2.14.9**,由 `node tools/ep-api-parity.mjs` 生成,由 `validate` 校验它没有过期。换一版 Element Plus 重新对照,改 `schemas/ep-parity.json` 里的 `source.version` 即可。

每一个 Element Plus 的属性有五种结论之一:

| 结论 | 意思 |
| --- | --- |
| 覆盖 | 本库声明了同名属性 |
| 改名 | 本库声明了它,只是换了名字,对照表里写了换成什么 |
| 等价 | 本库用另一个属性的某个取值表达了同一件事,对照表里写了是哪一个 |
| 跳过 | 本库不带它,并写明了为什么 |
| **差口** | 本库既不带它,也没写为什么 —— 这是待办,报告里逐条列出 |

事件走同样五种结论:一个事件在本库换了名字,或者由另一个事件表达了,都写在对照表里。
「跳过」的理由有 8 个共享的组,写在 `schemas/ep-parity.json` 的 `skipGroups` 里;一个组件也可以写自己的理由,写在同一文件的 `skip` 里。

| 组 | 为什么跳过 |
| --- | --- |
| `script` | a JavaScript callback, a handler or a method — the library ships no script, so the host owns it |
| `value` | a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style |
| `data` | rows, options or nodes for the host to render — the library paints the frame, not the data |
| `component` | a component to put in a slot — this library draws its own shapes in CSS and has no component to place |
| `dom` | where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end |
| `timing` | a duration or a delay — a stylesheet cannot time anything |
| `native` | an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write |
| `style` | a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest |

## 总数

| | 覆盖 | 改名 | 等价 | 跳过 | 差口 | 合计 |
| --- | --- | --- | --- | --- | --- | --- |
| 属性 | 455 | 6 | 21 | 1102 | 0 | 1584 |
| 插槽 | 171 | 0 | 0 | 35 | 0 | 206 |
| 事件 | 88 | 1 | 2 | 210 | 0 | 301 |

这份对照比的是**有 Element Plus 对应物的那部分**。本库另有 9 个组件在 Element Plus 与 Arco Design 里都没有对应物 —— 它们是**库自有组件**:公开,但由**本库自己的规矩**来量,不是拿 Element Plus 的 API 表来量。见 [docs/library-owned.md](./library-owned.md)。

## 逐组件

| 本库清单 | Element Plus | 来源 | 属性 | 覆盖 | 改名 | 等价 | 跳过 | 差口 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `affix` | el-affix | web-types | 6 | 1 | 0 | 0 | 5 | 0 |
| `alert` | el-alert | web-types | 8 | 4 | 0 | 1 | 3 | 0 |
| `anchor` | el-anchor, el-anchor-link | declarations | 10 | 0 | 0 | 1 | 9 | 0 |
| `autocomplete` | el-autocomplete | web-types | 52 | 14 | 0 | 0 | 38 | 0 |
| `avatar` | el-avatar, el-avatar-group | web-types | 16 | 5 | 0 | 1 | 10 | 0 |
| `backtop` | el-backtop | web-types | 4 | 2 | 0 | 0 | 2 | 0 |
| `badge` | el-badge | web-types | 10 | 3 | 0 | 1 | 6 | 0 |
| `banner` | — | none | 0 | 0 | 0 | 0 | 0 | 0 |
| `border` | — | none | 0 | 0 | 0 | 0 | 0 | 0 |
| `breadcrumb` | el-breadcrumb, el-breadcrumb-item | web-types | 4 | 1 | 0 | 0 | 3 | 0 |
| `button` | el-button, el-button-group | web-types | 20 | 9 | 1 | 2 | 8 | 0 |
| `calendar` | el-calendar | web-types | 4 | 2 | 0 | 0 | 2 | 0 |
| `card` | el-card | web-types | 7 | 3 | 0 | 0 | 4 | 0 |
| `carousel` | el-carousel, el-carousel-item | web-types | 15 | 6 | 0 | 0 | 9 | 0 |
| `cascader` | el-cascader | web-types | 35 | 13 | 0 | 0 | 22 | 0 |
| `chat` | — | none | 0 | 0 | 0 | 0 | 0 | 0 |
| `checkbox` | el-checkbox, el-checkbox-button | web-types | 19 | 8 | 0 | 0 | 11 | 0 |
| `checkbox-group` | el-checkbox-group | web-types | 14 | 5 | 0 | 0 | 9 | 0 |
| `code` | — | none | 0 | 0 | 0 | 0 | 0 | 0 |
| `collapse` | el-collapse, el-collapse-item | web-types | 8 | 5 | 0 | 0 | 3 | 0 |
| `color` | — | none | 0 | 0 | 0 | 0 | 0 | 0 |
| `color-picker` | el-color-picker | web-types | 19 | 6 | 0 | 0 | 13 | 0 |
| `color-picker-panel` | el-color-picker-panel | web-types | 9 | 5 | 0 | 0 | 4 | 0 |
| `config-provider` | el-config-provider | web-types | 12 | 1 | 0 | 0 | 11 | 0 |
| `container` | el-container, el-header, el-aside, el-main, el-footer | web-types, declarations | 3 | 0 | 0 | 0 | 3 | 0 |
| `date-picker` | el-date-picker | web-types | 37 | 8 | 0 | 0 | 29 | 0 |
| `date-picker-panel` | el-date-picker-panel | web-types | 19 | 10 | 0 | 0 | 9 | 0 |
| `date-strip` | — | none | 0 | 0 | 0 | 0 | 0 | 0 |
| `date-time-picker` | el-date-picker | web-types | 37 | 8 | 0 | 0 | 29 | 0 |
| `descriptions` | el-descriptions, el-descriptions-item | web-types | 16 | 3 | 0 | 0 | 13 | 0 |
| `dialog` | el-dialog | web-types | 30 | 7 | 0 | 0 | 23 | 0 |
| `divider` | el-divider | web-types | 3 | 2 | 0 | 1 | 0 | 0 |
| `drawer` | el-drawer | web-types | 24 | 6 | 0 | 0 | 18 | 0 |
| `dropdown` | el-dropdown, el-dropdown-menu, el-dropdown-item | web-types, declarations | 27 | 8 | 0 | 0 | 19 | 0 |
| `empty` | el-empty | web-types | 3 | 0 | 0 | 0 | 3 | 0 |
| `field` | el-form, el-form-item | web-types | 22 | 6 | 0 | 0 | 16 | 0 |
| `footer` | — | none | 0 | 0 | 0 | 0 | 0 | 0 |
| `icon` | el-icon | web-types | 2 | 1 | 0 | 0 | 1 | 0 |
| `image` | el-image, el-image-viewer | web-types | 22 | 4 | 0 | 0 | 18 | 0 |
| `infinite-scroll` | — | none | 0 | 0 | 0 | 0 | 0 | 0 |
| `input` | el-input, el-select, el-option, el-option-group | web-types | 75 | 13 | 0 | 0 | 62 | 0 |
| `input-number` | el-input-number | web-types | 24 | 10 | 0 | 0 | 14 | 0 |
| `input-otp` | el-input-otp | web-types | 13 | 5 | 2 | 0 | 6 | 0 |
| `input-tag` | el-input-tag | web-types | 26 | 9 | 1 | 0 | 16 | 0 |
| `layout` | el-row, el-col | web-types | 13 | 3 | 0 | 0 | 10 | 0 |
| `link` | el-link | web-types | 6 | 3 | 0 | 1 | 2 | 0 |
| `list` | — | none | 0 | 0 | 0 | 0 | 0 | 0 |
| `loading` | loading | declarations | 8 | 4 | 0 | 0 | 4 | 0 |
| `mention` | el-mention | web-types | 49 | 14 | 0 | 1 | 34 | 0 |
| `menu` | el-menu, el-sub-menu, el-menu-item, el-menu-item-group | web-types | 30 | 6 | 0 | 0 | 24 | 0 |
| `message` | message | declarations | 15 | 3 | 0 | 1 | 11 | 0 |
| `message-box` | message-box | declarations | 43 | 13 | 0 | 0 | 30 | 0 |
| `notification` | notification | declarations | 17 | 2 | 0 | 1 | 14 | 0 |
| `page-header` | el-page-header | web-types | 3 | 1 | 0 | 0 | 2 | 0 |
| `pagination` | el-pagination | web-types | 22 | 5 | 0 | 0 | 17 | 0 |
| `popconfirm` | el-popconfirm | web-types | 36 | 10 | 0 | 0 | 26 | 0 |
| `popover` | el-popover | web-types | 30 | 8 | 0 | 0 | 22 | 0 |
| `progress` | el-progress | web-types | 14 | 7 | 0 | 0 | 7 | 0 |
| `radio` | el-radio, el-radio-button | web-types | 7 | 6 | 0 | 0 | 1 | 0 |
| `radio-group` | el-radio-group | web-types | 13 | 6 | 0 | 0 | 7 | 0 |
| `rate` | el-rate | web-types | 22 | 6 | 0 | 0 | 16 | 0 |
| `result` | el-result | web-types | 3 | 1 | 0 | 0 | 2 | 0 |
| `scrollbar` | el-scrollbar | web-types | 18 | 3 | 0 | 0 | 15 | 0 |
| `segmented` | el-segmented | web-types | 10 | 5 | 0 | 0 | 5 | 0 |
| `skeleton` | el-skeleton, el-skeleton-item | web-types | 6 | 3 | 0 | 0 | 3 | 0 |
| `slider` | el-slider | web-types | 25 | 8 | 0 | 0 | 17 | 0 |
| `space` | el-space | web-types | 10 | 4 | 0 | 0 | 6 | 0 |
| `splitter` | el-splitter, el-splitter-panel | web-types | 7 | 3 | 0 | 0 | 4 | 0 |
| `statistic` | el-statistic, el-countdown | declarations | 10 | 2 | 0 | 2 | 6 | 0 |
| `status-bar` | — | none | 0 | 0 | 0 | 0 | 0 | 0 |
| `steps` | el-steps, el-step | web-types | 11 | 7 | 0 | 0 | 4 | 0 |
| `switch` | el-switch | web-types | 24 | 6 | 0 | 0 | 18 | 0 |
| `table` | el-table, el-table-column | web-types | 72 | 13 | 0 | 1 | 58 | 0 |
| `tabs` | el-tabs, el-tab-pane | web-types | 14 | 8 | 0 | 1 | 5 | 0 |
| `tag` | el-tag, el-check-tag | web-types | 10 | 7 | 0 | 1 | 2 | 0 |
| `text` | el-text | web-types | 5 | 5 | 0 | 0 | 0 | 0 |
| `time-picker` | el-time-picker | web-types | 34 | 7 | 0 | 1 | 26 | 0 |
| `time-select` | el-time-select | web-types | 21 | 9 | 0 | 0 | 12 | 0 |
| `timeline` | el-timeline, el-timeline-item | web-types | 11 | 7 | 0 | 1 | 3 | 0 |
| `tooltip` | el-tooltip | web-types | 27 | 6 | 0 | 0 | 21 | 0 |
| `tour` | el-tour, el-tour-step | declarations | 28 | 2 | 1 | 3 | 22 | 0 |
| `transfer` | el-transfer | web-types | 15 | 3 | 0 | 0 | 12 | 0 |
| `tree` | el-tree | web-types | 25 | 6 | 0 | 0 | 19 | 0 |
| `tree-select` | el-select, el-tree | web-types | 76 | 20 | 0 | 0 | 56 | 0 |
| `typography` | — | none | 0 | 0 | 0 | 0 | 0 | 0 |
| `upload` | el-upload | web-types | 27 | 5 | 1 | 0 | 21 | 0 |
| `virtual-select` | el-virtualized-select | web-types | 55 | 16 | 0 | 0 | 39 | 0 |
| `virtual-table` | el-table-v2 | web-types | 31 | 4 | 0 | 0 | 27 | 0 |
| `virtual-tree` | el-tree-v2 | web-types | 17 | 5 | 0 | 0 | 12 | 0 |
| `watermark` | el-watermark | web-types | 9 | 0 | 0 | 0 | 9 | 0 |

## 差口清单

这是本库接下来要补的属性、插槽与事件。

## 跳过的属性与理由

本库不带的东西,每一条都写明了为什么。这张表是那些理由本身 —— 8 个共享的组在上面(`schemas/ep-parity.json` 的 `skipGroups`),组件自己的理由写在同一文件的 `skip` 里,两者都在这里逐条列出。

### `affix`

- prop · `append-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `target` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `z-index` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `change` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `scroll` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `alert`

- prop · `close-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `description` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `title` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- slot · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place

### `anchor`

- prop · `bound` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `container` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `direction` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `duration` —— a duration or a delay — a stylesheet cannot time anything
- prop · `href` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `marker` —— the marker is a bar that slides to the entry being read — the library ships no script, so it cannot measure the column or move anything
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `select-scroll-top` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `title` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `change` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `click` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write

### `autocomplete`

- prop · `append-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `autocomplete` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `autofocus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `clear-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `count-graphemes` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `debounce` —— a duration or a delay — a stylesheet cannot time anything
- prop · `fetch-suggestions` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `fit-input-width` —— the suggestions are the browser's own datalist popup — the library paints the field, and the popup's own width is the browser's to decide
- prop · `formatter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `highlight-first-item` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `input-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `inputmode` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `loop-navigation` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `max` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `maxlength` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `min` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `minlength` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `model-modifiers` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `name` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `parser` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `placement` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-append-to-body` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-options` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `prefix-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `resize` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `rows` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `select-when-unmatched` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `step` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `suffix-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `trigger-on-focus` —— the suggestions are the browser's own datalist popup — the browser opens it when the reader types or asks for it, and a stylesheet cannot open it
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `value-key` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `word-limit-position` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- slot · `footer` —— the suggestions are the browser's own datalist popup — a native list holds options and nothing else, so the panel the library draws is the one that carries a header and a footer
- slot · `header` —— the suggestions are the browser's own datalist popup — a native list holds options and nothing else, so the panel the library draws is the one that carries a header and a footer

### `avatar`

- prop · `collapse-avatars-tooltip` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `collapse-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `collapse-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `max-collapse-avatars` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `placement` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `src` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `src-set` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `error` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `backtop`

- prop · `bottom` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `visibility-height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `click` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write

### `badge`

- prop · `badge-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `badge-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `max` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `value` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style

### `breadcrumb`

- prop · `replace` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `separator-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `to` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style

### `button`

- prop · `auto-insert-space` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `autofocus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `direction` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `loading-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `native-type` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `tag` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- slot · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place

### `calendar`

- prop · `controller-type` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `formatter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `date-change` —— the days are grid cells rather than buttons — the host puts its own control in the cell and picks the day with it
- event · `input` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `pick` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `update:modelValue` —— the days are grid cells rather than buttons — the host puts its own control in the cell and picks the day with it

### `card`

- prop · `body-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `body-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `footer-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `header-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest

### `carousel`

- prop · `autoplay` —— a duration or a delay — a stylesheet cannot time anything
- prop · `card-scale` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `direction` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `initial-index` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `interval` —— a duration or a delay — a stylesheet cannot time anything
- prop · `motion-blur` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `pause-on-hover` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `trigger` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `change` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write

### `cascader`

- prop · `before-filter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `clear-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `collapse-tags-tooltip` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `debounce` —— a duration or a delay — a stylesheet cannot time anything
- prop · `empty-values` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `fallback-placements` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `filter-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `item-size` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `max-collapse-tags` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `max-collapse-tags-tooltip-height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `options` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `persistent` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `placement` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-append-to-body` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `separator` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `show-checked-strategy` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `value-on-clear` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- slot · `suggestion-item` —— the search suggestion list — the library paints the filter field and the panel, and the rows the host's own filter returns are the host's rows
- event · `blur` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `change` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `expand-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `expandChange` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `focus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `remove-tag` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `removeTag` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `visible-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `visibleChange` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `checkbox`

- prop · `aria-controls` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `controls` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `false-label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `false-value` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `true-label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `true-value` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `checkbox-group`

- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `fill` —— a colour the host supplies — the group paints its active button in the brand colour, and a different colour is the host's own rule
- prop · `max` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `min` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `options` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `props` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `tag` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `text-color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `collapse`

- prop · `before-collapse` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `name` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `change` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write

### `color-picker`

- prop · `append-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `color-format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `empty-values` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `persistent` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `predefine` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `value-on-clear` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `active-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `activeChange` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `blur` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `focus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write

### `color-picker-panel`

- prop · `color-format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `hue-slider-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `hue-slider-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `config-provider`

- prop · `button` —— a table of settings for another component — the host writes those settings on that component
- prop · `dialog` —— a table of settings for another component — the host writes those settings on that component
- prop · `empty-values` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `experimental-features` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `link` —— a table of settings for another component — the host writes those settings on that component
- prop · `locale` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `message` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `namespace` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `table` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `value-on-clear` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `z-index` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style

### `container`

- prop · `direction` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `width` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style

### `date-picker`

- prop · `automatic-dropdown` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `cell-class-name` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `clear-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `default-time` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `default-value` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `disabled-date` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `empty-values` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `end-placeholder` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `fallback-placements` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `name` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `placement` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-options` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `prefix-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `range-separator` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `shortcuts` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `show-confirm` —— the confirm button belongs to the panel — the `date-picker-panel` component carries it
- prop · `show-footer` —— the footer belongs to the panel — the `date-picker-panel` component carries it
- prop · `show-week-number` —— the week number belongs to the panel — the `date-picker-panel` component carries it
- prop · `single-panel` —— the panel layout belongs to the panel — the `date-picker-panel` component carries it
- prop · `start-placeholder` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `unlink-panels` —— the panel layout belongs to the panel — the `date-picker-panel` component carries it
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `value-format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `value-on-clear` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- slot · `default` —— the panel's own slot — the `date-picker-panel` component carries it
- slot · `next-month` —— the panel's own slot — the `date-picker-panel` component carries it
- slot · `next-year` —— the panel's own slot — the `date-picker-panel` component carries it
- slot · `prev-month` —— the panel's own slot — the `date-picker-panel` component carries it
- slot · `prev-year` —— the panel's own slot — the `date-picker-panel` component carries it
- event · `blur` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `calendar-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `focus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `panel-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `visible-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `date-picker-panel`

- prop · `cell-class-name` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `date-format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `default-time` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `default-value` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `disabled-date` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `editable` —— the panel has no field of its own — the `date-picker` component carries `editable`
- prop · `shortcuts` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `time-format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `value-format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `calendar-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `panel-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `date-time-picker`

- prop · `automatic-dropdown` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `cell-class-name` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `clear-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `default-time` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `default-value` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `disabled-date` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `empty-values` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `end-placeholder` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `fallback-placements` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `name` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `placement` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-options` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `prefix-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `range-separator` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `shortcuts` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `show-confirm` —— the confirm button belongs to the panel — the `date-picker-panel` component carries it
- prop · `show-footer` —— the footer belongs to the panel — the `date-picker-panel` component carries it
- prop · `show-week-number` —— the week number belongs to the panel — the `date-picker-panel` component carries it
- prop · `single-panel` —— the panel layout belongs to the panel — the `date-picker-panel` component carries it
- prop · `start-placeholder` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `unlink-panels` —— the panel layout belongs to the panel — the `date-picker-panel` component carries it
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `value-format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `value-on-clear` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- slot · `default` —— the panel's own slot — the `date-picker-panel` component carries it
- slot · `next-month` —— the panel's own slot — the `date-picker-panel` component carries it
- slot · `next-year` —— the panel's own slot — the `date-picker-panel` component carries it
- slot · `prev-month` —— the panel's own slot — the `date-picker-panel` component carries it
- slot · `prev-year` —— the panel's own slot — the `date-picker-panel` component carries it
- event · `blur` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `calendar-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `focus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `panel-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `visible-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `descriptions`

- prop · `class-name` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `column` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `direction` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `extra` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `label-align` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `label-class-name` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `label-width` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `min-width` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `rowspan` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `span` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `title` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `width` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style

### `dialog`

- prop · `append-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `append-to-body` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `before-close` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `body-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `close-delay` —— a duration or a delay — a stylesheet cannot time anything
- prop · `close-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `close-on-click-modal` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `close-on-press-escape` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `custom-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `destroy-on-close` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `draggable` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `footer-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `header-aria-level` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `header-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `lock-scroll` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `modal-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `modal-penetrable` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `open-delay` —— a duration or a delay — a stylesheet cannot time anything
- prop · `overflow` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `top` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `transition` —— a duration or a delay — a stylesheet cannot time anything
- prop · `width` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `z-index` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `close-auto-focus` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `closeAutoFocus` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `closed` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `open-auto-focus` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `openAutoFocus` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `opened` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `drawer`

- prop · `append-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `append-to-body` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `before-close` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `body-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `close-delay` —— a duration or a delay — a stylesheet cannot time anything
- prop · `close-on-click-modal` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `close-on-press-escape` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `custom-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `destroy-on-close` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `footer-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `header-aria-level` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `header-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `lock-scroll` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `modal` —— the shadowing layer behind a modal drawer is the host's own element — the library paints the panel, not the overlay
- prop · `modal-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `modal-penetrable` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `open-delay` —— a duration or a delay — a stylesheet cannot time anything
- prop · `z-index` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `close-auto-focus` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `closeAutoFocus` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `closed` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `open-auto-focus` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `openAutoFocus` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `opened` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `resize` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `resize-end` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `resize-start` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `dropdown`

- prop · `append-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `button-props` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `command` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `hide-on-click` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `hide-timeout` —— a duration or a delay — a stylesheet cannot time anything
- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `max-height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `persistent` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-options` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `role` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `show-timeout` —— a duration or a delay — a stylesheet cannot time anything
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `trigger` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `trigger-keys` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `virtual-ref` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `virtual-triggering` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- slot · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- event · `click` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `command` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `visible-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `empty`

- prop · `description` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `image` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `image-size` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style

### `field`

- prop · `for` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `inline-message` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `label-position` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `label-suffix` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `label-width` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `model` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `prop` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `require-asterisk-position` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `required` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `rules` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `scroll-into-view-options` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `scroll-to-error` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `show-message` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `status-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `validate-on-rule-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `validate` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `icon`

- prop · `color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style

### `image`

- prop · `close-on-press-escape` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `crossorigin` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `hide-on-click-modal` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `infinite` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `initial-index` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `lazy` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `max-scale` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `min-scale` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `preview-src-list` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `preview-teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `referrerpolicy` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `scale` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `scroll-container` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `show-progress` —— the preview viewer's own content — this library's `image` is the image itself, and the viewer is a separate widget the host brings
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `url-list` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `z-index` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `zoom-rate` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- slot · `progress` —— the preview viewer's own content — the viewer is a separate widget the host brings
- slot · `toolbar` —— the preview viewer's own content — the viewer is a separate widget the host brings
- slot · `viewer` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- slot · `viewer-error` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- slot · `viewer-placeholder` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `close` —— the preview viewer's own event — the viewer is a separate widget the host brings
- event · `error` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `load` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `rotate` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `show` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `switch` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `input`

- prop · `allow-create` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `append-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `autocomplete` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `autofocus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `automatic-dropdown` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `clear-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `collapse-tags` —— the select's own feature — the library's select components (`um-input-tag`, `um-tree-select`, `um-virtual-select`, `um-cascader`) carry it
- prop · `collapse-tags-tooltip` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `count-graphemes` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `debounce` —— a duration or a delay — a stylesheet cannot time anything
- prop · `default-first-option` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `empty-values` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `fallback-placements` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `filter-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `filterable` —— the select's own feature — the library's select components (`um-input-tag`, `um-tree-select`, `um-virtual-select`, `um-cascader`) carry it
- prop · `fit-input-width` —— the select's own feature — the library's select components (`um-input-tag`, `um-tree-select`, `um-virtual-select`, `um-cascader`) carry it
- prop · `formatter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `input-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `inputmode` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `loading` —— the loading state belongs to the field components — `um-autocomplete` and `um-mention` carry it
- prop · `loading-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `max` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `max-collapse-tags` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `maxlength` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `min` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `minlength` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `model-modifiers` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `multiple` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `multiple-limit` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `name` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `no-data-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `no-match-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `options` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `parser` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `persistent` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `placement` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-options` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `prefix-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `remote` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `remote-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `remote-show-suffix` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `reserve-keyword` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `resize` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `rows` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `step` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `suffix-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `suffix-transition` —— a duration or a delay — a stylesheet cannot time anything
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `tag-effect` —— the select's own feature — the library's select components (`um-input-tag`, `um-tree-select`, `um-virtual-select`, `um-cascader`) carry it
- prop · `tag-type` —— the select's own feature — the library's select components (`um-input-tag`, `um-tree-select`, `um-virtual-select`, `um-cascader`) carry it
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `value` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `value-key` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `value-on-clear` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `word-limit-position` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- slot · `empty` —— the panel's own slot — the library's dropdown components (`um-autocomplete`, `um-cascader`, `um-tree-select`, `um-virtual-select`) carry it
- slot · `footer` —— the panel's own slot — the library's dropdown components (`um-autocomplete`, `um-cascader`, `um-tree-select`, `um-virtual-select`) carry it
- slot · `header` —— the panel's own slot — the library's dropdown components (`um-autocomplete`, `um-cascader`, `um-tree-select`, `um-virtual-select`) carry it
- slot · `label` —— the label belongs to the field — the `um-field` component carries it
- slot · `loading` —— the loading state belongs to the field components — `um-autocomplete` and `um-mention` carry it
- slot · `password-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- slot · `tag` —— the tag belongs to the tag component — `um-input-tag` carries it
- event · `compositionend` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `compositionstart` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `compositionupdate` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `end-reached` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `keydown` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `mouseenter` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `mouseleave` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `popup-scroll` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `remove-tag` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `visible-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `input-number`

- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `controls` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `disabled-scientific` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `formatter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `inputmode` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `name` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `parser` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `precision` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `step-strictly` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `value-on-clear` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- slot · `decrease-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- slot · `increase-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- event · `blur` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `focus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `input` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write

### `input-otp`

- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `inputmode` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `separator` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `validator` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `blur` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `finish` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `focus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write

### `input-tag`

- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `autocomplete` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `autofocus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `clear-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `collapse-tags-tooltip` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `delimiter` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `draggable` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `max` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `max-collapse-tags` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `maxlength` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `minlength` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `save-on-blur` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `trigger` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `add-tag` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `blur` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `change` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `drag-tag` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `focus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `remove-tag` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `layout`

- prop · `gutter` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `justify` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `lg` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `md` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `sm` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `span` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `tag` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `xl` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `xs` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style

### `link`

- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `target` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- slot · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place

### `loading`

- prop · `background` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `before-close` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `custom-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `target` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end

### `mention`

- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `autocomplete` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `autofocus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `check-is-whole` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `clear-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `count-graphemes` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `filter-option` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `formatter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `input-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `inputmode` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `max` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `maxlength` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `min` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `minlength` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `model-modifiers` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `name` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `options` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `parser` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `placement` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-options` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `prefix-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `props` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `resize` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `rows` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `show-password` —— a mention field is not a password field — the library's mention carries no password
- prop · `step` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `suffix-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `whole` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `word-limit-position` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `blur` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `focus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `whole-remove` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `menu`

- prop · `active-text-color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `background-color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `close-on-click-outside` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `collapse-close-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `collapse-open-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `collapse-transition` —— a duration or a delay — a stylesheet cannot time anything
- prop · `default-active` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `default-openeds` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `ellipsis-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `expand-close-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `expand-open-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `hide-timeout` —— a duration or a delay — a stylesheet cannot time anything
- prop · `index` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `persistent` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `route` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `router` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `show-timeout` —— a duration or a delay — a stylesheet cannot time anything
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `text-color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `title` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `unique-opened` —— a JavaScript behaviour — the library ships no script, so the host owns it
- event · `click` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write

### `message`

- prop · `custom-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `dangerously-use-htmlstring` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `duration` —— a duration or a delay — a stylesheet cannot time anything
- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `message` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `on-close` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `placement` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `repeat-num` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `z-index` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `destroy` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `message-box`

- prop · `append-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `autofocus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `before-close` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `callback` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `cancel-button-class` —— a class the host passes — the library paints its own classes
- prop · `cancel-button-loading-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `cancel-button-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `close-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `close-on-click-modal` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `close-on-hash-change` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `close-on-press-escape` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `confirm-button-class` —— a class the host passes — the library paints its own classes
- prop · `confirm-button-loading-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `confirm-button-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `custom-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `custom-style` —— a style string the host passes — the library paints its own classes
- prop · `dangerously-use-htmlstring` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `distinguish-cancel-and-close` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `draggable` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `input-error-message` —— a value the host supplies — the host writes it as an attribute or an inline style
- prop · `input-pattern` —— an attribute of the native element — the library states the element, and the attribute is the host's to write
- prop · `input-placeholder` —— a value the host supplies — the host writes it as an attribute or an inline style
- prop · `input-type` —— an attribute of the native element — the library states the element, and the attribute is the host's to write
- prop · `input-validator` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `input-value` —— a value the host supplies — the host writes it as an attribute or an inline style
- prop · `lock-scroll` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `message` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `modal-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `overflow` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style

### `notification`

- prop · `close-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `custom-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `dangerously-use-htmlstring` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `duration` —— a duration or a delay — a stylesheet cannot time anything
- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `message` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `on-click` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `on-close` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `pause-on-hover` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `position` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `progress` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `z-index` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `destroy` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `page-header`

- prop · `content` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- slot · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- event · `back` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `pagination`

- prop · `append-size-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `background` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `current-page` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `default-current-page` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `default-page-size` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `next-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `next-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `page-count` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `page-size` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `page-sizes` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `pager-count` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `prev-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `prev-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `small` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- event · `change` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `current-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `next-click` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `prev-click` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `size-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `update:page-size` —— the page size is one of four fixed choices the host sets — the pager draws no control that changes it

### `popconfirm`

- prop · `append-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `arrow-offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `auto-close` —— a duration or a delay — a stylesheet cannot time anything
- prop · `cancel-button-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `confirm-button-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `content` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `fallback-placements` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `focus-on-target` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `hide-after` —— a duration or a delay — a stylesheet cannot time anything
- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `icon-color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `persistent` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-options` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `raw-content` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `show-after` —— a duration or a delay — a stylesheet cannot time anything
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `transition` —— a duration or a delay — a stylesheet cannot time anything
- prop · `trigger` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `trigger-keys` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `virtual-ref` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `virtual-triggering` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `width` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `cancel` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `confirm` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `popover`

- prop · `append-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `arrow-offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `auto-close` —— a duration or a delay — a stylesheet cannot time anything
- prop · `content` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `fallback-placements` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `focus-on-target` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `hide-after` —— a duration or a delay — a stylesheet cannot time anything
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `persistent` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-options` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `raw-content` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `show-after` —— a duration or a delay — a stylesheet cannot time anything
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `transition` —— a duration or a delay — a stylesheet cannot time anything
- prop · `trigger` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `trigger-keys` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `virtual-ref` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `virtual-triggering` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `after-enter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `after-leave` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `before-enter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `before-leave` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `hide` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `show` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `progress`

- prop · `color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `duration` —— a duration or a delay — a stylesheet cannot time anything
- prop · `format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `percentage` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `stroke-linecap` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `stroke-width` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `width` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style

### `radio`

- prop · `label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style

### `radio-group`

- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `fill` —— a colour the host supplies — the group paints its active button in the brand colour, and a different colour is the host's own rule
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `options` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `props` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `text-color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `rate`

- prop · `allow-half` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `clearable` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `colors` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `disabled-void-color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `disabled-void-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `high-threshold` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `icons` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `low-threshold` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `score-template` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `text-color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `texts` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `void-color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `void-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place

### `result`

- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `sub-title` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style

### `scrollbar`

- prop · `always` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `aria-orientation` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `distance` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `max-height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `min-size` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `noresize` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `role` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `tag` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `view-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `view-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `wrap-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `wrap-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- event · `end-reached` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `scroll` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `segmented`

- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `direction` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `options` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `skeleton`

- prop · `count` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `rows` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `throttle` —— a duration or a delay — a stylesheet cannot time anything
- slot · `template` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place

### `slider`

- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `format-tooltip` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `format-value-text` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `input-size` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `marks` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `persistent` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `placement` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `range` —— a range slider is two thumbs on one track, and the browser's range input carries one — a stylesheet cannot put a second thumb on the same track
- prop · `range-end-label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `range-start-label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `show-input` —— the number field beside the slider is the `input-number` component's own — the slider draws the track and the thumb
- prop · `show-input-controls` —— the buttons that step the value are the `input-number` component's own — the slider draws the track and the thumb
- prop · `show-tooltip` —— the bubble that shows the value is the `tooltip` component's own — the slider draws the track and the thumb, and the popup the platform shows for the value is left to the platform
- prop · `tooltip-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `space`

- prop · `alignment` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `fill-ratio` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `prefix-cls` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `spacer` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest

### `splitter`

- prop · `lazy` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `max` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `min` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `resizable` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `collapse` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `resize` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `resize-end` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `resize-start` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `resizeEnd` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `resizeStart` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `update:size` —— the size of the panes is what the host's own drag produces — the library ships no script to measure the divider

### `statistic`

- prop · `decimal-separator` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `formatter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `group-separator` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `precision` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `value-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- event · `change` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `finish` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `steps`

- prop · `description` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `space` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `title` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `change` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write

### `switch`

- prop · `active-action-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `active-color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `active-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `active-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `active-value` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `before-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `border-color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `inactive-action-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `inactive-color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `inactive-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `inactive-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `inactive-value` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `width` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `input` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write

### `table`

- prop · `allow-drag-last-column` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `append-filter-panel-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `cell-class-name` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `cell-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `class-name` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `column-key` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `current-row-key` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `data` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `default-sort` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `empty-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `expand-row-keys` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `filter-class-name` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `filter-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `filter-multiple` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `filter-placement` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `filtered-value` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `filters` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `formatter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `header-align` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `header-cell-class-name` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `header-cell-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `header-row-class-name` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `header-row-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `indent` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `index` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `label-class-name` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `lazy` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `load` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `max-height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `min-width` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `native-scrollbar` —— the frame scrolls with the platform's own scrollbar — the table draws no scrollbar of its own, so there is nothing to turn off
- prop · `preserve-expanded-content` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `prop` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `render-header` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `reserve-selection` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `resizable` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `row-class-name` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `row-expandable` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `row-key` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `row-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `scrollbar-tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `select-on-indeterminate` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `selectable` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `show-overflow-tooltip` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `sort-by` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `sort-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `sort-orders` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `span-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `sum-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `summary-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `table-layout` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `tooltip-effect` —— the overflow tooltip is the `tooltip` component's own — the table shows the cell, and the bubble over it is that component
- prop · `tooltip-formatter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `tooltip-options` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `tree-props` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `width` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- slot · `filter-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- event · `cell-click` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `cell-contextmenu` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `cell-dblclick` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `cell-mouse-enter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `cell-mouse-leave` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `current-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `expand-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `filter-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `header-click` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `header-contextmenu` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `header-dragend` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `row-click` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `row-contextmenu` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `row-dblclick` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `scroll` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `select` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `select-all` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `selection-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `sort-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `tabs`

- prop · `before-leave` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `default-value` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `lazy` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- slot · `add-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- event · `edit` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `tab-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `tab-click` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `tabChange` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `tabClick` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `tag`

- prop · `color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `disable-transitions` —— a duration or a delay — a stylesheet cannot time anything
- event · `click` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write

### `time-picker`

- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `arrow-control` —— the clock panel that carries the arrow buttons is the host's own element — the library paints the field
- prop · `clear-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `default-value` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `disabled-hours` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `disabled-minutes` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `disabled-seconds` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `empty-values` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `end-placeholder` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `fallback-placements` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `label` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `name` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `placement` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-options` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `prefix-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `range-separator` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `save-on-blur` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `start-placeholder` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `value-format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `value-on-clear` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `blur` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `focus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `visible-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `time-select`

- prop · `clear-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `editable` —— the field is the platform's own <select>: it has no text of its own to edit, and the type-ahead it does have is the browser's — a field the reader types a time into is the `input` component's own job
- prop · `empty-values` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `include-end-time` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `max-time` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `min-time` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `name` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `prefix-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `value-on-clear` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `blur` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `focus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write

### `timeline`

- prop · `color` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `placement` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style

### `tooltip`

- prop · `append-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `arrow-offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `auto-close` —— a duration or a delay — a stylesheet cannot time anything
- prop · `content` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `fallback-placements` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `focus-on-target` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `hide-after` —— a duration or a delay — a stylesheet cannot time anything
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `persistent` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-options` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `raw-content` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `show-after` —— a duration or a delay — a stylesheet cannot time anything
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `transition` —— a duration or a delay — a stylesheet cannot time anything
- prop · `trigger` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `trigger-keys` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `virtual-ref` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `virtual-triggering` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `before-hide` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `before-show` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `hide` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `show` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `tour`

- prop · `append-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `close-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `close-on-press-escape` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `content-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `description` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `fill` —— the colour of the mask — the library has no mask to fill
- prop · `gap` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `mask` —— the mask is a spotlight — the library would have to measure the box of the thing being pointed at to cut the hole in it, and it ships no script to measure anything
- prop · `model-value` —— whether the walkthrough is running — the card is part of the host's markup, so a walkthrough that is not running is simply not in the document
- prop · `next-button-props` —— a table of settings for the next button — the host writes those settings on the button
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `on-click` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `pos` —— the measured box of the thing being pointed at — a stylesheet cannot measure anything, so the host places the card
- prop · `prev-button-props` —— a table of settings for the previous button — the host writes those settings on the button
- prop · `reference` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `scroll-into-view-options` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `strategy` —— the card hangs off the target absolutely — a card fixed to the viewport is the host's own layout
- prop · `target` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `target-area-clickable` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `type` —— the primary form paints the card in the brand colour — this library's card is always the floating surface, and the brand colour is already on the action inside it
- prop · `visible` —— the mask's own visibility — the library has no mask; the card is the host's to render
- prop · `z-index` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `change` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `finish` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `update:modelValue` —— whether the walkthrough is running — the card is part of the host's markup, so a walkthrough that is not running is simply not in the document

### `transfer`

- prop · `button-texts` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `data` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `filter-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `filter-placeholder` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `format` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `item-size` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `left-default-checked` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `render-content` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `right-default-checked` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `target-order` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `titles` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `left-check-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `right-check-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `update:modelValue` —— the transfer is a form: the ticked options are submitted with it, so the host reads the post rather than a binding

### `tree`

- prop · `allow-drag` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `allow-drop` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `check-on-click-leaf` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `check-on-click-node` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `current-node-key` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `data` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `default-checked-keys` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `default-expanded-keys` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `draggable` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `empty-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `expand-on-click-node` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `filter-node-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `indent` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `lazy` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `load` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `node-key` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `render-after-expand` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `render-content` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `check-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `current-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-click` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-collapse` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-contextmenu` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-drag-end` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-drag-enter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-drag-leave` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-drag-over` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-drag-start` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-drop` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-expand` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `tree-select`

- prop · `allow-create` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `allow-drag` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `allow-drop` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `append-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `autocomplete` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `automatic-dropdown` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `check-on-click-leaf` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `check-on-click-node` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `clear-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `collapse-tags-tooltip` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `current-node-key` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `data` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `debounce` —— a duration or a delay — a stylesheet cannot time anything
- prop · `default-checked-keys` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `default-expanded-keys` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `default-first-option` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `draggable` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `empty-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `empty-values` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `expand-on-click-node` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `fallback-placements` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `filter-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `filter-node-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `indent` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `lazy` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `load` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `loading-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `max-collapse-tags` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `multiple` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `multiple-limit` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `no-data-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `no-match-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `node-key` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `options` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `persistent` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `placement` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-options` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `remote` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `remote-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `remote-show-suffix` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `render-after-expand` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `render-content` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `reserve-keyword` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `suffix-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `suffix-transition` —— a duration or a delay — a stylesheet cannot time anything
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `value-key` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `value-on-clear` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `blur` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `check-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `current-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `end-reached` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `focus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `node-click` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-collapse` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-contextmenu` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-drag-end` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-drag-enter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-drag-leave` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-drag-over` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-drag-start` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-drop` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-expand` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `popup-scroll` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `remove-tag` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `visible-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `upload`

- prop · `action` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `auto-upload` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `before-remove` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `before-upload` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `crossorigin` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `data` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `directory` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `drag` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `file-list` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `headers` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `http-request` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `limit` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `on-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `on-error` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `on-exceed` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `on-preview` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `on-progress` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `on-remove` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `on-success` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `with-credentials` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `file` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `remove` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `virtual-select`

- prop · `allow-create` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `append-to` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `aria-label` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `autocomplete` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `automatic-dropdown` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `clear-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `collapse-tags-tooltip` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `debounce` —— a duration or a delay — a stylesheet cannot time anything
- prop · `default-first-option` —— a JavaScript behaviour — the library ships no script, so the host owns it
- prop · `empty-values` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `estimated-option-height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `fallback-placements` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `filter-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `id` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `item-height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `loading-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `max-collapse-tags` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `multiple` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `multiple-limit` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `name` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `no-data-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `no-match-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `persistent` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `placement` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-append-to-body` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `popper-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `popper-options` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `popper-style` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `remote` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `remote-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `remote-show-suffix` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `reserve-keyword` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `suffix-icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `tabindex` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- prop · `teleported` —— where the panel lives or how it is torn down — a stylesheet has no DOM to move and no lifecycle to end
- prop · `validate-event` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `value-key` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `value-on-clear` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `blur` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `end-reached` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `focus` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `remove-tag` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `visible-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `virtual-table`

- prop · `cache` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `cell-props` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `data` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `data-getter` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `default-expanded-row-keys` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `estimated-row-height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `expand-column-key` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `expanded-row-keys` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `fixed-data` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `footer-height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `h-scrollbar-size` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `header-cell-props` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `header-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `header-height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `header-props` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `indent-size` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `max-height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `row-class` —— a style string or a class the host passes — the library paints its own classes and lets the host's own CSS do the rest
- prop · `row-event-handlers` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `row-height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `row-key` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `row-props` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `sort-by` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `sort-state` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `v-scrollbar-size` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `width` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `column-sort` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `end-reached` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `expanded-rows-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `row-expand` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `rows-rendered` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `scroll` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `virtual-tree`

- prop · `check-on-click-leaf` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `check-on-click-node` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `current-node-key` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `data` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `default-checked-keys` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `default-expanded-keys` —— rows, options or nodes for the host to render — the library paints the frame, not the data
- prop · `empty-text` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `expand-on-click-node` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `filter-method` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- prop · `icon` —— a component to put in a slot — this library draws its own shapes in CSS and has no component to place
- prop · `indent` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `item-size` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- event · `check-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `click` —— an attribute of the native element, or an event the browser fires — the library states the element, and the attribute and the listener are the host's to write
- event · `current-change` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `drop` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-click` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-collapse` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-contextmenu` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-drop` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it
- event · `node-expand` —— a JavaScript callback, a handler or a method — the library ships no script, so the host owns it

### `watermark`

- prop · `content` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `font` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `gap` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `height` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `image` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `offset` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `rotate` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `width` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style
- prop · `z-index` —— a value the host supplies — a number, a colour or a string. A stylesheet cannot paint a value the host chooses; the host writes it as an attribute or an inline style

## 改名与等价

Element Plus 叫一个名字、本库叫另一个名字的,对照表里写着换成什么;本库用另一个属性的某个取值表达了同一件事的,也写着是哪一个。

### `alert`

- prop · `type` —— variant

### `anchor`

- prop · `type` —— variant `line` is Element Plus's `underline` — the rule down the side of the column — and variant `plain` is its `default`

### `avatar`

- prop · `shape` —— variant `circle` or `square`

### `badge`

- prop · `type` —— variant

### `button`

- prop · `type` —— variant
- prop · `plain` —— variant `default` is the outline button
- prop · `text` —— variant `text` is the ghost button

### `divider`

- prop · `direction` —— variant `vertical`

### `input-otp`

- prop · `mask` —— masked
- prop · `type` —— variant

### `input-tag`

- prop · `tag-type` —— variant

### `link`

- prop · `type` —— variant

### `mention`

- prop · `split` —— the `prefix` prop — the character that opens a mention

### `message`

- prop · `type` —— variant

### `notification`

- prop · `type` —— variant

### `popover`

- event · `update:visible` —— the `toggle` event — the browser's own open and close, which carries the new state

### `statistic`

- prop · `prefix` —— the `prefix` slot and part
- prop · `suffix` —— the `suffix` slot and part

### `table`

- prop · `flexible` —— the `fit` prop — the columns share the width of the frame instead of the width their own contents ask for

### `tabs`

- prop · `editable` —— the `addable` and `closable` props together — an editable tab bar is one that can be added to and closed

### `tag`

- prop · `type` —— variant

### `time-picker`

- prop · `is-range` —— variant `range`

### `timeline`

- prop · `type` —— variant

### `tour`

- prop · `current` —— step
- prop · `children` —— the `action` slot
- prop · `show-arrow` —— the `arrow` part
- prop · `show-close` —— the `close` part
- event · `update:current` —— update:step

### `transfer`

- event · `checked-change` —— the `change` event — the browser's own change on the option's input

### `upload`

- prop · `list-type` —— layout

## 没有对应组件的地方

以下清单在 Element Plus 里没有单独的组件: `banner`、`border`、`chat`、`code`、`color`、`date-strip`、`footer`、`infinite-scroll`、`list`、`status-bar`、`typography`。它们要么是 Element Plus 的辅助函数(`border`、`color`),要么是把两个 Element Plus 组件合成一份清单(`input` 同时画 `um-input`、`um-textarea`、`um-select`),要么是本库自己的编排层(`typography`)。

其中 `banner`、`border`、`chat`、`code`、`color`、`date-strip`、`footer`、`infinite-scroll`、`status-bar` 这 9 个在 Arco Design 里也没有对应物,所以它们是**库自有组件** —— 这份对照没有拿来卡它们,量它们的是本库自己的规矩。

## 没有追进去的子表

Element Plus 的元数据里有几处用方括号指向一张子表,却没有说那张表属于哪个组件。这份对照不去猜它们:

- el-cascader [props]
- el-drawer [resizable]
- el-select [props]
- el-select [tag-tooltip]
- el-segmented [props]
- el-transfer [props]
- el-tree [props]
- el-virtualized-select [props]
- el-virtualized-select [tag-tooltip]
- el-tree-v2 [props]

