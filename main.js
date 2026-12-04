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

  // ---------- Reaction network canvas ----------
  const canvas = document.getElementById('network');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const colors = ['45,212,191', '56,189,248', '167,139,250', '251,191,36'];
  let W, H, DPR, nodes = [], edges = [], pulses = [];
  const mouse = { x: -9999, y: -9999 };

  function build() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    const count = Math.round(Math.min(90, Math.max(34, (W * H) / 16000)));
    nodes = [];
    for (let i = 0; i < count; i++) {
      nodes.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 2.2 + 1.4,
        c: colors[Math.floor(Math.random() * colors.length)],
        ph: Math.random() * Math.PI * 2,
      });
    }
    pulses = [];
  }

  function linkDist() { return Math.min(190, Math.max(130, W / 9)); }

  function frame(t) {
    ctx.clearRect(0, 0, W, H);
    const L = linkDist();

    // move
    for (const n of nodes) {
      if (!reduce) { n.x += n.vx; n.y += n.vy; }
      if (n.x < -20) n.x = W + 20; if (n.x > W + 20) n.x = -20;
      if (n.y < -20) n.y = H + 20; if (n.y > H + 20) n.y = -20;
      const dx = n.x - mouse.x, dy = n.y - mouse.y, d = Math.hypot(dx, dy);
      if (d < 140 && d > 0) { n.x += (dx / d) * 0.6; n.y += (dy / d) * 0.6; }
    }

    // edges
    edges = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < L) {
          const alpha = (1 - d / L) * 0.35;
          ctx.strokeStyle = `rgba(${a.c},${alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          edges.push([i, j]);
        }
      }
    }

    // reactive "trajectories" travelling along edges
    if (!reduce && edges.length && Math.random() < 0.08 && pulses.length < 26) {
      const e = edges[Math.floor(Math.random() * edges.length)];
      pulses.push({ a: e[0], b: e[1], p: 0, s: 0.008 + Math.random() * 0.012 });
    }
    pulses = pulses.filter((pl) => pl.p <= 1);
    for (const pl of pulses) {
      pl.p += pl.s;
      const a = nodes[pl.a], b = nodes[pl.b];
      const x = a.x + (b.x - a.x) * pl.p, y = a.y + (b.y - a.y) * pl.p;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 10);
      g.addColorStop(0, 'rgba(251,191,36,0.95)');
      g.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
    }

    // nodes
    for (const n of nodes) {
      const pulse = reduce ? 1 : 0.75 + 0.25 * Math.sin(t / 900 + n.ph);
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 5);
      g.addColorStop(0, `rgba(${n.c},${0.55 * pulse})`);
      g.addColorStop(1, `rgba(${n.c},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(${n.c},0.95)`;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
    }

    if (!reduce) requestAnimationFrame(frame);
  }

  const host = canvas.parentElement;
  host.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  host.addEventListener('mouseleave', () => { mouse.x = mouse.y = -9999; });

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 200); });
  build();
  requestAnimationFrame(frame);
})();
