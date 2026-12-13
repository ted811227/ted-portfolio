document.documentElement.classList.add('js');

const rail = document.querySelector('.rail');
const hero = document.querySelector('.hero');
const work = document.querySelector('.work');
const cards = [...document.querySelectorAll('.project')];
const optical = [...document.querySelectorAll('.optical')];
const preview = document.querySelector('.preview');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');

let frame = 0;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function paint() {
  frame = 0;
  const height = window.innerHeight;
  const heroBounds = hero.getBoundingClientRect();
  const workBounds = work.getBoundingClientRect();
  rail.classList.toggle('is-opening', heroBounds.bottom > 108);
  rail.classList.toggle('is-light', workBounds.top < 43 && workBounds.bottom > 47);

  if (!reducedMotion.matches) {
    for (const scene of optical) {
      const bounds = scene.getBoundingClientRect();
      if (bounds.bottom >= 0 && bounds.top <= height) {
        const y = clamp((height / 2 - (bounds.top + bounds.height / 2)) * .15, -110, 110);
        scene.style.setProperty('--light-y', `${y.toFixed(1)}px`);
      }
    }
  }
}

function schedulePaint() {
  if (!frame) frame = requestAnimationFrame(paint);
}

addEventListener('scroll', schedulePaint, { passive: true });
addEventListener('resize', schedulePaint, { passive: true });
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    for (const scene of optical) scene.style.removeProperty('--light-y');
  }
  schedulePaint();
});
paint();

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('arrived');
      observer.unobserve(entry.target);
    }
  }, { threshold: .15 });
  for (const element of document.querySelectorAll('.rise')) observer.observe(element);
}

if (typeof preview.showModal === 'function') {
  const picture = preview.querySelector('.preview-image');
  const title = preview.querySelector('#preview-title');
  const kind = preview.querySelector('.preview-kind');
  const description = preview.querySelector('.preview-description');
  const destination = preview.querySelector('.preview-link');
  let trigger;

  cards.forEach(card => {
    const link = card.querySelector('.project-open');
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const screenshot = card.querySelector('picture img');
      picture.src = card.querySelector('picture source').getAttribute('srcset');
      picture.alt = screenshot.alt;
      title.textContent = card.querySelector('h3').textContent;
      kind.textContent = card.querySelector('.project-kind').textContent;
      description.textContent = card.querySelector('.project-description').textContent;
      destination.href = link.href;
      trigger = link;
      preview.showModal();
    });
  });

  preview.querySelector('.preview-close').addEventListener('click', () => preview.close());
  preview.addEventListener('click', event => {
    if (event.target === preview) preview.close();
  });
  preview.addEventListener('close', () => trigger?.focus({ preventScroll: true }));
}

const cursor = document.querySelector('.cursor');
let pointerFrame = 0;
let pointer;
function paintPointer() {
  pointerFrame = 0;
  if (!pointer || !finePointer.matches || preview.open) return;
  const { clientX: x, clientY: y } = pointer;
  const target = document.elementFromPoint(x, y);
  if (!target) return hidePointer();
  cursor.style.setProperty('--pointer-x', `${x}px`);
  cursor.style.setProperty('--pointer-y', `${y}px`);
  cursor.classList.add('is-visible');
  cursor.classList.toggle('is-control', Boolean(target.closest('a, button')));
  cursor.classList.toggle('is-card', Boolean(target.closest('.project-open')));
  if (target.closest('.hero')) {
    hero.style.setProperty('--hx', `${(x / innerWidth * 100).toFixed(2)}%`);
    hero.style.setProperty('--hy', `${(y / innerHeight * 100).toFixed(2)}%`);
  }
}
function schedulePointer() {
  if (pointer && !pointerFrame) pointerFrame = requestAnimationFrame(paintPointer);
}
function hidePointer() {
  pointer = null;
  cursor.classList.remove('is-visible');
}
addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || !finePointer.matches) return;
  document.documentElement.classList.add('with-pointer');
  pointer = event;
  schedulePointer();
}, { passive: true });
addEventListener('scroll', schedulePointer, { passive: true });
addEventListener('blur', hidePointer);
finePointer.addEventListener('change', hidePointer);
document.documentElement.addEventListener('pointerleave', hidePointer);
preview.addEventListener('close', hidePointer);
