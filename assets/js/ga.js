// Google Analytics 4 and Microsoft Clarity. Load only on the live domain, never on localhost or file:// previews.
// window.track(name, params) sends a custom event. It does nothing when GA is not loaded.
(function () {
  window.track = function (name, params) {
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
  };
  var host = location.hostname;
  if (host !== "vardaangupta.com" && host !== "www.vardaangupta.com") return;

  if (!window.gtag) {
    var id = "G-YKJKBWEMJG";
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", id);
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    document.head.appendChild(s);
  }

  if (!window.clarity) {
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r);
      t.async = 1;
      t.src = "https://www.clarity.ms/tag/" + i;
      y = l.getElementsByTagName(r)[0];
      y.parentNode.insertBefore(t, y);
    })(window, document, "clarity", "script", "zvodr74j6f");
  }
})();
