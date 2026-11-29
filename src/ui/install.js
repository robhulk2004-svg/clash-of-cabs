import { AudioSys } from '../audio/audio.js';
import { $, frSpace } from '../core/utils.js';
import { toast } from './helpers.js';
import { openModal } from './modals.js';

/* ================= « Installer le jeu » =================
   The game is a web app (manifest.webmanifest + sw.js): it installs from its own link, with its icon and full screen,
   on computers, Android and iPhone/iPad, without any app store.
   - Chrome, Edge, Android: the browser offers the install itself (event `beforeinstallprompt`, caught as early as
     possible by the little script in index.html); our buttons open that offer.
   - iPhone/iPad and Safari on Mac never send it: the buttons open a short how-to instead (modal #install).
   The buttons (title screen and settings) stay hidden when the game already runs as an installed app, and in the
   browsers that cannot install it (Firefox on a computer). */
const ua = navigator.userAgent;
const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isAndroid = /Android/i.test(ua);
const isMacSafari = !isIOS && /Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|Edg\/|Firefox|FxiOS|OPR\//.test(ua);
let offer = window.__bip || null;

const SHARE = '<svg class="ins-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
const HOW = {
  ios: [
    `Touche le bouton <b>Partager</b> ${SHARE} de Safari (en bas sur iPhone, en haut sur iPad).`,
    'Choisis <b>Sur l’écran d’accueil</b> (fais défiler la liste si besoin).',
    'Touche <b>Ajouter</b> : l’icône de Clash of Cab’s rejoint tes applis.',
  ],
  mac: [
    'Dans la barre des menus de Safari, ouvre <b>Fichier</b>.',
    'Choisis <b>Ajouter au Dock</b>, puis <b>Ajouter</b>.',
    'Le jeu se lance ensuite depuis le Dock, comme une appli.',
  ],
  android: [
    'Ouvre le menu <b>⋮</b> de ton navigateur.',
    'Choisis <b>Installer</b> ou <b>Ajouter à l’écran d’accueil</b>.',
    'L’icône de Clash of Cab’s rejoint tes applis.',
  ],
};
const how = () => (isIOS ? 'ios' : isMacSafari ? 'mac' : isAndroid ? 'android' : null);

function installed() {
  if (navigator.standalone) return true;                       // iPhone/iPad, opened from the home screen
  const mm = (q) => !!(window.matchMedia && window.matchMedia(q).matches);
  return mm('(display-mode: standalone)') || mm('(display-mode: minimal-ui)') || (mm('(display-mode: fullscreen)') && !document.fullscreenElement);
}
export const canInstall = () => !installed() && (!!offer || !!how());
export function syncInstall() {
  const show = canInstall();
  for (const id of ['installBtn', 'setInstall']) { const b = $(id); if (b) b.hidden = !show; }
}

async function install() {
  AudioSys.tap();
  if (offer) {
    const e = offer; offer = null; window.__bip = null;
    try {
      await e.prompt();
      const choice = await e.userChoice;
      if (choice && choice.outcome === 'accepted') toast('Installation en cours : Clash of Cab’s va rejoindre tes applis.');
    } catch (err) { /* the browser refused to show its window: nothing to do */ }
    syncInstall();
    return;
  }
  const steps = HOW[how()];
  if (!steps) return;
  $('insSteps').innerHTML = steps.map((s) => `<li>${frSpace(s)}</li>`).join('');
  openModal('install');
}

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; syncInstall(); });
window.addEventListener('appinstalled', () => { offer = null; window.__bip = null; syncInstall(); toast('Clash of Cab’s est installé ! Lance-le depuis son icône.'); });
if (window.matchMedia) window.matchMedia('(display-mode: standalone)').addEventListener?.('change', syncInstall);
$('installBtn').addEventListener('click', install);
$('setInstall').addEventListener('click', install);
syncInstall();
