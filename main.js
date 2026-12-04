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

  // ---------- 3D potential energy surface (wireframe) ----------
  const canvas = document.getElementById('network');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isHero = !!canvas.closest('.hero');
  let W = 0, H = 0, t = 0, tilt = 0, tiltTarget = 0, visible = true, raf = null;
  const N = 36;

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
      + 0.10 * Math.sin(3 * x + t) * Math.cos(3 * y - 0.7 * t);
  }

  function project(x, y, h) {
    const wide = W > 760;
    const cx = W * (isHero ? (wide ? 0.72 : 0.5) : (wide ? 0.72 : 0.5));
    const cy = H * (isHero ? (wide ? 0.74 : 0.62) : 0.58);
    const s = isHero ? Math.min(W * 0.42, H * 0.8) : Math.min(W * 0.36, H * 1.1);
    const rot = 0.55 + 0.08 * Math.sin(t * 0.15) + tilt;
    const xr = x * Math.cos(rot) - y * Math.sin(rot);
    const yr = x * Math.sin(rot) + y * Math.cos(rot);
    return [cx + xr * s, cy + yr * s * 0.45 - h * s * 0.32];
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    const base = isHero ? 0.07 : 0.06, extra = isHero ? 0.20 : 0.16;
    for (let dir = 0; dir < 2; dir++) {
      for (let i = 0; i <= N; i++) {
        const u = -1 + (2 * i) / N;
        let depth = 0;
        ctx.beginPath();
        for (let j = 0; j <= N; j++) {
          const v = -1 + (2 * j) / N;
          const x = dir ? u : v, y = dir ? v : u, h = z(x, y);
          depth += h;
          const p = project(x, y, h);
          if (j === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        }
        const alpha = base + extra * Math.min(1, (-depth / N) * 1.6);
        ctx.strokeStyle = `rgba(56,189,248,${alpha.toFixed(3)})`;
        ctx.stroke();
      }
    }
    // a system crossing the saddle from one well to the other
    const p = (Math.sin(t * 0.5) + 1) / 2;
    const px = -0.45 + 0.85 * p, py = -0.1 + 0.25 * p;
    const q = project(px, py, z(px, py) + 0.03);
    ctx.fillStyle = 'rgba(251,191,36,0.95)';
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
    tiltTarget = ((e.clientX - r.left) / r.width - 0.5) * 0.35;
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
