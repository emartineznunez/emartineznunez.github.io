/* ==========================================================
   Interactive AutoMeKin network: formic acid (low-level)
   Data in window.FA (energies, geometries, normal modes, kinetics)
   ========================================================== */
(function () {
  const D = window.FA;
  if (!D) return;
  const S = D.species;

  const LANG = (document.documentElement.lang || 'en').slice(0, 2);
  const I18N = {
    en: {
      MIN1: ['trans-HCOOH', 'Global minimum: trans (Z) formic acid.'],
      MIN2: ['cis-HCOOH', 'cis (E) conformer of formic acid.'],
      MIN3: ['HOCOH', 'Dihydroxycarbene, most stable conformer.'],
      MIN4: ['HOCOH', 'Dihydroxycarbene, higher-energy conformer.'],
      TS1: ['OH torsion', 'trans ⇌ cis isomerization of formic acid.'],
      TS2: ['OH torsion', 'Conformational change in dihydroxycarbene.'],
      TS3: ['H transfer', 'Degenerate hydrogen shift between the two oxygens.'],
      TS4: ['Dehydration', 'Formic acid → CO + H₂O. The dominant channel.'],
      TS5: ['1,2-H shift', 'H migrates from C to O, forming dihydroxycarbene.'],
      PR1: ['CO + H₂O', 'Dehydration products.'],
      products: 'Products', imag: 'Imaginary freq.', lowest: 'Lowest freq.', freq: 'Frequency',
      mTS: 'Animating the imaginary mode: the reaction coordinate', mMIN: 'Animating the lowest-frequency vibration',
      mPR: 'Separated products', energy: 'Energy (kcal/mol)', time: 'Time (ps)', pop: 'Population',
    },
    es: {
      MIN1: ['trans-HCOOH', 'Mínimo global: ácido fórmico trans (Z).'],
      MIN2: ['cis-HCOOH', 'Confórmero cis (E) del ácido fórmico.'],
      MIN3: ['HOCOH', 'Dihidroxicarbeno, confórmero más estable.'],
      MIN4: ['HOCOH', 'Dihidroxicarbeno, confórmero de mayor energía.'],
      TS1: ['Torsión del OH', 'Isomerización trans ⇌ cis del ácido fórmico.'],
      TS2: ['Torsión del OH', 'Cambio conformacional del dihidroxicarbeno.'],
      TS3: ['Transferencia de H', 'Desplazamiento degenerado de un hidrógeno entre los dos oxígenos.'],
      TS4: ['Deshidratación', 'Ácido fórmico → CO + H₂O. El canal dominante.'],
      TS5: ['Desplazamiento 1,2 de H', 'El H migra del C al O y se forma el dihidroxicarbeno.'],
      PR1: ['CO + H₂O', 'Productos de la deshidratación.'],
      products: 'Productos', imag: 'Frec. imaginaria', lowest: 'Frec. más baja', freq: 'Frecuencia',
      mTS: 'Animando el modo imaginario: la coordenada de reacción', mMIN: 'Animando la vibración de menor frecuencia',
      mPR: 'Productos separados', energy: 'Energía (kcal/mol)', time: 'Tiempo (ps)', pop: 'Población',
    },
    gl: {
      MIN1: ['trans-HCOOH', 'Mínimo global: ácido fórmico trans (Z).'],
      MIN2: ['cis-HCOOH', 'Confórmero cis (E) do ácido fórmico.'],
      MIN3: ['HOCOH', 'Dihidroxicarbeno, confórmero máis estable.'],
      MIN4: ['HOCOH', 'Dihidroxicarbeno, confórmero de maior enerxía.'],
      TS1: ['Torsión do OH', 'Isomerización trans ⇌ cis do ácido fórmico.'],
      TS2: ['Torsión do OH', 'Cambio conformacional do dihidroxicarbeno.'],
      TS3: ['Transferencia de H', 'Desprazamento dexenerado dun hidróxeno entre os dous osíxenos.'],
      TS4: ['Deshidratación', 'Ácido fórmico → CO + H₂O. A canle dominante.'],
      TS5: ['Desprazamento 1,2 de H', 'O H migra do C ao O e fórmase o dihidroxicarbeno.'],
      PR1: ['CO + H₂O', 'Produtos da deshidratación.'],
      products: 'Produtos', imag: 'Frec. imaxinaria', lowest: 'Frec. máis baixa', freq: 'Frecuencia',
      mTS: 'Animando o modo imaxinario: a coordenada de reacción', mMIN: 'Animando a vibración de menor frecuencia',
      mPR: 'Produtos separados', energy: 'Enerxía (kcal/mol)', time: 'Tempo (ps)', pop: 'Poboación',
    },
  };
  const L = I18N[LANG] || I18N.en;
  const INFO = {};
  for (const k of ['MIN1', 'MIN2', 'MIN3', 'MIN4', 'TS1', 'TS2', 'TS3', 'TS4', 'TS5', 'PR1']) INFO[k] = { name: L[k][0], desc: L[k][1] };

  // Layout of the energy diagram (x slot for each species)
  const SLOT = { PR1: 0, TS4: 1, MIN1: 2, TS1: 3, MIN2: 4, TS5: 5, MIN4: 6, TS2: 7, MIN3: 8, TS3: 2 };
  const LINKS = [['PR1', 'TS4'], ['TS4', 'MIN1'], ['MIN1', 'TS1'], ['TS1', 'MIN2'], ['MIN2', 'TS5'],
                 ['TS5', 'MIN4'], ['MIN4', 'TS2'], ['TS2', 'MIN3']];

  const svg = document.getElementById('fa-diagram');
  const NS = 'http://www.w3.org/2000/svg';
  const W = 860, H = 500, PADL = 60, PADR = 20, PADT = 30, PADB = 40;
  const EMIN = -15, EMAX = 66;
  const xs = (slot) => PADL + 40 + slot * ((W - PADL - PADR - 80) / 8);
  const ys = (e) => PADT + (EMAX - e) / (EMAX - EMIN) * (H - PADT - PADB);
  const HALF = 26;
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(n);
    return n;
  };
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

  // axis
  el('line', { x1: PADL, y1: PADT - 10, x2: PADL, y2: H - PADB, class: 'fa-axis' });
  for (let e = -10; e <= 60; e += 10) {
    el('line', { x1: PADL - 5, y1: ys(e), x2: PADL, y2: ys(e), class: 'fa-axis' });
    el('line', { x1: PADL, y1: ys(e), x2: W - PADR, y2: ys(e), class: 'fa-grid' });
    const t = el('text', { x: PADL - 10, y: ys(e) + 4, class: 'fa-tick', 'text-anchor': 'end' });
    t.textContent = e;
  }
  const yl = el('text', { x: 16, y: H / 2, class: 'fa-tick', transform: `rotate(-90 16 ${H / 2})`, 'text-anchor': 'middle' });
  yl.textContent = L.energy;

  // connections
  const linkEls = [];
  for (const [a, b] of LINKS) {
    const xa = xs(SLOT[a]), xb = xs(SLOT[b]);
    const [l, r] = xa < xb ? [a, b] : [b, a];
    const line = el('line', {
      x1: xs(SLOT[l]) + HALF, y1: ys(S[l].E), x2: xs(SLOT[r]) - HALF, y2: ys(S[r].E), class: 'fa-link',
    });
    linkEls.push({ a, b, line });
  }
  // TS3: degenerate loop above MIN1
  const x1 = xs(SLOT.MIN1), y1 = ys(S.MIN1.E), y3 = ys(S.TS3.E);
  const loop = el('path', {
    d: `M ${x1 - HALF} ${y1} Q ${x1 - HALF - 18} ${(y1 + y3) / 2} ${x1 - HALF / 2} ${y3} M ${x1 + HALF / 2} ${y3} Q ${x1 + HALF + 18} ${(y1 + y3) / 2} ${x1 + HALF} ${y1}`,
    class: 'fa-link', fill: 'none',
  });
  linkEls.push({ a: 'MIN1', b: 'TS3', line: loop });

  // levels
  const levelEls = {};
  for (const k in S) {
    const s = S[k];
    const x = xs(SLOT[k]), y = ys(s.E);
    const g = el('g', { class: `fa-level fa-${s.kind}`, tabindex: 0 });
    el('rect', { x: x - HALF - 6, y: y - 26, width: 2 * HALF + 12, height: 44, fill: 'transparent' }, g);
    el('line', { x1: x - HALF, y1: y, x2: x + HALF, y2: y, class: 'fa-bar' }, g);
    const lab = el('text', { x, y: y - 9, 'text-anchor': 'middle', class: 'fa-lab' }, g);
    lab.textContent = k === 'PR1' ? 'CO+H₂O' : k;
    const en = el('text', { x, y: y + 15, 'text-anchor': 'middle', class: 'fa-en' }, g);
    en.textContent = s.E.toFixed(1);
    g.addEventListener('mouseenter', () => select(k));
    g.addEventListener('click', () => select(k));
    g.addEventListener('focus', () => select(k));
    levelEls[k] = g;
  }

  // ---------- Molecule viewer ----------
  const cv = document.getElementById('fa-mol');
  const ctx = cv.getContext('2d');
  const RAD = { H: 0.31, C: 0.76, O: 0.66 };
  const COL = { H: ['#e7e5e4'], C: ['#78716c'], O: ['#ef4444'] };
  const SIZE = { H: 0.26, C: 0.42, O: 0.40 };
  let cur = null, center = [0, 0, 0], amp = 0, scale = 60;

  function select(k) {
    cur = k;
    for (const n in levelEls) levelEls[n].classList.toggle('active', n === k);
    for (const L of linkEls) L.line.classList.toggle('active', L.a === k || L.b === k);
    const s = S[k], inf = INFO[k];
    document.getElementById('fa-name').textContent = (k === 'PR1' ? L.products : k) + ' · ' + inf.name;
    document.getElementById('fa-desc').textContent = inf.desc;
    document.getElementById('fa-E').textContent = s.E.toFixed(1) + ' kcal/mol';
    const fr = document.getElementById('fa-freq');
    const fl = document.getElementById('fa-freq-l');
    if (s.kind === 'ts') { fl.textContent = L.imag; fr.textContent = Math.abs(s.freq[0]).toFixed(0) + 'i cm⁻¹'; }
    else if (s.freq) { fl.textContent = L.lowest; fr.textContent = s.freq[0].toFixed(0) + ' cm⁻¹'; }
    else { fl.textContent = L.freq; fr.textContent = '—'; }
    document.getElementById('fa-mode').textContent =
      s.kind === 'ts' ? L.mTS : s.kind === 'min' ? L.mMIN : L.mPR;
    // centre and scale
    const at = s.atoms;
    center = [0, 1, 2].map((i) => at.reduce((a, r) => a + r[i + 1], 0) / at.length);
    let R = 0;
    for (const a of at) R = Math.max(R, Math.hypot(a[1] - center[0], a[2] - center[1], a[3] - center[2]) + SIZE[a[0]]);
    scale = (Math.min(cv.width, cv.height) / 2 - 18) / Math.max(R, 1.6);
    if (s.mode) {
      const m = Math.max(...s.mode.map((v) => Math.hypot(v[0], v[1], v[2])));
      amp = (s.kind === 'ts' ? 0.45 : 0.12) / m;
    } else amp = 0;
  }

  function fit() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    if (cur) select(cur);
  }
  window.addEventListener('resize', fit);

  function draw(t) {
    requestAnimationFrame(draw);
    if (!cur) return;
    const s = S[cur];
    const ph = Math.sin(t / 420);
    const rot = 0.45 * Math.sin(t / 2600);        // gentle rocking for 3D feel
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const pts = s.atoms.map((a, i) => {
      let x = a[1] - center[0], y = a[2] - center[1], z = a[3] - center[2];
      if (s.mode) { x += amp * ph * s.mode[i][0]; y += amp * ph * s.mode[i][1]; z += amp * ph * s.mode[i][2]; }
      const X = x * cr + z * sr, Z = -x * sr + z * cr;
      return { el: a[0], x: X, y, z: Z };
    });
    ctx.clearRect(0, 0, cv.width, cv.height);
    const cx = cv.width / 2, cy = cv.height / 2;
    const P = (p) => [cx + p.x * scale, cy - p.y * scale];
    // bonds
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), r0 = RAD[a.el] + RAD[b.el];
      let style = null;
      if (d < 1.18 * r0) style = 'full';
      else if (s.kind === 'ts' && d < 1.55 * r0) style = 'partial';
      if (!style) continue;
      const [x1, y1] = P(a), [x2, y2] = P(b);
      ctx.lineCap = 'round';
      if (style === 'full') {
        const multi = (a.el !== 'H' && b.el !== 'H' && d < 0.88 * r0) ? 2 : 1;
        const nx = -(y2 - y1), ny = x2 - x1, nl = Math.hypot(nx, ny) || 1;
        for (let k = 0; k < multi; k++) {
          const off = multi === 2 ? (k - 0.5) * 0.11 * scale : 0;
          ctx.strokeStyle = '#a8a29e'; ctx.lineWidth = 0.11 * scale; ctx.setLineDash([]);
          ctx.beginPath(); ctx.moveTo(x1 + nx / nl * off, y1 + ny / nl * off); ctx.lineTo(x2 + nx / nl * off, y2 + ny / nl * off); ctx.stroke();
        }
      } else {
        ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 0.07 * scale; ctx.setLineDash([0.12 * scale, 0.12 * scale]);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    // atoms (back to front)
    for (const p of [...pts].sort((a, b) => a.z - b.z)) {
      const [x, y] = P(p), r = SIZE[p.el] * scale;
      ctx.fillStyle = COL[p.el][0]; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.04 * scale; ctx.stroke();
    }
  }

  fit();
  select('TS4');
  requestAnimationFrame(draw);

  // ---------- Kinetics plot ----------
  const kp = document.getElementById('fa-kin');
  if (kp) {
    const KW = 520, KH = 260, L = 48, R = 14, T = 14, B = 40;
    kp.setAttribute('viewBox', `0 0 ${KW} ${KH}`);
    const kel = (tag, a) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); kp.appendChild(n); return n; };
    const lx = (t) => L + (Math.log10(t) + 4) / 5 * (KW - L - R);    // 1e-4 .. 10 ps
    const ly = (f) => T + (1 - f) * (KH - T - B);
    for (let p = -4; p <= 1; p++) {
      kel('line', { x1: lx(10 ** p), y1: T, x2: lx(10 ** p), y2: KH - B, class: 'fa-grid' });
      const t = kel('text', { x: lx(10 ** p), y: KH - B + 16, 'text-anchor': 'middle', class: 'fa-tick' });
      t.textContent = p === 0 ? '1' : p === 1 ? '10' : `10${['⁻⁴', '⁻³', '⁻²', '⁻¹'][p + 4]}`;
    }
    for (const f of [0, 0.5, 1]) {
      kel('line', { x1: L, y1: ly(f), x2: KW - R, y2: ly(f), class: 'fa-grid' });
      const t = kel('text', { x: L - 8, y: ly(f) + 4, 'text-anchor': 'end', class: 'fa-tick' }); t.textContent = f;
    }
    const xt = kel('text', { x: (KW + L) / 2, y: KH - 6, 'text-anchor': 'middle', class: 'fa-tick' }); xt.textContent = L.time;
    const yt = kel('text', { x: 12, y: (KH - B) / 2, transform: `rotate(-90 12 ${(KH - B) / 2})`, 'text-anchor': 'middle', class: 'fa-tick' }); yt.textContent = L.pop;
    const series = [[1, '#fb923c'], [2, '#d4a373'], [3, '#fef3c7']];
    const paths = [];
    for (const [col, color] of series) {
      const pts = D.kin.filter((r) => r[0] > 0).map((r) => `${lx(Math.max(r[0], 1e-4)).toFixed(1)},${ly(r[col] / 1000).toFixed(1)}`);
      pts.unshift(`${lx(1e-4).toFixed(1)},${ly(D.kin[0][col] / 1000).toFixed(1)}`);
      const p = kel('polyline', { points: pts.join(' '), fill: 'none', stroke: color, 'stroke-width': 2.6, 'stroke-linejoin': 'round', class: 'fa-kline' });
      paths.push(p);
    }
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        paths.forEach((p) => {
          const len = p.getTotalLength();
          p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
          p.getBoundingClientRect();
          p.style.transition = 'stroke-dashoffset 2.4s ease'; p.style.strokeDashoffset = 0;
        });
        io.disconnect();
      });
    }, { threshold: 0.4 });
    io.observe(kp);
  }
})();
