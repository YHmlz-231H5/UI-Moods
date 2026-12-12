# 宿主消费手册

这份手册写给**要把 UI-Moods 用进自己系统的人**。它只回答三件事:怎么装、怎么换肤、
怎么升级。

库本身是什么、它的契约是什么、每一道闸门在量什么,那些写在
[`../README.md`](../README.md) 与 [`../AGENTS.md`](../AGENTS.md) 里。这里不重复。

## 你拿到的是什么

| | |
| --- | --- |
| 组件层 | 90 个组件、220 个公开名,纯 CSS 类,组件本体零 JavaScript |
| 皮肤 | 32 套 mood,每套一份 `themes/<id>.css`,以及一份 `themes/all.css` |
| Vue 层 | 每个组件一个 Vue 3 包装层,`ui-moods/vue` 与 `ui-moods/vue/<id>` 两个入口 |
| 类型 | `types/`,以及 `ui-moods/types` 这个入口 |
| 仪器 | `validate`、对比度、渲染、键盘、可访问性、阅读方向 —— 都在 `tools/` 里 |

库**不发到 npm 公共仓库**。下面是四条已经实测过的安装路径。

### 三类组件,三把尺子

90 个组件不是用一把尺子量的,宿主知道自己拿到的是哪一种:

| 类 | 数量 | 对着谁 |
| --- | --- | --- |
| Element Plus 与 Arco 都有对应物 | 66 | 两边都对照过,属性/插槽/事件逐条对齐 |
| 只有 Element Plus 有对应物 | 13 | 对着 Element Plus 2.14.9 逐条对齐 |
| 只有 Arco Design 有对应物 | 2 | 对着 Arco Design 2.59.0 的组件面 |
| **库自有组件**(两边都没有) | **9** | **没有人可对 —— 量它的是本库自己的规矩** |

**库自有组件**是 `banner`、`border`、`chat`、`code`、`color`、`date-strip`、`footer`、`infinite-scroll`、`status-bar`。它们是**公开的**:宿主可以像用别的组件一样用它们,类名、Vue 包装层、文档页、导出映射一应俱全。

区别只在**对齐这件事上**:别的组件能说「这一条对着 Element Plus 的某个属性」,库自有组件不能说 —— Element Plus 与 Arco Design 都没有对应物。量它们的是本库自己的规矩(清单与样式表一致、不留字面量、每个像素来自主题角色、浏览器量过方向/键盘/无障碍/像素对比度)。

宿主要怎么用:当普通组件用。清单在 [`library-owned.md`](./library-owned.md),每个为什么没有对应物都写了。

## 一、装

### 1. 克隆(推荐的起点)

```bash
git clone <你的 fork 或仓库地址> ui-moods
cd ui-moods
npm install
```

克隆给的是**整个仓库**:32 套 mood 的标本页、14 个应用包参考屏、组件层、站点,
以及所有仪器。`npm install` 之后,`npx ui-moods validate` 就能跑。

宿主要引用的只有组件层那几份文件:`components/um-components.css`、`themes/`、
`vue/`、`types/`。标本页和应用屏是给人和给仪器看的,构建产物不进包。

### 2. 本地路径

```bash
npm install file:../ui-moods
```

这条装的是**链接**,不是拷贝:克隆里改了源码,宿主这边立刻就变。适合开发。

注意 npm 的 `file:` 链接**不会**把克隆的依赖一起装上,所以克隆自己也要先
`npm install` 一次;没装的话,宿主这边 `validate` 会报缺东西。

### 3. git 依赖

```bash
npm install "git+file:///绝对路径/ui-moods"
```

这条是**拷贝**:装出来的是那一刻的源码快照,克隆里的改动不会跟着过来。

拷贝里**没有构建产物**:标本页、应用屏、站点都不在包内 —— 它们是生成物。
但拷贝带着造它们的工具,所以在拷贝里就地生成之后,`npx ui-moods validate`
是 exit 0 的。这一条是实测的,不是推断:本仓库的拷贝建完之后全部闸都过。

### 4. tarball

```bash
cd ui-moods
npm pack                      # → ui-moods-1.1.1.tgz
cd ../你的宿主
npm install ./ui-moods-1.1.1.tgz
```

tarball 里**没有构建产物**:标本页、应用屏、站点都不在包里 —— 它们是生成物,
不是源码。要用站点就 `npx ui-moods build-specimen <id> …`、`npx ui-moods
build-apps --all`、`npx ui-moods build-docs` 自己生成。

`ui-moods` 把 `ajv` 和 `js-yaml` 作为依赖带进宿主,`vue` 是 peer dependency ——
宿主自带 Vue。

### 5. 副本里带着整套仪器

包不只是样式:它带着**库自己的仪器**。宿主在自己项目里就能跑:

```bash
npx ui-moods validate                  # 契约还成立吗
npx ui-moods audit-render contrast     # 浏览器画出来的颜色读得出来吗
```

`audit-render` 量的是**这个库自己的页面**——也就是你装进 `node_modules` 的那一份。
想知道库在**你的**页面里画成什么样,库不替你量宿主的页面:那是你页面的事。

这一条是实测的:装出来的 tarball 副本里跑同一批仪器(十六台探针 + 像素对比度),
**全过**,而且每一台的读数与仓库里**完全一致** —— 宿主拿到的那份 CSS 自己量得干净。

## 二、用

### 纯 HTML

```html
<link rel="stylesheet" href="components/um-components.css">
<link rel="stylesheet" href="themes/glass.css">
```

用 `um-` 开头的类:

```html
<button class="um-button um-button--primary">保存</button>
<span class="um-badge um-badge--soft-success">已同步</span>
```

### Vue

```js
import { UMButton } from "ui-moods/vue/button";
import { useTheme } from "ui-moods/vue";
```

包装层是薄的一层:它把清单里的 prop 变成真 prop,类还是样式表里那些类。

### 一条重要的边界

**组件层只碰自己的类。** 库里没有一条规则指向宿主的元素或宿主的类 —— 这一点
有仪器量着:`node tools/audit-render.mjs host` 拿一张**别人家的页面**,加载和不加载
这个库各画一遍,逐个盒子比。宿主自己的布局不会被库的样式挪动。

但反过来:**宿主自己的类如果去读库里的变量,那是宿主的选择。** 例如
`.host-bar { color: var(--um-text-primary) }` —— 库不会碰它,宿主换了皮肤,它跟着
变,这是宿主要的效果。

### 该用哪一层:mood 层还是组件层

库里有两套变量,读错会得到不同的答案:

| | 组件层 `--um-*` | mood 层 `--mood-*` |
| --- | --- | --- |
| 谁定义 | `tokens/roles.json` 契约(102 个角色) | 这套 mood 自己的 `tokens.json` |
| 用来做什么 | 画组件 | 描述这套 mood 本身 |
| 谁该读 | **宿主和 agent 画界面时** | 想知道「这套 mood 长什么样」时 |

一条经验:**要画,就画组件层的。** 组件层的角色是**派生**出来的 —— `text-secondary`
是从 `colors.muted` 推到刚好 4.5:1 得到的,`color-primary-text` 是把强调色推到
在页面/浮层/容器上都读得清得到的。直接用 mood 层的原始色,拿到的是「好看」的
颜色,不是「能读」的颜色。仓库里 brutal 的黄色强调色就是这个例子:当填充很好看,
当文字在白底上只有 1.32:1。

mood 层给的是**事实**:这套 mood 的底色是什么、强调色是什么、圆角多大、字体是谁。
要用它去画界面,就用组件层;要把它交给 agent 当风格说明,就用 mood 层。

### 字体与多语言

库自带字体,禁用 CDN:`fonts/fonts.css` 里是 26 个字族的 **latin 子集**,在
`fonts/fonts.css` 之前不要忘记链接它 —— specimen、app 包、文档站都链了。

**CJK 字形刻意留给系统栈。** 自托管的是 latin 子集;中文、日文走系统字体。
这是有意的取舍:把中日韩子集也带上是另一个数量级的体积(Noto Sans JP 的完整
npm 包是 80 MB,而这里每个字族的 latin 子集只有几十 KB)。要一套连中文一起自托管
的皮肤,得单独决定这件事 —— 别以为 `sakura` 声明了 Noto Sans JP 就等于它的中文
也变了。

## 三、换肤

### 1. 一套皮肤(静态)

链接一份主题文件,完事。页面从头到尾是那套 mood。

### 2. 运行时切换

```html
<link rel="stylesheet" href="components/um-components.css">
<link rel="stylesheet" href="themes/all.css">
<script src="themes/switcher.js"></script>
```

```js
UMTheme.set("night");     // 切到夜里的那套
UMTheme.cycle();          // 换下一套
UMTheme.get();            // 现在是哪一套
```

`themes/all.css` 把 32 套都装进**一份**文件,所以切换**不产生网络请求**。
每套 mood 各自占一个作用域,选择器比 `:root` 恰好高一级,所以页面里同时在着的
几套 mood 不会互相打架。

选择会被记住(在 `localStorage` 里),也会被别的标签页的切换带着走,每次切换
都会播报一句给读屏。URL 里写了 mood 的话,以 URL 为准。

### 3. 一个区域一套皮肤

```html
<section data-um-theme="ios">
  <button class="um-button">这一块是 ios 的</button>
</section>
```

区域里的组件跟着区域的 mood 走,区域外面跟着文档的 mood 走 —— 两者互不干扰。
这件事有仪器量:`audit-render host` 会在 8 套文档 mood 下逐个测这块区域有没有
跟着动。

## 四、升级

### 换版本就是换一条安装路径里的那一条

```bash
# 把 1.1.1 换成你要装的那个版本号
npm install ./ui-moods-1.1.1.tgz          # tarball
npm install "git+file:///路径/ui-moods"    # git 依赖(重新解析)
```

克隆的话是 `git pull`,然后重新 `npm install` 与 `npm run build:package`。

### 升级完,先跑这三样

```bash
npx ui-moods validate          # 契约还成立吗
node tools/audit-render.mjs    # 渲染出来的东西还读得出来吗
node tools/audit-render.mjs rtl   # 从右往左读的时候,边还跟着走吗
```

第一样是库的,后两样是你的页面 —— 在你自己的页面里跑最实在。

### 什么不会悄悄变

组件层的类名和语义版本:一个类的名字改了就是破坏性变更,会换大版本。颜色、
圆角、字号一律走 `tokens/roles.json` 派生的 `--um-*` 变量,所以换 mood 换的是
**值**,不是**类**。

但有一条要说清楚:**这个库还没发过 npm 公共包,版本号是 `1.1.1`,标签也是自己
打的。** 在第一条公开的稳定版之前,把仓库的 `main` 当成"当前那一份"来用,比把
某个版本号当成承诺更稳妥。

## 五、体积

| 装进宿主的东西 | 大小 |
| --- | --- |
| `css/all.css`(整个组件层) | 531 KB,gzip 后 100 KB |
| `css/base.css` + 一份 `css/<组件>.css` | 只装你用到的那几个 |
| `themes/all.css`(32 套全带上) | 124 KB,gzip 后 20 KB |
| `themes/<id>.css`(只要一套) | 4 KB 量级 |

不想整个装进来就按组件链接:`css/base.css` 加你用到的几份 `css/<id>.css`。
`node tools/check-package.mjs` 保证这份拆分和整份是同一张样式表切出来的,
两者不会各自漂移。

## 六、还会遇到的问题

- **`validate` 在装出来的副本里报缺标本页、应用屏和站点。** 那是生成物,不在包里。
  副本带着工具,在副本里就地生成(`npx ui-moods build-specimen <id> …`、
  `npx ui-moods build-apps --all`、`npx ui-moods build-docs`)之后,`validate`
  就是 exit 0。或者在宿主里直接引 `components/um-components.css` 和 `themes/`,
  那两个是源码,一直在包里。
- **宿主用自己的类名写了颜色。** 库不会改它,但换皮肤时它会跟着变 —— 想让它
  不变,就别读 `--um-*`。
- **组件在页面里被别的规则盖住了。** 库不写裸元素选择器,所以是你的规则赢;
  想让库赢,给宿主的选择器降低权重。
- **想知道某个类长什么样。** `npx ui-moods build-docs` 生成站点,
  `site/component/<id>.html` 是一页一页的活例子。

## 七、去哪儿问

- 组件清单和它们的类:`docs/component-parity.md`
- **库自有组件**(Element Plus 与 Arco 都没有对应物的那几个):`docs/library-owned.md`
- 与 Element Plus 的逐条 API 对照:`docs/ep-api-parity.md`
- 与 Arco Design 的组件面对照:`docs/arco-coverage.md`
- 主题变量怎么派生的:`docs/css-var-mapping.md`
- 已知并且写下来的缺口:`docs/known-gaps.md`
- 应用包迁移到组件层的对照:`docs/app-migration.md`
- 想给这个库加东西:`docs/contribution-guide.md`
