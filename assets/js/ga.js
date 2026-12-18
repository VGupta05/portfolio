// Google Analytics 4. Loads only on the live domain, never on localhost or file:// previews.
// window.track(name, params) sends a custom event. It does nothing when GA is not loaded.
(function () {
  window.track = function (name, params) {
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
  };
  var host = location.hostname;
  if (host !== "vardaangupta.com" && host !== "www.vardaangupta.com") return;
  if (window.gtag) return; // already set up, never load twice
  var id = "G-YKJKBWEMJG";
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", id);
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
  document.head.appendChild(s);
})();
