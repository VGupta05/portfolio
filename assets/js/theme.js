// Light / dark toggle. The inline script in <head> applies a stored choice before paint.
(function () {
  var root = document.documentElement;
  var btn = document.querySelector(".theme-toggle");
  if (!btn) return;
  var media = window.matchMedia("(prefers-color-scheme: dark)");
  var NS = "http://www.w3.org/2000/svg";
  var SUN = [["circle", { cx: 12, cy: 12, r: 4.2 }],
    ["path", { d: "M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" }]];
  var MOON = [["path", { d: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" }]];

  function el(name, attrs) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  function icon(shapes) {
    var svg = el("svg", { viewBox: "0 0 24 24", width: 18, height: 18, fill: "none", stroke: "currentColor",
      "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false" });
    shapes.forEach(function (s) { svg.appendChild(el(s[0], s[1])); });
    return svg;
  }

  function current() {
    var set = root.getAttribute("data-theme");
    if (set === "light" || set === "dark") return set;
    return media.matches ? "dark" : "light";
  }
  function label() {
    var next = current() === "dark" ? "light" : "dark";
    // Moon on a light page (click for dark), sun on a dark page (click for light).
    btn.replaceChildren(icon(next === "dark" ? MOON : SUN));
    btn.setAttribute("aria-label", "Switch to " + next + " mode");
  }

  btn.hidden = false;
  label();
  function apply(next) {
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) { /* storage blocked */ }
    label();
    try { if (typeof window.track === "function") window.track("theme_toggle", { theme: next }); } catch (e) { /* never break the page */ }
  }
  var washing = false;
  btn.addEventListener("click", function () {
    var next = current() === "dark" ? "light" : "dark";
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || calm || washing) { apply(next); return; }
    // The new theme washes out from the button with a soft, wet edge.
    var r = btn.getBoundingClientRect();
    root.style.setProperty("--tx", (r.left + r.width / 2) + "px");
    root.style.setProperty("--ty", (r.top + r.height / 2) + "px");
    root.classList.add("theme-wash");
    washing = true;
    var t = document.startViewTransition(function () { apply(next); });
    t.finished.finally(function () {
      root.classList.remove("theme-wash");
      root.style.removeProperty("--tx");
      root.style.removeProperty("--ty");
      washing = false;
    });
  });
  if (media.addEventListener) media.addEventListener("change", label);
})();
