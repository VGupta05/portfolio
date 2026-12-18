// Renders a case-study page from case-studies/<slug>/study.json.
// The stub page sets data-slug on #study. All text goes in with textContent.
(function () {
  var root = document.getElementById("study");
  if (!root) return;
  var slug = root.getAttribute("data-slug");
  var base = "/case-studies/" + slug + "/";
  var repo = "https://github.com/VGupta05/portfolio/blob/main/case-studies/" + slug + "/";
  var NS = "http://www.w3.org/2000/svg";
  var wide = window.matchMedia("(min-width: 768px)");

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { if (k === "class") n.className = attrs[k]; else n.setAttribute(k, attrs[k]); }
    if (text != null) n.textContent = text;
    return n;
  }
  function link(href, text, external) {
    var a = el("a", { href: href }, text);
    if (external) { a.target = "_blank"; a.rel = "noopener"; }
    return a;
  }
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function evLink(path) { var s = el("span", { "class": "ev" }, "Evidence: "); s.appendChild(link(repo + path, path, true)); return s; }

  var chapters = [];
  // Names sent with the section_view analytics event
  var SECTION = { q: "question", clean: "cleaning", dash: "dashboard", soon: "status" };
  function chapter(id, label, cls) {
    var s = el("section", { "class": "ch" + (cls ? " " + cls : ""), id: id, "aria-labelledby": id + "-h", "data-section": SECTION[id] || id });
    var wrap = el("div", { "class": "wrap" });
    s.appendChild(wrap);
    root.appendChild(s);
    chapters.push([id, label]);
    return { sec: s, wrap: wrap };
  }
  function heading(parent, label, text, id) {
    parent.appendChild(el("p", { "class": "label" }, label));
    parent.appendChild(el("h2", { "class": "big", id: id + "-h" }, text));
  }
  function list(items, cls) {
    var ul = el("ul", cls ? { "class": cls } : null);
    items.forEach(function (t) { ul.appendChild(el("li", null, t)); });
    return ul;
  }

  function head(d) {
    var c = chapter("q", "The question");
    c.sec.removeAttribute("aria-labelledby");
    var w = c.wrap; w.className = "wrap study-head";
    var lead = d.status === "coming-soon" ? " · In progress" : "";
    w.appendChild(el("p", { "class": "mono" }, (d.status === "sample" ? "SAMPLE" : "CS-" + pad(d.number)) + " · " + d.role + lead));
    w.appendChild(el("h1", { id: "study-title" }, d.title));
    w.appendChild(el("p", { "class": "q" }, d.question));
    if (d.status === "sample") w.appendChild(el("p", { "class": "sample" }, "Sample data. Every number on this page is a placeholder, and this page is not listed on the live site."));
    if (d.figures && d.figures.length && d.status !== "coming-soon") {
      var f = el("div", { "class": "figs" });
      d.figures.forEach(function (x, i) {
        var div = el("div");
        div.appendChild(el("b", i === 0 ? { "class": "hi" } : null, x.value));
        div.appendChild(el("span", null, x.label));
        div.appendChild(el("a", { href: repo + x.evidence, target: "_blank", rel: "noopener" }, x.evidence));
        f.appendChild(div);
      });
      w.appendChild(f);
    }
  }

  function dataChapter(d) {
    var c = chapter("data", "The data");
    heading(c.wrap, "The data", d.data.name, "data");
    var src = el("div", { "class": "src" });
    (d.data.sources || []).forEach(function (s) {
      var div = el("div");
      div.appendChild(el("p", { "class": "mono" }, s.id));
      var h = el("h3"); h.appendChild(link(s.url, s.name, true)); div.appendChild(h);
      div.appendChild(el("p", null, s.description));
      src.appendChild(div);
    });
    if (!(d.data.sources || []).length) {
      var one = el("div"); var h1 = el("h3"); h1.appendChild(link(d.data.url, d.data.name, true));
      one.appendChild(h1); src.appendChild(one);
    }
    c.wrap.appendChild(src);
    c.wrap.appendChild(el("p", { "class": "fine" }, "Licence: " + d.data.license.replace(/\.$/, "") + ". " + d.data.credit));
    if (d.data.notes.length) c.wrap.appendChild(list(d.data.notes, "list"));
  }

  function cleanChapter(d) {
    if (!d.cleaning || !d.cleaning.length) return;
    var c = chapter("clean", "Cleaning");
    c.wrap.className = "wrap two";
    var left = el("div"); heading(left, "Cleaning", "Getting the data ready to compare", "clean");
    c.wrap.appendChild(left);
    c.wrap.appendChild(list(d.cleaning, "list"));
  }

  // ----- chart story -----
  function parseCsv(txt) {
    var lines = txt.trim().split(/\r?\n/), cols = lines.shift().split(",");
    return { cols: cols, rows: lines.map(function (l) { return l.split(","); }) };
  }
  function svgEl(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }
  function storyChapter(d) {
    if (!d.chart || !d.story || !d.story.length) return;
    var sec = el("section", { "class": "wrap scrolly", id: "story", "aria-label": "What the data shows", "data-section": "story" });
    var box = el("div", { "class": "chartbox" });
    box.appendChild(el("p", { "class": "mono" }, d.chart.caption));
    var svg = svgEl("svg", { role: "img", "aria-label": d.chart.alt });
    box.appendChild(svg);
    var steps = el("div", { "class": "steps" });
    d.story.forEach(function (s, i) {
      var st = el("div", { "class": "step", "data-i": i });
      st.appendChild(el("p", { "class": "ask" }, s.ask));
      st.appendChild(el("p", null, s.answer));
      st.appendChild(evLink(s.evidence));
      steps.appendChild(st);
    });
    sec.appendChild(box); sec.appendChild(steps);
    root.appendChild(sec);
    chapters.push(["story", "What the data shows"]);

    fetch(base + d.chart.file).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (txt) {
      var csv = parseCsv(txt), xs = csv.rows.map(function (r) { return r[0]; });
      var data = {}; d.chart.series.forEach(function (s) {
        var ix = csv.cols.indexOf(s.key);
        data[s.key] = csv.rows.map(function (r) { return parseFloat(r[ix]); });
      });
      var all = []; for (var k in data) all = all.concat(data[k]);
      var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), step = 0, N = xs.length;
      lo = Math.floor(lo / 10) * 10; hi = Math.ceil(hi / 10) * 10;
      function draw() {
        var W = svg.clientWidth || 600, H = svg.clientHeight || 300, p = { l: 40, r: 12, t: 12, b: 26 };
        var X = function (i) { return p.l + (W - p.l - p.r) * i / (N - 1); };
        var Y = function (v) { return p.t + (H - p.t - p.b) * (hi - v) / (hi - lo); };
        svg.textContent = "";
        var t, i;
        for (i = 0; i <= 4; i++) {
          var v = lo + (hi - lo) * i / 4;
          svg.appendChild(svgEl("line", { x1: p.l, x2: W - p.r, y1: Y(v), y2: Y(v), stroke: "var(--rule)" }));
          t = svgEl("text", { x: p.l - 8, y: Y(v) + 4, "text-anchor": "end", "font-size": 11, "font-family": "JetBrains Mono, monospace", fill: "var(--muted)" }, String(Math.round(v)));
          svg.appendChild(t);
        }
        for (i = 0; i < N; i += Math.max(1, Math.round(N / 5))) {
          svg.appendChild(svgEl("text", { x: X(i), y: H - 6, "font-size": 11, "font-family": "JetBrains Mono, monospace", fill: "var(--muted)" }, xs[i]));
        }
        var cur = d.story[step];
        if (cur.shade) svg.appendChild(svgEl("rect", { x: X(cur.shade.from), y: p.t, width: X(cur.shade.to) - X(cur.shade.from), height: H - p.t - p.b, fill: "var(--sale)", opacity: .3 }));
        d.chart.series.forEach(function (s) {
          if ((cur.show || []).indexOf(s.key) < 0) return;
          var pts = data[s.key].map(function (v, j) { return (j ? "L" : "M") + X(j).toFixed(1) + "," + Y(v).toFixed(1); }).join("");
          svg.appendChild(svgEl("path", { d: pts, fill: "none", stroke: "var(--" + s.color + ")", "stroke-width": 2.2, opacity: cur.focus && cur.focus !== s.key ? .3 : 1 }));
          svg.appendChild(svgEl("text", { x: X(N - 1) - 4, y: Y(data[s.key][N - 1]) - 8, "text-anchor": "end", "font-size": 12, "font-family": "Inter, sans-serif", fill: "var(--" + s.color + ")" }, s.label));
        });
      }
      function set(i) {
        step = i;
        steps.querySelectorAll(".step").forEach(function (e, j) { e.classList.toggle("on", j === i); });
        draw();
      }
      set(0);
      if ("ResizeObserver" in window) new ResizeObserver(draw).observe(svg);
      if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) set(+e.target.getAttribute("data-i")); }); }, { rootMargin: "-45% 0px -45% 0px" });
        steps.querySelectorAll(".step").forEach(function (e) { io.observe(e); });
      }
    }).catch(function () { svg.parentNode.appendChild(el("p", { "class": "status" }, "The chart data could not be loaded.")); });
  }

  // ----- dashboards -----
  function tableau(s, t) {
    var desktop = el("div", { "class": "dashboard-desktop" }), frame = el("div", { "class": "frame" });
    desktop.appendChild(frame);
    function embed() {
      if (!wide.matches || frame.firstChild) return;
      frame.appendChild(el("iframe", { src: t.url + (t.url.indexOf("?") < 0 ? "?" : "&") + ":embed=y&:showVizHome=no", title: t.alt, loading: "lazy" }));
    }
    embed();
    if (wide.addEventListener) wide.addEventListener("change", embed);
    s.appendChild(desktop);
    var mobile = el("div", { "class": "dashboard-mobile" }), mf = el("div", { "class": "frame" });
    mf.appendChild(el("img", { src: base + t.mobileImage, alt: t.alt, loading: "lazy" }));
    mobile.appendChild(mf); s.appendChild(mobile);
    var p = el("p", { "class": "fine" }); p.appendChild(link(t.url, "Open the full dashboard on Tableau Public", true)); s.appendChild(p);
  }
  function powerbi(s, pb) {
    s.appendChild(el("h3", null, "Power BI"));
    var shots = el("div", { "class": "shots" });
    pb.screenshots.forEach(function (src, i) {
      var f = el("div", { "class": "frame" });
      f.appendChild(el("img", { src: base + src, alt: pb.alt + (pb.screenshots.length > 1 ? " (" + (i + 1) + " of " + pb.screenshots.length + ")" : ""), loading: "lazy" }));
      shots.appendChild(f);
    });
    s.appendChild(shots);
    var para = el("p", { "class": "fine" }); para.appendChild(link(repo + pb.file, "Download the .pbix file on GitHub", true)); s.appendChild(para);
  }
  function dashChapter(d) {
    var dash = d.dashboards || {};
    if (!dash.tableau && !dash.powerbi) return;
    var c = chapter("dash", "Dashboard");
    heading(c.wrap, "Dashboard", "Explore it yourself", "dash");
    if (dash.tableau) tableau(c.wrap, dash.tableau);
    if (dash.powerbi) powerbi(c.wrap, dash.powerbi);
  }

  function foundChapter(d) {
    if (!d.findings.length) return;
    var c = chapter("found", "What I found");
    heading(c.wrap, "What I found", d.findingsTitle || "The findings", "found");
    var ol = el("ol", { "class": "find" });
    d.findings.forEach(function (x) {
      var li = el("li", x.figure ? null : { "class": "nofig" });
      if (x.figure) li.appendChild(el("b", null, x.figure));
      var span = el("span", null, x.text);
      span.appendChild(evLink(x.evidence));
      li.appendChild(span); ol.appendChild(li);
    });
    c.wrap.appendChild(ol);
  }

  function codeBlock(parent, item) {
    var det = el("details"), sum = el("summary", null, item.title + " ");
    sum.appendChild(el("span", null, item.file));
    det.appendChild(sum);
    if (item.summary) det.appendChild(el("p", null, item.summary));
    var pre = el("pre"), code = el("code", null, "Loading…");
    pre.appendChild(code); det.appendChild(pre);
    var gl = el("p"); gl.appendChild(link(repo + item.file, "View " + item.file + " on GitHub", true));
    if (item.notebook) { gl.appendChild(document.createTextNode(" · ")); gl.appendChild(link(repo + item.notebook, "Notebook", true)); }
    det.appendChild(gl); parent.appendChild(det);
    var loaded = false;
    det.addEventListener("toggle", function () {
      if (!det.open || loaded) return;
      loaded = true;
      fetch(base + item.file).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (t) { code.textContent = t; })
        .catch(function () { code.textContent = "Could not load the file. Use the GitHub link below."; });
    });
  }
  function limitsChapter(d) {
    var c = chapter("limits", "Limits and code");
    c.wrap.className = "wrap two";
    var left = el("div"); heading(left, "Limits and code", "What this data can't tell you", "limits");
    if (d.caveats.length) left.appendChild(list(d.caveats, "list"));
    if (d.nextSteps.length) { left.appendChild(el("h3", { style: "margin-top:28px" }, "Next")); left.appendChild(list(d.nextSteps, "list")); }
    c.wrap.appendChild(left);
    var right = el("div");
    d.sql.forEach(function (x) { codeBlock(right, x); });
    d.python.forEach(function (x) { codeBlock(right, x); });
    var src = el("p", { "class": "fine" });
    src.appendChild(document.createTextNode("All code and aggregated data for this study are "));
    src.appendChild(link("https://github.com/VGupta05/portfolio/tree/main/case-studies/" + slug, "on GitHub", true));
    src.appendChild(document.createTextNode("."));
    right.appendChild(src);
    c.wrap.appendChild(right);
  }

  function soonChapter(d) {
    var c = chapter("soon", "Status", "short");
    c.wrap.appendChild(el("p", { "class": "label" }, "Status"));
    c.wrap.appendChild(el("p", { "class": "lede" }, "Still being built. The queries are not finished, so this page shows no results yet. It fills in when they are."));
  }

  function railNav() {
    if (chapters.length < 3) return;
    var ol = el("ol", { "class": "rail-nav", "aria-label": "Chapters" });
    chapters.forEach(function (c) {
      var li = el("li"), a = el("a", { href: "#" + c[0], "data-ch": c[0] }, c[1]);
      li.appendChild(a); ol.appendChild(li);
    });
    document.body.appendChild(ol);
    if ("IntersectionObserver" in window) {
      var links = ol.querySelectorAll("a");
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-ch") === e.target.id); }); });
      }, { rootMargin: "-45% 0px -50% 0px" });
      chapters.forEach(function (c) { var t = document.getElementById(c[0]); if (t) io.observe(t); });
    }
  }

  function pager() {
    fetch("/data/studies.json").then(function (r) { return r.json(); }).then(function (all) {
      var real = all.filter(function (s) { return s.status !== "sample"; });
      var i = real.map(function (s) { return s.slug; }).indexOf(slug);
      var w = el("div", { "class": "wrap pager" });
      if (i > 0) w.appendChild(link("/case-studies/" + real[i - 1].slug + "/", "← " + real[i - 1].title));
      else w.appendChild(link("/#work", "← All case studies"));
      if (i >= 0 && i < real.length - 1) w.appendChild(link("/case-studies/" + real[i + 1].slug + "/", "Next: " + real[i + 1].title + " →"));
      else w.appendChild(link("/#work", "All case studies →"));
      var band = el("section", { "class": "band" }); band.appendChild(w); root.appendChild(band);
    }).catch(function () {});
  }

  function render(d) {
    root.textContent = "";
    if (d.status !== "coming-soon") document.documentElement.classList.add("study");
    head(d);
    dataChapter(d);
    if (d.status === "coming-soon") soonChapter(d);
    else { cleanChapter(d); storyChapter(d); dashChapter(d); foundChapter(d); limitsChapter(d); }
    railNav(); pager();
    if (typeof window.watchSections === "function") window.watchSections(root);
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }

  fetch(base + "study.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(render)
    .catch(function () { root.textContent = ""; root.appendChild(el("p", { "class": "status" }, "This case study could not be loaded.")); });
})();
