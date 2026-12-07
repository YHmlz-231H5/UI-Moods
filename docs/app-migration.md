# 应用包 → 组件层 · 迁移对照

应用包是**参考库**:真实的产品屏,用数据描述、按某个 mood 渲染出来。组件层是这个仓库希望它们**长成**的样子 —— 和那 32 套 mood 是同一个标准。

表在 `schemas/app-migration.json`,仪器在 `tools/app-migration.mjs`。两边对着代码互相校验:标成 `migrated` 的块必须真的画出那个组件的类,标成别的的块必须一个 `um-` 类都不画;点名的组件必须是存在的清单。

## 总数

| | 数量 |
| --- | --- |
| 屏 | 60 |
| 块类型 | 47 |
| 屏里的块实例 | 596 |
| chrome 的块实例 | 180 |
| 块实例(全部) | 776 |
| **已是组件层的块类型** | **47** |
| 待迁移(组件层有对应件) | 0 |
| 应用包自己的块类型 | 0 |
| **已迁移的块实例** | **776 / 776** |
| 待迁移的块实例 | 0 |
| 应用包自己画的类 | 85 |
| 组件层的类(应用包已经用上的) | 207 |

## 已迁移

- `sectionHead` → `page-header`(120 次)—— the row, the title and the place the trailing word stands are the library's page header at its small size. The title is a real heading at the level the page asks for — the pack's was a span, so the document had no outline at all — and the trailing word is a real link, so a reader can reach it with the keyboard
- `card` → `card` + `badge` + `image`(73 次)—— the frame, the picture at the top of it, the title and the line under it, and the row of actions at the end. The chip on it is the library's badge and the picture at the top is the library's image. The price and the tag over the picture stay the pack's own — the library ships no numbers — and the buttons are the library's now: they were spans that only looked like buttons
- `list` → `list` + `badge` + `image`(67 次)—— the frame, the row and the three parts of a row. The picture that leads a row is the library's image, and the chip at the end of a row is the library's badge. What is inside the parts stays the app's: the glyph, the value and its tone
- `navbar` → `button`(60 次)—— the two controls in it are the library's buttons: the mark in front is a real button in its circle run, and the action at the end is the library's primary button — the filled one the pack drew by hand. The bar across the top and the title in it are the pack's own: a bar at the top of a screen is the phone's furniture, and the library's page header is a page's heading
- `statusbar` → `status-bar` + `icon`(60 次)—— the band at the top of a phone's screen, the two places the words go and the frames the device's marks stand in are the library's status bar. The time and the marks are the pack's own, because the library ships no clock and no marks
- `tabbar` → `menu` + `badge`(60 次)—— the entries are the library's menu: links, the way a navigation bar is, stacked so the glyph stands above the word, with the current page the library's active entry. The count that stands on a glyph is the library's badge in its small run. The strip pinned to the bottom of the phone's frame is the pack's own — the frame's
- `notice` → `alert`(51 次)—— the panel, the state chip in front of it and the message behind it. The chip is the alert's mark and the message is its body — the pack's tone names went with the rules that read them, and the alert's variants say the same four things under other names
- `mediaGrid` → `card` + `image`(30 次)—— the cell is the library's card — the picture at the top of it, the caption and the line under it, the same three parts a card on a page is made of. The picture is the library's image. The grid that holds the cells is the pack's own: two columns across, or three, is a layout. The mark that stands on the picture is the pack's own too, because the library ships no glyph
- `statGrid` → `statistic`(18 次)—— the name of the figure and the figure itself are the library's statistic, at its small size. The tile around it is the app's own — a card that fits three across a phone is not the library's card — and so is the delta under it, because it is a figure with a tone
- `formGroup` → `field`(17 次)—— each row is the library's field laid out inline, and the control at the end of the row is the library's own — a switch, a radio, a checkbox, a number field, each of them a real control the reader can press instead of a span that only looked like one. The group around the rows, the mark in front of a row and the value at the end of a row are the pack's own
- `kv` → `descriptions`(14 次)—— the label and the value are the library's description list, in its rows form: the label names the row, the value states it and stands at the end of the row, and a rule runs between two rows
- `banner` → `banner` + `image`(13 次)—— the band, the words on it and the frame the picture stands in are the library's banner, and the picture inside that frame is the library's image with the pack's own drawing in it. The picture stands beside the words rather than under them, because a decoration painted over a fill changes that fill: the words used to be drawn on the picture, where they read at 2.73:1 against a fill whose own contract promised 7:1. The call to action is the library's too, and it is a real button now — it was a span that only looked like one
- `chips` → `tag`(13 次)—— the chip is the library's tag in its checkable form: a real label with a real checkbox inside it, so the keyboard reaches it and the browser keeps the state. The row that holds them is the pack's own — a strip that scrolls sideways is a layout, and the library's group is a form field with a panel and a legend
- `search` → `input`(13 次)—— the bar is the library's input field: the box, the control inside it and the mark in front of it. The pack's was a row of words that only looked like a field, so the reader could not type into it at all
- `carousel` → `card` + `image`(11 次)—— the slides are the library's cards and the picture on a slide is the library's image; the frame that holds them and moves them along is still the pack's own — it is a scroll strip, and the library's carousel moves its slides by anchor 还差 `carousel`。
- `bars` → `card` + `typography`(10 次)—— the panel the chart stands in is the library's card and the title and the line under it are the library's typography, so a chart panel and a plain card are the same panel. The chart itself is the pack's own: the library ships no charts, because a chart is data and drawing it is the host's
- `header` → `page-header` + `badge`(10 次)—— the title, the line under it and the place the chips stand are the library's page header at its large size. The chips are the library's badge — the filled chip that carries a state — and the row they stand in is the pack's own, because the library's actions area stands beside the title and these belong under it
- `promo` → `alert`(10 次)—— the panel, the disc in front of it and the two lines of text are the library's alert. The disc is the alert's glyph slot and the mark inside it is the app's own, because the library ships no glyph
- `filterbar` → `button`(9 次)—— the row is the library's button: the frame, the height and the row that stands in it, and the button is a real one the keyboard reaches. The mark in front of the row and the value at the end of it are the app's own, because the library ships no glyph and no values
- `timeline` → `timeline`(9 次)—— the node, the rail under it and the column the text stands in are the library's timeline; a thing that has not happened yet is the hollow run, the ring rather than the dot. The text beside it is the pack's own — the library ships no words
- `prices` → `card` + `descriptions`(8 次)—— the frame is the library's card and the rows inside it are the library's description list in its rows form. The tone of a row — the muted lines and the line that carries the total — is the pack's own, because which row matters is the host's decision
- `calendar` → `date-strip`(7 次)—— the week of days is the library's date strip: a group of radios, so the browser keeps exactly one of them picked and the arrow keys move the selection along the row — the pack's was a row of spans that only looked like one and could not be picked at all. The weekday names, the dates and the mark under them are the pack's own, because the library ships no words and no numbers
- `map` → `image` + `avatar` + `typography`(7 次)—— the map is the library's image: the frame the picture stands in, the shape and the rule around it, and the fill under it. The pin on it is the library's avatar in its brand fill, with the pack's own glyph in the icon slot, and the words on the map are the library's typography in its extra run — they stand where the pack puts them, the way a price stands over a card's picture. What is left to the pack is the height the map stands at, the mark that says what the picture is, and where the pin and the words stand
- `progress` → `progress`(7 次)—— the bar is the library's progress and the frame around it is the library's card; the label and the value over it are the pack's figure
- `sheet` → `drawer` + `list`(7 次)—— the panel is the library's drawer in its sheet form: it measures itself instead of taking a size it was told, it is framed and rounded on every side, and it carries the grip at the top. The rows are the library's list in its inset form — set in from the edges of the sheet, with the rule between two of them running the whole width of it. The mark in front of a row and the tone one row carries are the pack's own, because the library ships no glyphs
- `avatars` → `avatar`(6 次)—— each face is the library's avatar, in the brand fill and in the grouped form that tells a row from a crowd. The row they stand in is the app's own
- `donut` → `card` + `typography`(6 次)—— the panel the ring stands in is the library's card and the title and the line under it are the library's typography. The ring itself is the pack's own: the library ships no charts, because a chart is data and drawing it is the host's
- `field` → `field`(6 次)—— the label, the control and the line of help text are the library's field, and the control inside it is the library's own input, textarea or select — a real element the reader can type into. The pack's state classes went with the rules that read them: the library's field says the same two things under other names
- `tabs` → `tabs`(6 次)—— the strip is the library's tabs: the header is a group of radios and the indicator under the picked tab is drawn by the stylesheet. The pack's was a row of spans that only looked like one
- `profile` → `avatar` + `badge`(5 次)—— the face is the library's avatar and the badges under the name are the library's badge; the name and the line under it are the app's own
- `rating` → `rate`(5 次)—— the score is the library's rate in its read-only form: the stars are the library's own drawn shapes, and the group is a figure the reader reads rather than a control they work, so it leaves the tab order and keeps its colour. The words beside the stars are the app's own
- `scoreRing` → `progress`(5 次)—— the ring is the library's progress in its circle form: the library draws the band and the sweep of the tone across it, and the band is cut out with a mask rather than painted over with the page's colour. The number beside it and the word under it are the pack's own, because the library ships no numbers
- `segmented` → `segmented`(5 次)—— the row is the library's segmented: a group of radios, so the browser keeps exactly one of them picked and the arrow keys move the selection along the row. The pack's was a row of spans that only looked like one
- `steps` → `steps`(4 次)—— the run is the library's steps: a number in a round slot above its title, centred — the run Element Plus calls align-center. The pack's drew the same picture by hand, and the line between two steps is left out, because the pack's had none
- `artwork` → `image`(3 次)—— the picture is the library's image: the frame that holds it, the shape and the rule around it, and the fill under it. What is left to the pack is the height it stands at, and the drawing itself — the library ships no images, so every picture is drawn from the mood's own tokens by the pack's own generator
- `chat` → `chat`(3 次)—— the column of messages, the bubble each one stands in, the words in it and the time under them are the library's chat. The message of the reader's own says so on itself — the library cannot tell whose message a bubble is, so the side is the host's decision — and the sides are written logically, so a conversation read the other way round is the same markup with the two sides swapped
- `fab` → `button`(3 次)—— the floating button is the library's: a real button the reader can press, in the library's disc, the library's brand fill and the library's elevation. The place it stands in and the mark inside it are the app's own
- `form` → `space`(3 次)—— the column of fields is the library's space: a run of things with the same space between them, standing down rather than across, and taking the width of its parent. The fields inside it are the library's own fields. The form element itself is still the pack's — a stylesheet cannot make one
- `order` → `card` + `descriptions` + `badge`(3 次)—— the frame is the library's card, the status chip in the head is the library's badge, and the rows inside it are the library's description list in its rows form. The head's own text and the foot are the pack's own
- `code` → `code`(2 次)—— the frame, the type and the colour of each kind of word in it are the library's code block: a keyword takes the brand colour in the role that reads as a word, a string takes the success colour in the same role, and a comment is muted. The lines of the program are the pack's own, because the library ships no program
- `slider` → `slider`(2 次)—— the track is the library's slider: a real range input the reader can drag. The two figures at its ends are the pack's own — the library ships no numbers
- `toast` → `message`(2 次)—— the bar, the mark in front of it and the shadow under it are the library's message. The mark is the message's own — drawn in CSS, one for each kind of message — and the words are the app's
- `empty` → `empty`(1 次)—— the frame, the mark and the title are the library's empty state; the glyph inside the mark is the pack's own, because the library ships no glyphs
- `kanban` → `card`(1 次)—— every card on the board is the library's card — the frame, the title and the line under it, the same three parts a card on a page is made of, so a card in a column reads the same way as a card anywhere else. The board itself is the pack's own: a row of columns that scrolls sideways is a layout, and the library has no board
- `tree` → `list`(1 次)—— a list of files is not a tree. The library's tree is a disclosure — a branch that opens and closes, and the browser keeps its state — and this is a flat list of files with a mark and a note beside each, so it is the library's list: the row, the leading part the mark stands in, the body the name stands in, the trailing part the note stands in, and the rule between two rows. What is left to the pack is the glyph and the size it is drawn at, because the library ships no glyph
- `footer` → `footer`(0 次)—— the panel, the rule above it and the three places the words go are the library's footer. The brand, the links and the small print are the pack's own, because the library ships no words — and the links are real links now, where the pack's were spans that only looked like one
- `skeleton` → `skeleton`(0 次)—— the bars are the library's skeleton; how wide each line is, is the pack's own — it is the shape of the content that is still on its way

## 待迁移

组件层里已经有对应件、但块还没搬过去的。每一行写着还差什么。

| 块 | 次数 | 对应组件 | 还差什么 |
| --- | --- | --- | --- |

## 应用包自己的

组件层里没有对应件的,每一条都写着为什么。

| 块 | 次数 | 理由 |
| --- | --- | --- |

