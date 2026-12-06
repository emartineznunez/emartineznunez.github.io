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

  // ---------- Potential energy surface: animated contour lines ----------
  const canvas = document.getElementById('network');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isHero = !!canvas.closest('.hero');
  let W = 0, H = 0, t = 0, tilt = 0, tiltTarget = 0, visible = true, raf = null;
  const CELL = 12;
  const LEVELS = [];
  for (let l = -0.92; l < 0.12; l += 0.08) LEVELS.push(l);

  function size() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // reactant well, product well and a third shallow well, joined by saddles
  function z(x, y) {
    const g = (x0, y0, w) => Math.exp(-((x - x0) * (x - x0) + (y - y0) * (y - y0)) / w);
    return -1.0 * g(-0.45, -0.1, 0.09) - 0.8 * g(0.4, 0.15, 0.12) - 0.55 * g(0.05, -0.55, 0.07)
      + 0.06 * Math.sin(3 * x + t) * Math.cos(3 * y - 0.7 * t);
  }

  function frame() {
    const wide = W > 760;
    const cx = W * (wide ? 0.70 : 0.5) + tilt * W * 0.15;
    const cy = H * (isHero ? (wide ? 0.52 : 0.62) : 0.55);
    const s = isHero ? Math.min(W * 0.40, H * 0.75) : Math.min(W * 0.34, H * 1.2);
    const rot = 0.35 + 0.06 * Math.sin(t * 0.15);
    return { cx, cy, s, c: Math.cos(rot), n: Math.sin(rot) };
  }
  const toDomain = (f, sx, sy) => {
    const u = (sx - f.cx) / f.s, v = (sy - f.cy) / f.s;
    return [u * f.c + v * f.n, -u * f.n + v * f.c];
  };
  const toScreen = (f, x, y) => [f.cx + (x * f.c - y * f.n) * f.s, f.cy + (x * f.n + y * f.c) * f.s];

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const f = frame();
    const nx = Math.ceil(W / CELL) + 1, ny = Math.ceil(H / CELL) + 1;
    const val = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const d = toDomain(f, i * CELL, j * CELL);
      val[j * nx + i] = z(d[0], d[1]);
    }
    ctx.lineWidth = 1;
    const k = isHero ? 1 : 0.8;
    LEVELS.forEach((L) => {
      const depth = Math.min(1, Math.max(0, -L));
      ctx.strokeStyle = `rgba(245,158,11,${((0.07 + 0.38 * depth) * k).toFixed(3)})`;
      ctx.beginPath();
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = val[j * nx + i], b = val[j * nx + i + 1], c = val[(j + 1) * nx + i + 1], d = val[(j + 1) * nx + i];
        const code = (a > L) | ((b > L) << 1) | ((c > L) << 2) | ((d > L) << 3);
        if (code === 0 || code === 15) continue;
        const x0 = i * CELL, y0 = j * CELL;
        const T = [x0 + CELL * (L - a) / (b - a), y0], R = [x0 + CELL, y0 + CELL * (L - b) / (c - b)];
        const B = [x0 + CELL * (L - d) / (c - d), y0 + CELL], Lf = [x0, y0 + CELL * (L - a) / (d - a)];
        const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
        switch (code) {
          case 1: case 14: seg(Lf, T); break;
          case 2: case 13: seg(T, R); break;
          case 3: case 12: seg(Lf, R); break;
          case 4: case 11: seg(R, B); break;
          case 6: case 9: seg(T, B); break;
          case 7: case 8: seg(Lf, B); break;
          case 5: seg(Lf, T); seg(R, B); break;
          case 10: seg(T, R); seg(Lf, B); break;
        }
      }
      ctx.stroke();
    });
    // a system crossing the saddle from one well to the other
    const p = (Math.sin(t * 0.5) + 1) / 2;
    const q = toScreen(f, -0.45 + 0.85 * p, -0.1 + 0.25 * p);
    ctx.fillStyle = 'rgba(254,243,199,0.95)';
    ctx.beginPath(); ctx.arc(q[0], q[1], 4.5, 0, Math.PI * 2); ctx.fill();
  }

  function loop() {
    t += 0.010;
    tilt += (tiltTarget - tilt) * 0.04;
    draw();
    raf = visible ? requestAnimationFrame(loop) : null;
  }

  const host = canvas.parentElement;
  host.addEventListener('mousemove', (e) => {
    const r = host.getBoundingClientRect();
    tiltTarget = ((e.clientX - r.left) / r.width - 0.5) * 0.2;
  });
  host.addEventListener('mouseleave', () => { tiltTarget = 0; });

  size();
  window.addEventListener('resize', () => { size(); draw(); });
  if (reduce) { draw(); return; }
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible && !raf) loop();
  }).observe(canvas);
  loop();
})();
