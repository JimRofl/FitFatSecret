/* Quiet, locally synthesized sounds: no downloads and no voice. */
let audioContext;
function unlockAudio() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!audioContext) audioContext = new Audio();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  } catch (_) { /* Sound must never prevent interaction. */ }
}
async function playInteractionSound(kind = 'tap') {
  unlockAudio();
  if (!audioContext) return;
  try {
    if (audioContext.state === 'suspended') await audioContext.resume();
    if (audioContext.state !== 'running') return;
    const start = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();
    const swipe = kind === 'swipe';
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(swipe ? 700 : 1050, start);
    oscillator.frequency.exponentialRampToValueAtTime(swipe ? 340 : 650, start + (swipe ? .09 : .035));
    volume.gain.setValueAtTime(.0001, start);
    volume.gain.exponentialRampToValueAtTime(.055, start + .005);
    volume.gain.exponentialRampToValueAtTime(.0001, start + (swipe ? .12 : .055));
    oscillator.connect(volume); volume.connect(audioContext.destination);
    oscillator.start(start); oscillator.stop(start + .14);
    oscillator.onended = () => { oscillator.disconnect(); volume.disconnect(); };
  } catch (_) {}
}

(() => {
  let gesture = null;
  let lastSoundAt = -Infinity;
  function sound(kind) {
    const now = performance.now();
    if (now - lastSoundAt < 30) return;
    lastSoundAt = now;
    playInteractionSound(kind);
  }
  function start(x, y) { gesture = {x, y}; unlockAudio(); }
  function finish(x, y) {
    if (!gesture) return;
    const distance = Math.hypot(x - gesture.x, y - gesture.y);
    gesture = null;
    if (distance >= 45) sound('swipe');
    else if (distance < 15) sound('tap');
  }
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' && e.button === 0) start(e.clientX, e.clientY);
  }, true);
  document.addEventListener('pointerup', e => {
    if (e.pointerType !== 'touch' && e.button === 0) finish(e.clientX, e.clientY);
  }, true);
  document.addEventListener('touchstart', e => {
    if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY);
    else gesture = null;
  }, {capture: true, passive: true});
  document.addEventListener('touchend', e => {
    if (e.changedTouches.length === 1) finish(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
  }, {capture: true, passive: true});
  document.addEventListener('touchcancel', () => { gesture = null; }, {passive: true});
  document.addEventListener('click', e => { if (e.detail === 0) sound('tap'); }, true);
  document.addEventListener('change', e => {
    if (e.target.matches('select') && performance.now() - lastSoundAt > 100) sound('tap');
  }, true);
})();

document.getElementById('languageToggle').addEventListener('click', () => setLanguage(currentLanguage === 'ru' ? 'en' : 'ru'));
applyStaticTranslations();
// Input examples are runtime text too; keep them consistent with the chosen language.
const translatedHints = getFakeValues();
fields.forEach(id => {
  const input = document.getElementById(id);
  if (input.tagName === 'INPUT' && input.type !== 'hidden') input.placeholder = translatedHints[id] || '';
});
