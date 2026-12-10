/* The preview shell's own behaviour, shared by the two pages that make up
   the shell: the registry home (tools/index.html) and the mood gallery
   (tools/gallery.html).

   Both pages are chrome around the library, and they do the same handful of
   things in the same handful of ways: they draw a card, they copy a mood's
   tokens, they let the reader filter, they let the reader get back to the
   top. Those live here so the two pages cannot drift apart — the shell is
   one design system, and this is the half of it that runs.

   Like the stylesheet, this file names its own things and reads nothing
   from the component layer: a host that installs the library never loads
   this file, and if it did, it would still find no --um-* in it. */

const REDUCED_MOTION =
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A node, the short way. */
export function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Copying needs two doors. The async clipboard is the good one, but it only
 * exists in a secure context — and the preview is often opened over plain
 * http on a host that is not localhost, where the property is simply
 * absent. So there is a second door: a hidden field and the old copy
 * command.
 */
export async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the second door */
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.top = "-1000px";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  field.remove();
  return copied;
}

/**
 * The button that puts one mood's tokens on the clipboard.
 *
 * It sits on the card's picture, outside the card's link: a control inside
 * a link is a control the keyboard cannot reach without leaving the link.
 * The label is a live region, so a screen reader is told what happened —
 * a label that quietly changes is a change nobody hears.
 */
export function copyTokensButton(moodId, tokensFor) {
  const btn = el("button", "card__copy");
  btn.type = "button";
  btn.setAttribute("aria-label", `复制 ${moodId} 的 tokens.json`);
  const label = el("span", "card__copy__label", "复制 tokens");
  label.setAttribute("aria-live", "polite");
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("fill", "none");
  icon.setAttribute("stroke", "currentColor");
  icon.setAttribute("stroke-width", "2");
  icon.setAttribute("stroke-linecap", "round");
  icon.setAttribute("stroke-linejoin", "round");
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = `<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>`;
  btn.append(icon, label);

  btn.addEventListener("click", async () => {
    label.textContent = "复制中…";
    try {
      const tokens = await tokensFor(moodId);
      const ok = await copyText(JSON.stringify(tokens, null, 2));
      if (!ok) {
        label.textContent = "复制失败";
        return;
      }
      label.textContent = "已复制";
      btn.classList.add("is-done");
    } catch {
      label.textContent = "复制失败";
    }
    setTimeout(() => {
      label.textContent = "复制 tokens";
      btn.classList.remove("is-done");
    }, 2000);
  });
  return btn;
}

/**
 * The way out of a filtered page: a button that puts everything back.
 *
 * A page that says "没有匹配的风格" and stops there has told the reader
 * what happened and left them to guess how to undo it.
 */
export function setupClear({ slot, isFiltered, onClear }) {
  if (!slot) return;
  const btn = el("button", "chip chip--clear");
  btn.type = "button";
  btn.textContent = "清除筛选";
  btn.hidden = true;
  btn.addEventListener("click", () => onClear());
  slot.appendChild(btn);

  const sync = () => {
    btn.hidden = !isFiltered();
  };
  sync();
  return { sync, button: btn };
}

/**
 * The way back to the top of a long page.
 *
 * The registry home is three thousand pixels tall; asking a reader to
 * scroll all the way back up with the wheel is not a way back, it is a
 * chore.
 */
export function setupToTop(button) {
  if (!button) return;
  const sync = () => {
    button.hidden = window.scrollY < 600;
  };
  window.addEventListener("scroll", sync, { passive: true });
  button.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: REDUCED_MOTION ? "auto" : "smooth" });
    // Send the reader back to the top of the page, not just the top of the
    // pixels: the skip link's target is the content, and the top bar is
    // where the reading starts.
    const top = document.querySelector(".topbar a, .wordmark");
    if (top) top.focus({ preventScroll: true });
  });
  sync();
}
