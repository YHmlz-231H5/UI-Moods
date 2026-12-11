// ui-moods · documentation site
//
// The site's own chrome, and nothing else. The components on the page come
// from the library; the theme comes from the theme sheet; this file only
// draws the picker and keeps it in step with the mood in force.
//
// The switching itself lives in `themes/switcher.js`, which is the same file
// a consumer of the library would use. The site uses the library the way the
// documentation says to.

(function () {
  "use strict";

  var themes = window.UM_THEMES || { light: [], dark: [] };
  var allThemes = window.UM_ALL_THEMES || [];
  var list = themes.light.concat(themes.dark);
  var root = document.documentElement;
  var picker = document.querySelector(".switcher__select");

  function isKnown(id) {
    return !!id && list.indexOf(id) !== -1;
  }

  /**
   * Put a mood in force.
   *
   * The shared switcher owns the attribute and the memory; this function
   * only keeps the picker in step with it. When the switcher is not on the
   * page — a host that rolled its own — the attribute is still set, because
   * the attribute is the whole mechanism.
   */
  function apply(id) {
    if (!isKnown(id)) return;
    if (window.UMTheme && window.UMTheme.set) {
      window.UMTheme.set(id);
    } else {
      root.setAttribute("data-um-theme", id);
      try {
        localStorage.setItem("um-theme", id);
      } catch (e) {
        /* private mode: the mood simply does not persist */
      }
    }
    if (picker) picker.value = id;
  }

  function build() {
    if (!picker) return;
    picker.innerHTML = "";
    var groups = [
      { id: "light", label: "Light · 浅色" },
      { id: "dark", label: "Dark · 深色" },
    ];
    for (var g = 0; g < groups.length; g++) {
      var ids = themes[groups[g].id] || [];
      if (!ids.length) continue;
      var group = document.createElement("optgroup");
      group.label = groups[g].label;
      for (var i = 0; i < ids.length; i++) {
        var option = document.createElement("option");
        option.value = ids[i];
        option.textContent = ids[i];
        group.appendChild(option);
      }
      picker.appendChild(group);
    }
    picker.addEventListener("change", function () {
      apply(picker.value);
    });
  }

  build();

  // The document is the source of truth, so the picker follows it. Anything
  // that changes the mood — this file, the shared switcher, another tab —
  // announces itself with the same event, and the picker catches up.
  root.addEventListener("um-theme-change", function (e) {
    var id = e.detail && e.detail.theme;
    if (picker && isKnown(id)) {
      picker.value = id;
    }
    markSkin(id);
  });

  // The shared switcher may already have named a mood — from `?theme=` or
  // from the last visit. Keep it when it names one that exists; otherwise
  // fall back to the default the theme sheet itself carries.
  var named = root.getAttribute("data-um-theme");
  apply(isKnown(named) ? named : window.UM_DEFAULT_THEME || list[0]);

  /* --- the skin rail -------------------------------------------------------
     The thirty-two skins as a quick switch: a chip per skin, the chip
     painted in that skin's own brand colour. Clicking one changes the
     attribute and the page is in the new skin before the next frame — no
     request, no reload. */

  var skinChips = Array.prototype.slice.call(document.querySelectorAll(".skin__chip"));

  function markSkin(id) {
    for (var i = 0; i < skinChips.length; i++) {
      var on = skinChips[i].getAttribute("data-theme") === id;
      skinChips[i].setAttribute("aria-current", on ? "true" : "false");
    }
  }

  for (var s = 0; s < skinChips.length; s++) {
    (function (chip) {
      chip.addEventListener("click", function () {
        apply(chip.getAttribute("data-theme"));
      });
    })(skinChips[s]);
  }
  markSkin(root.getAttribute("data-um-theme"));

  /* --- the keyboard ---------------------------------------------------------
     Two keys, and they are the two a reader's hands already know: the square
     brackets sit next to each other, and stepping through a list is what
     they are for. The keys only work when the reader is not typing — a
     bracket in a search box belongs to the search box. */
  function isTyping(el) {
    if (!el) return false;
    var tag = el.tagName;
    return (
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      el.isContentEditable === true
    );
  }

  function step(delta) {
    if (!list.length) return;
    var current = root.getAttribute("data-um-theme");
    var at = list.indexOf(current);
    if (at === -1) at = 0;
    var next = (at + delta + list.length) % list.length;
    apply(list[next]);
  }

  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (isTyping(e.target)) return;
    if (e.key === "[") {
      step(-1);
    } else if (e.key === "]") {
      step(1);
    } else {
      return;
    }
    e.preventDefault();
  });

  /* --- the sidebar search --------------------------------------------------
     The list of ninety components is longer than any reader wants to scroll,
     so the reader is given a way to cut it down. The filter hides the links
     that do not match and leaves the rest alone — it never reorders them,
     because a list that reorders itself is a list the reader cannot learn. */
  var search = document.querySelector(".site-search__input");
  var sidebarLinks = Array.prototype.slice.call(document.querySelectorAll(".site-sidebar__list a"));
  var sidebarGroups = Array.prototype.slice.call(document.querySelectorAll(".site-sidebar__group"));

  function filterSidebar(needle) {
    var q = needle.trim().toLowerCase();
    var shown = 0;
    for (var i = 0; i < sidebarLinks.length; i++) {
      var label = sidebarLinks[i].getAttribute("data-name") || sidebarLinks[i].textContent || "";
      var hit = !q || label.toLowerCase().indexOf(q) !== -1;
      sidebarLinks[i].parentNode.hidden = !hit;
      if (hit) shown++;
    }
    for (var g = 0; g < sidebarGroups.length; g++) {
      var any = sidebarGroups[g].querySelector(".site-sidebar__list a:not([hidden])");
      sidebarGroups[g].hidden = !any;
    }
    var empty = document.querySelector(".site-sidebar__empty");
    if (empty) empty.hidden = shown !== 0;
  }

  if (search && sidebarLinks.length) {
    search.addEventListener("input", function () {
      filterSidebar(search.value);
    });
  }

  /* --- the table of contents ------------------------------------------------
     The links are in the page already; this only says which one is the
     section the reader is looking at. The heading that is nearest above the
     top of the viewport is the one being read. */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll(".rail__link"));
  var tocTargets = tocLinks
    .map(function (link) {
      var id = (link.getAttribute("href") || "").replace(/^#/, "");
      var el = id ? document.getElementById(id) : null;
      return el ? { link: link, el: el } : null;
    })
    .filter(Boolean);

  function markCurrentSection() {
    if (!tocTargets.length) return;
    var line = 120;
    var current = tocTargets[0];
    for (var i = 0; i < tocTargets.length; i++) {
      if (tocTargets[i].el.getBoundingClientRect().top <= line) {
        current = tocTargets[i];
      } else {
        break;
      }
    }
    for (var j = 0; j < tocTargets.length; j++) {
      tocTargets[j].link.classList.toggle("is-current", tocTargets[j] === current);
    }
  }

  if (tocTargets.length) {
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        markCurrentSection();
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    markCurrentSection();
  }

  /* --- the source code of an example ---------------------------------------
     Every example can show its own markup, and copy it to the clipboard.
     Copying needs two doors: the async clipboard only exists in a secure
     context, and the documentation site is often opened over plain http on a
     host that is not localhost. So there is a second door — a hidden field
     and the old copy command. */
  function copyTextLegacy(text) {
    var field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "-1000px";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    var copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (e) {
      copied = false;
    }
    field.remove();
    return copied;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return copyTextLegacy(text);
        },
      );
    }
    return Promise.resolve(copyTextLegacy(text));
  }

  var toggles = Array.prototype.slice.call(document.querySelectorAll(".example__toggle"));

  for (var t = 0; t < toggles.length; t++) {
    (function (button) {
      button.addEventListener("click", function () {
        var panel = document.getElementById(button.getAttribute("aria-controls"));
        if (!panel) return;
        var open = button.getAttribute("aria-expanded") === "true";
        button.setAttribute("aria-expanded", open ? "false" : "true");
        panel.hidden = open;
        button.textContent = open ? "源码" : "收起";
      });
    })(toggles[t]);
  }

  var copyButtons = Array.prototype.slice.call(document.querySelectorAll(".example__copy"));

  for (var c = 0; c < copyButtons.length; c++) {
    (function (button) {
      button.addEventListener("click", function () {
        var panel = document.getElementById(button.getAttribute("data-copy"));
        if (!panel) return;
        var label = button.querySelector(".example__copy-label") || button;
        var was = label.textContent;
        copyText(panel.textContent).then(function (ok) {
          label.textContent = ok ? "已复制" : "复制失败";
          window.setTimeout(function () {
            label.textContent = was;
          }, 1600);
        });
      });
    })(copyButtons[c]);
  }

  /* --- the same component in all thirty-two skins ---------------------------
     A copy of the markup is put in each cell, and every copy is given its own
     identity: an id written down twice is a document that lies about where a
     thing is, and a radio group that shares a name with another copy is one
     group, so choosing an option in one cell clears it in the next.

     The copies are made when the cell comes near the reader's eye rather than
     all at once: a page that carries thirty-two copies of a component the
     reader has not reached yet is a page that costs more than it shows. */
  var stripSource = document.querySelector(".skin-strip__source");
  var stripCells = Array.prototype.slice.call(document.querySelectorAll(".skin-strip__cell"));

  function reidentify(root, suffix) {
    var map = Object.create(null);
    var nodes = root.querySelectorAll("[id]");
    var i;
    for (i = 0; i < nodes.length; i++) {
      map[nodes[i].id] = nodes[i].id + "--" + suffix;
    }
    for (i = 0; i < nodes.length; i++) {
      nodes[i].id = map[nodes[i].id] || nodes[i].id;
    }
    var attrs = [
      "for",
      "aria-controls",
      "aria-labelledby",
      "aria-describedby",
      "aria-owns",
      "aria-activedescendant",
      "aria-errormessage",
      "aria-details",
      "aria-flowto",
      "headers",
      "list",
    ];
    var a;
    for (a = 0; a < attrs.length; a++) {
      var holders = root.querySelectorAll("[" + attrs[a] + "]");
      var h;
      for (h = 0; h < holders.length; h++) {
        var value = holders[h].getAttribute(attrs[a]);
        var tokens = value.split(/\s+/).filter(Boolean).map(function (token) {
          return map[token] || token;
        });
        holders[h].setAttribute(attrs[a], tokens.join(" "));
      }
    }
    var named = root.querySelectorAll("[name]");
    for (var n = 0; n < named.length; n++) {
      named[n].setAttribute("name", named[n].getAttribute("name") + "--" + suffix);
    }
  }

  function fillCell(cell, template) {
    if (cell.getAttribute("data-filled") === "true") return;
    cell.setAttribute("data-filled", "true");
    var slot = cell.querySelector(".skin-strip__demo");
    if (!slot) return;
    var copy = template.cloneNode(true);
    reidentify(copy, cell.getAttribute("data-skin") || "skin");
    slot.appendChild(copy);

    // A cell whose component is taller than the cell is a scrollable region,
    // and a scrollable region the keyboard cannot reach is a region the
    // keyboard cannot read. So a cell that actually scrolls is given the
    // keyboard: it becomes focusable and it says what it holds. A cell that
    // does not scroll is left as it is, because a focus stop that goes
    // nowhere is noise.
    var scrolls = slot.scrollHeight > slot.clientHeight + 1 || slot.scrollWidth > slot.clientWidth + 1;
    if (scrolls) {
      slot.setAttribute("tabindex", "0");
      slot.setAttribute("role", "group");
      var name = cell.getAttribute("data-skin-name") || cell.getAttribute("data-skin") || "";
      slot.setAttribute("aria-label", name + " 皮肤下的示例");
    }
  }

  if (stripSource && stripCells.length) {
    var template = stripSource.content ? stripSource.content.cloneNode(true) : null;
    if (template) {
      var source = stripSource.innerHTML || "";
      // A component whose markup is small enough is written out at once; a
      // component whose markup is large is written out as the reader reaches
      // it, so the page does not carry thirty-two copies of a table before
      // the reader has seen one.
      if (source.length < 4000) {
        for (var k = 0; k < stripCells.length; k++) fillCell(stripCells[k], template);
      } else if (typeof IntersectionObserver === "function") {
        var observer = new IntersectionObserver(
          function (entries) {
            for (var e = 0; e < entries.length; e++) {
              if (!entries[e].isIntersecting) continue;
              fillCell(entries[e].target, template);
              observer.unobserve(entries[e].target);
            }
          },
          { rootMargin: "600px 0px" },
        );
        for (var o = 0; o < stripCells.length; o++) observer.observe(stripCells[o]);
      } else {
        for (var f = 0; f < stripCells.length; f++) fillCell(stripCells[f], template);
      }
    }
  }
})();
