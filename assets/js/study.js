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
    w.appendChild(el("p", { "class": "q" }, (d.status !== "coming-soon" && d.headline) ? d.headline : d.question));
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
    c.wrap.appendChild(el("p", { "class": "fine" }, "License: " + d.data.license.replace(/\.$/, "") + ". " + d.data.credit));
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
    // the card that answers the title goes first
    if (d.short) { var stepEl = [].slice.call(steps.children); d.short.order.forEach(function (k) { steps.appendChild(stepEl[k]); }); }
    sec.appendChild(box); sec.appendChild(steps);
    root.appendChild(sec);
    chapters.push(["story", "What the data shows"]);

    fetch(base + d.chart.file).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (txt) {
      var csv = parseCsv(txt), xs = csv.rows.map(function (r) { return r[0]; });
      var data = {}, raw = {};
      d.chart.series.forEach(function (s) {
        var ix = csv.cols.indexOf(s.key);
        data[s.key] = csv.rows.map(function (r) { return parseFloat(r[ix]); });
        if (/_index$/.test(s.key)) {
          var rKey = s.key.replace(/_index$/, "_usd_lb");
          var rix = csv.cols.indexOf(rKey);
          if (rix >= 0) raw[s.key] = csv.rows.map(function (r) { return parseFloat(r[rix]); });
        }
      });
      var hasRaw = d.chart.series.every(function (s) { return !!raw[s.key]; });
      var isIndexed = d.chart.series.every(function (s) { return /_index$/.test(s.key); });
      var isGbp = slug === "online-retail-ii";
      var isPct = slug === "vct-2025" || slug === "owl-2019";
      var isCoffee = slug === "coffee-pass-through";
      var monthNums = isCoffee ? xs.map(function (ym) { var mp = ym.split("-"); return (+mp[0]) * 12 + (+mp[1] - 1); }) : null;
      var minM = monthNums ? monthNums[0] : 0, maxM = monthNums ? monthNums[monthNums.length - 1] : 1;
      var mode = isIndexed ? "index" : "count";
      function fmtGbp(v, isTick) {
        if (Math.abs(v) >= 1e6) return "£" + (v / 1e6).toFixed(isTick ? 1 : 2) + "M";
        if (Math.abs(v) >= 1e3) return "£" + (v / 1e3).toFixed(isTick ? 0 : 1) + "K";
        return "£" + Math.round(v);
      }
      var step = 0, N = xs.length;
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var entered = !("IntersectionObserver" in window);
      var seen = {}, lastW = 0;
      // What is on screen right now, so a new question can move on from it instead of starting over.
      var stepped = false, pieces = {}, draws = {}, shadeNow = null, refNow = null, glideRaf = 0;

      var bar = el("div", {
        style: "display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:2px 0 6px;font:11.5px/1 'JetBrains Mono',monospace;"
      });
      var toggle = el("div", { style: "display:inline-flex;border:1px solid #DCD7CC;border-radius:999px;overflow:hidden;" });
      var btnBase = "border:0;padding:5px 10px;cursor:pointer;font:inherit;transition:background .15s,color .15s;";
      var btnIdx = el("button", { type: "button", style: btnBase }, "vs 1992 (%)");
      var btnUsd = el("button", { type: "button", style: btnBase }, "$ / lb");
      var btnReplay = el("button", {
        type: "button",
        style: "border:1px solid #DCD7CC;background:transparent;color:#5C5A55;border-radius:999px;padding:5px 10px;cursor:pointer;font:inherit;"
      }, "↻ Replay");
      function syncButtons() {
        btnIdx.style.background = mode === "index" ? "#1A1A1A" : "transparent";
        btnIdx.style.color = mode === "index" ? "#FFFFFF" : "#5C5A55";
        btnUsd.style.background = mode === "usd" ? "#1A1A1A" : "transparent";
        btnUsd.style.color = mode === "usd" ? "#FFFFFF" : "#5C5A55";
      }
      if (hasRaw) {
        toggle.appendChild(btnIdx);
        toggle.appendChild(btnUsd);
        bar.appendChild(toggle);
        syncButtons();
        btnIdx.addEventListener("click", function () { if (mode === "index") return; mode = "index"; syncButtons(); seen = {}; draws = {}; draw(); });
        btnUsd.addEventListener("click", function () { if (mode === "usd") return; mode = "usd"; syncButtons(); seen = {}; draws = {}; draw(); });
      } else {
        bar.style.justifyContent = "flex-end";
      }
      bar.appendChild(btnReplay);
      box.insertBefore(bar, svg);
      btnReplay.addEventListener("click", function () { entered = true; seen = {}; draws = {}; draw(); });

      var tip = el("div", {
        style: "position:absolute;pointer-events:none;display:none;background:#FFFFFF;color:#1A1A1A;border:1px solid #DCD7CC;border-radius:6px;padding:8px 10px;font:12px/1.5 'JetBrains Mono',monospace;box-shadow:0 8px 20px -10px rgba(0,0,0,.22);z-index:3;white-space:nowrap;"
      });
      box.style.position = "sticky";
      box.appendChild(tip);

      function fmtMonth(ym) {
        var m = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
        var parts = ym.split("-");
        return parts.length === 2 ? m[+parts[1] - 1] + " " + parts[0] : ym;
      }
      function fmtPct(idxVal) {
        var pct = Math.round(idxVal - 100);
        return (pct >= 0 ? "+" : "") + pct + "% vs '92";
      }
      // keep the caption as tall as its longest version, so the chart doesn't jump between questions
      var capAll = d.short ? (d.short.bars ? d.short.bars.map(function (b) { return b.caption; }) : [d.chart.caption]) : [], capW = 0;
      function holdCaption() {
        var c = box.querySelector(".mono"), was = c.textContent, most = 0;
        if (!capAll.length || c.clientWidth === capW) return;
        capW = c.clientWidth; c.style.minHeight = "";
        capAll.forEach(function (x) { c.textContent = x; most = Math.max(most, c.offsetHeight); });
        c.textContent = was; c.style.minHeight = most + "px";
      }
      function draw() {
        holdCaption();
        if (d.short && d.short.bars) {
          lastW = svg.clientWidth || 600; if (!entered) return;
          bars(svg, d.short.bars[step], box.querySelector(".mono"), reduce || (seen["b" + step] && !stepped), stepped); seen["b" + step] = true; stepped = false; return;
        }
        var seriesData = mode === "usd" ? raw : data;
        var all = []; for (var k in seriesData) all = all.concat(seriesData[k].filter(function (v) { return !isNaN(v); }));
        var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
        var tickStep;
        if (mode === "usd") {
          tickStep = hi - lo > 6 ? 2 : 1;
          lo = 0;
          hi = Math.ceil(hi / tickStep) * tickStep;
        } else if (mode === "count") {
          var span = Math.max(1, hi);
          var mag = Math.pow(10, Math.floor(Math.log10(span)));
          var norm = span / mag;
          tickStep = norm <= 2 ? mag / 2 : (norm <= 5 ? mag : mag * 2);
          lo = 0;
          hi = Math.ceil(hi / tickStep) * tickStep;
        } else {
          tickStep = hi - lo > 300 ? 100 : (hi - lo > 120 ? 50 : 25);
          lo = Math.floor(lo / tickStep) * tickStep;
          hi = Math.ceil(hi / tickStep) * tickStep;
        }
        var W = svg.clientWidth || 600, H = svg.clientHeight || 300;
        var narrow = W < 440;
        var p = {
          l: narrow ? (isGbp ? 48 : (isPct ? 36 : 42)) : (isGbp ? 56 : (mode === "count" ? 50 : 48)),
          r: isGbp ? (narrow ? 110 : 124)
            : (slug === "vct-2025" ? (narrow ? 90 : 114)
            : (slug === "owl-2019" ? (narrow ? 98 : 126)
            : (slug === "game-seasons" ? (narrow ? 96 : 114)
            : (mode === "count" ? 72 : 62)))),
          t: 16, b: 26
        };
        lastW = W;
        var X = function (i) {
          if (isCoffee && monthNums) return p.l + (W - p.l - p.r) * (monthNums[i] - minM) / Math.max(1, maxM - minM);
          return p.l + (W - p.l - p.r) * i / (N - 1);
        };
        var Y = function (v) { return p.t + (H - p.t - p.b) * (hi - v) / (hi - lo); };
        var palette = { accent: "#8B2E2E", ink: "#1A1A1A", muted: "#5C5A55" };
        var moving = stepped && !reduce && !!svg.animate, old = {}, now = {};
        stepped = false;
        Object.keys(pieces).forEach(function (k) { old[k] = { g: pieces[k], o: +getComputedStyle(pieces[k]).opacity }; });
        svg.textContent = "";
        // Only the difference between two questions moves: a line that was already up holds still, a new one draws in.
        if (moving) {
          (d.story[step].show || []).forEach(function (k) { if (!old["line " + k]) { delete seen[k]; delete draws[k]; } });
          if (!old.bands) { delete seen.bands; delete draws.bands; }
        }
        // A part of the chart that can fade: one line, one callout, the gray bands.
        function piece(id, op, fresh) {
          var g = svgEl("g", { opacity: op }), was = old[id] ? old[id].o : 0;
          svg.appendChild(g); now[id] = g;
          if (moving && !fresh && Math.abs(was - op) > .01) g.animate([{ opacity: was }, { opacity: op }], { duration: 480, easing: "ease" });
          return g;
        }
        // How far along a first-time line is. A click partway through speeds it up instead of snapping it to the end.
        function progress(key, dur) {
          var ts = performance.now(), dr = draws[key];
          if (!seen[key]) { seen[key] = true; dr = draws[key] = { e: 0, at: ts, rate: 1, dur: dur }; }
          if (!dr) return null;
          dr.e += (ts - dr.at) * dr.rate; dr.at = ts;
          if (dr.e > dr.dur + 2600) { delete draws[key]; return null; }
          if (moving && dr.e > 0) dr.rate = 3;
          return dr;
        }
        function play(n, frames, opts, dr) { var a = n.animate(frames, opts); a.currentTime = dr.e; a.playbackRate = dr.rate; return a; }
        var t, i;
        for (var v = lo; v <= hi; v += tickStep) {
          var isBase = (mode === "index" || slug === "game-seasons") && v === 100;
          var lineAttrs = { x1: p.l, x2: W - p.r, y1: Y(v), y2: Y(v), stroke: isBase ? "#C9C4B8" : "#E6E2D9" };
          if (isBase) lineAttrs["stroke-dasharray"] = "3 3";
          svg.appendChild(svgEl("line", lineAttrs));
          var lblTxt = mode === "usd" ? "$" + v : (isGbp ? fmtGbp(v, true) : (isPct ? Math.round(v) + "%" : (mode === "count" ? Math.round(v).toLocaleString() : (v === 100 ? "0%" : (v > 100 ? "+" + (v - 100) + "%" : (v - 100) + "%")))));
          t = svgEl("text", { x: p.l - 8, y: Y(v) + 4, "text-anchor": "end", "font-size": 10.5, "font-family": "JetBrains Mono, monospace", fill: "var(--tag-muted)" }, lblTxt);
          svg.appendChild(t);
        }
        if (slug === "game-seasons") {
          var seenYr = { "2017": true };
          for (i = 0; i < N; i++) {
            var yr = xs[i].slice(0, 4);
            if (!seenYr[yr]) {
              seenYr[yr] = true;
              svg.appendChild(svgEl("line", { x1: X(i), x2: X(i), y1: p.t, y2: H - p.b, stroke: "#F0ECE4" }));
              svg.appendChild(svgEl("text", { x: X(i), y: H - 6, "text-anchor": "middle", "font-size": 11, "font-family": "JetBrains Mono, monospace", fill: "var(--tag-muted)" }, yr));
            }
          }
        } else if (slug === "vct-2025") {
          for (i = 0; i < N; i++) {
            svg.appendChild(svgEl("text", { x: X(i), y: H - 6, "text-anchor": "middle", "font-size": narrow ? 9 : 11, "font-family": "JetBrains Mono, monospace", fill: "var(--tag-muted)" }, xs[i]));
          }
        } else if (slug === "owl-2019") {
          var owlShort = { "Stage 1": "S1", "S1 Playoffs": "S1P", "Stage 2": "S2", "S2 Playoffs": "S2P", "Stage 3": "S3", "S3 Playoffs": "S3P", "Stage 4 (2-2-2)": "S4", "Post-Season": "Post" };
          var owlDesk = { "Stage 1": "Stage 1", "S1 Playoffs": "S1 Play", "Stage 2": "Stage 2", "S2 Playoffs": "S2 Play", "Stage 3": "Stage 3", "S3 Playoffs": "S3 Play", "Stage 4 (2-2-2)": "Stage 4", "Post-Season": "Post" };
          for (i = 0; i < N; i++) {
            var olbl = narrow ? (owlShort[xs[i]] || xs[i]) : (owlDesk[xs[i]] || xs[i]);
            svg.appendChild(svgEl("text", { x: X(i), y: H - 6, "text-anchor": "middle", "font-size": narrow ? 9.5 : 10.5, "font-family": "JetBrains Mono, monospace", fill: "var(--tag-muted)" }, olbl));
          }
        } else if (isGbp) {
          var gbpIdx = narrow ? [0, 12, N - 1] : [0, 6, 12, 18, N - 1];
          gbpIdx.forEach(function (idx) {
            if (idx >= N) return;
            var mp = xs[idx].split("-");
            var mShort = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+mp[1] - 1] + " '" + mp[0].slice(2);
            var anc = idx === 0 ? "start" : (idx === N - 1 ? "end" : "middle");
            svg.appendChild(svgEl("text", { x: X(idx), y: H - 6, "text-anchor": anc, "font-size": 10.5, "font-family": "JetBrains Mono, monospace", fill: "var(--tag-muted)" }, mShort));
          });
        } else if (isCoffee && monthNums) {
          (narrow ? [1992, 2004, 2016, 2026] : [1992, 1998, 2004, 2010, 2016, 2022, 2026]).forEach(function (yr) {
            var mVal = yr * 12;
            if (mVal < minM || mVal > maxM) return;
            var tx = p.l + (W - p.l - p.r) * (mVal - minM) / Math.max(1, maxM - minM);
            var anc = yr === 1992 ? "start" : (yr === 2026 ? "end" : "middle");
            svg.appendChild(svgEl("text", { x: tx, y: H - 6, "text-anchor": anc, "font-size": 11, "font-family": "JetBrains Mono, monospace", fill: "var(--tag-muted)" }, String(yr)));
          });
        } else {
          for (i = 0; i < N; i += Math.max(1, Math.round(N / 5))) {
            svg.appendChild(svgEl("text", { x: X(i), y: H - 6, "font-size": 11, "font-family": "JetBrains Mono, monospace", fill: "var(--tag-muted)" }, xs[i].slice(0, 4)));
          }
        }
        var cur = d.story[step];
        if (glideRaf) { cancelAnimationFrame(glideRaf); glideRaf = 0; }
        var lineEnd = 0, light = null; // when the last line finishes drawing, and what to run after the lines are set up
        if (entered) {
          var shadeTo = cur.shade ? { x: X(cur.shade.from), w: Math.max(0, X(cur.shade.to) - X(cur.shade.from)), o: .3 } : null;
          var refTo = cur.ref ? { v: cur.ref, o: 1, tail: narrow ? "" : (cur.refLabel || "") } : null;
          if (shadeNow && shadeNow.o < .01) shadeNow = null;
          if (refNow && refNow.o < .01) refNow = null;
          var sA = shadeNow, rA = refNow;
          var sRect = (sA || shadeTo) && svg.appendChild(svgEl("rect", { y: p.t, height: H - p.t - p.b, fill: "var(--sale)", opacity: 0 }));
          var rLine = (rA || refTo) && svg.appendChild(svgEl("line", { x1: p.l, x2: W - p.r, stroke: "#6B665C", "stroke-width": 1.2, "stroke-dasharray": "5 4", opacity: 0 }));
          var rText = (rA || refTo) && svg.appendChild(svgEl("text", { x: W - p.r - 6, "text-anchor": "end", "font-size": 10.5, "font-family": "JetBrains Mono, monospace", fill: "#6B665C", opacity: 0 }));
          var ease = function (q) { q = Math.max(0, Math.min(1, q)); return q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; };
          // Where a highlight is "ms" after the click. It slides if no line is drawing. If one is, the old
          // highlight fades and the new one waits for the line to finish.
          var at = function (a, b, ms) {
            var key, o = {}, e = ease(ms / 460), same = a && b && Math.abs((a.x || a.v) - (b.x || b.v)) < .5 && Math.abs((a.w || 0) - (b.w || 0)) < .5;
            if (!b) { for (key in a) o[key] = a[key]; o.o = a.o * (1 - e); return o; }
            if (a && (same || !lineEnd)) { for (key in b) o[key] = typeof b[key] === "number" ? a[key] + (b[key] - a[key]) * e : b[key]; return o; }
            var hold = lineEnd ? Math.max(lineEnd, a ? 280 : 0) : 0, src = ms < hold && a ? a : b;
            for (key in src) o[key] = src[key];
            o.o = ms < hold ? (a ? a.o * (1 - Math.min(1, ms / 260)) : 0) : b.o * ease((ms - hold) / 460);
            return o;
          };
          var place = function (ms) {
            if (sRect) { shadeNow = at(sA, shadeTo, ms); sRect.setAttribute("x", shadeNow.x.toFixed(1)); sRect.setAttribute("width", shadeNow.w.toFixed(1)); sRect.setAttribute("opacity", shadeNow.o.toFixed(3)); }
            if (rLine) {
              refNow = at(rA, refTo, ms);
              rLine.setAttribute("y1", Y(refNow.v)); rLine.setAttribute("y2", Y(refNow.v)); rText.setAttribute("y", Y(refNow.v) + 15);
              rText.textContent = "$" + refNow.v.toFixed(2) + refNow.tail; rLine.setAttribute("opacity", refNow.o); rText.setAttribute("opacity", refNow.o);
            }
          };
          if (sRect || rLine) light = function () {
            var last = Math.max(lineEnd, 280) + 460;
            if (reduce || (!moving && !lineEnd && (sA || rA))) return place(last); // a resize or a unit switch lands right away
            place(0); var g0 = 0;
            var glide = function (ts) {
              if (!g0) g0 = ts; place(ts - g0);
              glideRaf = ts - g0 < last ? requestAnimationFrame(glide) : 0;
            };
            glideRaf = requestAnimationFrame(glide);
          };
        }
        if (isCoffee && d.short) box.querySelector(".mono").textContent = (cur.show || []).indexOf("retail_index") >= 0 ? d.chart.caption : d.chart.caption.replace(/ Gray.*$/, "");
        if (entered && isCoffee && d.short && (cur.show || []).indexOf("retail_index") >= 0) {
          var from = -1, bandNo = 0, bandDr = reduce || !svg.animate ? null : progress("bands", moving ? 1200 : 2700), bandG = piece("bands", 1, bandDr && !bandDr.e);
          seriesData.retail_index.forEach(function (val, j) {
            if (isNaN(val)) { if (from < 0) from = j - 1; return; }
            if (from >= 0 && j - from > 8) {
              var band = svgEl("rect", { x: X(from), y: p.t, width: X(j) - X(from), height: H - p.t - p.b, fill: "#E4DFD5", "class": "band" });
              var bandTx = svgEl("text", { x: (X(from) + X(j)) / 2, y: H - p.b - 6, "text-anchor": "middle", "font-size": narrow ? 9.5 : 12, "font-weight": 500, "font-family": "Inter, sans-serif", fill: "#5C5A55", style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:4px;stroke-linejoin:round" }, "no store data");
              bandG.appendChild(band); if (!narrow) bandG.appendChild(bandTx); // two labels do not fit side by side on a phone, and the caption says what gray means
              // once the lines are in: a thin line up and down the middle, then it opens left and right
              if (bandDr) {
                var wait = bandDr.dur + 260 * bandNo++;
                band.style.transformBox = "fill-box"; band.style.transformOrigin = "50% 50%";
                play(band, [{ transform: "scale(.12, 0)", easing: "cubic-bezier(.3,0,.2,1)" }, { transform: "scale(.12, 1)", offset: .42, easing: "cubic-bezier(.3,0,.1,1)" }, { transform: "scale(1, 1)" }], { duration: 950, delay: wait, fill: "backwards" }, bandDr);
                play(bandTx, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: wait + 800, fill: "backwards" }, bandDr);
              }
            }
            from = -1;
          });
        }
        if (entered) {
          d.chart.series.forEach(function (s) {
            if ((cur.show || []).indexOf(s.key) < 0) return;
            var col = palette[s.color] || palette.ink;
            var op = cur.focus && cur.focus !== s.key ? .25 : 1;
            var dr = reduce || !svg.animate ? null : progress(s.key, moving ? 1200 : (d.short ? 2700 : 3200));
            var g = piece("line " + s.key, op, dr && !dr.e);
            var hole = "", seenPt = -1;
            var pts = seriesData[s.key].map(function (val, j) {
              if (isNaN(val)) return "";
              var skipped = seenPt >= 0 && j - seenPt > 1;
              if (skipped) hole += "M" + X(seenPt).toFixed(1) + "," + Y(seriesData[s.key][seenPt]).toFixed(1) + "L" + X(j).toFixed(1) + "," + Y(val).toFixed(1);
              seenPt = j;
              var cmd = j === 0 || skipped || (isCoffee && monthNums && monthNums[j] - monthNums[j - 1] > 1) ? "M" : "L";
              return cmd + X(j).toFixed(1) + "," + Y(val).toFixed(1);
            }).join("");
            var path = svgEl("path", { d: pts, fill: "none", stroke: col, "stroke-width": 2.1 });
            var dot = svgEl("circle", { cx: X(N - 1), cy: Y(seriesData[s.key][N - 1]), r: 3, fill: col });
            var lbl = svgEl("text", { x: X(N - 1) + 8, y: Y(seriesData[s.key][N - 1]) + 4, "text-anchor": "start", "font-size": narrow ? 10 : 12, "font-weight": 500, "font-family": "Inter, sans-serif", fill: col }, s.label);
            g.appendChild(path); g.appendChild(dot); g.appendChild(lbl);

            // Min & max callouts with white halo and collision offsets
            var vals = seriesData[s.key];
            var minI = 0, maxI = 0;
            for (var j = 1; j < vals.length; j++) {
              if (vals[j] < vals[minI]) minI = j;
              if (vals[j] > vals[maxI]) maxI = j;
            }
            var isRetail = s.key === "retail_index";
            var isSecond = s.key !== d.chart.series[0].key;
            var ext = [
              { idx: maxI, above: mode !== "count" || !isSecond, tag: narrow ? "" : " high" },
              { idx: minI, above: isRetail || (mode === "count" && isSecond), tag: narrow ? "" : " low" }
            ];
            var extNodes = [];
            var hp = null;
            if (hole) { hp = svgEl("path", { d: hole, fill: "none", stroke: col, "stroke-width": 2.1, "stroke-dasharray": narrow ? "3 3" : "5 4" }); g.appendChild(hp); }
            if (d.chart.series.length <= 2) ext.forEach(function (e) {
              var ev = vals[e.idx];
              var ex = X(e.idx), ey = Y(ev);
              var anchor = e.idx < N * 0.14 ? "start" : (e.idx > N * 0.86 ? "end" : "middle");
              var tx = anchor === "start" ? ex + (isRetail && !e.above ? 8 : 4) : (anchor === "end" ? ex - 6 : ex);
              var ty;
              if (isRetail && e.above) {
                // Keep Retail high clearly below/beside its dot away from Arabica spike
                ty = Math.min(H - p.b - 6, ey + 19);
                anchor = "end";
                tx = ex - 6;
              } else if (isRetail && e.idx === minI) {
                // Place Retail low cleanly above the baseline so it never overlaps Arabica low
                ty = Math.max(p.t + 12, ey - 12);
                anchor = "start";
                tx = ex + 6;
              } else {
                ty = e.above ? Math.max(p.t + 10, ey - 10) : Math.min(H - p.b - 4, ey + 16);
              }
              if (slug === "owl-2019" && ey < p.t + 12) { anchor = "start"; tx = ex + 9; ty = ey + 2; } // no room above a 100% dot, so sit beside it
              if (anchor === "start") tx = Math.max(p.l + 2, tx);
              if (anchor === "end") tx = Math.min(W - p.r - 2, tx);
              var txt = mode === "usd"
                ? "$" + ev.toFixed(2) + e.tag
                : (isGbp
                  ? fmtGbp(ev, false) + e.tag
                  : (isPct
                    ? ev.toFixed(1).replace(/\.0$/, "") + "%" + e.tag
                    : (mode === "count"
                      ? Math.round(ev).toLocaleString() + e.tag
                      : ((Math.round(ev - 100) >= 0 ? "+" : "") + Math.round(ev - 100) + "%" + e.tag))));
              var ed = svgEl("circle", { cx: ex, cy: ey, r: 2.8, fill: "#FFFFFF", stroke: col, "stroke-width": 1.6 });
              var elbl = svgEl("text", {
                x: tx, y: ty, "text-anchor": anchor, "font-size": narrow ? 9.5 : 10.5, "font-weight": 500,
                "font-family": "JetBrains Mono, monospace", fill: col,
                style: "paint-order:stroke;stroke:#FFFFFF;stroke-width:4.5px;stroke-linejoin:round;"
              }, txt);
              var eg = piece("callout " + s.key + e.idx, op, dr && !dr.e);
              eg.appendChild(ed); eg.appendChild(elbl);
              extNodes.push(ed, elbl);
            });

            if (dr) {
              var len = path.getTotalLength(), late = d.short ? dr.dur - 60 : dr.dur * .875;
              lineEnd = Math.max(lineEnd, (dr.dur - dr.e) / dr.rate);
              if (d.short) wipe(g, [path, hp], s.key, p.l - 4, W - p.r + 4, H, dr);
              else if (dr.e < dr.dur) {
                path.style.strokeDasharray = len;
                play(path, [{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: dr.dur, easing: "cubic-bezier(.25, .1, .25, 1)", fill: "backwards" }, dr).onfinish = function () { path.style.strokeDasharray = ""; };
              }
              [dot, lbl].concat(extNodes).forEach(function (n) { play(n, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: late, fill: "backwards" }, dr); });
            }
          });
        }
        // whatever this question doesn't use fades out on top, then goes away
        if (moving) Object.keys(old).forEach(function (id) {
          if (now[id] || old[id].o < .01) return;
          var g = old[id].g, gone = / old$/.test(id), name = gone ? id : id + " old";
          var done = function () { if (pieces[name] === g) { g.remove(); delete pieces[name]; } };
          svg.appendChild(g); now[name] = g;
          // a line that was fully drawn pulls back out the way it came in; everything else fades
          if (d.short && !gone && id.indexOf("line ") === 0 && !g.querySelector("clipPath")) { wipe(g, [g], "out", p.l - 4, W, H, { e: 0, rate: 1, dur: 560 }, done); return; }
          g.setAttribute("opacity", 0); g.getAnimations().forEach(function (a) { a.cancel(); });
          g.animate([{ opacity: old[id].o }, { opacity: 0 }], { duration: 260, easing: "ease" }).onfinish = done;
        });
        pieces = now;
        if (light) light();
        var guide = svgEl("line", { x1: 0, x2: 0, y1: p.t, y2: H - p.b, stroke: "#8C8982", "stroke-dasharray": "3 3", visibility: "hidden" });
        svg.appendChild(guide);
        var hDots = {};
        d.chart.series.forEach(function (s) {
          var col = palette[s.color] || palette.ink;
          var hd = svgEl("circle", { r: 4, fill: col, stroke: "#FFFFFF", "stroke-width": 1.5, visibility: "hidden" });
          hDots[s.key] = hd;
          svg.appendChild(hd);
        });
        var hit = svgEl("rect", { x: p.l, y: p.t, width: Math.max(0, W - p.l - p.r), height: H - p.t - p.b, fill: "transparent", style: "cursor:crosshair" });
        function hideTip() {
          guide.setAttribute("visibility", "hidden");
          Object.keys(hDots).forEach(function (k) { hDots[k].setAttribute("visibility", "hidden"); });
          tip.style.display = "none";
        }
        function moveTip(ev) {
          if (!entered) return;
          var rect = svg.getBoundingClientRect();
          var cx = (ev.touches ? ev.touches[0].clientX : ev.clientX) - rect.left;
          var idx;
          if (isCoffee && monthNums) {
            var bestD = Infinity; idx = 0;
            for (var ci = 0; ci < N; ci++) {
              var dist = Math.abs(X(ci) - cx);
              if (dist < bestD) { bestD = dist; idx = ci; }
            }
          } else {
            idx = Math.round((cx - p.l) / (W - p.l - p.r) * (N - 1));
            idx = Math.max(0, Math.min(N - 1, idx));
          }
          var gx = X(idx);
          guide.setAttribute("x1", gx); guide.setAttribute("x2", gx);
          guide.setAttribute("visibility", "visible");
          tip.textContent = "";
          tip.appendChild(el("div", { style: "font-weight:500;color:#1A1A1A;margin-bottom:3px" }, fmtMonth(xs[idx])));
          var visibleKeys = [];
          d.chart.series.forEach(function (s) {
            if ((cur.show || []).indexOf(s.key) < 0) { hDots[s.key].setAttribute("visibility", "hidden"); return; }
            visibleKeys.push(s.key);
            var val = seriesData[s.key][idx];
            var col = palette[s.color] || palette.ink;
            if (isNaN(val)) { hDots[s.key].setAttribute("visibility", "hidden"); tip.appendChild(el("div", { style: "color:" + col }, s.label + ": not reported")); return; }
            hDots[s.key].setAttribute("cx", gx);
            hDots[s.key].setAttribute("cy", Y(val));
            hDots[s.key].setAttribute("visibility", "visible");
            var txt = s.label + ": ";
            if (hasRaw) txt += "$" + raw[s.key][idx].toFixed(2) + "/lb  (" + fmtPct(data[s.key][idx]) + ")";
            else txt += mode === "count" ? (isGbp ? fmtGbp(val, false) : (isPct ? val.toFixed(1).replace(/\.0$/, "") + "%" : (slug === "game-seasons" ? val.toFixed(1) + " (Jan 2018=100)" : Math.round(val).toLocaleString() + (slug === "bike-weather" ? " bikes/day" : "")))) : val.toFixed(1);
            tip.appendChild(el("div", { style: "color:" + col }, txt));
          });
          if (hasRaw && visibleKeys.length === 2 && !isNaN(raw[visibleKeys[1]][idx])) {
            var spread = raw[visibleKeys[1]][idx] - raw[visibleKeys[0]][idx];
            tip.appendChild(el("div", { style: "margin-top:3px;padding-top:3px;border-top:1px solid #ECE8DF;color:#5C5A55;font-size:11px" }, "Gap: $" + Math.abs(spread).toFixed(2) + "/lb above beans"));
          }
          tip.style.display = "block";
          var bRect = box.getBoundingClientRect();
          var tipW = tip.offsetWidth || 200;
          var leftPos = (rect.left - bRect.left) + gx + 12;
          if (leftPos + tipW > bRect.width - 8) leftPos = (rect.left - bRect.left) + gx - tipW - 12;
          tip.style.left = Math.max(8, leftPos) + "px";
          tip.style.top = (rect.top - bRect.top + p.t + 8) + "px";
        }
        hit.addEventListener("mousemove", moveTip);
        hit.addEventListener("touchmove", moveTip, { passive: true });
        hit.addEventListener("mouseleave", hideTip);
        hit.addEventListener("touchend", hideTip);
        svg.appendChild(hit);
      }
      function set(i) {
        stepped = entered && i !== step;
        step = i;
        steps.querySelectorAll(".step").forEach(function (e) { e.classList.toggle("on", +e.getAttribute("data-i") === i); });
        draw();
      }
      set(0);
      if ("ResizeObserver" in window) new ResizeObserver(function () {
        var w = svg.clientWidth || 0;
        if (w && Math.abs(w - lastW) > 1) draw();
      }).observe(svg);
      if ("IntersectionObserver" in window) {
        var reveal = new IntersectionObserver(function (es) {
          if (es.some(function (e) { return e.isIntersecting; })) {
            reveal.disconnect();
            afterPopup(function () { entered = true; draw(); });
          }
        }, { threshold: 0.35 });
        reveal.observe(box);
        if (d.short) cards(sec, steps, set);
        else if (window.matchMedia("(min-width: 900px)").matches) {
          var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) set(+e.target.getAttribute("data-i")); }); }, { rootMargin: "-45% 0px -45% 0px" });
          steps.querySelectorAll(".step").forEach(function (e) { io.observe(e); });
        } else {
          var stepEls = Array.prototype.slice.call(steps.querySelectorAll(".step"));
          var ticking = false;
          function pickMobileStep() {
            ticking = false;
            var chartBottom = box.getBoundingClientRect().bottom;
            var triggerY = chartBottom + 30;
            var active = 0;
            for (var k = 0; k < stepEls.length; k++) {
              if (stepEls[k].getBoundingClientRect().top <= triggerY) active = k;
            }
            if (active !== step) set(active);
          }
          window.addEventListener("scroll", function () {
            if (!ticking) { ticking = true; requestAnimationFrame(pickMobileStep); }
          }, { passive: true });
          pickMobileStep();
        }
      }
    }).catch(function () { svg.parentNode.appendChild(el("p", { "class": "status" }, "The chart data could not be loaded.")); });
  }

  // The hidden study opens behind a popup, so its first chart waits until that closes.
  function afterPopup(go) {
    var p = document.getElementById("egg-dialog");
    if (!p || p.hasAttribute("data-done") || typeof HTMLDialogElement !== "function") return go();
    p.addEventListener("close", go, { once: true });
  }

  // ----- dashboards -----
  // Dashboards are heavy (Tableau alone is over 2 MB), so each one starts loading only when someone scrolls close to it.
  function near(box, go) {
    if (!("IntersectionObserver" in window)) return go();
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); go(); } }, { rootMargin: "250px 0px" });
    io.observe(box);
  }
  // Phones get a picture of the dashboard. Tapping it opens the picture tall enough to read, and it scrolls sideways.
  var zoom, zoomBox, zoomFrom;
  function enlarge(btn, src, alt) {
    if (!zoom) {
      zoom = el("dialog", { "class": "resume zoom", "aria-labelledby": "zoom-h", tabindex: "-1" });
      var panel = el("div", { "class": "resume-panel" }), head = el("div", { "class": "resume-head" });
      var x = el("button", { type: "button", "class": "resume-x", "aria-label": "Close dashboard picture" }, "×");
      x.addEventListener("click", function () { zoom.close(); });
      head.appendChild(el("h2", { id: "zoom-h" }, "Dashboard")); head.appendChild(x);
      zoomBox = el("div", { "class": "resume-frame", tabindex: "0", role: "region", "aria-label": "Dashboard picture, scrolls sideways" });
      panel.appendChild(head); panel.appendChild(el("p", { "class": "zoom-tip" }, "Swipe sideways to see the rest.")); panel.appendChild(zoomBox); zoom.appendChild(panel);
      zoom.addEventListener("click", function (e) { if (e.target === zoom) zoom.close(); });
      zoom.addEventListener("close", function () { document.documentElement.classList.remove("resume-open"); if (zoomFrom) zoomFrom.focus(); });
      document.body.appendChild(zoom);
    }
    zoomFrom = btn; zoomBox.textContent = ""; zoomBox.appendChild(el("img", { src: src, alt: alt }));
    document.documentElement.classList.add("resume-open"); zoom.showModal(); zoom.focus(); zoomBox.scrollLeft = 0;
  }
  function phonePicture(s, src, alt) {
    var mobile = el("div", { "class": "dashboard-mobile" }), mf = el("div", { "class": "frame" });
    var pic = el("img", { alt: alt, width: "1200", height: "750" }), can = typeof HTMLDialogElement === "function";
    if (can) {
      var b = el("button", { type: "button", "class": "enlarge" });
      b.appendChild(pic); b.appendChild(el("span", null, "Tap to enlarge")); mf.appendChild(b);
      b.addEventListener("click", function () { enlarge(b, src, alt); });
    } else mf.appendChild(pic);
    near(mf, function () { pic.src = src; });
    mobile.appendChild(mf); s.appendChild(mobile);
  }
  function tableau(s, t) {
    var desktop = el("div", { "class": "dashboard-desktop" }), frame = el("div", { "class": "frame" });
    desktop.appendChild(frame);
    function embed() {
      if (!wide.matches || frame.firstChild) return;
      frame.appendChild(el("iframe", { src: t.url + (t.url.indexOf("?") < 0 ? "?" : "&") + ":embed=y&:showVizHome=no", title: t.alt, loading: "lazy" }));
    }
    s.appendChild(desktop);
    near(desktop, embed);
    phonePicture(s, base + t.mobileImage, t.alt);
    var p = el("p", { "class": "fine" }); p.appendChild(link(t.url, "Open the full dashboard on Tableau Public", true)); s.appendChild(p);
  }
  function powerbi(s, pb) {
    if (pb.url) {
      var desktop = el("div", { "class": "dashboard-desktop" }), frame = el("div", { "class": "frame" });
      desktop.appendChild(frame);
      function embed() {
        if (!wide.matches || frame.firstChild) return;
        frame.appendChild(el("iframe", { src: pb.url, title: pb.alt, loading: "lazy", allowfullscreen: "true" }));
      }
      s.appendChild(desktop);
      near(desktop, embed);
      phonePicture(s, base + pb.mobileImage, pb.alt);
      var p = el("p", { "class": "fine" });
      p.appendChild(link(pb.url, "Open the full dashboard in Power BI", true));
      if (pb.file) {
        p.appendChild(document.createTextNode(" · "));
        p.appendChild(link(repo + pb.file, "Download .pbix on GitHub", true));
      }
      s.appendChild(p);
      return;
    }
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
      if (x.figure) {
        var fc = el("div", { "class": "fig-col" });
        fc.appendChild(el("b", null, x.figure));
        if (x.label) fc.appendChild(el("span", { "class": "fig-lbl" }, x.label));
        li.appendChild(fc);
      }
      var span = el("span", null, x.text);
      span.appendChild(evLink(x.evidence));
      li.appendChild(span); ol.appendChild(li);
    });
    c.wrap.appendChild(ol);

    // Optional 13-bar lag correlation chart (Coffee pass-through only)
    if (d.slug === "coffee-pass-through") fetch(base + "data/lag_results.csv").then(function (r) {
      if (!r.ok) return null;
      return r.text();
    }).then(function (txt) {
      if (!txt) return;
      var csv = parseCsv(txt);
      var liLag = csv.cols.indexOf("lag_months");
      var liCorr = csv.cols.indexOf("corr");
      var liN = csv.cols.indexOf("n_months");
      if (liLag < 0 || liCorr < 0) return;
      var rows = csv.rows.map(function (r) {
        return { lag: parseInt(r[liLag], 10), r: parseFloat(r[liCorr]), n: liN >= 0 ? parseInt(r[liN], 10) : null };
      }).filter(function (row) { return !isNaN(row.lag) && !isNaN(row.r); });
      if (!rows.length) return;

      var peak = rows[0];
      rows.forEach(function (row) { if (row.r > peak.r) peak = row; });

      var card = el("div", {
        style: "position:relative;background:#FFFFFF;color:#1A1A1A;border:1px solid #ECE8DF;border-radius:12px;padding:20px 22px 14px;margin:24px 0 36px;width:100%;"
      });
      var cap = el("p", {
        "class": "mono",
        style: "margin:0 0 10px;font-size:11.5px;line-height:1.45;color:#5C5A55;"
      }, "Correlation (r) between monthly % change in arabica and US retail coffee, 0 to 12 months later. Peak at lag " + peak.lag + " mo (r = " + peak.r.toFixed(3) + ").");
      card.appendChild(cap);

      var svg = svgEl("svg", {
        role: "img",
        "aria-label": "Bar chart of lag correlations from 0 to 12 months, peaking at lag " + peak.lag + " months with r = " + peak.r.toFixed(3),
        style: "display:block;width:100%;height:260px;"
      });
      card.appendChild(svg);

      var tip = el("div", {
        style: "position:absolute;pointer-events:none;display:none;background:#FFFFFF;color:#1A1A1A;border:1px solid #DCD7CC;border-radius:6px;padding:7px 10px;font:11.5px/1.45 'JetBrains Mono',monospace;box-shadow:0 8px 20px -10px rgba(0,0,0,.22);z-index:3;white-space:nowrap;"
      });
      card.appendChild(tip);

      var ev = evLink("sql/03_lag.sql");
      ev.style.cssText = "display:block;margin-top:8px;font-size:11.5px;color:#5C5A55;";
      var evA = ev.querySelector("a");
      if (evA) evA.style.color = "#5C5A55";
      card.appendChild(ev);

      c.wrap.insertBefore(card, ol);

      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var entered = !("IntersectionObserver" in window);
      var animated = false, lastW = 0;

      function drawBars(prog) {
        var W = svg.clientWidth || 900, H = 260;
        lastW = W;
        var p = { l: 42, r: 16, t: 22, b: 42 };
        var plotW = Math.max(10, W - p.l - p.r);
        var plotH = Math.max(10, H - p.t - p.b);
        var minR = Math.min.apply(null, rows.map(function (row) { return row.r; }));
        var maxR = Math.max.apply(null, rows.map(function (row) { return row.r; }));
        var lo = Math.min(-0.1, Math.floor(minR * 10) / 10);
        var hi = Math.max(0.4, Math.ceil(maxR * 10) / 10);
        var Y = function (v) { return p.t + plotH * (hi - v) / (hi - lo); };
        var y0 = Y(0);

        svg.textContent = "";
        for (var v = lo; v <= hi + 0.001; v += 0.1) {
          var rv = Math.round(v * 10) / 10;
          var isZero = Math.abs(rv) < 0.001;
          var attrs = { x1: p.l, x2: W - p.r, y1: Y(rv), y2: Y(rv), stroke: isZero ? "#8C8982" : "#E6E2D9" };
          if (isZero) attrs["stroke-dasharray"] = "3 3";
          svg.appendChild(svgEl("line", attrs));
          svg.appendChild(svgEl("text", {
            x: p.l - 8, y: Y(rv) + 3.5, "text-anchor": "end",
            "font-size": 10.5, "font-family": "JetBrains Mono, monospace", fill: "#5C5A55"
          }, rv.toFixed(1)));
        }

        var slotW = plotW / rows.length;
        var barW = Math.min(34, Math.max(8, slotW * 0.66));
        var k = prog == null ? 1 : prog;

        rows.forEach(function (row, i) {
          var cx = p.l + slotW * (i + 0.5);
          var bx = cx - barW / 2;
          var targetY = Y(row.r);
          var barTop = row.r >= 0 ? y0 - (y0 - targetY) * k : y0;
          var barH = Math.abs(targetY - y0) * k;
          var isPeak = row.lag === peak.lag;
          var col = isPeak ? "#8B2E2E" : (row.r >= 0 ? "#C9C4B8" : "#DCD7CC");

          var rect = svgEl("rect", {
            x: bx.toFixed(1), y: barTop.toFixed(1), width: barW.toFixed(1), height: Math.max(0, barH).toFixed(1),
            rx: 2, fill: col
          });
          svg.appendChild(rect);

          if (isPeak && k > 0.92) {
            svg.appendChild(svgEl("text", {
              x: cx.toFixed(1), y: (targetY - 6).toFixed(1), "text-anchor": "middle",
              "font-size": 10.5, "font-weight": 500, "font-family": "JetBrains Mono, monospace", fill: "#8B2E2E"
            }, row.r.toFixed(3)));
          }

          svg.appendChild(svgEl("text", {
            x: cx.toFixed(1), y: H - 22, "text-anchor": "middle",
            "font-size": 10.5, "font-family": "JetBrains Mono, monospace",
            fill: isPeak ? "#8B2E2E" : "#5C5A55", "font-weight": isPeak ? 600 : 400
          }, String(row.lag)));

          var hit = svgEl("rect", {
            x: (p.l + slotW * i).toFixed(1), y: p.t, width: slotW.toFixed(1), height: plotH,
            fill: "transparent", style: "cursor:pointer"
          });
          function showTip() {
            rect.setAttribute("opacity", "0.82");
            tip.textContent = "";
            tip.appendChild(el("div", { style: "font-weight:500;color:#1A1A1A" }, "Lag " + row.lag + (row.lag === 1 ? " month" : " months")));
            var detail = "r = " + row.r.toFixed(3) + (row.n != null ? " (n = " + row.n + ")" : "");
            tip.appendChild(el("div", { style: "color:" + (isPeak ? "#8B2E2E" : "#5C5A55") }, detail));
            if (isPeak) tip.appendChild(el("div", { style: "color:#8B2E2E;font-size:10.5px;margin-top:2px" }, "Peak correlation"));
            tip.style.display = "block";
            var svgTop = svg.offsetTop || 0;
            var tipW = tip.offsetWidth || 140;
            var left = cx - tipW / 2 + (svg.offsetLeft || 20);
            left = Math.max(8, Math.min(card.clientWidth - tipW - 8, left));
            tip.style.left = left + "px";
            tip.style.top = Math.max(8, svgTop + (row.r >= 0 ? targetY - 58 : y0 + 12)) + "px";
          }
          function hideTip() {
            rect.removeAttribute("opacity");
            tip.style.display = "none";
          }
          hit.addEventListener("mouseenter", showTip);
          hit.addEventListener("mouseleave", hideTip);
          hit.addEventListener("touchstart", showTip, { passive: true });
          hit.addEventListener("touchend", hideTip);
          svg.appendChild(hit);
        });

        svg.appendChild(svgEl("text", {
          x: (p.l + plotW / 2).toFixed(1), y: H - 5, "text-anchor": "middle",
          "font-size": 9.5, "font-family": "JetBrains Mono, monospace", fill: "#8C8982"
        }, "months after bean price move"));
      }

      function reveal() {
        if (animated) { drawBars(1); return; }
        animated = true;
        if (reduce) { drawBars(1); return; }
        var start = null, dur = 520;
        function step(ts) {
          if (!start) start = ts;
          var t = Math.min(1, (ts - start) / dur);
          var eased = 1 - Math.pow(1 - t, 3);
          drawBars(eased);
          if (t < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      }

      drawBars(entered ? 1 : 0);
      if ("ResizeObserver" in window) new ResizeObserver(function () {
        var w = svg.clientWidth || 0;
        if (w && Math.abs(w - lastW) > 1 && animated) drawBars(1);
      }).observe(svg);
      if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (es) {
          if (es.some(function (e) { return e.isIntersecting; })) {
            entered = true;
            io.disconnect();
            reveal();
          }
        }, { threshold: 0.25 });
        io.observe(card);
      } else {
        reveal();
      }
    }).catch(function () {});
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
      else if (i >= 0) w.appendChild(link("/#work", "All case studies →"));
      var band = el("section", { "class": "band" }); band.appendChild(w); root.appendChild(band);
    }).catch(function () {});
  }


  // uncover a line left to right, so two lines (and a line in pieces) keep pace with each other
  var wipes = 0;
  // With "done" it runs backwards and calls it at the end.
  function wipe(g, paths, key, x0, x1, H, dr, done) {
    if (dr.e >= dr.dur) return;
    paths = paths.filter(Boolean); key += ++wipes;
    var cp = svgEl("clipPath", { id: "wipe-" + key }), rc = svgEl("rect", { x: x0, y: 0, width: 0, height: H }), t0 = 0, e0 = dr.e, rate = dr.rate;
    cp.appendChild(rc); g.appendChild(cp); paths.forEach(function (q) { q.setAttribute("clip-path", "url(#wipe-" + key + ")"); });
    function go(ts) {
      if (!t0) t0 = ts; var t = Math.min(1, (e0 + (ts - t0) * rate) / dr.dur), w = .5 - Math.cos(Math.PI * t) / 2;
      rc.setAttribute("width", ((x1 - x0) * (done ? 1 - w : w)).toFixed(1));
      if (t < 1) { if (cp.isConnected) requestAnimationFrame(go); return; }
      if (done) return done();
      paths.forEach(function (q) { q.removeAttribute("clip-path"); }); cp.remove();
    }
    go(performance.now());
  }

  // ----- bars: one simple chart per question, for a study whose data is categories and not a timeline -----
  function bars(svg, spec, cap, still, moving) {
    var W = svg.clientWidth || 600, H = svg.clientHeight || 300, n = spec.rows.length, top = n <= 4, small = W < 440;
    var L = top ? 0 : 66, T = spec.split ? 24 : 6, B = 22, rh = (H - T - B) / n, x = function (v) { return L + (W - L - 1) * v / 100; };
    var SANS = "Inter, sans-serif", fs = small ? 12.5 : 14; var was = moving && !still ? svg.querySelector(".bars-on") : null, g = svgEl("g", { "class": "bars-on" }); svg.textContent = ""; svg.appendChild(g); cap.textContent = spec.caption;
    function text(s, X, Y, o) { o = o || {}; var t = svgEl("text", { x: X, y: Y, "text-anchor": o.a || "start", "font-size": o.s || fs, "font-weight": o.w || 400, "font-family": SANS, fill: o.f || "#1A1A1A", style: o.f === "#FFFFFF" || o.n ? "" : "paint-order:stroke;stroke:#FFFFFF;stroke-width:5px;stroke-linejoin:round" }, s); g.appendChild(t); return t; }
    if (spec.split) { text("Attack rounds won", L, 14, { s: 12, w: 500 }); text("Defense", W - 1, 14, { s: 12, a: "end", f: "#5C5A55" }); }
    spec.rows.forEach(function (q, i) {
      var y = T + i * rh, bh = top ? Math.min(30, rh - 28) : Math.min(24, rh - 9), by = top ? y + 21 : y + (rh - bh) / 2, mid = by + bh / 2 + fs * .36;
      if (top) text(q.label, 0, y + 14, { w: 500 }); else text(q.label, 0, mid, { w: q.on ? 500 : 400 });
      if (spec.split) g.appendChild(svgEl("rect", { x: L, y: by, width: W - L - 1, height: bh, fill: "#E3DED3", rx: 2 }));
      var b = svgEl("rect", { x: L, y: by, width: Math.max(1, x(q.value) - L), height: bh, rx: 2, fill: spec.split ? "#1A1A1A" : (q.on ? "#8B2E2E" : "#B9B2A5") }); g.appendChild(b);
      var inside = q.value > 74 || spec.split, v = text(q.text, inside ? (spec.split ? L + 8 : x(q.value) - 8) : x(q.value) + 7, mid, { w: 500, a: inside && !spec.split ? "end" : "start", f: inside && (q.on || spec.split) ? "#FFFFFF" : "#1A1A1A", n: inside, s: small ? 12 : 13.5 });
      // a number that would land on the 50% line starts just past it instead
      if (!inside && x(q.value) + 3 < x(50) && x(q.value) + 11 + v.getComputedTextLength() > x(50)) v.setAttribute("x", x(50) + 7);
      if (spec.split) text(100 - q.value + "%", W - 9, mid, { a: "end", f: "#5C5A55", n: 1, s: small ? 12 : 13.5 });
      if (!still) {
        b.style.transformOrigin = L + "px 0"; b.style.transform = "scaleX(0)"; v.style.opacity = 0; b.getBoundingClientRect();
        var gap = was ? 30 : 70, hold = was ? 130 : 0;
        b.style.transition = "transform " + (was ? .5 : .7) + "s cubic-bezier(.2,.7,.2,1) " + (hold + i * gap) + "ms"; v.style.transition = "opacity .3s ease " + (was ? 330 + i * gap : 420 + i * gap) + "ms";
        requestAnimationFrame(function () { b.style.transform = "scaleX(1)"; v.style.opacity = 1; });
      }
    });
    // The 50% line. With the names above the bars it only crosses the bars, so it never runs through a name.
    var half = svgEl("path", { d: top ? spec.rows.map(function (q, i) { var y = T + i * rh + 20; return "M" + x(50) + "," + y + "V" + (y + Math.min(30, rh - 28) + 5); }).join("") : "M" + x(50) + "," + T + "V" + (H - B + 3), stroke: spec.split ? "#8C8982" : "#5C5A55", "stroke-dasharray": "3 3" });
    g.appendChild(half); [].slice.call(g.querySelectorAll("text")).forEach(function (t) { g.appendChild(t); }); // words stay in front of the line
    text(spec.half || "50%, a coin flip", x(50), H - 5, { a: "middle", s: 11.5, f: "#5C5A55" });
    if (was && g.animate) { // the last question's bars fade out while these grow in
      was.setAttribute("class", ""); was.setAttribute("opacity", 0); svg.appendChild(was);
      was.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: "ease" }).onfinish = function () { was.remove(); };
      g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 130, fill: "backwards", easing: "ease" });
    }
    svg.setAttribute("aria-label", spec.caption + " " + spec.rows.map(function (q) { return q.label + ": " + q.text; }).join(". ") + ".");
  }

  // ----- short layout: answer first, chart second, method folded -----
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function note(name, params) { try { if (typeof window.track === "function") window.track(name, params || {}); } catch (e) { /* never break the page */ } }
  function block(name, cls) {
    var s = el("section", { "class": "sh " + (cls || ""), id: name, "data-section": name }), w = el("div", { "class": "wrap" });
    s.appendChild(w); root.appendChild(s); return w;
  }

  // The four questions: swipe on a phone, pick from a list on a computer. Returns set() hooks to the chart.
  function cards(sec, steps, set) {
    var all = [].slice.call(steps.querySelectorAll(".step")), cur = 0;
    function id(i) { return +all[i].getAttribute("data-i"); }
    var dots = el("div", { "class": "dots" });
    all.forEach(function (s, i) {
      var b = el("button", { type: "button", "aria-label": "Question " + (i + 1) }); b.addEventListener("click", function () { go(i); }); dots.appendChild(b);
      s.addEventListener("click", function () { if (i !== cur) go(i); });
      s.setAttribute("tabindex", "0"); s.addEventListener("keydown", function (e) { if (e.key === "Enter") go(i); });
    });
    steps.parentNode.appendChild(dots);
    function mark(i) { cur = i; fit(); [].forEach.call(dots.children, function (b, j) { b.classList.toggle("on", j === i); }); }
    function pick(i) {
      if (i === cur) return;
      var slide = !calm && steps.animate && steps.scrollWidth <= steps.clientWidth + 4, before = slide && all.map(function (s) { return s.getBoundingClientRect().top; });
      mark(i); set(id(i));
      if (slide) all.forEach(function (s, j) { // each question glides to its new spot, and the new answer fades in
        if (s.slid) s.slid.cancel();
        var dy = before[j] - s.getBoundingClientRect().top;
        if (Math.abs(dy) > 1) s.slid = s.animate([{ transform: "translateY(" + dy + "px)" }, { transform: "none" }], { duration: 360, easing: "cubic-bezier(.3,0,.1,1)" });
        if (j === i) [].slice.call(s.children, 1).forEach(function (c) { c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 80, fill: "backwards" }); });
      });
      note("study_open", { section: "Question " + (id(i) + 1), page: location.pathname });
    }
    function go(i) {
      if (steps.scrollWidth > steps.clientWidth + 4) steps.scrollTo({ left: all[i].offsetLeft - all[0].offsetLeft, behavior: calm ? "auto" : "smooth" });
      else pick(i);
    }
    var wait = 0;
    steps.addEventListener("scroll", function () {
      if (wait) return; wait = requestAnimationFrame(function () {
        wait = 0; var b = 0, x = steps.scrollLeft;
        all.forEach(function (s, i) { if (Math.abs(s.offsetLeft - all[0].offsetLeft - x) < Math.abs(all[b].offsetLeft - all[0].offsetLeft - x)) b = i; });
        if (x + steps.clientWidth >= steps.scrollWidth - 4) b = all.length - 1;
        pick(b);
      });
    }, { passive: true });
    // on a phone, only take the height of the card being read
    function fit() { steps.style.height = steps.scrollWidth > steps.clientWidth + 4 ? all[cur].offsetHeight + 8 + "px" : ""; }
    mark(0); set(id(0));
    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(all[0]);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  }

  function fold(parent, name, meta, fill) {
    var det = el("details", { "class": "fold" }), sum = el("summary", null, name);
    if (meta) sum.appendChild(el("span", null, meta));
    det.appendChild(sum); var body = el("div", { "class": "fb-in" }); det.appendChild(body); parent.appendChild(det);
    var done = false;
    det.addEventListener("toggle", function () { if (!det.open || done) return; done = true; fill(body); note("study_open", { section: "+ " + name, page: location.pathname }); });
  }
  // Runs one of the original chapters, then moves what it drew into a fold.
  function borrow(fn, d) {
    return function (body) {
      var had = root.children.length; fn(d);
      while (root.children.length > had) {
        var s = root.children[had]; [].slice.call(s.querySelectorAll(".label")).forEach(function (n) { n.remove(); });
        s.className = "in"; s.removeAttribute("data-section"); body.appendChild(s);
      }
    };
  }

  // ----- clicks: one study_click per click, with a plain name in "section" -----
  // Left out because they already have their own event: questions and + tabs (study_open), résumé, copy email, dark mode.
  function clickName(t) {
    var a = t.closest("a, button, summary"), f;
    function said(n) { return (n.textContent || n.getAttribute("aria-label") || "").replace(/^[↻\s]+/, "").trim(); }
    if (!a) {
      if (t.closest("#story svg")) return "Chart: the graph itself";
      return "";
    }
    if (a.matches(".enlarge")) return "Dashboard picture: enlarge";
    if (a.closest("#egg-dialog")) return "Popup: " + (a.id === "egg-close" ? "Close" : said(a));
    if (a.matches(".fold > summary, .dots button, [data-resume], #copy, .theme-toggle, dialog *")) return "";
    if (a.matches(".site-name")) return "Menu: Home";
    if (a.closest(".site-nav")) return "Menu: " + said(a);
    if (a.closest(".figs")) return "Number source: " + said(a);
    if (a.closest(".next-study")) return "Next study: " + a.getAttribute("href").split("/")[2];
    if (a.closest(".more")) return "Other study: " + a.getAttribute("href").split("/")[2];
    if (a.matches("summary")) { f = a.querySelector("span"); return a.parentNode.open ? "" : "Code: " + said(f || a); }
    if (a.matches("button") && a.closest("#story")) return "Chart button: " + said(a);
    if (a.closest(".ev")) return "Evidence: " + said(a);
    if (a.closest(".site-footer")) return "Footer: " + (/^mailto:/.test(a.getAttribute("href") || "") ? "Email address" : said(a));
    return "Link: " + said(a);
  }
  function watchClicks() {
    function sent(name) { if (name) note("study_click", { section: name.slice(0, 100), page: location.pathname }); }
    function hear(e) { if (e.type === "auxclick" && e.button !== 1) return; if (e.target && e.target.closest) sent(clickName(e.target)); }
    document.addEventListener("click", hear, true);
    document.addEventListener("auxclick", hear, true); // middle click opens a link in a new tab

    // A dashboard is another site inside a frame, so its clicks can't be read. The page does lose focus to it
    // on the first click, which is enough to say someone used it. Counted once per visit, only with the pointer over it.
    var over = null, used = false;
    document.addEventListener("mouseover", function (e) {
      over = e.target && e.target.matches && e.target.matches(".dashboard-desktop iframe") ? e.target : null;
      if (over && !used && document.activeElement === over) { over.blur(); window.focus(); } // it took focus by itself while loading
    });
    window.addEventListener("blur", function () {
      setTimeout(function () { if (!used && over && document.activeElement === over) { used = true; sent("Dashboard: clicked inside"); } }, 0);
    });
  }

  function renderShort(d) {
    document.documentElement.classList.add("short-study");
    var w = block("question", "lead-in");
    w.appendChild(el("p", { "class": "mono cs" }, (d.number === 99 ? "Bonus" : "CS-" + pad(d.number)) + " · " + d.role));
    w.parentNode.classList.add("chart-first");
    var hd = el("div", { "class": "qa" }); w.appendChild(hd);
    hd.appendChild(el("h1", { id: "study-title" }, d.title));
    hd.appendChild(el("p", { "class": "why" }, d.short.why));
    hd.appendChild(el("p", { "class": "ans" }, d.short.answer));
    var fg = el("div", { "class": "figs" });
    (d.figures || []).forEach(function (x, i) {
      var c = el("div"); c.appendChild(el("b", i === 0 ? { "class": "hi" } : null, x.value)); c.appendChild(el("span", null, x.label));
      c.appendChild(el("a", { href: repo + x.evidence, target: "_blank", rel: "noopener" }, x.evidence)); fg.appendChild(c);
    });
    hd.appendChild(fg);
    storyChapter(d);
    var h = block("how", "how"), dash = d.dashboards || {};
    h.appendChild(el("h2", { "class": "big" }, "How I made it"));
    h.appendChild(el("p", { "class": "made" }, d.short.made));
    if (dash.tableau) tableau(h, dash.tableau);
    if (dash.powerbi) powerbi(h, dash.powerbi);
    var f = el("div", { "class": "folds" }); h.appendChild(f);
    fold(f, "Everything I found", "", borrow(foundChapter, d));
    fold(f, "Where the data came from", "", borrow(dataChapter, d));
    fold(f, "How I cleaned it", "", borrow(cleanChapter, d));
    fold(f, "What it can't tell you", "", function (b) { b.appendChild(list(d.caveats, "list")); if (d.nextSteps.length) { b.appendChild(el("h3", null, "Next")); b.appendChild(list(d.nextSteps, "list")); } });
    fold(f, "SQL and Python", "", function (b) { d.sql.concat(d.python).forEach(function (x) { codeBlock(b, x); }); });
    var m = el("div", { "class": "more" });
    fetch("/data/studies.json").then(function (r) { return r.json(); }).then(function (all) {
      var live = (all.studies || all).filter(function (x) { return x.status === "live"; });
      var idx = live.findIndex(function (x) { return x.slug === slug; });
      var next = live.length ? live[(idx + 1) % live.length] : null;
      if (next && next.slug !== slug) {
        var nb = el("div", { "class": "next-study" });
        var na = link("/case-studies/" + next.slug + "/", "");
        na.className = "fill";
        na.appendChild(document.createTextNode("Next: " + next.title + " →"));
        nb.appendChild(na);
        m.appendChild(nb);
      }
      var others = live.filter(function (x) { return x.slug !== slug && x !== next; });
      if (others.length) m.appendChild(el("h2", { "class": "big" }, "More case studies"));
      others.forEach(function (x) {
        var a = link("/case-studies/" + x.slug + "/", ""); a.appendChild(el("span", { "class": "mono" }, "CS-" + pad(x.number))); a.appendChild(document.createTextNode(x.title)); m.appendChild(a);
      });
    });
    h.appendChild(m);
    if (typeof window.watchSections === "function") window.watchSections(root);
    watchClicks();
  }

  function render(d) {
    root.textContent = "";
    if (d.short) return renderShort(d);
    if (d.status !== "coming-soon") document.documentElement.classList.add("study");
    head(d);
    dataChapter(d);
    if (d.status === "coming-soon") soonChapter(d);
    else { cleanChapter(d); storyChapter(d); foundChapter(d); dashChapter(d); limitsChapter(d); }
    railNav(); pager();
    if (typeof window.watchSections === "function") window.watchSections(root);
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }

  fetch(base + "study.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(render)
    .catch(function () { root.textContent = ""; root.appendChild(el("p", { "class": "status" }, "This case study could not be loaded.")); });
})();
