/**
 * Local pages used by the recorded demo: four animated pitch scenes and the finished-tape player.
 * record.mjs calls window.playScene(index) as each narration paragraph starts.
 */

const SCENES = [
  `<section class="scene" data-scene="0">
    <p class="eyebrow">1993</p>
    <h1>The look of a generation is fading.</h1>
    <p class="lead rise" style="--order:1">Camcorder tapes wear out. The smeared colour, the wobble and the hum go with them.</p>
    <div class="reels rise" style="--order:2"><span></span><span></span></div>
  </section>`,
  `<section class="scene" data-scene="1">
    <p class="eyebrow">The problem</p>
    <h1>Everyone wants the look. Nobody can get it easily.</h1>
    <ul class="cards">
      <li class="card rise" style="--order:1"><strong>Plugin packs</strong><span>Paid, generic, never quite right.</span></li>
      <li class="card rise" style="--order:2"><strong>Hours in an editor</strong><span>Layer after layer of manual tweaks.</span></li>
      <li class="card rise" style="--order:3"><strong>Never a real tape</strong><span>It looks like a filter, not a failing cassette.</span></li>
    </ul>
  </section>`,
  `<section class="scene" data-scene="2">
    <p class="eyebrow">The answer</p>
    <h1 class="wordmark">TAPEBLEED</h1>
    <ul class="cards">
      <li class="card rise" style="--order:1"><strong>Drop in any clip</strong><span>Any video from your phone or camera.</span></li>
      <li class="card rise" style="--order:2"><strong>Pick a look</strong><span>Mint, well loved, or cursed.</span></li>
      <li class="card rise" style="--order:3"><strong>Runs in your browser</strong><span>Real time. Nothing is uploaded.</span></li>
    </ul>
  </section>`,
  `<section class="scene" data-scene="3">
    <p class="eyebrow">What it recreates</p>
    <h1>The real failures of a tape.</h1>
    <ul class="chips">
      <li class="chip rise" style="--order:1">Colour bleed</li>
      <li class="chip rise" style="--order:2">Tracking errors</li>
      <li class="chip rise" style="--order:3">Head-switching noise</li>
      <li class="chip rise" style="--order:4">Signal dropouts</li>
      <li class="chip rise" style="--order:5">Camcorder date stamp</li>
      <li class="chip rise" style="--order:6">Warbling sound</li>
    </ul>
  </section>`,
];

const STYLE = `
:root { --primary: #ffb347; --bg: #0a0a0a; --panel: #1a1a1a; --line: #2a2a2a; --text: #f5f1e8; --muted: #9a9388; --ease: cubic-bezier(0.2, 0.7, 0.2, 1); }
* { box-sizing: border-box; }
body { margin: 0; height: 100vh; overflow: hidden; background: var(--bg); color: var(--text); font-family: "Inter", sans-serif; }
.scene { position: absolute; inset: 0; padding: 72px 96px 110px; display: none; flex-direction: column; gap: 22px; }
.scene.is-active { display: flex; }
.eyebrow { margin: 0; font-family: "Space Mono", monospace; font-size: 18px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--primary); animation: rise 500ms var(--ease) both; }
h1 { margin: 0; font-family: "Rajdhani", sans-serif; font-weight: 700; font-size: 76px; line-height: 1.05; max-width: 18ch; animation: rise 600ms var(--ease) 80ms both; }
.wordmark { color: var(--primary); font-size: 120px; letter-spacing: 0.04em; }
.lead { margin: 0; font-size: 28px; line-height: 1.5; color: var(--muted); max-width: 30ch; }
.rise { animation: rise 600ms var(--ease) calc(var(--order, 0) * 300ms + 300ms) both; }
@keyframes rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
.cards, .chips { list-style: none; margin: 24px 0 0; padding: 0; display: grid; gap: 20px; }
.cards { grid-template-columns: repeat(3, 1fr); }
.card { background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: 26px; display: grid; gap: 8px; }
.card strong { font-family: "Rajdhani", sans-serif; font-size: 32px; color: var(--primary); }
.card span { font-size: 20px; line-height: 1.45; color: var(--muted); }
.chips { grid-template-columns: repeat(3, auto); justify-content: start; gap: 18px; }
.chip { font-family: "Space Mono", monospace; font-size: 24px; padding: 16px 26px; border: 1px solid var(--primary); border-radius: 8px; color: var(--primary); }
.reels { display: flex; gap: 40px; margin-top: 12px; }
.reels span { width: 120px; height: 120px; border: 6px solid var(--primary); border-radius: 50%; position: relative; animation: spin 6s linear infinite; }
.reels span::after { content: ""; position: absolute; inset: 40px; background: var(--primary); border-radius: 50%; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .reels span { animation: none; } }
#demo-caption { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); width: 1120px; padding: 10px 22px; border-radius: 8px; background: rgba(10,10,10,0.92); border: 1px solid var(--line); color: var(--text); font: 500 18px/1.4 "Inter", sans-serif; text-align: center; z-index: 2147483647; pointer-events: none; }
video.finished { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; background: #000; }
`;

function fontFaces(fontDirectoryUrl) {
  return `
@font-face { font-family: "Rajdhani"; src: url("${fontDirectoryUrl}/rajdhani/files/rajdhani-latin-700-normal.woff2") format("woff2"); font-weight: 700; }
@font-face { font-family: "Inter"; src: url("${fontDirectoryUrl}/inter/files/inter-latin-400-normal.woff2") format("woff2"); font-weight: 400; }
@font-face { font-family: "Inter"; src: url("${fontDirectoryUrl}/inter/files/inter-latin-500-normal.woff2") format("woff2"); font-weight: 500; }
@font-face { font-family: "Space Mono"; src: url("${fontDirectoryUrl}/space-mono/files/space-mono-latin-400-normal.woff2") format("woff2"); }`;
}

export function buildPitchPage(fontDirectoryUrl) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Tapebleed</title>
<style>${fontFaces(fontDirectoryUrl)}${STYLE}</style></head><body>
${SCENES.join('\n')}
<div id="demo-caption"></div>
<script>
window.playScene = function playScene(sceneIndex) {
  document.querySelectorAll('.scene').forEach(function toggleScene(scene) {
    scene.classList.toggle('is-active', Number(scene.dataset.scene) === sceneIndex);
  });
};
window.setCaption = function setCaption(text) { document.getElementById('demo-caption').textContent = text; };
</script></body></html>`;
}

export function buildFinishedPage(fontDirectoryUrl, videoUrl) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Finished tape</title>
<style>${fontFaces(fontDirectoryUrl)}${STYLE}</style></head><body>
<video class="finished" src="${videoUrl}" autoplay muted loop playsinline></video>
<div id="demo-caption"></div>
<script>window.setCaption = function setCaption(text) { document.getElementById('demo-caption').textContent = text; };</script>
</body></html>`;
}

export const PITCH_SCENE_COUNT = SCENES.length;
