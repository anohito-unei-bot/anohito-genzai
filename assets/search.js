(function () {
  var norm = function (s) {
    s = String(s || "").normalize("NFKC").toLowerCase();
    s = s.replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
    return s.replace(/[\s・･\-‐=＝.。、,'"！!?？〜~]/g, "").replace(/[ーｰ]/g, "-");
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var idx = (window.SEARCH_INDEX || []).map(function (p) {
    p._h = [p.n, p.k, p.e].concat(p.a).map(norm);
    return p;
  });
  var input = document.getElementById("q"), res = document.getElementById("res"), hint = document.getElementById("hint");
  function run(q) {
    var n = norm(q);
    if (!n) { res.innerHTML = ""; return; }
    var hits = idx.map(function (p) {
      var best = 0;
      p._h.forEach(function (h) { if (!h) return; if (h === n) best = Math.max(best, 3); else if (h.indexOf(n) === 0) best = Math.max(best, 2); else if (h.indexOf(n) > -1) best = Math.max(best, 1); });
      return [best, p];
    }).filter(function (x) { return x[0] > 0; }).sort(function (a, b) { return b[0] - a[0]; });
    hint.textContent = hits.length ? "「" + q + "」の検索結果：" + hits.length + "人" : "「" + q + "」に一致する人物は見つかりませんでした。別の表記（ひらがな・英語・愛称）でもお試しください。";
    res.innerHTML = hits.map(function (x) { var p = x[1]; return '<a class="card" href="p/' + p.i + '.html"><span class="g">' + esc(p.g) + "</span><b>" + esc(p.n) + '</b><span class="nw">' + esc(p.s) + "</span></a>"; }).join("");
  }
  var q = new URLSearchParams(location.search).get("q") || "";
  input.value = q; run(q);
  input.addEventListener("input", function () { run(input.value); });
})();
