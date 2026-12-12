const games = document.querySelector('.games');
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
const captions = {
  castle: '沿铁轨驶向霍格沃茨城堡',
  hall: '飞入悬着蜡烛的学院大礼堂',
  dragon: '火龙从林间轨道上空掠过',
  rally: '六辆卡丁车从糖果城堡旁发车',
  rainbow: '红色卡丁车穿过彩虹拱门',
  drift: '驶向甜甜圈环绕的弯道'
};
let slides, current;
function show(index) {
  current = (index + slides.length) % slides.length;
  const name = slides[current];
  image.src = 'assets/' + name + '.webp';
  image.alt = captions[name];
  gallery.querySelector('span').textContent = (current + 1) + ' / ' + slides.length;
}
for (const button of document.querySelectorAll('.preview')) {
  button.onclick = () => {
    slides = button.dataset.gallery.split(',');
    document.querySelector('#game-title').textContent = button.closest('article').querySelector('h3').textContent;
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
