// 'hero'   : whole logo flies into the left hero panel
// 'header' : globe flies to the top-left of the header
// 'fade'   : loading screen fades out, logo already in the hero
const MODE = 'hero';

const $ = (s) => document.querySelector(s);
const backdrop = $('#splash-backdrop');
const logo = $('#flying-logo');
const globe = $('#globe-container');
const anchor = $('#hero-logo-anchor');
const site = $('#main-site');
const topRow = logo;
const COLORS = ['#199AD6', '#F48120', '#E61E4D'];
let tl, slot, docked = false;

if (MODE === 'header') {
  slot = document.createElement('span');
  slot.style.cssText = 'display:block;width:40px;height:40px;flex-shrink:0';
  $('.nav-brand').prepend(slot);
}

// Size the hero anchor to the scaled logo. An empty div has zero height.
function fitAnchor() {
  const s = Math.min(anchor.clientWidth / logo.offsetWidth, 1);
  anchor.style.height = `${logo.offsetHeight * s}px`;
  return s;
}

function dockInHero() {
  const width = logo.offsetWidth;
  const s = fitAnchor();
  anchor.appendChild(logo);
  gsap.set(logo, {
    position: 'absolute', top: 0, left: '50%', width, maxWidth: 'none',
    xPercent: -50, yPercent: 0, x: 0, y: 0, scale: s, transformOrigin: '50% 0'
  });
  anchor.style.position = 'relative';
  docked = true;
}

function reset() {
  if (tl) tl.kill();
  docked = false;
  window.scrollTo(0, 0);
  topRow.appendChild(globe);
  document.body.appendChild(logo);
  gsap.set([logo, globe, '.globe-node', '.globe-layer', '.anim-text', '.anim-banner'], { clearProps: 'all' });
  anchor.style.height = '';
  gsap.set(logo, { xPercent: -50, yPercent: -50, x: 0, y: 0 });
  gsap.set(backdrop, { display: 'block', opacity: 1 });
  gsap.set(site, { opacity: 0, visibility: 'hidden' });
}

function play() {
  reset();

  // Start with the globe large and centred on screen.
  gsap.set(globe, {
    x: logo.offsetWidth / 2 - (globe.offsetLeft + globe.offsetWidth / 2),
    y: logo.offsetHeight / 2 - (globe.offsetTop + globe.offsetHeight / 2),
    scale: 1.7
  });
  gsap.set('.anim-text', { opacity: 0, y: 14 });
  gsap.set('.anim-banner', { opacity: 0, clipPath: 'inset(0 100% 0 0)' });
  gsap.set('.globe-layer', { '--p': '0deg' });

  tl = gsap.timeline();

  tl.fromTo('.globe-node',
    {
      x: () => gsap.utils.random(-90, 90),
      y: () => gsap.utils.random(-90, 90),
      scale: 0, transformOrigin: '50% 50%'
    },
    { scale: 1, duration: 0.45, stagger: 0.07, ease: 'back.out(2)' });

  COLORS.forEach((color, i) => {
    const at = 0.9 + i * 0.55;
    const nodes = document.querySelectorAll(`.globe-node[fill="${color}"]`);
    const arcs = document.querySelectorAll(`.globe-layer[data-color="${color}"]`);
    tl.to(nodes, { x: 0, y: 0, duration: 0.7, ease: 'power3.inOut' }, at)
      .to(arcs, { '--p': '360deg', duration: 0.8, ease: 'power2.inOut' }, at + 0.55);
  });


  tl.to(globe, { x: 0, y: 0, scale: 1, duration: 0.75, ease: 'power3.inOut' }, '+=0.25')
    .to('.anim-text', { opacity: 1, y: 0, duration: 0.5, stagger: 0.09 }, '-=0.35')
    .to('.anim-banner', {
      opacity: 1,
      clipPath: 'inset(0 0% 0 0)',
      duration: 0.55
    }, '-=0.3')
    .add(exit, '+=0.5');
}


function exit() {
  gsap.set(site, { visibility: 'visible' });
  const hide = () => gsap.set(backdrop, { display: 'none' });

  if (MODE === 'fade') {
    tl = gsap.timeline()
      .to([logo, backdrop], { opacity: 0, duration: 0.5 })
      .add(() => { hide(); dockInHero(); })
      .to([site, logo], { opacity: 1, duration: 0.6 });
    return;
  }

  if (MODE === 'header') {
    const from = globe.getBoundingClientRect();
    const to = slot.getBoundingClientRect();
    tl = gsap.timeline({
      onComplete: () => {
        slot.appendChild(globe);
        gsap.set(globe, { clearProps: 'all' });
        gsap.set(globe, { position: 'relative', left: 0, top: 0, width: '100%' });
        gsap.set(logo, { display: 'none' });
        hide();
      }
    })
      .to(['.anim-text', '.anim-banner'], { opacity: 0, duration: 0.3 })
      .to(globe, {
        x: to.left + to.width / 2 - (from.left + from.width / 2),
        y: to.top + to.height / 2 - (from.top + from.height / 2),
        scale: to.width / from.width,
        duration: 0.95, ease: 'power3.inOut'
      }, 0.15)
      .to([backdrop, site], { opacity: (i) => i, duration: 0.75 }, 0.3);
    return;
  }

  const s = fitAnchor();
  const from = logo.getBoundingClientRect();
  const to = anchor.getBoundingClientRect();
  tl = gsap.timeline({ onComplete: () => { dockInHero(); hide(); } })
    .to(logo, {
      x: to.left + to.width / 2 - (from.left + from.width / 2),
      y: to.top + to.height / 2 - (from.top + from.height / 2),
      scale: s, duration: 0.95, ease: 'power3.inOut'
    }, 0)
    .to(backdrop, { opacity: 0, duration: 0.75 }, 0.15)
    .to(site, { opacity: 1, duration: 0.75 }, 0.2);
}

window.addEventListener('resize', () => {
  if (docked) gsap.set(logo, { scale: fitAnchor() });
});
$('#replay-btn')?.addEventListener('click', play);
document.fonts.ready.then(() => {
  let seen = false;
  try {
    seen = sessionStorage.getItem('sightIntroSeen');
    sessionStorage.setItem('sightIntroSeen', 'yes');
  } catch {}

  if (!seen) return play();

  gsap.set(backdrop, { display: 'none' });
  gsap.set(site, { opacity: 1, visibility: 'visible' });
  dockInHero();
});