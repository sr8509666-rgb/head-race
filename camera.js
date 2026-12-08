// זיהוי ראש עם MediaPipe (רץ בדפדפן בלבד, שום תמונה לא נשלחת לשרת)
const V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
export const head = { found: false, tilt: 0, mx: 0, w: 1 };
export const state = { calibrated: false };
let det, stream, vid, ov, base = null, cal = null, run = false, say = () => {}, last = -1, onCal = null;

export async function listCams() {
  const d = await navigator.mediaDevices.enumerateDevices();
  return d.filter(x => x.kind === 'videoinput');
}

async function load() {
  if (det) return;
  say('טוען מודל זיהוי פנים...');
  const m = await import(V + '/vision_bundle.mjs');
  const fs = await m.FilesetResolver.forVisionTasks(V + '/wasm');
  const mk = d => m.FaceDetector.createFromOptions(fs, {
    baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', minDetectionConfidence: 0.4 });
  try { det = await mk('GPU'); } catch (e) { det = await mk('CPU'); }
}

export async function startCam(video, overlay, deviceId, onStatus) {
  say = onStatus; stop();
  try {
    await load();
    stream = await navigator.mediaDevices.getUserMedia({
      video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'user', width: 640, height: 480 }, audio: false });
  } catch (e) {
    say('שגיאה: ' + (e.name === 'NotAllowedError' ? 'אין הרשאה למצלמה' : e.message));
    return false;
  }
  vid = video; ov = overlay; vid.srcObject = stream; await vid.play();
  run = true; base = null; cal = null; state.calibrated = false; tick();
  return true;
}

export function stop() {
  run = false; head.found = false; base = null; cal = null; state.calibrated = false;
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null;
}

export function calibrate(cb) {
  onCal = cb; state.calibrated = false;
  cal = { n: 0, t: 0, mx: 0, w: 0, until: performance.now() + 1500 };
  say('מכיילים... שבו ישר מול המצלמה');
}

function tick() {
  if (!run) return;
  requestAnimationFrame(tick);
  if (vid.readyState < 2 || vid.currentTime === last) return;
  last = vid.currentTime;
  const vw = vid.videoWidth, vh = vid.videoHeight;
  ov.width = vw; ov.height = vh;
  const c = ov.getContext('2d');
  const r = det.detectForVideo(vid, performance.now()).detections[0];
  if (!r || !r.keypoints || r.keypoints.length < 2) {
    head.found = false;
    say('לא זוהו פנים. התקרבו או הוסיפו אור');
    return;
  }
  const b = r.boundingBox;
  const k = r.keypoints.slice(0, 2).map(p => ({ x: p.x * vw, y: p.y * vh })).sort((a, b) => a.x - b.x);
  const tilt = Math.atan2(k[1].y - k[0].y, k[1].x - k[0].x) * 180 / Math.PI;
  const mx = -((b.originX + b.width / 2) / vw - 0.5), w = b.width / vw;
  const a = head.found ? 0.4 : 1;
  head.tilt += (tilt - head.tilt) * a; head.mx += (mx - head.mx) * a; head.w += (w - head.w) * a;
  head.found = true;
  c.strokeStyle = '#5cff9a'; c.lineWidth = 3; c.strokeRect(b.originX, b.originY, b.width, b.height);
  c.fillStyle = '#ff0'; k.forEach(p => { c.beginPath(); c.arc(p.x, p.y, 5, 0, 7); c.fill(); });
  if (cal) {
    cal.n++; cal.t += head.tilt; cal.mx += head.mx; cal.w += head.w;
    if (performance.now() > cal.until && cal.n > 5) { base = { t: cal.t / cal.n, mx: cal.mx / cal.n, w: cal.w / cal.n }; cal = null; state.calibrated = true; if (onCal) onCal(); }
  } else say(base ? 'פנים זוהו ✔ הטיה: ' + (head.tilt - base.t).toFixed(0) + '°' : 'פנים זוהו ✔');
}

// מחזיר { steer: -1..1, brake } או null אם אין זיהוי
export function control(sens, mode, inv) {
  if (!head.found || !base) return null;
  let s = mode === 'move' ? (head.mx - base.mx) * 4 * sens : -(head.tilt - base.t) * sens / 15;
  s = Math.abs(s) < 0.08 ? 0 : Math.max(-1, Math.min(1, s));
  if (inv) s = -s;
  return { steer: s, brake: head.w / base.w < 0.8 };
}
