import { listCams, startCam, calibrate, control, head, state } from './camera.js';
import { Game } from './game.js';
const $ = i => document.getElementById(i), $$ = s => [...document.querySelectorAll(s)];
const ctl = () => state.calibrated ? control(+$('sens').value, $('mode').value, $('inv').checked) : null;
const game = new Game($('cv'), { time: $('t'), speed: $('s'), bar: $('bar'), msg: $('msg'), score: $('sc'), pen: $('pen') }, ctl);
let camOn = false, step = 1, seen = 0, calibrating = false;

function show(n) {
  step = n;
  $$('.step').forEach(e => { const k = +e.dataset.s; e.classList.toggle('on', k === n); e.classList.toggle('done', k < n); });
  $$('.pane').forEach(e => e.hidden = +e.dataset.s !== n);
}
$$('.step').forEach(e => e.onclick = () => { if (+e.dataset.s < step) show(+e.dataset.s); });

async function fillCams() {
  try {
    const cur = $('camSel').value, l = await listCams();
    $('camSel').innerHTML = '<option value="">ברירת מחדל</option>' +
      l.map((d, i) => `<option value="${d.deviceId}">${d.label || 'מצלמה ' + (i + 1)}</option>`).join('');
    $('camSel').value = cur;
  } catch (e) {}
}
async function openCam() {
  seen = 0;
  camOn = await startCam($('vid'), $('ov'), $('camSel').value, t => $('status').textContent = t);
  if (camOn) fillCams();
}
$('camBtn').onclick = openCam;
$('camSel').onchange = () => { if (camOn) openCam(); };
$('next1').onclick = () => show(2);
$('calBtn').onclick = () => {
  const b = $('calbar'); b.style.transition = 'none'; b.style.width = '0'; b.offsetWidth;
  b.style.transition = 'width 1.6s linear'; b.style.width = '100%';
  calibrating = true; $('calBtn').disabled = true;
  calibrate(() => { calibrating = false; setTimeout(() => show(3), 500); });
};
$('recal').onclick = () => show(2);

function launch() { $('menu').hidden = true; $('game').hidden = false; game.start(); }
function tryPlay() {
  if (state.calibrated) return launch();
  show(camOn && seen > 5 ? 2 : 1);
  $('stage').scrollIntoView({ behavior: 'smooth' });
  $('status').textContent = 'קודם משלימים בדיקת מצלמה וכיול';
}
$('play').onclick = launch;
$$('.go').forEach(b => b.onclick = tryPlay);
$('kb').onclick = e => { e.preventDefault(); launch(); };
$('exit').onclick = () => { game.stop(); $('game').hidden = true; $('menu').hidden = false; };

setInterval(() => {
  seen = camOn && head.found ? seen + 1 : 0;
  $('next1').disabled = !(seen > 5);
  $('calBtn').disabled = !camOn || calibrating;
  $('face').textContent = head.found ? '✔ פנים זוהו' : camOn ? 'מחפשים פנים...' : 'המצלמה כבויה';
  $('face').classList.toggle('ok', head.found);
  const c = ctl();
  $('mk').style.left = 50 + (c ? c.steer : 0) * 45 + '%';
  $('brk').hidden = !(c && c.brake);
  $('cs').textContent = state.calibrated ? (c ? '📷 ראש זוהה' : '📷 אין זיהוי (מקלדת פעילה)') : '⌨ מקלדת';
}, 150);
fillCams(); show(1);
