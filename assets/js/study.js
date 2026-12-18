// Renders a case-study page from case-studies/<slug>/study.json.
// The stub page sets data-slug on #study. All text goes in with textContent.
(function () {
  var root = document.getElementById("study");
  if (!root) return;
  var slug = root.getAttribute("data-slug");
  var base = "/case-studies/" + slug + "/";
  var repo = "https://github.com/VGupta05/portfolio/blob/main/case-studies/" + slug + "/";
  var wide = window.matchMedia("(min-width: 768px)");

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "class") n.className = attrs[k]; else n.setAttribute(k, attrs[k]);
    }
    if (text != null) n.textContent = text;
    return n;
  }
  function link(href, text, external) {
    var a = el("a", { href: href }, text);
    if (external) a.rel = "noopener";
    return a;
  }
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function section(title, id) {
    var s = el("section", { "aria-labelledby": id });
    s.appendChild(el("h2", { id: id }, title));
    root.appendChild(s);
    return s;
  }
  function list(items, cls) {
    var ul = el("ul", cls ? { "class": cls } : null);
    items.forEach(function (t) { ul.appendChild(el("li", null, t)); });
    return ul;
  }

  function header(d) {
    var s = el("section", { "aria-labelledby": "study-title" });
    s.appendChild(el("p", { "class": "study-meta" }, "Case study " + pad(d.number) + " · " + d.role));
    s.appendChild(el("h1", { id: "study-title" }, d.title));
    s.appendChild(el("p", { "class": "question" }, d.question));
    if (d.headline) s.appendChild(el("p", { "class": "headline" }, d.headline));
    root.appendChild(s);
  }

  function tableau(s, t) {
    var desktop = el("div", { "class": "dashboard-desktop" });
    var frame = el("div", { "class": "frame" });
    desktop.appendChild(frame);
    function embed() {
      if (!wide.matches || frame.firstChild) return;
      var src = t.url + (t.url.indexOf("?") < 0 ? "?" : "&") + ":embed=y&:showVizHome=no";
      frame.appendChild(el("iframe", { src: src, title: t.alt, loading: "lazy" }));
    }
    embed();
    if (wide.addEventListener) wide.addEventListener("change", embed);
    s.appendChild(desktop);

    var mobile = el("div", { "class": "dashboard-mobile" });
    var mframe = el("div", { "class": "frame" });
    mframe.appendChild(el("img", { src: base + t.mobileImage, alt: t.alt, loading: "lazy" }));
    mobile.appendChild(mframe);
    s.appendChild(mobile);

    var p = el("p", { "class": "dashboard-link" });
    p.appendChild(link(t.url, "Open the full dashboard on Tableau Public", true));
    s.appendChild(p);
  }

  function powerbi(s, p) {
    var h = el("h3", null, "Power BI");
    s.appendChild(h);
    var shots = el("div", { "class": "shots" });
    p.screenshots.forEach(function (src, i) {
      var f = el("div", { "class": "frame" });
      f.appendChild(el("img", { src: base + src, alt: p.alt + (p.screenshots.length > 1 ? " (" + (i + 1) + " of " + p.screenshots.length + ")" : ""), loading: "lazy" }));
      shots.appendChild(f);
    });
    s.appendChild(shots);
    var para = el("p", { "class": "dashboard-link" });
    para.appendChild(link(repo + p.file, "Download the .pbix file on GitHub", true));
    s.appendChild(para);
  }

  function codeBlock(parent, item) {
    var d = el("details", { "class": "code" });
    var sum = el("summary", null, item.title + " ");
    sum.appendChild(el("span", { "class": "summary-note" }, item.file));
    d.appendChild(sum);
    if (item.summary) d.appendChild(el("p", { "class": "code-link" }, item.summary));
    var pre = el("pre");
    var code = el("code", null, "Loading…");
    pre.appendChild(code);
    d.appendChild(pre);
    var gl = el("p", { "class": "code-link" });
    gl.appendChild(link(repo + item.file, "View " + item.file + " on GitHub", true));
    if (item.notebook) {
      gl.appendChild(document.createTextNode(" · "));
      gl.appendChild(link(repo + item.notebook, "Notebook", true));
    }
    d.appendChild(gl);
    parent.appendChild(d);

    var loaded = false;
    d.addEventListener("toggle", function () {
      if (!d.open || loaded) return;
      loaded = true;
      fetch(base + item.file)
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (txt) { code.textContent = txt; })
        .catch(function () { code.textContent = "Could not load the file. Use the GitHub link below."; });
    });
  }

  function render(d) {
    root.textContent = "";
    header(d);

    var dash = d.dashboards || {};
    if (dash.tableau || dash.powerbi) {
      var s = section("Dashboard", "dashboard");
      if (dash.tableau) tableau(s, dash.tableau);
      if (dash.powerbi) powerbi(s, dash.powerbi);
    }

    if (d.findings.length) {
      var f = section("Findings", "findings");
      var ol = el("ol", { "class": "findings" });
      d.findings.forEach(function (x) {
        var li = el("li", null, x.text);
        var ev = el("span", { "class": "evidence" }, "Evidence: ");
        ev.appendChild(link(repo + x.evidence, x.evidence, true));
        li.appendChild(ev);
        ol.appendChild(li);
      });
      f.appendChild(ol);
    }

    if (d.sql.length || d.python.length) {
      var m = section("Method", "method");
      if (d.sql.length) {
        m.appendChild(el("h3", null, "SQL"));
        d.sql.forEach(function (x) { codeBlock(m, x); });
      }
      if (d.python.length) {
        m.appendChild(el("h3", null, "Python"));
        d.python.forEach(function (x) { codeBlock(m, x); });
      }
    }

    var ds = section("Data", "data");
    var dl = el("dl", { "class": "data-source" });
    function row(k, v) { dl.appendChild(el("dt", null, k)); var dd = el("dd"); if (typeof v === "string") dd.textContent = v; else dd.appendChild(v); dl.appendChild(dd); }
    row("Source", link(d.data.url, d.data.name, true));
    row("Licence", d.data.license);
    row("Credit", d.data.credit);
    ds.appendChild(dl);
    if (d.data.notes.length) ds.appendChild(list(d.data.notes));

    if (d.nextSteps.length) section("Next steps", "next").appendChild(list(d.nextSteps));
    if (d.caveats.length) section("Caveats", "caveats").appendChild(list(d.caveats));

    var src = el("p", { "class": "small muted" });
    src.appendChild(document.createTextNode("All code and aggregated data for this study are "));
    src.appendChild(link("https://github.com/VGupta05/portfolio/tree/main/case-studies/" + slug, "on GitHub", true));
    src.appendChild(document.createTextNode("."));
    section("Source code", "source").appendChild(src);
  }

  fetch(base + "study.json")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(render)
    .catch(function () {
      root.textContent = "";
      root.appendChild(el("p", { "class": "status" }, "This case study could not be loaded."));
    });
})();
