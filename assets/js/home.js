// Renders the Home case-study cards from data/studies.json.
(function () {
  var list = document.getElementById("cards");
  if (!list) return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function pad(n) { return n < 10 ? "0" + n : String(n); }

  fetch("/data/studies.json")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (studies) {
      list.textContent = "";
      studies.sort(function (a, b) { return a.number - b.number; }).forEach(function (s) {
        var li = el("li", "card");
        li.appendChild(el("p", "card-number", "Case study " + pad(s.number)));
        var h = el("h3");
        if (s.status === "live") {
          var a = el("a", null, s.title);
          a.href = "/case-studies/" + encodeURIComponent(s.slug) + "/";
          h.appendChild(a);
          li.appendChild(h);
          li.appendChild(el("p", null, s.headline));
        } else {
          h.textContent = s.title;
          li.appendChild(h);
          li.appendChild(el("p", "muted", "Coming soon"));
        }
        if (s.role) li.appendChild(el("p", "card-role", s.role));
        list.appendChild(li);
      });
    })
    .catch(function () {
      list.textContent = "";
      list.appendChild(el("li", "card muted", "The case studies could not be loaded."));
    });
})();
