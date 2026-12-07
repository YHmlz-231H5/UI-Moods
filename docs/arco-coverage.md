# Arco Design · 组件对照

Element Plus 的对照问的是「API 一样吗」,这份对照问的是另一件事:**组件一样吗** —— 这份清单覆盖了 Arco Design 的哪些组件。

依据是 Arco 自己发布的元数据(`@arco-design/web-vue` 包里的 `json/web-types.json`,文档构建为编辑器生成的那一份),版本 **2.59.0**。它和 Element Plus 那份对照读的是同一种东西:库自己写下来的、它发布了什么。

## 总数

| | 数量 |
| --- | --- |
| Arco 发布的组件标签 | 118 |
| 本库覆盖的 | 113 |
| 本库不带、写明理由的 | 5 |
| **差口** | **0** |
| 本库有、Arco 没有的 | 22 |

## 不带的组件与理由

- `a-comment` —— a comment is a composition — an avatar, a paragraph, a row of actions — and this library's parts are the ones a host composes
- `a-dgroup` —— the drag and drop lists are a list the reader drags, and the reordering is the host's; the shape underneath is the list's, and that is not carried either
- `a-doption` —— the drag and drop lists are a list the reader drags, and the reordering is the host's; the shape underneath is the list's, and that is not carried either
- `a-dsubmenu` —— the drag and drop lists are a list the reader drags, and the reordering is the host's; the shape underneath is the list's, and that is not carried either
- `a-overflow-list` —— the items that collapse into a more-mark are measured by the browser, not by a stylesheet — the library cannot know how many of them fit

## 本库有、Arco 没有的

这些是本库自己的清单:Arco 的元数据里没有对应的东西。

其中 `banner`、`border`、`chat`、`code`、`color`、`date-strip`、`footer`、`infinite-scroll`、`status-bar` 这 9 个在 Element Plus 里也没有对应物 —— 它们是**库自有组件**:公开,但由**本库自己的规矩**来量,不是拿 Arco 或 Element Plus 的表来量。见 [docs/library-owned.md](./library-owned.md)。

另外这 13 个在 Element Plus 里有对应物 —— 它们量的是 Element Plus 那一份:

- `color-picker-panel` —— Color Picker Panel
- `date-picker-panel` —— Date Picker Panel
- `date-time-picker` —— Date Time Picker
- `icon` —— Icon
- `message` —— Message
- `message-box` —— Message Box
- `segmented` —— Segmented
- `text` —— Text
- `time-select` —— Time Select
- `tour` —— Tour
- `virtual-select` —— Virtual Select
- `virtual-table` —— Virtualized Table
- `virtual-tree` —— Virtualized Tree

库自有组件:

- `banner` —— Banner
- `border` —— Border
- `chat` —— Chat
- `code` —— Code
- `color` —— Color
- `date-strip` —— Date strip
- `footer` —— Footer
- `infinite-scroll` —— Infinite Scroll
- `status-bar` —— StatusBar


## 逐组件

| 本库清单 | Arco 标签 | Arco 的属性 / 插槽 / 事件 |
| --- | --- | --- |
| `affix` | `a-affix` | 4 / 0 / 1 |
| `alert` | `a-alert` | 6 / 4 / 2 |
| `anchor` | `a-anchor`, `a-anchor-link` | 13 / 0 / 2 |
| `autocomplete` | `a-auto-complete` | 10 / 2 / 6 |
| `avatar` | `a-avatar`, `a-avatar-group` | 14 / 1 / 3 |
| `backtop` | `a-back-top` | 4 / 0 / 0 |
| `badge` | `a-badge` | 8 / 0 / 0 |
| `banner` | — | 0 / 0 / 0 |
| `border` | — | 0 / 0 / 0 |
| `breadcrumb` | `a-breadcrumb`, `a-breadcrumb-item` | 7 / 5 / 0 |
| `button` | `a-button`, `a-button-group` | 16 / 1 / 1 |
| `calendar` | `a-calendar` | 20 / 2 / 2 |
| `card` | `a-card`, `a-card-grid`, `a-card-meta` | 11 / 7 / 0 |
| `carousel` | `a-carousel` | 12 / 0 / 1 |
| `cascader` | `a-cascader`, `a-cascader-panel` | 43 / 8 / 8 |
| `chat` | — | 0 / 0 / 0 |
| `checkbox` | `a-checkbox` | 5 / 1 / 1 |
| `checkbox-group` | `a-checkbox-group` | 6 / 2 / 1 |
| `code` | — | 0 / 0 / 0 |
| `collapse` | `a-collapse`, `a-collapse-item` | 11 / 3 / 1 |
| `color` | — | 0 / 0 / 0 |
| `color-picker` | `a-color-picker` | 13 / 0 / 2 |
| `color-picker-panel` | — | 0 / 0 / 0 |
| `config-provider` | `a-config-provider` | 8 / 2 / 0 |
| `container` | `a-layout`, `a-layout-header`, `a-layout-content`, `a-layout-footer`, `a-layout-sider` | 11 / 4 / 2 |
| `date-picker` | `a-range-picker` | 25 / 0 / 7 |
| `date-picker-panel` | — | 0 / 0 / 0 |
| `date-strip` | — | 0 / 0 / 0 |
| `date-time-picker` | — | 0 / 0 / 0 |
| `descriptions` | `a-descriptions`, `a-descriptions-item` | 12 / 4 / 0 |
| `dialog` | `a-modal` | 34 / 2 / 6 |
| `divider` | `a-divider` | 5 / 0 / 0 |
| `drawer` | `a-drawer` | 26 / 3 / 6 |
| `dropdown` | `a-dropdown`, `a-dropdown-button` | 17 / 4 / 5 |
| `empty` | `a-empty` | 3 / 1 / 0 |
| `field` | `a-form`, `a-form-item` | 39 / 3 / 3 |
| `footer` | — | 0 / 0 / 0 |
| `icon` | — | 0 / 0 / 0 |
| `image` | `a-image`, `a-image-preview`, `a-image-preview-group`, `a-image-preview-action` | 39 / 6 / 4 |
| `infinite-scroll` | — | 0 / 0 / 0 |
| `input` | `a-input`, `a-input-group`, `a-input-password`, `a-input-search`, `a-select`, `a-option`, `a-optgroup`, `a-textarea`, `a-resize-box` | 82 / 17 / 25 |
| `input-number` | `a-input-number` | 18 / 6 / 6 |
| `input-otp` | `a-verification-code` | 10 / 0 / 3 |
| `input-tag` | `a-input-tag` | 16 / 3 / 7 |
| `layout` | `a-grid`, `a-grid-item`, `a-row`, `a-col` | 23 / 0 / 0 |
| `link` | `a-link` | 6 / 0 / 1 |
| `list` | `a-list`, `a-list-item`, `a-list-item-meta` | 15 / 11 / 4 |
| `loading` | `a-spin` | 5 / 3 / 0 |
| `mention` | `a-mention` | 8 / 1 / 6 |
| `menu` | `a-menu`, `a-menu-item`, `a-menu-item-group`, `a-sub-menu` | 26 / 9 / 3 |
| `message` | — | 0 / 0 / 0 |
| `message-box` | — | 0 / 0 / 0 |
| `notification` | `a-notification` | 0 / 0 / 0 |
| `page-header` | `a-page-header` | 3 / 5 / 1 |
| `pagination` | `a-pagination` | 20 / 4 / 2 |
| `popconfirm` | `a-popconfirm` | 17 / 2 / 3 |
| `popover` | `a-popover`, `a-trigger` | 44 / 3 / 4 |
| `progress` | `a-progress` | 11 / 0 / 0 |
| `radio` | `a-radio` | 5 / 1 / 1 |
| `radio-group` | `a-radio-group` | 7 / 2 / 1 |
| `rate` | `a-rate` | 9 / 1 / 2 |
| `result` | `a-result` | 3 / 5 / 0 |
| `scrollbar` | `a-scrollbar` | 3 / 0 / 1 |
| `segmented` | — | 0 / 0 / 0 |
| `skeleton` | `a-skeleton`, `a-skeleton-line`, `a-skeleton-shape` | 8 / 0 / 0 |
| `slider` | `a-slider` | 12 / 0 / 1 |
| `space` | `a-space` | 5 / 1 / 0 |
| `splitter` | `a-split` | 7 / 4 / 3 |
| `statistic` | `a-statistic`, `a-countdown` | 19 / 5 / 1 |
| `status-bar` | — | 0 / 0 / 0 |
| `steps` | `a-steps`, `a-step` | 13 / 3 / 1 |
| `switch` | `a-switch` | 13 / 4 / 3 |
| `table` | `a-table`, `a-table-column` | 55 / 18 / 20 |
| `tabs` | `a-tabs`, `a-tab-pane` | 21 / 2 / 4 |
| `tag` | `a-tag` | 11 / 2 / 2 |
| `text` | — | 0 / 0 / 0 |
| `time-picker` | `a-time-picker` | 23 / 3 / 4 |
| `time-select` | — | 0 / 0 / 0 |
| `timeline` | `a-timeline`, `a-timeline-item` | 11 / 3 / 0 |
| `tooltip` | `a-tooltip` | 12 / 1 / 1 |
| `tour` | — | 0 / 0 / 0 |
| `transfer` | `a-transfer` | 13 / 7 / 3 |
| `tree` | `a-tree` | 28 / 6 / 8 |
| `tree-select` | `a-tree-select` | 35 / 11 / 5 |
| `typography` | `a-typography`, `a-typography-title`, `a-typography-paragraph`, `a-typography-text` | 54 / 9 / 18 |
| `upload` | `a-upload` | 31 / 13 / 6 |
| `virtual-select` | — | 0 / 0 / 0 |
| `virtual-table` | — | 0 / 0 / 0 |
| `virtual-tree` | — | 0 / 0 / 0 |
| `watermark` | `a-watermark` | 14 / 0 / 0 |

