{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  document.documentElement.classList.add('js');

  /* Which section you are in, and the axis line that draws itself */
  const links = $$('.side nav a');
  const spy = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) {
      for (const a of links) a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
    }
  }, { rootMargin: '-30% 0px -65% 0px' });
  $$('[data-spy]').forEach((s) => spy.observe(s));

  /* The profile scrolls away with the page; its links and the section list stay pinned while the photos pass under them */
  const pin = $('.pin'), pinFrom = $('.pin .contact');
  const stick = () => pin.style.setProperty('--stick', 18 - pinFrom.offsetTop + 'px');
  new ResizeObserver(stick).observe(pin);
  const draw = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); draw.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.head').forEach((h) => draw.observe(h));

  /* Skills */
  const skills = [
    ['SolidWorks', 'turret-cad', 'Every custom part of the laser turret, assembled around three reference axes that meet at one point.', 'turret', 'Laser turret'],
    ['Mill and lathe', 'parts', 'Parts for our ME 250 robot, including these wheel mounts and axles.', 'robot', 'Competition robot'],
    ['Drawings and GD&T', 'drawing', 'Dimensioned drawings with tolerances and hole callouts, each paired with a manufacturing plan.', 'robot', 'Competition robot'],
    ['First principles', 'robot-cad', 'Sizing this robot\u2019s drivetrain, starting from a free-body diagram of one wheel.', 'robot', 'Competition robot'],
    ['Siemens NX', 'battery-cad', 'The sliding battery housing for our electric race boat, plus its manufacturing drawings.', 'boat', 'Electric race boat'],
    ['Fusion 360', 'claw-cad', 'A servo-driven claw, split into pieces that fit our printer\u2019s bed.', 'earlier', 'FTC robotics claw'],
    ['3D printing', 'turret-built', 'The first version of this turret, and about ten versions of a robot claw in high school.', 'turret', 'Laser turret'],
    ['Soldering', 'drone-under', 'The power board and flight controller wiring on this quadcopter.', 'earlier', 'Autonomous quadcopter'],
    ['Framing and masonry', 'framing', 'A block course and the partition wall on top of it, plus deck supports and siding.', 'house', 'House repairs']
  ];
  const big = $('#big'), frame = $('#frame'), how = $('#how');
  let now = -1;
  const show = (i) => {
    if (i === now) return;
    now = i;
    $$('button', big).forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    const [name, img, text, id, project] = skills[i];
    const im = new Image();
    im.src = 'img/' + img + '.jpg';
    im.alt = name + ', ' + project;
    im.className = 'in2';
    const put = () => { if (now === i) frame.replaceChildren(im); };
    im.decode ? im.decode().then(put, put) : put();
    how.textContent = text + ' ';
    const a = document.createElement('a');
    a.href = '#' + id; a.textContent = project;
    how.append(a);
  };
  skills.forEach(([name], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = name;
    b.addEventListener('click', () => show(i));
    b.addEventListener('focus', () => show(i));
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(i); });
    big.append(b);
  });
  show(1);
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { skills.forEach((s) => { new Image().src = 'img/' + s[1] + '.jpg'; }); o.disconnect(); } }, { rootMargin: '400px' }).observe(big);

  /* Photo strip */
  const strip = $('#strip');
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => strip.scrollBy({ left: +b.dataset.go * strip.clientWidth * 0.7, behavior: calm.matches ? 'auto' : 'smooth' })));
  const film = $('#strip video');
  new IntersectionObserver((es) => { es[0].isIntersecting && !calm.matches ? film.play().catch(() => {}) : film.pause(); }, { threshold: 0.35 }).observe(film);
  film.addEventListener('click', () => (film.paused ? film.play() : film.pause()));

  /* Gear ratio chart. Motor: 6 V, 0.0031 N·m stall, 11,500 rpm free. Losses: 0.95 per mesh. */
  const motor = { free: 11500 };
  const ratios = [[12.7, 0.036], [38.2, 0.102], [114.7, 0.29], [344.2, 0.826]];
  const wheels = { rubber: { need: 0.286, r: 1.437 }, plastic: { need: 0.149, r: 1.5 } };
  const chart = $('#chart'), top = 1.15;
  const rows = ratios.map(([m, stall]) => ({ m, stall, free: motor.free / m }));
  chart.innerHTML = '<i></i><div class="needrow"><span></span></div>' + rows.map((r) => `<b>${Math.round(r.m)}:1</b><div class="track${r.m > 300 ? ' chosen' : ''}"><i class="need"></i><i class="fill"></i><span></span></div>`).join('');
  const setWheel = (w, grow) => {
    const { need, r } = wheels[w];
    $$('#wheel button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.w === w));
    const x = need / top * 100 + '%';
    $('.needrow span').style.left = x;
    $('.needrow span').textContent = `Needed: ${need.toFixed(3)} N\u00b7m`;
    $$('.track', chart).forEach((t, i) => {
      const s = rows[i].stall, v = s > need ? rows[i].free * (1 - need / s) * 2 * Math.PI / 60 * r : 0;
      $('.need', t).style.left = x;
      if (grow) $('.fill', t).style.width = s / top * 100 + '%';
      $('span', t).textContent = `${s.toFixed(3)} N\u00b7m, ` + (s < need ? 'stalls' : v < 0.5 ? `${v.toFixed(1)} in/s, close to stalled` : `${v.toFixed(1)} in/s`);
    });
  };
  $$('#wheel button').forEach((b) => b.addEventListener('click', () => setWheel(b.dataset.w, true)));
  setWheel('rubber', false);
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { setWheel($('#wheel [aria-pressed=true]').dataset.w, true); o.disconnect(); } }, { threshold: 0.4 }).observe(chart);

  /* Click a photo to see it full size */
  const box = $('#big-photo');
  document.addEventListener('click', (e) => {
    const z = e.target.closest('.zoom');
    if (z) { const i = $('img', z), b = $('img', box); b.src = i.currentSrc || i.src; b.alt = i.alt; box.showModal(); }
    else if (e.target === box || e.target.id === 'shut') box.close();
  });
}
