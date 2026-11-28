import fs from 'node:fs';
const [deckDir, out] = process.argv.slice(2);
const deck = JSON.parse(fs.readFileSync(`${deckDir}/deck.json`, 'utf8'));
const css = fs.readFileSync(`${deckDir}/deck.css`, 'utf8');
const blobs = {
  f80346a1e74daca9394cdf29e6c24536: 'img/belo-logo.png',
  '25d481ba2cf35826a7b293b350b2965a': 'img/qr-elegir.png',
  '26200967c729faec9ec872f49935f80a': 'img/anto-lg.jpg',
  '0e0e4ecb87a747a266d46916adcd5054': 'img/inicio.jpg',
  '9d76643e26b25f7a32014cecae53a9c6': 'img/plan.jpg',
  d9a17de6be305098890fbeb1c593dfd6: 'img/cobro.jpg',
  '82bdc774c91fb3127ebed221cb7a65d4': 'img/qr-app.png',
};
let slides = deck.order.map(id => fs.readFileSync(`${deckDir}/slides/${id}.html`, 'utf8')).join('\n');
slides = slides.replace(/\/_blob\/([a-f0-9]{32})/g, (m, id) => { if (!blobs[id]) throw new Error('falta ' + id); return blobs[id]; });
slides = slides.replace(/<aside>[\s\S]*?<\/aside>/g, '');
const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Beli · la app que te conoce</title>
<meta name="description" content="Beli: un agente con IA que vive adentro de belo. Hackatón 30X, reto de banca agéntica.">
<meta property="og:title" content="Beli · la app que te conoce">
<meta property="og:image" content="https://belohackathon30x.vercel.app/diapositivas/img/inicio.jpg">
<link rel="icon" href="img/belo-logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="${deck.faces.inter.href}" rel="stylesheet">
<script>if (!location.pathname.endsWith('/') && !/\\.html$/.test(location.pathname)) location.replace(location.pathname + '/' + location.search + location.hash);</script>
<style>
${css}
html, body { margin: 0; height: 100%; background: #0F0F0F; overflow: hidden; }
#stage { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; }
#deck { width: 1920px; height: 1080px; position: relative; flex: none; transform-origin: center center; }
#deck > section { position: absolute; inset: 0; width: 1920px; height: 1080px; display: none; overflow: hidden; }
#deck > section.on { display: flex; }
#deck a { color: inherit; }
#nav { position: fixed; left: 0; right: 0; bottom: max(14px, env(safe-area-inset-bottom)); display: flex; justify-content: center; align-items: center; gap: 14px; font: 600 14px Inter, Arial, sans-serif; color: #B3AFBF; z-index: 5; pointer-events: none; }
#nav button { pointer-events: auto; width: 40px; height: 40px; border-radius: 20px; border: 1px solid #2C2935; background: rgba(28,26,35,.85); color: #F4F3F7; font-size: 18px; cursor: pointer; }
#nav button:disabled { opacity: .35; cursor: default; }
#bar { position: fixed; left: 0; top: 0; height: 3px; background: #2BF5B4; transition: width .3s; z-index: 5; }
@media (orientation: portrait) and (max-width: 800px) { #hint { display: block; } }
#hint { display: none; position: fixed; top: max(12px, env(safe-area-inset-top)); left: 0; right: 0; text-align: center; font: 500 13px Inter, Arial, sans-serif; color: #B3AFBF; z-index: 5; }
</style>
</head>
<body>
<div id="bar"></div>
<p id="hint">Girá el celular para verla más grande</p>
<div id="stage"><div id="deck">
${slides}
</div></div>
<div id="nav"><button id="prev" aria-label="Anterior">‹</button><span id="count"></span><button id="next" aria-label="Siguiente">›</button></div>
<script>
const deck = document.getElementById('deck');
const slides = [...deck.querySelectorAll(':scope > section')];
let i = Math.max(0, slides.findIndex(s => '#' + s.id === location.hash));
function fit() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  deck.style.transform = 'scale(' + s + ')';
}
function show(n) {
  i = Math.max(0, Math.min(slides.length - 1, n));
  slides.forEach((s, k) => s.classList.toggle('on', k === i));
  // reinicia las animaciones de entrada
  slides[i].querySelectorAll('.rise').forEach(el => { el.style.animation = 'none'; el.offsetHeight; el.style.animation = ''; });
  document.getElementById('count').textContent = (i + 1) + ' / ' + slides.length;
  document.getElementById('prev').disabled = i === 0;
  document.getElementById('next').disabled = i === slides.length - 1;
  document.getElementById('bar').style.width = ((i + 1) / slides.length * 100) + '%';
  history.replaceState(null, '', '#' + slides[i].id);
}
addEventListener('resize', fit);
addEventListener('keydown', e => {
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); show(i + 1); }
  if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); show(i - 1); }
  if (e.key === 'Home') show(0);
  if (e.key === 'End') show(slides.length - 1);
  if (e.key === 'f') document.documentElement.requestFullscreen?.();
});
document.getElementById('prev').onclick = () => show(i - 1);
document.getElementById('next').onclick = () => show(i + 1);
let x0 = null;
addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
addEventListener('touchend', e => {
  if (x0 === null) return;
  const dx = e.changedTouches[0].clientX - x0; x0 = null;
  if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1));
});
document.getElementById('stage').addEventListener('click', e => {
  if (e.target.closest('a, button')) return;
  show(i + (e.clientX > innerWidth / 3 ? 1 : -1));
});
fit(); show(i);
</script>
</body>
</html>
`;
fs.writeFileSync(out, html);
console.log('ok', deck.order.length, 'diapositivas');
