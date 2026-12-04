/* ==========================================================
   Shared scripts: animated reaction-network background,
   navigation, scroll reveals, card glow
   ========================================================== */
(function () {
  // ---------- Navigation ----------
  const nav = document.querySelector('.nav');
  const onScroll = () => nav && nav.classList.toggle('scrolled', window.scrollY > 30);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) toggle.addEventListener('click', () => links.classList.toggle('open'));

  // ---------- Reveal on scroll ----------
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

  // ---------- Card spotlight ----------
  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  // ---------- Year ----------
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  // ---------- Potential energy surface (animated contour lines) ----------
  const canvas = document.getElementById('network');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W, H, DPR, NX, NY, CELL, grid;
  const mouse = { x: -1, y: -1, on: false };

  // Gaussian wells (negative) and hills (positive) that drift slowly
  const terms = [
    { a: -1.0, s: 0.20, x: 0.22, y: 0.40, fx: 0.11, fy: 0.07, px: 0.0 },
    { a: -0.8, s: 0.17, x: 0.70, y: 0.62, fx: 0.08, fy: 0.12, px: 1.7 },
    { a: -0.6, s: 0.14, x: 0.52, y: 0.22, fx: 0.13, fy: 0.09, px: 3.1 },
    { a: 0.55, s: 0.16, x: 0.45, y: 0.55, fx: 0.09, fy: 0.10, px: 4.2 },
    { a: -0.7, s: 0.18, x: 0.90, y: 0.25, fx: 0.07, fy: 0.08, px: 5.3 },
    { a: 0.45, s: 0.20, x: 0.10, y: 0.85, fx: 0.10, fy: 0.06, px: 2.4 },
  ];

  function build() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    CELL = Math.max(10, Math.round(Math.min(W, 1600) / 110));
    NX = Math.ceil(W / CELL) + 1; NY = Math.ceil(H / CELL) + 1;
    grid = new Float32Array(NX * NY);
  }

  function field(t) {
    const asp = W / H;
    const ts = terms.map((q) => ({
      a: q.a, s2: 2 * q.s * q.s,
      x: q.x + 0.06 * Math.sin(t * q.fx + q.px), y: q.y + 0.06 * Math.cos(t * q.fy + q.px),
    }));
    const mx = mouse.x / W, my = mouse.y / H;
    for (let j = 0; j < NY; j++) {
      const y = (j * CELL) / H;
      for (let i = 0; i < NX; i++) {
        const x = (i * CELL) / W;
        let v = 0;
        for (const q of ts) {
          const dx = (x - q.x) * asp, dy = y - q.y;
          v += q.a * Math.exp(-(dx * dx + dy * dy) / q.s2);
        }
        if (mouse.on) {
          const dx = (x - mx) * asp, dy = y - my;
          v -= 0.35 * Math.exp(-(dx * dx + dy * dy) / 0.012);
        }
        grid[j * NX + i] = v;
      }
    }
  }

  // marching squares for one level
  function contour(level) {
    ctx.beginPath();
    for (let j = 0; j < NY - 1; j++) {
      for (let i = 0; i < NX - 1; i++) {
        const a = grid[j * NX + i], b = grid[j * NX + i + 1];
        const c = grid[(j + 1) * NX + i + 1], d = grid[(j + 1) * NX + i];
        let k = 0;
        if (a > level) k |= 8; if (b > level) k |= 4; if (c > level) k |= 2; if (d > level) k |= 1;
        if (k === 0 || k === 15) continue;
        const x = i * CELL, y = j * CELL;
        const top = [x + CELL * (level - a) / (b - a), y];
        const right = [x + CELL, y + CELL * (level - b) / (c - b)];
        const bottom = [x + CELL * (level - d) / (c - d), y + CELL];
        const left = [x, y + CELL * (level - a) / (d - a)];
        const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
        switch (k) {
          case 1: case 14: seg(left, bottom); break;
          case 2: case 13: seg(bottom, right); break;
          case 3: case 12: seg(left, right); break;
          case 4: case 11: seg(top, right); break;
          case 5: seg(left, top); seg(bottom, right); break;
          case 6: case 9: seg(top, bottom); break;
          case 7: case 8: seg(left, top); break;
          case 10: seg(left, bottom); seg(top, right); break;
        }
      }
    }
    ctx.stroke();
  }

  const LEVELS = [];
  for (let v = -1.05; v <= 0.6; v += 0.075) LEVELS.push(v);

  function draw(t) {
    field(t);
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    for (const lv of LEVELS) {
      // deep wells: teal, high ground: violet; faint overall
      const f = (lv + 1.05) / 1.65;
      const r = Math.round(45 + f * 122), g = Math.round(212 - f * 73), b = Math.round(191 + f * 59);
      const alpha = lv < -0.6 ? 0.32 : 0.16;
      ctx.strokeStyle = `rgba(${r},${g},${b},${alpha})`;
      contour(lv);
    }
  }

  let last = 0, visible = true;
  function loop(now) {
    if (visible && now - last > 50) { draw(now / 1000); last = now; }   // ~20 fps, very slow drift
    if (!reduce) requestAnimationFrame(loop);
  }

  const host = canvas.parentElement;
  host.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true;
  });
  host.addEventListener('mouseleave', () => { mouse.on = false; });
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(canvas);

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { build(); draw(performance.now() / 1000); }, 200); });
  build();
  draw(0);
  if (!reduce) requestAnimationFrame(loop);
})();
