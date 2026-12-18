/** Personal touches, switched on by ?untuk=<nama> in the address: the name in the title, a letter, a note per flower and music.
 *  Without the parameter the site stays the plain, general bouquet gallery. */
import { $ } from './dom.js';
import { LETTER, NOTES } from './messages.js';

const raw = new URLSearchParams(location.search).get('untuk') ?? '';
export const recipient = raw.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 30) || null;
export const isPersonal = recipient !== null;

const fill = text => text.replaceAll('{nama}', recipient);

export const noteFor = flowerName => (isPersonal && NOTES[flowerName]) ? fill(NOTES[flowerName]) : '';
export const pageTitle = bouquet => isPersonal ? `Untuk ${recipient} \u00b7 ${bouquet.name}` : `Buket Bunga \u00b7 ${bouquet.name}`;

const card = $('letter');
let opened = false;

function setLetter(on) {
  card.classList.toggle('on', on);
  card.setAttribute('aria-hidden', String(!on));
  $('letterBtn').setAttribute('aria-pressed', String(on));
}

/** Show the letter once, a moment after the butterfly's entrance flight is over. */
export function offerLetter(tAsm, introEnd) {
  if (!isPersonal || opened || tAsm < introEnd + 1.2) return;
  opened = true; setLetter(true);
}

function initLetter() {
  const body = $('letterBody'), heading = document.createElement('h2');
  heading.textContent = fill(LETTER.title);
  const paras = LETTER.paragraphs.map(t => Object.assign(document.createElement('p'), { textContent: fill(t) }));
  const sign = Object.assign(document.createElement('p'), { textContent: LETTER.sign, className: 'sign' });
  body.replaceChildren(heading, ...paras, sign);
  $('letterBtn').hidden = false;
  $('letterBtn').addEventListener('click', () => { opened = true; setLetter(!card.classList.contains('on')); });
  $('letterClose').addEventListener('click', () => setLetter(false));
  addEventListener('keydown', e => { if (e.key === 'Escape') setLetter(false); });
}

/** Background music from assets/lagu.mp3. If the file is not there, the button stays hidden. Starts on the first tap or key press. */
async function initMusic() {
  const audio = $('song'), btn = $('music');
  try { if (!(await fetch(audio.getAttribute('src'), { method: 'HEAD' })).ok) return; } catch (_) { return; }
  btn.hidden = false;
  let fade = 0, resumeAfterHidden = false;
  const play = () => {
    clearInterval(fade); audio.volume = 0;
    audio.play().then(() => {
      fade = setInterval(() => { audio.volume = Math.min(0.6, audio.volume + 0.04); if (audio.volume >= 0.6) clearInterval(fade); }, 100);
    }).catch(() => {});
  };
  const sync = () => btn.setAttribute('aria-pressed', String(!audio.paused));
  audio.addEventListener('play', sync); audio.addEventListener('pause', sync); sync();
  btn.addEventListener('click', () => { if (audio.paused) play(); else audio.pause(); });
  const first = e => {
    if (e.target.closest?.('#music')) return;                    // that tap is the button's own, let it decide
    removeEventListener('pointerdown', first); removeEventListener('keydown', first);
    if (audio.paused) play();
  };
  addEventListener('pointerdown', first); addEventListener('keydown', first);
  document.addEventListener('visibilitychange', () => {          // silence when the tab is in the background
    if (document.hidden) { resumeAfterHidden = !audio.paused; audio.pause(); }
    else if (resumeAfterHidden) play();
  });
}

export function initPersonal() {
  if (!isPersonal) return;
  $('titleName').textContent = `Untuk ${recipient}`;
  $('titleSub').textContent = 'dirangkai dari rumus, titik demi titik';
  initLetter();
  initMusic();
}
