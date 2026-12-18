// Site-wide behavior: section views, nav state, clocks, copy button, contact link, songs, cursor.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  function track(name, params) {
    try { if (typeof window.track === "function") window.track(name, params || {}); } catch (e) { /* never break the page */ }
  }

  // section_view: once per section per page view, when half of it is on screen.
  // A section taller than the window counts once it fills half the window.
  var seen = {}, sio = null;
  if ("IntersectionObserver" in window) {
    sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var name = e.target.getAttribute("data-section");
        if (seen[name]) { sio.unobserve(e.target); return; }
        if (e.intersectionRatio >= 0.5 || e.intersectionRect.height >= window.innerHeight * 0.5) {
          seen[name] = true;
          sio.unobserve(e.target);
          track("section_view", { section: name, page: location.pathname });
        }
      });
    }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
  }
  // study.js calls this again after it renders the chapters.
  window.watchSections = function (root) {
    if (!sio) return;
    (root || document).querySelectorAll("[data-section]").forEach(function (n) {
      if (n.hasAttribute("data-watched")) return;
      n.setAttribute("data-watched", "");
      sio.observe(n);
    });
  };
  window.watchSections();

  // nav: mark the current page
  var page = document.body.getAttribute("data-page");
  document.querySelectorAll(".site-nav a[data-p]").forEach(function (a) {
    if (a.getAttribute("data-p") === page) a.setAttribute("aria-current", "page");
  });

  // footer clocks and updated date
  function fmt(tz) {
    try { return new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date()); }
    catch (e) { return "--:--"; }
  }
  function tick() {
    if ($("sea")) $("sea").textContent = fmt("America/Los_Angeles");
    if ($("msp")) $("msp").textContent = fmt("America/Chicago");
  }
  tick(); setInterval(tick, 20000);
  if ($("updated") && document.lastModified) {
    var d = new Date(document.lastModified);
    if (!isNaN(d)) $("updated").textContent = "Updated " + d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  // copy email
  var copy = $("copy");
  if (copy) copy.addEventListener("click", function () {
    track("copy_email");
    var say = function (t) { $("copied").textContent = t; setTimeout(function () { $("copied").textContent = ""; }, 2400); };
    if (navigator.clipboard) navigator.clipboard.writeText(copy.getAttribute("data-copy")).then(function () { say("Copied"); }, function () { say("Select the address to copy it"); });
    else say("Select the address to copy it");
  });

  // Contact link lights up while the footer is on screen
  var cnav = document.querySelector('.site-nav a[data-p="contact"]'), ft = $("contact");
  if (cnav && ft && "IntersectionObserver" in window) {
    var cur = document.querySelector(".site-nav a[aria-current]");
    new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { if (cur) cur.removeAttribute("aria-current"); cnav.setAttribute("aria-current", "true"); }
      else { cnav.removeAttribute("aria-current"); if (cur) cur.setAttribute("aria-current", "page"); }
    }, { threshold: 0.35 }).observe(ft);
  }

  // Songs: each link goes to Spotify, but a click opens Spotify's own player in the row.
  // Full tracks play for visitors signed in to Spotify. Everyone else hears a 30 second preview.
  var songs = $("songs");
  if (songs) songs.addEventListener("click", function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    var b = e.target.closest(".song");
    if (!b) return;
    e.preventDefault();
    var box = $(b.getAttribute("aria-controls")), open = b.getAttribute("aria-expanded") !== "true";
    songs.querySelectorAll(".song").forEach(function (x) {
      x.setAttribute("aria-expanded", "false");
      $(x.getAttribute("aria-controls")).classList.remove("open");
    });
    if (!open) return;
    if (!box.firstChild) {
      var f = document.createElement("iframe");
      f.src = "https://open.spotify.com/embed/track/" + encodeURIComponent(b.getAttribute("data-id")) + "?utm_source=generator&theme=0";
      f.title = "Spotify player: " + b.getAttribute("data-title");
      f.loading = "lazy";
      f.height = "352";
      f.allowFullscreen = true;
      f.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
      box.appendChild(f);
    }
    b.setAttribute("aria-expanded", "true");
    box.classList.add("open");
    track("song_play", { song: b.getAttribute("data-title") });
  });

  // Cursor: a dot, plus a small tag that trails it and opens over links
  if (matchMedia("(pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("cur");
    var dot = document.createElement("div"), tag = document.createElement("div"), label = document.createElement("span");
    dot.className = "cur-dot"; tag.className = "cur-tag"; tag.appendChild(label);
    dot.setAttribute("aria-hidden", "true"); tag.setAttribute("aria-hidden", "true");
    document.body.appendChild(dot); document.body.appendChild(tag);
    var mx = -99, my = -99, tx = -99, ty = -99;
    addEventListener("pointermove", function (e) { mx = e.clientX; my = e.clientY; dot.style.transform = "translate(" + mx + "px," + my + "px)"; });
    (function loop() {
      tx += (mx - tx) * 0.18; ty += (my - ty) * 0.18;
      tag.style.transform = "translate(" + tx + "px," + ty + "px) rotate(-6deg)";
      requestAnimationFrame(loop);
    })();
    document.addEventListener("pointerover", function (e) {
      var inFrame = e.target.tagName === "IFRAME";
      dot.classList.toggle("off", inFrame); tag.classList.toggle("off", inFrame);
      var a = e.target.closest && e.target.closest("a,button,summary");
      tag.classList.toggle("on", !!a);
      label.textContent = a ? (a.getAttribute("data-cursor") || (a.tagName === "BUTTON" ? "Click" : "Open")) : "";
      // The open tag grows to fit its word, never narrower than 64px.
      tag.style.width = a ? Math.max(64, label.scrollWidth + 20) + "px" : "";
    });
    document.documentElement.addEventListener("pointerleave", function () { mx = my = -99; });
  }
})();
