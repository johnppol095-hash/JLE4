/* ============================================================
   Jason Lauer Electrical — interactions
   ============================================================ */

/* ---------- 1. CUSTOM LOADER (home page only) ---------- */
(function loader(){
  const el   = document.getElementById('loader');
  const fill = document.getElementById('loaderFill');
  const pct  = document.getElementById('loaderPct');
  if (!el){ return; }                 // inner pages use the CSS top-bar loader
  document.body.classList.add('loading');

  const DURATION = 3200;              // total fill time — paced to the bolt animation
  const start = performance.now();

  function frame(now){
    const t = Math.min(1, (now - start) / DURATION);
    // easeInOutQuad for a smooth, deliberate "charging" feel
    const eased = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const p = Math.round(eased * 100);
    fill.style.width = p + '%';
    pct.textContent  = p + '%';
    if (t < 1){
      requestAnimationFrame(frame);
    } else {
      setTimeout(() => {
        el.classList.add('is-done');
        document.body.classList.remove('loading');
        revealInView();             // trigger any already-visible reveals
      }, 500);
    }
  }
  requestAnimationFrame(frame);
})();

/* ---------- 2. NAV ---------- */
const nav      = document.getElementById('nav');
const burger   = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');

window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 30);
});
burger.addEventListener('click', () => {
  burger.classList.toggle('open');
  navLinks.classList.toggle('open');
});
navLinks.querySelectorAll('a').forEach(a =>
  a.addEventListener('click', () => {
    burger.classList.remove('open');
    navLinks.classList.remove('open');
  })
);

/* ---------- 3. SCROLL REVEAL ---------- */
const revealEls = document.querySelectorAll('.reveal');
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
  });
}, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
revealEls.forEach(el => io.observe(el));

function revealInView(){
  revealEls.forEach(el => {
    if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in');
  });
}

/* ---------- 4. ANIMATED COUNTERS ---------- */
const counters = document.querySelectorAll('.stat__num');
const counterIO = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el     = e.target;
    const target = +el.dataset.count;
    const suffix = el.dataset.suffix || '';
    let cur = 0;
    const step = Math.max(1, target / 40);
    const run = setInterval(() => {
      cur += step;
      if (cur >= target){ cur = target; clearInterval(run); }
      el.textContent = Math.floor(cur) + suffix;
    }, 28);
    counterIO.unobserve(el);
  });
}, { threshold: 0.6 });
counters.forEach(c => counterIO.observe(c));

/* ---------- 5. HERO SPARK PARTICLES ---------- */
(function sparks(){
  const canvas = document.getElementById('sparkCanvas');
  if (!canvas) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  const ctx = canvas.getContext('2d');
  let w, h, particles, mouse = { x: -999, y: -999 };

  function size(){
    w = canvas.width  = canvas.offsetWidth;
    h = canvas.height = canvas.offsetHeight;
  }
  function make(){
    const count = Math.min(90, Math.floor(w / 16));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - .5) * .4,
      vy: (Math.random() - .5) * .4,
      r: Math.random() * 1.8 + .6
    }));
  }
  size(); make();
  window.addEventListener('resize', () => { size(); make(); });
  canvas.parentElement.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });
  canvas.parentElement.addEventListener('mouseleave', () => { mouse.x = mouse.y = -999; });

  function frame(){
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < particles.length; i++){
      const p = particles[i];
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(31,224,106,.7)';
      ctx.fill();

      // link nearby particles
      for (let j = i + 1; j < particles.length; j++){
        const q = particles[j];
        const dx = p.x - q.x, dy = p.y - q.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 120){
          ctx.beginPath();
          ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(89,255,176,${(1 - dist / 120) * .25})`;
          ctx.lineWidth = .6;
          ctx.stroke();
        }
      }
      // link to cursor — "electric" pull
      const mdx = p.x - mouse.x, mdy = p.y - mouse.y;
      const mdist = Math.hypot(mdx, mdy);
      if (mdist < 160){
        ctx.beginPath();
        ctx.moveTo(p.x, p.y); ctx.lineTo(mouse.x, mouse.y);
        ctx.strokeStyle = `rgba(31,224,106,${(1 - mdist / 160) * .5})`;
        ctx.lineWidth = .8;
        ctx.stroke();
        p.x -= mdx * .003; p.y -= mdy * .003;
      }
    }
    requestAnimationFrame(frame);
  }
  frame();
})();

/* ---------- 6. CONTACT FORM (Web3Forms) ---------- */
const form = document.getElementById('contactForm');
if (form){
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.checkValidity()){ form.reportValidity(); return; }

    const btn = form.querySelector('button');
    const note = document.getElementById('formNote');
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Sending…';

    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: new FormData(form)
      });
      const data = await res.json();

      if (res.ok && data.success){
        note.textContent = '✔ Thanks! Your message is on its way, we\'ll respond fast.';
        note.hidden = false;
        btn.textContent = '✔ Request Sent';
        setTimeout(() => { form.reset(); btn.textContent = original; btn.disabled = false; }, 2500);
      } else {
        throw new Error(data.message || 'Submission failed');
      }
    } catch (err){
      note.textContent = '⚠ Sorry, that didn\'t send. Please call 724-333-6281 or email Lauerj321@gmail.com.';
      note.hidden = false;
      btn.textContent = original;
      btn.disabled = false;
    }
  });
}

/* ---------- 7. FAQ ACCORDION ---------- */
document.querySelectorAll('.faq__item').forEach(item => {
  const q = item.querySelector('.faq__q');
  const a = item.querySelector('.faq__a');
  q.addEventListener('click', () => {
    const isOpen = item.classList.contains('open');
    // close others
    document.querySelectorAll('.faq__item.open').forEach(o => {
      if (o !== item){ o.classList.remove('open'); o.querySelector('.faq__a').style.maxHeight = null; }
    });
    item.classList.toggle('open', !isOpen);
    a.style.maxHeight = isOpen ? null : a.scrollHeight + 'px';
  });
});

/* ---------- 7b. SERVICES "SHOW MORE" ---------- */
(function showMore(){
  const btn = document.getElementById('svcMore');
  if (!btn) return;
  const grid = document.querySelector('.services__grid');
  btn.addEventListener('click', () => {
    const expanded = grid.classList.toggle('is-expanded');
    btn.setAttribute('aria-expanded', expanded);
    btn.textContent = expanded ? 'Show less' : 'Show more services';
    // make newly shown cards visible (the reveal observer already ran)
    if (expanded){
      grid.querySelectorAll('.service-link.is-extra').forEach(el => el.classList.add('in'));
    }
  });
})();

/* ---------- 8. ACTIVE NAV LINK ---------- */
(function activeNav(){
  const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  document.querySelectorAll('.nav__links a').forEach(a => {
    const href = (a.getAttribute('href') || '').toLowerCase();
    if (href === page) a.classList.add('active');
  });
})();

/* ---------- 9. YEAR ---------- */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
