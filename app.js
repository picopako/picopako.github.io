const games = document.querySelector('.games');
// Draft cards are only visible in the explicitly enabled localhost preview.
const localPreview = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) &&
  new URLSearchParams(location.search).get('preview') === '1';
if (localPreview) {
  const pending = games.querySelectorAll('article[data-pending]');
  document.querySelector('.draft-notice').hidden = pending.length === 0;
  for (const card of pending) {
    card.hidden = false;
    for (const link of card.querySelectorAll('.actions a')) {
      link.setAttribute('aria-disabled', 'true');
      link.tabIndex = -1;
      link.addEventListener('click', event => event.preventDefault());
      link.addEventListener('auxclick', event => event.preventDefault());
    }
    const play = card.querySelector('.play span');
    play.dataset.text = 'draftPlay';
    play.textContent = messages[language].draftPlay;
  }
}
document.querySelector('.new-ports-help').hidden =
  !games.querySelector('article:not([hidden]) .release-note');
const views = document.querySelectorAll('.switch button');
views.forEach((button, index) => {
  button.onclick = () => {
    games.classList.toggle('rows', index === 1);
    views.forEach(view => view.setAttribute('aria-pressed', view === button));
  };
});

document.querySelector('#instructions').onclick = () => document.querySelector('#guide').showModal();
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  };
}

const gallery = document.querySelector('#gallery');
const image = gallery.querySelector('img');
let slides, current;
const previousSlide = document.querySelector('#prev');
const nextSlide = document.querySelector('#next');
function show(index) {
  current = (index + slides.length) % slides.length;
  const name = slides[current];
  image.src = 'assets/' + name + '.webp';
  image.alt = messages[language][name];
  gallery.querySelector('span').textContent = (current + 1) + ' / ' + slides.length;
}
for (const button of document.querySelectorAll('.preview')) {
  button.onclick = () => {
    slides = button.dataset.gallery.split(',');
    document.querySelector('#game-title').textContent = button.closest('article').querySelector('h3').textContent;
    previousSlide.hidden = nextSlide.hidden = slides.length === 1;
    show(0);
    gallery.showModal();
  };
}
document.querySelector('#prev').onclick = () => show(current - 1);
document.querySelector('#next').onclick = () => show(current + 1);
gallery.onkeydown = event => {
  if (event.key === 'ArrowLeft') show(current - 1);
  if (event.key === 'ArrowRight') show(current + 1);
};
let touchStart;
image.ontouchstart = event => { touchStart = event.touches[0].clientX; };
image.ontouchend = event => {
  const distance = touchStart - event.changedTouches[0].clientX;
  if (Math.abs(distance) > 50) show(current + Math.sign(distance));
};
