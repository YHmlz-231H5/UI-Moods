# Element Plus · 取值对照

属性的**名字**在 [ep-api-parity.md](./ep-api-parity.md) 里对照过。这份对照问的是下一层的问题:

**同一个属性,Element Plus 允许填哪些值,本库允许填哪些值。** 取值都写在各自发布的地方 —— 
Element Plus 写在属性的类型里(`'primary' | 'success' | 'warning'`),本库写在清单的 `values` 里 —— 
两边都是列表,两边都是公开的,所以两边拿来比。

对照的是 **element-plus 2.14.9**,由 `node tools/ep-value-parity.mjs` 生成,由 `validate` 校验它没有过期。

每一个取值有五种结论之一:

| 结论 | 意思 |
| --- | --- |
| 覆盖 | 本库接受这个取值,拼写相同 |
| 改名 | 本库接受这个取值,拼写不同,对照表里写了换成哪个 |
| 等价 | 本库用别的方式表达同一件事,对照表里写的是哪一种 |
| 跳过 | 本库不接受这个取值,并写明了为什么 |
| **差口** | 本库既不接受,也没写为什么 —— 这是待办,报告里逐条列出 |

## 总数

| | 覆盖 | 改名 | 等价 | 跳过 | 差口 | 合计 |
| --- | --- | --- | --- | --- | --- | --- |
| 取值 | 168 | 114 | 8 | 41 | 0 | 331 |

## 逐组件

| 本库清单 | Element Plus | 属性 | 覆盖 | 改名 | 等价 | 跳过 | 差口 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `alert` | el-alert | `effect` | 2 | 0 | 0 | 0 | 0 |
| `avatar` | el-avatar, el-avatar-group | `effect` | 2 | 0 | 0 | 0 | 0 |
| `avatar` | el-avatar, el-avatar-group | `fit` | 5 | 0 | 0 | 0 | 0 |
| `avatar` | el-avatar, el-avatar-group | `size` | 0 | 3 | 0 | 0 | 0 |
| `button` | el-button, el-button-group | `size` | 0 | 3 | 0 | 0 | 0 |
| `button` | el-button, el-button-group | `type` | 7 | 0 | 0 | 0 | 0 |
| `card` | el-card | `shadow` | 3 | 0 | 0 | 0 | 0 |
| `carousel` | el-carousel, el-carousel-item | `arrow` | 3 | 0 | 0 | 0 | 0 |
| `carousel` | el-carousel, el-carousel-item | `indicator-position` | 2 | 0 | 0 | 0 | 0 |
| `carousel` | el-carousel, el-carousel-item | `type` | 1 | 0 | 0 | 0 | 0 |
| `cascader` | el-cascader | `effect` | 2 | 0 | 0 | 0 | 0 |
| `cascader` | el-cascader | `size` | 0 | 3 | 0 | 0 | 0 |
| `cascader` | el-cascader | `tag-effect` | 3 | 0 | 0 | 0 | 0 |
| `cascader` | el-cascader | `tag-type` | 4 | 0 | 0 | 0 | 0 |
| `checkbox` | el-checkbox, el-checkbox-button | `size` | 0 | 3 | 0 | 0 | 0 |
| `checkbox-group` | el-checkbox-group | `size` | 0 | 3 | 0 | 0 | 0 |
| `checkbox-group` | el-checkbox-group | `type` | 2 | 0 | 0 | 0 | 0 |
| `collapse` | el-collapse, el-collapse-item | `expand-icon-position` | 0 | 2 | 0 | 0 | 0 |
| `color-picker` | el-color-picker | `size` | 0 | 3 | 0 | 0 | 0 |
| `config-provider` | el-config-provider | `size` | 0 | 3 | 0 | 0 | 0 |
| `date-picker` | el-date-picker | `size` | 0 | 3 | 0 | 0 | 0 |
| `date-picker` | el-date-picker | `type` | 0 | 0 | 4 | 11 | 0 |
| `date-picker-panel` | el-date-picker-panel | `type` | 0 | 0 | 0 | 15 | 0 |
| `date-time-picker` | el-date-picker | `size` | 0 | 3 | 0 | 0 | 0 |
| `date-time-picker` | el-date-picker | `type` | 0 | 0 | 4 | 11 | 0 |
| `descriptions` | el-descriptions, el-descriptions-item | `align` | 1 | 2 | 0 | 0 | 0 |
| `descriptions` | el-descriptions, el-descriptions-item | `size` | 0 | 3 | 0 | 0 | 0 |
| `divider` | el-divider | `border-style` | 3 | 0 | 0 | 1 | 0 |
| `divider` | el-divider | `content-position` | 1 | 2 | 0 | 0 | 0 |
| `dropdown` | el-dropdown, el-dropdown-menu, el-dropdown-item | `effect` | 2 | 0 | 0 | 0 | 0 |
| `dropdown` | el-dropdown, el-dropdown-menu, el-dropdown-item | `size` | 0 | 3 | 0 | 0 | 0 |
| `dropdown` | el-dropdown, el-dropdown-menu, el-dropdown-item | `type` | 7 | 0 | 0 | 0 | 0 |
| `field` | el-form, el-form-item | `size` | 0 | 3 | 0 | 0 | 0 |
| `field` | el-form, el-form-item | `validate-status` | 3 | 0 | 0 | 0 | 0 |
| `image` | el-image, el-image-viewer | `fit` | 5 | 0 | 0 | 0 | 0 |
| `image` | el-image, el-image-viewer | `loading` | 2 | 0 | 0 | 0 | 0 |
| `input` | el-input, el-select, el-option, el-option-group | `effect` | 2 | 0 | 0 | 0 | 0 |
| `input` | el-input, el-select, el-option, el-option-group | `size` | 0 | 3 | 0 | 0 | 0 |
| `input-number` | el-input-number | `align` | 1 | 2 | 0 | 0 | 0 |
| `input-number` | el-input-number | `controls-position` | 1 | 0 | 0 | 0 | 0 |
| `input-number` | el-input-number | `size` | 2 | 1 | 0 | 0 | 0 |
| `input-otp` | el-input-otp | `size` | 0 | 3 | 0 | 0 | 0 |
| `input-otp` | el-input-otp | `type` | 1 | 2 | 0 | 0 | 0 |
| `input-tag` | el-input-tag | `effect` | 2 | 0 | 0 | 0 | 0 |
| `input-tag` | el-input-tag | `size` | 0 | 3 | 0 | 0 | 0 |
| `input-tag` | el-input-tag | `tag-effect` | 3 | 0 | 0 | 0 | 0 |
| `input-tag` | el-input-tag | `tag-type` | 4 | 0 | 0 | 0 | 0 |
| `layout` | el-row, el-col | `align` | 0 | 3 | 0 | 0 | 0 |
| `menu` | el-menu, el-sub-menu, el-menu-item, el-menu-item-group | `menu-trigger` | 2 | 0 | 0 | 0 | 0 |
| `menu` | el-menu, el-sub-menu, el-menu-item, el-menu-item-group | `mode` | 2 | 0 | 0 | 0 | 0 |
| `menu` | el-menu, el-sub-menu, el-menu-item, el-menu-item-group | `popper-effect` | 2 | 0 | 0 | 0 | 0 |
| `pagination` | el-pagination | `size` | 0 | 3 | 0 | 0 | 0 |
| `popconfirm` | el-popconfirm | `cancel-button-type` | 6 | 0 | 0 | 0 | 0 |
| `popconfirm` | el-popconfirm | `confirm-button-type` | 6 | 0 | 0 | 0 | 0 |
| `popconfirm` | el-popconfirm | `effect` | 2 | 0 | 0 | 0 | 0 |
| `popover` | el-popover | `effect` | 2 | 0 | 0 | 0 | 0 |
| `progress` | el-progress | `status` | 2 | 1 | 0 | 0 | 0 |
| `progress` | el-progress | `type` | 2 | 0 | 0 | 1 | 0 |
| `radio` | el-radio, el-radio-button | `size` | 0 | 3 | 0 | 0 | 0 |
| `radio-group` | el-radio-group | `type` | 2 | 0 | 0 | 0 | 0 |
| `rate` | el-rate | `size` | 2 | 1 | 0 | 0 | 0 |
| `segmented` | el-segmented | `size` | 0 | 3 | 0 | 0 | 0 |
| `skeleton` | el-skeleton, el-skeleton-item | `variant` | 9 | 0 | 0 | 0 | 0 |
| `slider` | el-slider | `size` | 0 | 3 | 0 | 0 | 0 |
| `space` | el-space | `size` | 0 | 3 | 0 | 0 | 0 |
| `splitter` | el-splitter, el-splitter-panel | `layout` | 2 | 0 | 0 | 0 | 0 |
| `steps` | el-steps, el-step | `finish-status` | 2 | 1 | 0 | 2 | 0 |
| `steps` | el-steps, el-step | `process-status` | 2 | 3 | 0 | 0 | 0 |
| `steps` | el-steps, el-step | `status` | 2 | 3 | 0 | 0 | 0 |
| `switch` | el-switch | `size` | 0 | 3 | 0 | 0 | 0 |
| `table` | el-table, el-table-column | `align` | 1 | 2 | 0 | 0 | 0 |
| `table` | el-table, el-table-column | `size` | 0 | 3 | 0 | 0 | 0 |
| `table` | el-table, el-table-column | `type` | 3 | 1 | 0 | 0 | 0 |
| `tabs` | el-tabs, el-tab-pane | `tab-position` | 2 | 2 | 0 | 0 | 0 |
| `tabs` | el-tabs, el-tab-pane | `type` | 2 | 0 | 0 | 0 | 0 |
| `tag` | el-tag, el-check-tag | `effect` | 3 | 0 | 0 | 0 | 0 |
| `tag` | el-tag, el-check-tag | `size` | 0 | 3 | 0 | 0 | 0 |
| `text` | el-text | `size` | 0 | 3 | 0 | 0 | 0 |
| `text` | el-text | `type` | 5 | 0 | 0 | 0 | 0 |
| `time-picker` | el-time-picker | `size` | 0 | 3 | 0 | 0 | 0 |
| `time-select` | el-time-select | `effect` | 2 | 0 | 0 | 0 | 0 |
| `time-select` | el-time-select | `size` | 0 | 3 | 0 | 0 | 0 |
| `timeline` | el-timeline, el-timeline-item | `mode` | 4 | 0 | 0 | 0 | 0 |
| `timeline` | el-timeline, el-timeline-item | `size` | 0 | 2 | 0 | 0 | 0 |
| `tooltip` | el-tooltip | `effect` | 2 | 0 | 0 | 0 | 0 |
| `tree-select` | el-select, el-tree | `effect` | 2 | 0 | 0 | 0 | 0 |
| `tree-select` | el-select, el-tree | `size` | 0 | 3 | 0 | 0 | 0 |
| `tree-select` | el-select, el-tree | `tag-effect` | 3 | 0 | 0 | 0 | 0 |
| `tree-select` | el-select, el-tree | `tag-type` | 4 | 0 | 0 | 0 | 0 |
| `upload` | el-upload | `list-type` | 3 | 0 | 0 | 0 | 0 |
| `virtual-select` | el-virtualized-select | `effect` | 2 | 0 | 0 | 0 | 0 |
| `virtual-select` | el-virtualized-select | `size` | 0 | 3 | 0 | 0 | 0 |
| `virtual-select` | el-virtualized-select | `tag-effect` | 3 | 0 | 0 | 0 | 0 |
| `virtual-select` | el-virtualized-select | `tag-type` | 4 | 0 | 0 | 0 | 0 |

## 差口清单

这是本库接下来要补的取值。

没有。

## 改名的取值

Element Plus 叫一个拼写、本库叫另一个拼写的,对照表里写着换成哪个。

### `avatar`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `button`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `cascader`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `checkbox`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `checkbox-group`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `collapse`

- `expand-icon-position` · `left` —— `start`
- `expand-icon-position` · `right` —— `end`

### `color-picker`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `config-provider`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `date-picker`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `date-time-picker`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `descriptions`

- `align` · `left` —— `start`
- `align` · `right` —— `end`
- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `divider`

- `content-position` · `left` —— `start`
- `content-position` · `right` —— `end`

### `dropdown`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `field`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `input`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `input-number`

- `align` · `left` —— `start`
- `align` · `right` —— `end`
- `size` · `default` —— `medium`

### `input-otp`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`
- `type` · `outlined` —— `boxed`
- `type` · `underlined` —— `underline`

### `input-tag`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `layout`

- `align` · `top` —— `start`
- `align` · `middle` —— `center`
- `align` · `bottom` —— `end`

### `pagination`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `progress`

- `status` · `exception` —— `danger`

### `radio`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `rate`

- `size` · `default` —— `medium`

### `segmented`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `slider`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `space`

- `size` · `default` —— `md`
- `size` · `small` —— `sm`
- `size` · `large` —— `lg`

### `steps`

- `finish-status` · `finish` —— `success`
- `process-status` · `wait` —— `default`
- `process-status` · `process` —— `active`
- `process-status` · `finish` —— `success`
- `status` · `wait` —— `default`
- `status` · `process` —— `active`
- `status` · `finish` —— `success`

### `switch`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `table`

- `align` · `left` —— `start`
- `align` · `right` —— `end`
- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`
- `type` · `default` —— ``

### `tabs`

- `tab-position` · `right` —— `end`
- `tab-position` · `left` —— `start`

### `tag`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `text`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `time-picker`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `time-select`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `timeline`

- `size` · `normal` —— `md`
- `size` · `large` —— `lg`

### `tree-select`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

### `virtual-select`

- `size` · `large` —— `lg`
- `size` · `default` —— `md`
- `size` · `small` —— `sm`

## 等价的取值

本库用别的方式表达同一件事的,对照表里写的是哪一种。

### `date-picker`

- `type` · `date` —— the `date-picker-panel` component, which draws the month
- `type` · `datetime` —— the `date-time-picker` component, which draws the month and the clock
- `type` · `datetimerange` —— the `range` prop
- `type` · `daterange` —— the `range` prop

### `date-time-picker`

- `type` · `date` —— the `date-picker-panel` component, which draws the month
- `type` · `datetime` —— the `date-time-picker` component, which draws the month and the clock
- `type` · `datetimerange` —— the `range` prop
- `type` · `daterange` —— the `range` prop

## 跳过的取值与理由

本库不接受的取值,每一条都写明了为什么。

### `date-picker`

- `type` · `year` —— this library draws one month at a time; a year view is a different calendar
- `type` · `years` —— this library draws one month at a time; a year view is a different calendar
- `type` · `month` —— this library draws the days of a month, not the months of a year
- `type` · `months` —— this library draws the days of a month, not the months of a year
- `type` · `dates` —— this library picks one day or a range of days; picking several loose days is a different selection
- `type` · `week` —— this library draws no week view
- `type` · `quarter` —— this library draws no quarter view
- `type` · `quarters` —— this library draws no quarter view
- `type` · `monthrange` —— this library draws no month view to pick a range in
- `type` · `yearrange` —— this library draws no year view to pick a range in
- `type` · `quarterrange` —— this library draws no quarter view to pick a range in

### `date-picker-panel`

- `type` · `year` —— this library draws one month at a time; a year view is a different calendar
- `type` · `years` —— this library draws one month at a time; a year view is a different calendar
- `type` · `month` —— this library draws the days of a month, not the months of a year
- `type` · `months` —— this library draws the days of a month, not the months of a year
- `type` · `date` —— the panel always draws the days of a month
- `type` · `dates` —— this library picks one day or a range of days; picking several loose days is a different selection
- `type` · `datetime` —— the clock belongs to the `date-time-picker` component
- `type` · `week` —— this library draws no week view
- `type` · `quarter` —— this library draws no quarter view
- `type` · `quarters` —— this library draws no quarter view
- `type` · `datetimerange` —— the `range` prop
- `type` · `daterange` —— the `range` prop
- `type` · `monthrange` —— this library draws no month view to pick a range in
- `type` · `yearrange` —— this library draws no year view to pick a range in
- `type` · `quarterrange` —— this library draws no quarter view to pick a range in

### `date-time-picker`

- `type` · `year` —— this library draws one month at a time; a year view is a different calendar
- `type` · `years` —— this library draws one month at a time; a year view is a different calendar
- `type` · `month` —— this library draws the days of a month, not the months of a year
- `type` · `months` —— this library draws the days of a month, not the months of a year
- `type` · `dates` —— this library picks one day or a range of days; picking several loose days is a different selection
- `type` · `week` —— this library draws no week view
- `type` · `quarter` —— this library draws no quarter view
- `type` · `quarters` —— this library draws no quarter view
- `type` · `monthrange` —— this library draws no month view to pick a range in
- `type` · `yearrange` —— this library draws no year view to pick a range in
- `type` · `quarterrange` —— this library draws no quarter view to pick a range in

### `divider`

- `border-style` · `hidden` —— a hidden rule and no rule are the same picture; the `none` value draws it

### `progress`

- `type` · `dashboard` —— this library draws two shapes of the same number, the bar and the ring; the gauge is a third shape of it, and a shape the library has no use for is a shape nothing would ever check

### `steps`

- `finish-status` · `wait` —— this library names the outcome of a step that is already behind the current one, so a step that has not started has nothing to say there
- `finish-status` · `process` —— this library names the outcome of a step that is already behind the current one, so a step in progress has nothing to say there

