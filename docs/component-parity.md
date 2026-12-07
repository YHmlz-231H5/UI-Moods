# Element Plus 对标清单

本文把 Element Plus 的组件总览逐条列出,标注本仓库的覆盖状态,以及**在无 JavaScript 的前提下能不能做出来**。

依据是 Element Plus 官方 `component/overview`:7 类,共 **82 个组件**。

组件本身覆盖齐了,但「有这个组件」和「有它那一套 API」是两回事。属性、插槽、事件的逐条对照在 **[`ep-api-parity.md`](./ep-api-parity.md)**:那份对照拿的是 Element Plus 自己发布的元数据(`web-types.json` 与发布包里的类型声明),不是它的文档散文。三条轴现在都是 **0 差口**:1 584 个属性、206 个插槽、301 个事件,每一个要么本库带着,要么换了名字带着,要么由别处表达了,要么写明了对不上的理由。

另一家库 **Arco Design** 对照的是另一件事:**组件面**一样吗。那份对照在 **[`arco-coverage.md`](./arco-coverage.md)**,读的是 Arco 自己发布的 `json/web-types.json`:118 个标签里本库覆盖 113 个,5 个不带、写明了理由,0 差口;反过来本库有 22 份清单是 Arco 没有的。

- 统计口径:Element Plus 把 `Input` 的多行形态算作 `Input` 的 `type="textarea"`,把 `Form` 与 `Form Item` 分开计数,把 `Virtualized *` 单独计数。
- 「可无 JS 实现」一列的判据:**能否用原生元素 + CSS 表达**(`<details>`、`<dialog>`、`:checked`、`:focus-within`、`scroll-snap`、`position: sticky`、`content-visibility`、`input[type=file]`、`input[type=color]`、`input[type=date]`)。
- 本仓库现状:**90 份清单,覆盖 Element Plus 全部 82 个组件**。多出来的九份里,两份是 EP 总览里没有单独列出的**分组形态**(`checkbox-group`、`radio-group`),第三份是 EP 根本没有的**行布局**(`list`:前部、正文、后部),第四份是 EP 根本没有的**横幅**(`banner`:字在左、图在右,图不压在字下面),第五份是 EP 根本没有的**对话**(`chat`:一列气泡,自己的在收尾边),第六份是 EP 根本没有的**日期条**(`date-strip`:一周七天,一组单选框),第七份是 EP 根本没有的**代码块**(`code`:框、字体、关键字/字符串/注释三种颜色),第八份是 EP 根本没有的**手机状态栏**(`status-bar`:一头时间一头标记),第九份是 EP 根本没有的**页脚**(`footer`:品牌、链接、小字);`input` 一份清单同时描述 `Input` 与 `Select`。
- 「本仓库」一列给出的是**清单目录名**,不是类名——一个清单可能画出多个类(`input` 一份清单同时描述 `um-input`、`um-textarea`、`um-select`)。

## 总览

| 类别 | Element Plus | 本仓库 | 缺 |
| --- | --- | --- | --- |
| Basic 基础 | 12 | 12 | 0 |
| Configuration 配置 | 1 | 1 | 0 |
| Form 表单 | 25 | 25 | 0 |
| Data 数据展示 | 23 | 23 | 0 |
| Navigation 导航 | 9 | 9 | 0 |
| Feedback 反馈 | 10 | 10 | 0 |
| Others 其他 | 2 | 2 | 0 |
| **合计** | **82** | **82** | **0** |

## Basic 基础组件(12)

| Element Plus | 本仓库 | 可无 JS 实现 | 备注 |
| --- | --- | --- | --- |
| Button | ✅ `button` | 是 | |
| Border | ✅ `border` | 是 | |
| Color | ✅ `color` | 是 | |
| Layout Container | ✅ `container` | 是 | |
| Icon | ✅ `icon` | 是 | 仓库禁止图标字体与 emoji,图标全部用 CSS 形状绘制 |
| Layout | ✅ `layout` | 是 | |
| Link | ✅ `link` | 是 | 禁用态用 `aria-disabled`,不用类名 |
| Text | ✅ `text` | 是 | 与 `typography` 分工:这是行内的彩色文字原子,那是页面写的块 |
| Scrollbar | ✅ `scrollbar` | 部分 | WebKit 的拇指是伪元素,Firefox 的 `scrollbar-width` 没法主题化;组件自带 `--um-scrollbar-size` |
| Space | ✅ `space` | 是 | |
| Splitter | ✅ `splitter` | 部分 | 拖拽需要 JS;这里给的是不依赖脚本的两栏 |
| Typography | ✅ `typography` | 是 | 标题/副标题/正文/辅助文字/链接/引用 |

## Configuration 配置组件(1)

| Element Plus | 本仓库 | 可无 JS 实现 | 备注 |
| --- | --- | --- | --- |
| Config Provider | ✅ `config-provider` | 是 | EP 的是一个 Vue 上下文提供者;CSS 没有上下文,所以这里给的是**属性契约**:`data-um-size` 与 `data-um-radius` 写在包裹元素上,库按属性响应。它不能设语言、加命名空间或发 z-index,清单里写明了这一点 |

## Form 表单组件(25)

| Element Plus | 本仓库 | 可无 JS 实现 | 备注 |
| --- | --- | --- | --- |
| Autocomplete | ✅ `autocomplete` | 部分 | 建议列表是静态的,输入联动留给宿主 |
| Cascader | ✅ `cascader` | 是 | 嵌套 `<details>`,逐级展开 |
| Checkbox | ✅ `checkbox` | 是 | |
| Color Picker Panel | ✅ `color-picker-panel` | 是 | 预设色板 + 主题色相选择 + 十六进制值 |
| Color Picker | ✅ `color-picker` | 是 | 色板 + 预设 + 十六进制 |
| Date Picker Panel | ✅ `date-picker-panel` | 是 | 月份头 + 周网格 + 页脚 |
| Date Picker | ✅ `date-picker` | 是 | 真的 `<input type="date">` |
| DateTime Picker | ✅ `date-time-picker` | 是 | |
| Form | ✅ `field` | 是 | 表单本体与表单项 |
| Input | ✅ `input` | 是 | 与 `Select` 共用一份清单 |
| Input Number | ✅ `input-number` | 是 | |
| Input Tag | ✅ `input-tag` | 是 | |
| Input OTP | ✅ `input-otp` | 是 | |
| Mention | ✅ `mention` | 是 | |
| Radio | ✅ `radio` | 是 | |
| Rate | ✅ `rate` | 是 | |
| Select | ✅ `input` | 是 | 与 `Input` 共用一份清单 |
| Virtualized Select | ✅ `virtual-select` | 是 | `content-visibility: auto` 让视口外的行不参与布局——这就是虚拟化的原生等价物 |
| Slider | ✅ `slider` | 是 | |
| Switch | ✅ `switch` | 是 | 真的 checkbox + `:checked` |
| Time Picker | ✅ `time-picker` | 是 | |
| Time Select | ✅ `time-select` | 是 | |
| Transfer | ✅ `transfer` | 是 | |
| TreeSelect | ✅ `tree-select` | 是 | |
| Upload | ✅ `upload` | 是 | |

## Data 数据展示组件(23)

| Element Plus | 本仓库 | 可无 JS 实现 | 备注 |
| --- | --- | --- | --- |
| Avatar | ✅ `avatar` | 是 | |
| Badge | ✅ `badge` | 是 | |
| Calendar | ✅ `calendar` | 是 | 一天都不可选的日子带 `aria-disabled`,读屏知道它选不了 |
| Card | ✅ `card` | 是 | |
| Carousel | ✅ `carousel` | 是 | 前后按钮是真的链接 |
| Collapse | ✅ `collapse` | 是 | |
| Descriptions | ✅ `descriptions` | 是 | |
| Empty | ✅ `empty` | 是 | |
| Image | ✅ `image` | 是 | |
| Infinite Scroll | ✅ `infinite-scroll` | 是 | 库不加载数据:它给容器、跳过的布局和状态哨兵,取数据是宿主的事 |
| Pagination | ✅ `pagination` | 是 | |
| Progress | ✅ `progress` | 是 | |
| Result | ✅ `result` | 是 | |
| Skeleton | ✅ `skeleton` | 是 | |
| Table | ✅ `table` | 是 | |
| Virtualized Table | ✅ `virtual-table` | 是 | |
| Tag | ✅ `tag` | 是 | |
| Timeline | ✅ `timeline` | 是 | |
| Tour | ✅ `tour` | 是 | |
| Tree | ✅ `tree` | 是 | |
| Virtualized Tree | ✅ `virtual-tree` | 是 | |
| Statistic | ✅ `statistic` | 是 | |
| Segmented | ✅ `segmented` | 是 | |

## Navigation 导航组件(9)

| Element Plus | 本仓库 | 可无 JS 实现 | 备注 |
| --- | --- | --- | --- |
| Affix | ✅ `affix` | 是 | |
| Anchor | ✅ `anchor` | 是 | |
| Backtop | ✅ `backtop` | 是 | |
| Breadcrumb | ✅ `breadcrumb` | 是 | 分隔符是用两条边框画出来的箭头 |
| Dropdown | ✅ `dropdown` | 是 | |
| Menu | ✅ `menu` | 是 | |
| Page Header | ✅ `page-header` | 是 | |
| Steps | ✅ `steps` | 是 | |
| Tabs | ✅ `tabs` | 是 | |

## Feedback 反馈组件(10)

| Element Plus | 本仓库 | 可无 JS 实现 | 备注 |
| --- | --- | --- | --- |
| Alert | ✅ `alert` | 是 | |
| Dialog | ✅ `dialog` | 是 | 真的 `<dialog>`,关闭靠 `form method="dialog"` |
| Drawer | ✅ `drawer` | 是 | |
| Loading | ✅ `loading` | 是 | |
| Message | ✅ `message` | 是 | |
| Message Box | ✅ `message-box` | 是 | 标题 + 正文 + 确认/取消,仍然是真 `<dialog>` |
| Notification | ✅ `notification` | 是 | |
| Popconfirm | ✅ `popconfirm` | 是 | 真 checkbox + `:checked` |
| Popover | ✅ `popover` | 是 | |
| Tooltip | ✅ `tooltip` | 是 | |

## Others 其他组件(2)

| Element Plus | 本仓库 | 可无 JS 实现 | 备注 |
| --- | --- | --- | --- |
| Divider | ✅ `divider` | 是 | |
| Watermark | ✅ `watermark` | 是 | 水印是真正的文字,不是渐变带 |

---

## 口径之外的东西

Element Plus 的总览没有列、但本仓库有的:

| 清单 | 说明 |
| --- | --- |
| `checkbox-group` | 多选框的分组形态。EP 的总览只列 `Checkbox` |
| `radio-group` | 单选框的分组形态。同上 |

## 三个 EP 组件在语义上被改写的地方

「能画出来」和「画成 EP 的样子」不是一回事。这三处是刻意的取舍,清单里也写了:

1. **Config Provider 变成了属性契约。** EP 的那个是 Vue 上下文;CSS 没有上下文。一个 CSS 库假装能提供上下文,比明说做不到更糟。
2. **Message Box 的确认按钮跟着类型走。** EP 里 `type` 只染图标,确认按钮永远是 primary。这里确认按钮取了该状态色。
3. **禁用的写法统一成 `aria-disabled`。** 一个只画了灰、却没告诉读屏的控件,对读屏用户来说不是禁用,是看不清。

## 三类清单,三把尺子

90 份清单不是用一把尺子量的:

| 类 | 数量 | 量它的是 | 表 |
| --- | --- | --- | --- |
| Element Plus 与 Arco 都有对应物 | **66** | 两份对照都过 | 两张表都写 |
| 只有 Element Plus 有对应物 | **13** | Element Plus 自己的元数据:属性、插槽、事件逐条对照 | `schemas/ep-parity.json` |
| 只有 Arco Design 有对应物 | **2** | Arco 自己发布的组件标签 | `schemas/arco-parity.json` |
| **库自有组件**(两边都没有) | **9** | **本库自己的规矩** | `schemas/library-owned.json` |

**库自有组件**是 `banner`、`border`、`chat`、`code`、`color`、`date-strip`、`footer`、`infinite-scroll`、`status-bar` —— Element Plus 与 Arco Design 都没有对应物的那九个。

它们是公开的(宿主可以直接用),但没有别人的 API 表可以拿来量它们,所以量它们的是本库自己的规矩:清单与样式表必须一致、组件层不留颜色/圆角/字号字面量、每个像素都来自主题角色、浏览器量过方向/键盘/无障碍/像素对比度。

**所以「0 差口」说的是有对应物的那 81 份,不是说 90 份都对齐了。** 登记表在 `schemas/library-owned.json`,读出来在 **[`library-owned.md`](./library-owned.md)**;`validate` 守着两头:登记在册的必须两边都没有对应物,两边都没有对应物的必须登记在册 —— 不然一个组件可以从两份对照里悄悄溜走,变成没有任何东西在量的组件。

`um-space` 的 `block` 状态是另一回事:它对着的是 Element Plus 的 `el-space`,多出来的那个状态是本库自己的加法。**加法不是差口** —— 对照问的是「参考库声明的都带了吗」,不是「本库是不是只带这些」。

---

## 没做到的

- **只有模态有遮罩。** 库把浏览器自己的 `::backdrop` 穿上 `bg-scrim` 角色,`showModal()` 打开的对话框和消息框因此会把后面的页面压下去;模态自身的表面则压平成不透明色,所以帘布不会把面板里的字一起拖下去。抽屉、导览、气泡没有可穿的后背 —— 它们不是原生 dialog,而库不自己画遮罩 —— 宿主要帘子得自己放,角色在那儿:`--um-bg-scrim`。
- **滚动条的拇指测不到。** WebKit 的拇指是伪元素,Firefox 的 `scrollbar-width` 没有主题化接口。组件自带尺寸变量,拇指的对比度不在契约里。
- **app 包还在往组件层搬,没搬完。** 48 种块里 27 种画的是组件层的标记(480 个实例),2 种组件层有对应件、19 种组件层没有对应件 —— 那些是应用包自己的东西。搬上去的是容器和行,里面的图、数值、字形仍然是应用包的;还没搬的块还在 `templates/app/app.css` 里,两层在那之前会各自漂移。
