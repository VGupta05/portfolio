// Résumé viewer. Any <a data-resume href="...pdf"> opens the PDF in a dialog on the page.
// Without JavaScript the link just opens the PDF.
(function () {
  var links = document.querySelectorAll("a[data-resume]");
  if (!links.length || typeof HTMLDialogElement !== "function") return;

  function track(name, params) {
    try { if (typeof window.track === "function") window.track(name, params || {}); } catch (e) { /* never break the page */ }
  }
  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  var dlg, frameBox, dl, fallback, opener, pdf;
  // Mobile browsers draw inline PDFs badly, so touch devices get an image of the page
  // (same name as the PDF, .png) plus a link to the PDF itself.
  var touch = matchMedia("(pointer: coarse)").matches;

  function build() {
    dlg = el("dialog", { "class": "resume", "aria-labelledby": "resume-h", tabindex: "-1" });
    var panel = el("div", { "class": "resume-panel" });
    var head = el("div", { "class": "resume-head" });
    head.appendChild(el("h2", { id: "resume-h" }, "Résumé"));
    var actions = el("div", { "class": "resume-actions" });
    dl = el("a", { "class": "fill", download: "", "data-cursor": "Download" }, "Download PDF");
    dl.addEventListener("click", function () { track("resume_download"); });
    var close = el("button", { type: "button", "class": "resume-x", "aria-label": "Close résumé", "data-cursor": "Close" }, "×");
    close.addEventListener("click", function () { dlg.close(); });
    actions.appendChild(dl); actions.appendChild(close);
    head.appendChild(actions);
    panel.appendChild(head);
    if (touch) {
      fallback = el("p", { "class": "resume-fallback" }, "Too small to read? ");
      var a = el("a", { target: "_blank", rel: "noopener" }, "Open the PDF.");
      a.addEventListener("click", function () { track("resume_open_pdf"); });
      fallback.appendChild(a);
      panel.appendChild(fallback);
    }
    frameBox = el("div", { "class": "resume-frame" });
    panel.appendChild(frameBox);
    dlg.appendChild(panel);
    // A click on the backdrop lands on the dialog itself, not on the panel inside it.
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", function () {
      cursor(document.body);
      document.documentElement.classList.remove("resume-open");
      if (opener) opener.focus();
    });
    document.body.appendChild(dlg);
  }

  // The dialog sits in the top layer, above every z-index, so the custom cursor
  // from site.js moves inside it while it is open and back to the body after.
  function cursor(parent) {
    document.querySelectorAll(".cur-c, .cur-pill").forEach(function (n) { parent.appendChild(n); });
  }

  function open(link) {
    if (!dlg) build();
    opener = link;
    var url = link.getAttribute("href");
    if (url !== pdf) {
      pdf = url;
      dl.setAttribute("href", url);
      if (fallback) fallback.querySelector("a").setAttribute("href", url);
      frameBox.textContent = "";
      frameBox.appendChild(touch
        ? el("img", { src: url.replace(".pdf", ".png"), width: "1700", height: "2200", alt: "Résumé page. Open the PDF for a text version." })
        : el("iframe", { src: url + "#toolbar=0&navpanes=0&view=FitH", title: "Résumé preview" }));
    }
    document.documentElement.classList.add("resume-open");
    cursor(dlg);
    dlg.showModal();
    // Focus the dialog, not its first button, so nothing looks pre-selected. Tab still reaches the buttons.
    dlg.focus();
    track("resume_open");
  }

  links.forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1) return;
      e.preventDefault();
      open(a);
    });
  });
})();
