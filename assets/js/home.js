// Draws the case-study shelf tags on Home from data/studies.json.
(function () {
  var list = document.getElementById("tags");
  if (!list) return;
  var NS = "http://www.w3.org/2000/svg";
  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function barcode(seed) {
    var svg = document.createElementNS(NS, "svg"), x = 0, s = 0;
    svg.setAttribute("class", "bar-code"); svg.setAttribute("viewBox", "0 0 96 30"); svg.setAttribute("aria-hidden", "true");
    for (var i = 0; i < seed.length; i++) s = (s * 31 + seed.charCodeAt(i)) >>> 0;
    while (x < 92) {
      s = (s * 1103515245 + 12345) >>> 0;
      var w = 1 + (s >>> 28) % 3, r = document.createElementNS(NS, "rect");
      r.setAttribute("x", x); r.setAttribute("width", w); r.setAttribute("height", 30); r.setAttribute("fill", "currentColor");
      svg.appendChild(r);
      x += w + 1 + ((s >>> 24) % 3);
    }
    return svg;
  }
  var tilt = ["-1.2deg", "1deg", "-.8deg", ".9deg"];

  fetch("/data/studies.json").then(function (r) { return r.json(); }).then(function (all) {
    var shown = all.filter(function (s) { return s.status !== "sample" || local; });
    shown.forEach(function (s, i) {
      var soon = s.status === "coming-soon", sample = s.status === "sample";
      var li = document.createElement("li");
      if (soon) li.className = "soon";
      var a = el("a", "tag");
      a.href = "/case-studies/" + s.slug + "/";
      a.style.setProperty("--r", tilt[i % tilt.length]);
      a.setAttribute("data-cursor", soon ? "Peek" : "Read");
      var sku = el("div", "sku");
      sku.appendChild(el("span", null, sample ? "SAMPLE" : "CS-" + (s.number < 10 ? "0" : "") + s.number));
      sku.appendChild(el("span", null, s.role.toUpperCase()));
      a.appendChild(sku);
      a.appendChild(el("h3", null, s.title));
      if (!soon && s.take) a.appendChild(el("p", "take", s.take));
      if (!soon && s.tag) {
        var p = el("div", "price");
        p.appendChild(el("b", null, s.tag.value));
        p.appendChild(el("span", null, s.tag.caption));
        a.appendChild(p);
      }
      var foot = el("div", "foot");
      foot.appendChild(barcode(s.slug));
      foot.appendChild(el("span", null, soon ? "" : "Read the study →"));
      a.appendChild(foot);
      if (soon) a.appendChild(el("span", "sticker", "Coming soon"));
      li.appendChild(a);
      list.appendChild(li);
    });
  }).catch(function () {
    list.appendChild(el("li", null, "The case studies could not be loaded. They are listed on GitHub."));
  });
})();
