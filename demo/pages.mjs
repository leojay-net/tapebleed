/**
 * Local pages used by the recorded demo: four animated pitch scenes and the finished-tape player.
 * record.mjs calls window.playScene(index) as each narration paragraph starts.
 */

const SCENES = [
  `<section class="scene" data-scene="0">
    <p class="eyebrow">A box in a drawer</p>
    <h1>Your family tapes are fading.</h1>
    <p class="lead rise" style="--order:1">Birthdays, weddings, first days of school. The tapes wear out and the players are gone.</p>
    <div class="reels rise" style="--order:2"><span></span><span></span></div>
  </section>`,
  `<section class="scene" data-scene="1">
    <p class="eyebrow">The problem</p>
    <h1>Digitising saves the file. It does not fix the picture.</h1>
    <ul class="cards">
      <li class="card rise" style="--order:1"><strong>Colour cast</strong><span>Everything drifts pink or green.</span></li>
      <li class="card rise" style="--order:2"><strong>Soft and noisy</strong><span>Grain and smeared colour hide the faces.</span></li>
      <li class="card rise" style="--order:3"><strong>Tape damage</strong><span>White streaks and static along the bottom edge.</span></li>
    </ul>
  </section>`,
  `<section class="scene" data-scene="2">
    <p class="eyebrow">The answer</p>
    <h1 class="wordmark">TAPEBLEED</h1>
    <ul class="cards">
      <li class="card rise" style="--order:1"><strong>Drop in the file</strong><span>Any digitised tape in mp4, mov or webm.</span></li>
      <li class="card rise" style="--order:2"><strong>Cleaned up at once</strong><span>Automatic, in real time.</span></li>
      <li class="card rise" style="--order:3"><strong>Private by design</strong><span>Runs in your browser. Nothing is uploaded.</span></li>
    </ul>
  </section>`,
  `<section class="scene" data-scene="3">
    <p class="eyebrow">What it repairs</p>
    <h1>Seven fixes, one pass.</h1>
    <ul class="chips">
      <li class="chip rise" style="--order:1">Colour cast</li>
      <li class="chip rise" style="--order:2">Noise</li>
      <li class="chip rise" style="--order:3">Dropout streaks</li>
      <li class="chip rise" style="--order:4">Bottom static band</li>
      <li class="chip rise" style="--order:5">Smeared colour</li>
      <li class="chip rise" style="--order:6">Soft detail</li>
      <li class="chip rise" style="--order:7">Upscaled 2x</li>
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

export function buildFinishedPage(fontDirectoryUrl, originalVideoUrl, restoredVideoUrl) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Finished tape</title>
<style>${fontFaces(fontDirectoryUrl)}${STYLE}
.pair { position: absolute; inset: 0 0 90px 0; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 12px; }
.pane { position: relative; background: #000; border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }
.pane video { width: 100%; height: 100%; object-fit: contain; display: block; }
.tag { position: absolute; top: 14px; left: 14px; padding: 6px 14px; border-radius: 6px; background: var(--bg); font: 700 24px "Rajdhani", sans-serif; letter-spacing: 0.08em; text-transform: uppercase; }
.tag.original { color: var(--text); border: 1px solid #6a6a6a; }
.tag.restored { color: var(--primary); border: 1px solid var(--primary); }
</style></head><body>
<div class="pair">
  <div class="pane"><video id="original" src="${originalVideoUrl}" muted loop playsinline></video><span class="tag original">Original</span></div>
  <div class="pane"><video id="restored" src="${restoredVideoUrl}" muted loop playsinline></video><span class="tag restored">Restored</span></div>
</div>
<div id="demo-caption"></div>
<script>
window.setCaption = function setCaption(text) { document.getElementById('demo-caption').textContent = text; };
window.startPair = function startPair() {
  var videos = [document.getElementById('original'), document.getElementById('restored')];
  videos.forEach(function rewind(video) { video.currentTime = 0; });
  videos.forEach(function play(video) { video.play(); });
};
</script></body></html>`;
}

export const PITCH_SCENE_COUNT = SCENES.length;
