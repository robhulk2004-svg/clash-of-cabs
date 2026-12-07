import { AudioSys } from './audio/audio.js';
import { Decl } from './compta/declaration.js';
import { Compta, dotation, impot, yearBooks } from './compta/ledger.js';
import { ASSETS, URLS, fetchAsset, imgReady, isCanvasImg, loadImg, loadLater, markDecoded, need, takeMusicData } from './core/assets.js';
import { layout, stage } from './core/layout.js';
import { sessionSeconds } from './core/prefs.js';
import { G, PRE_DATE, freshSave, gx, jEntry, persist, replaceSave, state, working } from './core/save.js';
import { $, TEST, fmt, frSpace, wait } from './core/utils.js';
import { TIPS } from './data/tips.js';
import { TitleFX, TownFX, UIFX, sampleOpaque } from './fx/effects.js';
import { Clouds, Fade } from './fx/transitions.js';
import { Board } from './game/board.js';
import { Build } from './game/build.js';
import { Career } from './game/career.js';
import { Contracts } from './game/contracts.js';
import { Cotation, Cpam } from './game/cotation.js';
import { Day } from './game/day.js';
import { Formation } from './game/formation.js';
import { Fraude } from './game/fraude.js';
import { Letters } from './game/letters.js';
import { Market } from './game/market.js';
import { Mine } from './game/mine.js';
import { Consult } from './game/consult.js';
import { Month } from './game/month.js';
import { Quests, resetQuestTab } from './game/quests.js';
import { Session } from './game/session.js';
import { Calls, Hire, staffList, staffName } from './game/staff.js';
import { Street } from './game/street.js';
import { Cam } from './scenes/camera.js';
import { CASTLE_SCRIPTS, Castle } from './scenes/castle.js';
import { DONJON_SCRIPTS, Donjon } from './scenes/donjon.js';
import { Interior } from './scenes/interior.js';
import { Intro, chooseGender, introImages } from './scenes/intro.js';
import { Room } from './scenes/room.js';
import { Scenes, onTownEnter, setBackdrop, showTitle, showTown, titleScene } from './scenes/scenes.js';
import { Town } from './scenes/town.js';
import { Travel } from './scenes/travel.js';
import { Incidents, Tribunal } from './scenes/tribunal.js';
import { CONFRERE_SCRIPTS } from './story/confreres.js';
import { SCRIPTS } from './story/scripts.js';
import { V5_SCRIPTS } from './story/scripts5.js';
import { V6_SCRIPTS } from './story/scripts6.js';
import { V7_SCRIPTS } from './story/scripts7.js';
import { Guests } from './game/guests.js';
import { Talk } from './story/talk.js';
import { Choice } from './ui/choice.js';
import { toast } from './ui/helpers.js';
import { HUD } from './ui/hud.js';
import { Guide } from './ui/guide.js';
import { ICON } from './ui/icons.js';
import { blocked, closeModal, modalOpen, openModal } from './ui/modals.js';
import { syncSettings } from './ui/settings.js';
import { Shop } from './ui/shop.js';
import { KxUI } from './ui/kinedex.js';
import { Kdx } from './game/kinedex.js';
import { CHEST_PRICE, CV_PER_RIGHT } from './data/kinedex.js';
import { Admin } from './ui/admin.js';
import { Splash } from './ui/splash.js';
import './ui/install.js';

/* ================= Main loop ================= */
Object.assign(SCRIPTS, CONFRERE_SCRIPTS, CASTLE_SCRIPTS, DONJON_SCRIPTS, V5_SCRIPTS, V6_SCRIPTS, V7_SCRIPTS); let lastT = 0, saveT = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - (lastT || t)) / 1000); lastT = t;
  saveT += dt; if (saveT > 4) { saveT = 0; if (state.started && (G.sess.state === 'run' || G.cab.build || G.letters.length || Mine.on())) persist(); }
  if (state.screen === 'title') TitleFX.update(dt);
  else if (state.screen === 'town') { Cam.update(dt); TownFX.update(dt); Town.update(dt); Guests.tick(dt); }
  else if (state.screen === 'cabinet') Room.update(dt);
  else if (state.screen === 'ordre') Castle.update(dt);
  else if (state.screen === 'donjon') Donjon.update(dt);
  else if (state.screen === 'interior') Interior.update(dt);
  else if (state.screen === 'tribunal') Tribunal.update(dt);
  if (Fraude.active) Fraude.update(dt);
  if (state.started && working()) { Session.update(dt); Letters.tick(dt); Build.tick(dt); Formation.tick(dt); Mine.tick(dt); }
  if (!Guide.el.hidden && modalOpen() && !state.shopOpen) Guide.hide();   // a modal opened on top of the tutorial arrow
  UIFX.update(dt); Clouds.tick(t);
  requestAnimationFrame(frame);
}

/* ================= Buttons & keys ================= */
const PLUS = {
  money: () => (G.phase === 'rempl' ? `${gx('Remplaçant', 'Remplaçante')} : chaque mois de remplacement rapporte des honoraires… dont tu reverses une part au titulaire.` : G.phase === 'assist' ? `${gx('Assistant', 'Assistante')} : tu gardes tes honoraires moins la redevance de Mathieu. Économise pour ton apport !` : G.phase === 'titulaire' ? 'Titulaire : tes honoraires dépendent de tes postes de soins, de ton rendement… et des redevances de tes assistants (les pièces au-dessus de ton cabinet).' : 'Pour gagner ta vie, il faudra soigner des patients !'),
  cv: () => `Tes cartes Vitale : <b>${fmt(G.cv)}</b>. Chaque bonne réponse à un passant t’en rapporte <b>${CV_PER_RIGHT}</b>. Avec <b>${fmt(CHEST_PRICE)}</b>, ouvre un Coffre kiné dans la boutique !`,
  patients: () => `Ta patientèle : <b>${G.patients}</b>. Elle grandit quand tu réponds aux passants et quand tu soignes ${G.phase === 'rempl' ? '(mais en remplacement, les patients restent ceux du titulaire !)' : 'tes patients.'}`,
  staff: () => (G.phase === 'titulaire' ? (staffList().length ? `Ton équipe : <b>${staffList().map((s) => staffName(s.who)).join(', ')}</b>. Chaque assistant te reverse une redevance.` : 'Un assistant pourra te rejoindre quand ton cabinet sera au <b>niveau 2</b>.') : "Recruter un assistant ? Il faudra d'abord avoir ton propre cabinet !")
};
document.querySelectorAll('[data-plus]').forEach((b) => b.addEventListener('click', () => { if (blocked()) return; AudioSys.tap(); toast(PLUS[b.dataset.plus]()); }));
$('btnShop').addEventListener('click', () => { AudioSys.unlock(); Shop.open(); });
$('btnQuests').addEventListener('click', () => { if (blocked() || state.shopOpen) return; resetQuestTab(); openModal('quests'); });
$('btnKdx').addEventListener('click', () => { AudioSys.unlock(); if (blocked() || state.shopOpen) return; KxUI.open(); });
$('hudCv').addEventListener('click', () => { AudioSys.unlock(); if (blocked() || state.shopOpen) return; Shop.open('coffres'); });
$('btnCompta').addEventListener('click', () => { if (blocked()) return; Compta.tab = 'journal'; Compta.year = null; openModal('compta'); });
$('btnBoard').addEventListener('click', () => { if (blocked()) return; Board.open(); });
$('btnGear').addEventListener('click', () => { if (Admin.gearTap()) return; if (Talk.active || modalOpen() || Fade.active || Intro.active) return; openModal('settings'); });
$('hudLogo').addEventListener('click', () => { Admin.logoTap(); });
$('btnExit').addEventListener('click', () => Scenes.exitCabinet());
$('btnSession').addEventListener('click', () => { AudioSys.unlock(); Session.start(); });
$('btnCollect').addEventListener('click', () => { if (blocked()) return; Session.collect(); });
$('btnCompta').innerHTML = `${ICON.ledger}<span>Compta</span>`;
$('btnOrdreExit').innerHTML = `${ICON.door}<span>Sortir</span>`;
$('ibExit').innerHTML = `${ICON.door}<span>Sortir</span>`;
$('btnBoard').innerHTML = `${ICON.board}<span>Offres</span><span class="gb-badge" hidden>0</span>`;
$('btnCollect').innerHTML = `${ICON.coin}<span class="bs-txt"><span>Encaisser le mois</span><small>Ta séance est terminée !</small></span>`;
addEventListener('keydown', (e) => {
  if (Intro.active) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); Intro.tap(); } if (e.key === 'Escape') Intro.skip(); return; }
  if (Talk.active) {
    if (Talk.keyPick) { const k = { 1: 0, 2: 1, 3: 2, a: 0, b: 1, c: 2 }[e.key.toLowerCase()]; if (k != null) { e.preventDefault(); Talk.keyPick(k); return; } }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); Talk.tap(); }
    return;
  }
  if (e.key === 'Escape') {
    if (!$('kinedex').hidden && !state.busy) { const sh = document.querySelector('.kx-sheet'); if (sh) sh.querySelector('.xbtn').click(); else KxUI.close(); return; }
    for (const id of ['settings', 'quests', 'compta', 'board', 'finance', 'admin', 'market']) if (!$(id).hidden) { closeModal(id); return; }
    if (state.shopOpen && !state.busy) Shop.close();
  }
});

/* ================= Restart ================= */
function seedJournal() { if (!G.journal.length) G.journal.push(jEntry(G, PRE_DATE, 'Apport personnel : économies sur le compte pro', 3000, 'hors', 'apport')); }
export async function restartGame() {
  replaceSave(freshSave()); seedJournal(); persist();
  $('settings').hidden = true; Shop.close(true);
  Town.walkers = []; Town.cars = []; Town.npcs = []; Town.offerCar = null; Town.pop = {}; Town.shown = null;
  HUD.shown = G.money; HUD.cvShown = G.cv; HUD.render();
  state.busy = true;
  await Clouds.transition(async () => { showTitle(); });
  state.busy = false;
}
/* ================= Boot ================= */

const playBtn = $('playBtn');
let autoContinue = false;   // after a jump of the admin mode: straight back into the town
playBtn.addEventListener('click', async () => {
  if (state.busy || state.screen !== 'title') return;
  state.busy = true; AudioSys.unlock(); AudioSys.pop();
  playBtn.classList.add('pressed'); await wait(140); playBtn.classList.remove('pressed');
  /* v6.1: the game always starts with the choice of the character (or « Continuer » a game in progress) */
  const pick = autoContinue && G.introDone ? 'continue' : await chooseGender(() => {
    replaceSave(freshSave()); seedJournal(); persist();
    Town.walkers = []; Town.cars = []; Town.npcs = []; Town.offerCar = null; Town.pop = {}; Town.shown = null; HUD.shown = G.money; HUD.cvShown = G.cv; HUD.render();
  });
  if (pick !== 'continue') {
    await Clouds.transition(async () => { await need(introImages()); titleScene.hidden = true; state.screen = 'intro'; Intro.prepare(); });
    state.busy = false;
    await Intro.play();
    state.busy = true;
    await Clouds.transition(async () => { G.map = 'main'; showTown(); });
  } else await Clouds.transition(async () => { await need(Travel.sheetsFor(G.map)); showTown(); });
  state.busy = false;
  onTownEnter();
});
async function boot() {
  seedJournal();
  if (G.sess.state === 'closing') G.sess = { state: 'idle', t: 0, dur: sessionSeconds(), where: null };
  if (G.sess.day && G.sess.state === 'run') Day.resume();
  Mine.catchUp();
  persist();

  layout(); syncSettings(); HUD.render();
  AudioSys.init(); Cam.init(); requestAnimationFrame(frame);
  /* v6.1: the studio logo on a black screen, while the game loads behind it (not after a jump of the admin mode) */
  const adminJump = Admin.autoplay();
  const splashDone = adminJump ? (Splash.skip(), Promise.resolve()) : Splash.run(() => { AudioSys.unlock(); $('startLabel').style.visibility = 'hidden'; });
  let tipI = 0; const tipEl = $('tipText');
  const tipTimer = setInterval(() => { tipEl.style.opacity = 0; setTimeout(() => { tipI = (tipI + 1) % TIPS.length; tipEl.textContent = frSpace(TIPS[tipI]); tipEl.style.opacity = 1; }, 350); }, 5200);
  tipEl.textContent = frSpace(TIPS[0]);

  await fetchAsset('logo_clean');
  await imgReady($('loaderLogo'), URLS.logo_clean); $('loaderLogo').classList.add('on');
  await Promise.all(Object.keys(ASSETS).filter((k) => k !== 'logo_clean').map(fetchAsset));
  await AudioSys.decode(takeMusicData());

  stage.style.setProperty('--logo-url', `url("${URLS.logo}")`);
  stage.style.setProperty('--pill-url', `url("${URLS.pill}")`);
  stage.style.setProperty('--hud-url', `url("${URLS.hud}")`);
  const canvasImgs = Object.keys(ASSETS).filter(isCanvasImg);
  await Promise.all([
    imgReady($('titleBg'), URLS.title), imgReady($('logoImg'), URLS.logo), imgReady($('pillImg'), URLS.pill), imgReady($('hudLogoImg'), URLS.logo_hud),
    imgReady($('char_l'), URLS.char_l), imgReady($('char_w'), URLS.char_w), imgReady($('char_r'), URLS.char_r),
    imgReady($('cabBg'), URLS.cab_in), imgReady($('hudImg'), URLS.hud),
    imgReady($('imgShop'), URLS.btnshop), imgReady($('imgQuests'), URLS.btnquests), imgReady($('imgKdx'), URLS.btn_kinedex), imgReady($('hudCvImg'), URLS.cv),
    ...canvasImgs.map(loadImg),
    ...Object.keys(ASSETS).filter((k) => /_(happy|think|scared|joy)$|^goblin$|^card_|^intro\d/.test(k)).map((k) => loadImg(k))
  ]);
  TitleFX.logoPts = sampleOpaque($('logoImg'), { x: 532, y: 6, w: 606, h: 312 }, 260, 240, 170);
  TitleFX.pillPts = sampleOpaque($('pillImg'), { x: 600, y: 710, w: 471, h: 123 }, 80, 240, 200);
  markDecoded();
  await wait(250);
  const loader = $('loader'); loader.classList.add('ready'); setBackdrop('title');

  let viaKeyboard = false;
  const go = () => {
    if (state.started || Splash.active) return; state.started = true;
    loader.removeEventListener('pointerdown', go); removeEventListener('keydown', key); clearInterval(tipTimer);
    AudioSys.unlock(); AudioSys.startMusic(); AudioSys.pop();
    setTimeout(() => AudioSys.loadThemes(), 1500);
    /* the rest of the game (other maps, interiors, characters) loads in the background */
    loadLater();

    showTitle();
    loader.classList.add('out'); setTimeout(() => { loader.hidden = true; }, 700);
    if (viaKeyboard) setTimeout(() => playBtn.focus({ preventScroll: true }), 2600);
  };
  const key = (e) => { if (['Enter', ' ', 'Spacebar'].includes(e.key)) { e.preventDefault(); viaKeyboard = true; go(); } };
  loader.addEventListener('pointerdown', go); addEventListener('keydown', key);
  /* admin mode: after a jump, go straight back into the town */
  if (adminJump) { go(); autoContinue = true; setTimeout(() => playBtn.click(), 900); }
  /* the sound was unlocked on the studio screen: the loading screen plays its jingle, then the title comes by itself */
  else splashDone.then(async () => { if (!Splash.touched) return; $('startLabel').style.visibility = 'hidden'; await Splash.jingleDone(3400); go(); });
  /* Hooks for automated tests (only when window.__COC_TEST is set before loading) */
  if (TEST) window.__coc = { Kdx, KxUI, Guests, G: () => G, setG: (g) => { replaceSave(g); persist(); }, state, Session, Room, Town, Shop, Decl, Board, Contracts, Letters, Month, Calls, Street, Career, Build, Hire, Intro, yearBooks, impot, dotation, Scenes, AudioSys, Quests, Talk, SCRIPTS, Castle, Day, Cam, Formation, Fraude, Donjon, Admin, Travel, Interior, Tribunal, Incidents, Cotation, Cpam, Market, Choice, need, showTown, Consult, Mine };
}

/* The robhulk2004-svg.github.io link (the QR code of the trailer) is closed until the game is ready: index.html sends
   it to bientot.html, and nothing starts here while the page is leaving */
if (!window.__closed) boot();

/* Installable app: offline cache (not on localhost, so that edits show up immediately while developing) */
if (!window.__closed && 'serviceWorker' in navigator && !['localhost', '127.0.0.1'].includes(location.hostname)) {
  navigator.serviceWorker.register('sw.js').then((reg) => reg.update()).catch(() => {});
  /* a new version was installed while playing: reload once so that every file comes from the same version */
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded || state.started) return; reloaded = true; location.reload(); });
}
