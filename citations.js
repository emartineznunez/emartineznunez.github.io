/* Citations panel: reads citations.json (same format as citations_cache.json from citations.py) */
(function () {
  const root = document.getElementById("cites");
  if (!root) return;
  const lang = document.documentElement.lang || "en";
  const S = {
    en: { total: "Total citations", y5: "Last 5 years", h: "h-index", i10: "i10-index", i10s: "papers with ≥ 10 citations",
          known: "with known year", pct: "of total", best: "Best year", avg: "Average", perY: "citations/year",
          cur: "in progress", bars: "Citations per year", barsD: "Hover over the bars for details", cum: "Cumulative citations",
          cumD: "Growth of the total over time", cites: "citations", vs: "vs", accum: "Cumulative", upTo: "up to",
          data: "Data as of", src: "Source: Google Scholar", sep: [",", "."] },
    es: { total: "Citas totales", y5: "Últimos 5 años", h: "Índice h", i10: "Índice i10", i10s: "artículos con ≥ 10 citas",
          known: "con año conocido", pct: "del total", best: "Mejor año", avg: "Media", perY: "citas/año",
          cur: "en curso", bars: "Citas por año", barsD: "Pasa el ratón por las barras para ver el detalle", cum: "Citas acumuladas",
          cumD: "Evolución del total", cites: "citas", vs: "respecto a", accum: "Acumuladas", upTo: "hasta el",
          data: "Datos a", src: "Fuente: Google Scholar", sep: [".", ","] },
    gl: { total: "Citas totais", y5: "Últimos 5 anos", h: "Índice h", i10: "Índice i10", i10s: "artigos con ≥ 10 citas",
          known: "con ano coñecido", pct: "do total", best: "Mellor ano", avg: "Media", perY: "citas/ano",
          cur: "en curso", bars: "Citas por ano", barsD: "Pasa o rato polas barras para ver o detalle", cum: "Citas acumuladas",
          cumD: "Evolución do total", cites: "citas", vs: "respecto a", accum: "Acumuladas", upTo: "ata o",
          data: "Datos a", src: "Fonte: Google Scholar", sep: [".", ","] },
  }[lang] || null;
  const L = S || null;
  const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, L.sep[0]);
  const dec = x => String(x).replace(".", L.sep[1]);
  const C = { cyan: "#38bdf8", low: "#1e40af", muted: "#9aa6bb", ink: "#eef2f8", grid: "rgba(255,255,255,0.06)", hover: "#0c1324" };

  function build(raw) {
    const a = raw.author, date = new Date(raw.date + "T12:00:00");
    const cpy = Object.fromEntries(Object.entries(a.cites_per_year).map(([y, c]) => [+y, +c]));
    const ys = Object.keys(cpy).map(Number), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const years = [], cites = [], cumul = []; let acc = 0;
    for (let y = y0; y <= y1; y++) { years.push(y); cites.push(cpy[y] || 0); acc += cpy[y] || 0; cumul.push(acc); }
    const partial = years.map(y => y === date.getFullYear());
    const complete = years.map((_, i) => i).filter(i => !partial[i]);
    const best = complete.reduce((b, i) => cites[i] > cites[b] ? i : b, complete[0]);
    const last5 = complete.slice(-5);
    const avg5 = Math.round(last5.reduce((s, i) => s + cites[i], 0) / last5.length);
    const today = date.toLocaleDateString(lang === "en" ? "en-GB" : lang, { day: "numeric", month: "short", year: "numeric" });
    return { a, years, cites, cumul, partial, best, last5, avg5, today, undated: Math.max(a.citedby - acc, 0) };
  }

  function render(D) {
    const a = D.a, n = D.years.length;
    root.querySelector(".cites-kpis").innerHTML = [
      [L.total, a.citedby, `${fmt(D.cumul[n - 1])} ${L.known}`, "main"],
      [L.y5, a.citedby5y, `${Math.round(100 * a.citedby5y / a.citedby)} % ${L.pct}`, ""],
      [L.h, a.hindex, "Google Scholar", ""],
      [L.i10, a.i10index, L.i10s, ""],
    ].map(([l, v, s, c]) => `<div class="cites-kpi ${c}"><div class="l">${l}</div><div class="v" data-to="${v}">${fmt(v)}</div><div class="s">${s}</div></div>`).join("");
    const chips = [`${L.best}: <b>${D.years[D.best]}</b> · <b>${fmt(D.cites[D.best])}</b> ${L.cites}`,
                   `${L.avg} ${D.years[D.last5[0]]}–${D.years[D.last5.at(-1)]}: <b>${fmt(D.avg5)}</b> ${L.perY}`];
    const ci = D.partial.indexOf(true);
    if (ci >= 0) chips.push(`${D.years[ci]} (${L.cur}): <b>${fmt(D.cites[ci])}</b> ${L.cites}`);
    root.querySelector(".cites-chips").innerHTML = chips.map(c => `<span>${c}</span>`).join("");
    root.querySelector(".cites-note").textContent = `${L.data} ${D.today} · ${L.src}`;
    root.querySelector("#cites-bars-t").textContent = L.bars;
    root.querySelector("#cites-bars-d").textContent = L.barsD;
    root.querySelector("#cites-cumul-t").textContent = L.cum;
    root.querySelector("#cites-cumul-d").textContent = L.cumD;
    // count-up
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.querySelectorAll("[data-to]").forEach(el => {
      const to = +el.dataset.to, t0 = performance.now(), dur = reduce ? 0 : 1400;
      const step = t => { const k = dur ? Math.min((t - t0) / dur, 1) : 1;
        el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    return reduce;
  }

  function charts(D, reduce) {
    const n = D.years.length, maxC = Math.max(...D.cites), tot = D.cumul[n - 1];
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const mix = (x, y, t) => "#" + hex(x).map((v, i) => Math.round(v + (hex(y)[i] - v) * t).toString(16).padStart(2, "0")).join("");
    const colors = D.cites.map((c, i) => { const col = mix(C.low, C.cyan, Math.sqrt(c / maxC)); return D.partial[i] ? col + "40" : col; });
    const hover = D.years.map((y, i) => {
      let s = `<b style="font-size:15px">${y}</b>${D.partial[i] ? ` <span style="color:${C.muted}">(${L.upTo} ${D.today})</span>` : ""}<br>` +
              `<span style="font-size:19px"><b>${fmt(D.cites[i])}</b></span> ${L.cites}`;
      if (i > 0) { const d = D.cites[i] - D.cites[i - 1]; s += `<br>${d >= 0 ? "▲" : "▼"} ${fmt(Math.abs(d))} ${L.vs} ${D.years[i - 1]}`; }
      return s + `<br>${L.accum}: ${fmt(D.cumul[i])} (${Math.round(100 * D.cumul[i] / tot)} %)`;
    });
    const labels = D.cites.map((c, i) => fmt(c) + (D.partial[i] ? "*" : ""));
    const narrow = innerWidth < 700;
    const axis = { color: C.muted, tickfont: { size: 11, color: C.muted }, linecolor: C.grid };
    const base = { paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", dragmode: false,
      font: { family: "Inter, system-ui, sans-serif", color: C.ink }, separators: L.sep[1] + L.sep[0],
      hoverlabel: { bgcolor: C.hover, bordercolor: C.cyan, align: "left", font: { family: "Inter, sans-serif", size: 13, color: C.ink } } };
    const cfg = { displaylogo: false, responsive: true, displayModeBar: false };
    const bars = document.getElementById("cites-bars");
    Plotly.newPlot(bars, [{
      type: "bar", x: D.years.map(String), y: D.cites.map(() => 0),
      marker: { color: colors, cornerradius: 4, line: { width: D.partial.map(p => p ? 2 : 0), color: C.cyan } },
      text: labels.map(() => ""), textposition: "outside", cliponaxis: false,
      textfont: { size: narrow ? 8 : 10, color: C.muted }, hovertext: hover, hoverinfo: "text",
    }], { ...base, bargap: 0.25, margin: { l: 44, r: 8, t: 20, b: 44 },
      xaxis: { ...axis, type: "category", showgrid: false, tickangle: -45, fixedrange: true },
      yaxis: { ...axis, gridcolor: C.grid, zeroline: false, range: [0, maxC * 1.15], tickformat: ",d", fixedrange: true } }, cfg)
    .then(() => {
      const show = () => { if (!narrow) Plotly.restyle(bars, { text: [labels] }); };
      if (reduce) return Plotly.restyle(bars, { y: [D.cites] }).then(show);
      Plotly.animate(bars, { data: [{ y: D.cites }], traces: [0] },
        { transition: { duration: 1100, easing: "cubic-out" }, frame: { duration: 1100, redraw: false } }).then(show);
    });
    Plotly.newPlot("cites-cumul", [{
      type: "scatter", mode: "lines", x: D.years.map(String), y: D.cumul,
      line: { color: C.cyan, width: 3, shape: "spline", smoothing: 0.6 }, fill: "tozeroy",
      fillgradient: { type: "vertical", colorscale: [[0, "rgba(56,189,248,0)"], [1, "rgba(56,189,248,0.33)"]] },
      hovertemplate: `<b>%{x}</b><br>%{y:,d} ${L.cites}<extra></extra>`,
    }], { ...base, showlegend: false, hovermode: "x", margin: { l: 52, r: 16, t: 8, b: 44 },
      xaxis: { ...axis, type: "category", showgrid: false, tickangle: -45, fixedrange: true },
      yaxis: { ...axis, gridcolor: C.grid, zeroline: false, rangemode: "tozero", tickformat: ",d", fixedrange: true } }, cfg);
  }

  fetch(root.dataset.src).then(r => r.json()).then(raw => {
    const D = build(raw);
    let started = false;
    const go = () => {
      if (started) return; started = true;
      const reduce = render(D);
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/plotly.js-dist-min@2.35.2/plotly.min.js";
      s.onload = () => charts(D, reduce);
      document.head.appendChild(s);
    };
    new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); go(); } },
      { rootMargin: "200px" }).observe(root);
  }).catch(() => { root.style.display = "none"; });
})();
