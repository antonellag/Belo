/**
 * Demo automática para grabar: maneja Chrome solo, en producción, con un cursor visible que se mueve suave
 * hasta cada botón, escribe a velocidad humana y hace pausas en los momentos clave.
 *
 *   npm run demo:grabar                 → todo el recorrido, en producción (belo-tau.vercel.app)
 *   npm run demo:local                  → lo mismo contra la app y la API de esta compu (npm run dev:api + Expo web)
 *   npm run demo:grabar -- --desde=air  → arranca en una escena (entrar, beli, plan, meta, cobro, air)
 *   VELOCIDAD=1.3 npm run demo:grabar   → más lento (0.8 = más rápido)
 *   PANTALLA=1 npm run demo:grabar      → en qué pantalla (por defecto, la más grande)
 *
 * Cada escena se anuncia en la terminal con el minuto en que empieza, para cortar el video después.
 * Cada corrida arranca con una cuenta nueva (perfil de Chrome limpio). Para Air abre una segunda ventana
 * con otra cuenta, al lado, y simula que las dos están en el mismo lugar.
 */
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { chromium } from 'playwright-core';

const URL = process.env.DEMO_URL ?? 'https://belo-tau.vercel.app';
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SPEED = Number(process.env.VELOCIDAD ?? 1);
const FROM = (process.argv.find((a) => a.startsWith('--desde=')) ?? '').split('=')[1] ?? '';
const HERE = { latitude: -34.6037, longitude: -58.3816, accuracy: 20 };
const SCENES = ['entrar', 'beli', 'plan', 'meta', 'cobro', 'air'];

/**
 * Pantallas de la Mac, en el sistema de coordenadas de Chrome (arriba a la izquierda de la principal).
 * macOS las da desde abajo a la izquierda: se convierten. Si no se pueden leer, se usa 1440×900.
 */
function screens() {
  try {
    const js = 'ObjC.import("AppKit"); JSON.stringify($.NSScreen.screens.js.map(function (x) { var f = x.frame; return [f.origin.x, f.origin.y, f.size.width, f.size.height]; }))';
    const list = JSON.parse(execFileSync('osascript', ['-l', 'JavaScript', '-e', js], { encoding: 'utf8' }));
    const mainH = list[0][3];
    return list.map(([x, y, w, h]) => ({ left: Math.round(x), top: Math.round(mainH - (y + h)), width: Math.round(w), height: Math.round(h) }));
  } catch {
    return [{ left: 0, top: 0, width: 1440, height: 900 }];
  }
}

function pickScreen() {
  const all = screens();
  const n = Number(process.env.PANTALLA);
  if (n >= 1 && n <= all.length) return all[n - 1];
  return [...all].sort((a, b) => b.width * b.height - a.width * a.height)[0];
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms * SPEED));
const t0 = Date.now();
const clock = () => {
  const s = Math.round((Date.now() - t0) / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
const scene = (n, title) => console.log(`\n▶ ${clock()}  Escena ${n}: ${title}`);
const note = (t) => console.log(`  ${clock()}  ${t}`);

/** Cursor visible (el real no se mueve: Chrome recibe los eventos directo) y un pulso en cada clic. */
const CURSOR = `
(() => {
  if (window.__demoCursor) return;
  window.__demoCursor = true;
  const add = () => {
    const c = document.createElement('div');
    c.id = '__cursor';
    c.style.cssText = 'position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(255,255,255,.92);border:2px solid #5818D7;box-shadow:0 2px 10px rgba(0,0,0,.45);pointer-events:none;z-index:2147483647;transition:transform .12s ease, opacity .2s;transform:translate(-100px,-100px)';
    document.documentElement.appendChild(c);
    let x = -100, y = -100;
    addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; c.style.transform = 'translate(' + x + 'px,' + y + 'px)'; }, true);
    addEventListener('mousedown', () => {
      c.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(.75)';
      const p = document.createElement('div');
      p.style.cssText = 'position:fixed;left:' + x + 'px;top:' + y + 'px;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;border:3px solid #2BF5B4;pointer-events:none;z-index:2147483646;transition:all .45s ease-out;opacity:1';
      document.documentElement.appendChild(p);
      requestAnimationFrame(() => { p.style.width = p.style.height = '56px'; p.style.margin = '-28px 0 0 -28px'; p.style.opacity = '0'; });
      setTimeout(() => p.remove(), 500);
    }, true);
    addEventListener('mouseup', () => { c.style.transform = 'translate(' + x + 'px,' + y + 'px)'; }, true);
  };
  if (document.documentElement) add(); else addEventListener('DOMContentLoaded', add);
})();`;

const mice = new WeakMap();

/** Mueve el cursor suave hasta el elemento y, si hace falta, hace clic. */
async function go(page, target, opts = {}) {
  const t = Date.now();
  try {
    return await goInner(page, target, opts);
  } finally {
    if (process.env.DEMO_DEBUG) note(`   clic ${String(target).slice(0, 90)} · ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
}

async function goInner(page, target, { click = true, timeout = 90_000, settle = 350 } = {}) {
  const loc = typeof target === 'string' ? page.getByText(target, { exact: true }).last() : target;
  await loc.waitFor({ state: 'visible', timeout });
  await loc.scrollIntoViewIfNeeded({ timeout: 2000 }).catch(() => undefined);
  await wait(150);
  const b = await loc.boundingBox();
  if (!b) throw new Error('No encontré el elemento en pantalla.');
  const x = b.x + b.width / 2;
  const y = b.y + Math.min(b.height / 2, 28);
  const from = mice.get(page) ?? { x: x - 120, y: y + 160 };
  const dist = Math.hypot(x - from.x, y - from.y);
  await page.mouse.move(x, y, { steps: Math.max(12, Math.min(45, Math.round(dist / 14))) });
  mice.set(page, { x, y });
  await wait(settle);
  if (click) {
    // El clic lo da Playwright sobre el elemento ya quieto (si todavía se movía por una animación, el clic se perdía).
    await loc.click({ position: { x: b.width / 2, y: Math.min(b.height / 2, 28) }, delay: 90, timeout: 15_000 });
  }
  return loc;
}

/** Escribe como una persona. */
async function type(page, target, text) {
  await go(page, target);
  await wait(200);
  await page.keyboard.type(text, { delay: 45 * SPEED });
}

const button = (page, name) => page.getByRole('button', { name, exact: true }).last();

/** Scroll suave con la rueda, sobre el elemento que se pase (o el centro). */
async function scroll(page, dy, steps = 6) {
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, dy / steps);
    await wait(70);
  }
}

async function windowTo(page, bounds) {
  const s = await page.context().newCDPSession(page);
  const { windowId } = await s.send('Browser.getWindowForTarget');
  await s.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'normal' } }).catch(() => undefined);
  await s.send('Browser.setWindowBounds', { windowId, bounds });
}

/** Cada ventana con su perfil de Chrome. Arranca limpio salvo con --desde (retoma la cuenta de la corrida anterior). */
async function open(name, { left, top, width, height }) {
  const dir = new globalThis.URL(`./.perfil-${name.toLowerCase()}`, import.meta.url).pathname;
  if (!FROM || name !== 'Anto') rmSync(dir, { recursive: true, force: true });
  const context = await chromium.launchPersistentContext(dir, {
    executablePath: CHROME,
    headless: false,
    viewport: null,
    geolocation: HERE,
    permissions: ['geolocation', 'microphone'],
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
    // Sin el cartel de «¿Traducir esta página?» ni otros avisos de Chrome arriba de la grabación.
    args: [`--window-position=${left},${top}`, `--window-size=${width},${height}`, '--lang=es-AR', '--disable-features=Translate,TranslateUI', '--hide-crash-restore-bubble', '--no-default-browser-check', '--disable-infobars', '--disable-notifications', '--no-first-run'],
    ignoreDefaultArgs: ['--enable-automation'],
  });
  await context.addInitScript(CURSOR);
  const page = context.pages()[0] ?? (await context.newPage());
  page.on('pageerror', (e) => note(`(${name}) error en la página: ${e.message}`));
  return { browser: context, context, page };
}

/** Cuántos mensajes de Beli hay en la charla (se guardan en el celular). */
const beliCount = (page) => page.evaluate(() => (JSON.parse(localStorage.getItem('beli.state.v1') || '{}').messages || []).filter((m) => m.role === 'beli').length);

const userCount = (page) => page.evaluate(() => (JSON.parse(localStorage.getItem('beli.state.v1') || '{}').messages || []).filter((m) => m.role === 'user').length);

/** Le escribe a Beli en el chat y se asegura de que el mensaje salió (Enter o, si no, el botón Enviar). */
async function tellBeli(page, text) {
  const before = await userCount(page);
  const input = page.getByLabel('Mensaje para Beli');
  await type(page, input, text);
  await wait(450);
  await page.keyboard.press('Enter');
  for (let i = 0; i < 8; i++) {
    if ((await userCount(page)) > before) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  // Beli todavía estaba ocupada: el botón se habilita cuando termina.
  const send = page.getByRole('button', { name: 'Enviar', exact: true }).last();
  const end = Date.now() + 60_000;
  while (Date.now() < end && (await send.getAttribute('aria-disabled')) === 'true') await new Promise((r) => setTimeout(r, 500));
  if (!(await input.inputValue())) await input.fill(text);
  await go(page, send);
  for (let i = 0; i < 10; i++) {
    if ((await userCount(page)) > before) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No pude mandarle a Beli: «${text}».`);
}

/** Espera a que Beli conteste algo nuevo. */
async function beliReply(page, before, timeout = 120_000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if ((await beliCount(page).catch(() => before)) > before) return true;
    await new Promise((r) => setTimeout(r, 800));
  }
  throw new Error('Beli no contestó a tiempo.');
}

/** Respuesta para cada pregunta del diagnóstico, según de qué habla. */
function answerFor(text, options) {
  const pick = (re) => options.find((o) => re.test(o));
  if (/monotribut/i.test(text)) return { one: pick(/categor[ií]a D/i) ?? options[0] };
  if (/mart[ií]n g[oó]mez/i.test(text)) return { one: pick(/alquiler/i) ?? options[0] };
  if (/cu[aá]les|ya no us[aá]s/i.test(text)) return { many: options.filter((o) => /duolingo|headspace/i.test(o)) };
  if (/objetivo/i.test(text)) return { write: 'Quiero comprarme una notebook para trabajar' };
  if (/beli card/i.test(text)) return { one: pick(/s[ií], sumala/i) ?? options[0] };
  return { one: options[0] };
}

let current = null;

async function main() {
  const start = Math.max(0, SCENES.indexOf(FROM));
  const screen = pickScreen();
  console.log(`Pantalla: ${screen.width}×${screen.height} (desde x=${screen.left}, y=${screen.top})`);
  const anto = await open('Anto', screen);
  const p = anto.page;
  current = p;
  console.log('Demo de Beli · empieza en 3 segundos. (Ctrl+C para cortar)');

  await p.goto(URL);
  await wait(3000);

  // ── 1. Entrar ──────────────────────────────────────────────────────────────
  if (start <= 0) {
    scene(1, 'Bienvenida y entrar con Google, nombre y Face ID');
    await wait(2500);
    await go(p, button(p, 'Iniciar sesión'));
    await wait(900);
    await go(p, button(p, 'Continuar con Google'));
    await wait(800);
    await type(p, p.getByLabel('Email', { exact: true }), 'antonella@ejemplo.com');
    await wait(400);
    await go(p, button(p, 'Continuar'));
    await wait(1200);
    // El nombre viene sugerido del mail; se ve y se confirma.
    await go(p, p.getByLabel('Tu nombre', { exact: true }), { click: false });
    await wait(900);
    await go(p, button(p, 'Seguir'));
    await wait(1000);
    await go(p, button(p, 'Activar Face ID'));
    note('Face ID (en la compu se simula)');
    await p.waitForURL(/novedad|inicio/, { timeout: 30_000 });
    await wait(1500);

    scene(2, 'Conocé a Beli: elegir su color');
    await wait(1800);
    const colors = p.getByRole('radio');
    if ((await colors.count()) > 1) {
      await go(p, colors.nth(1));
      await wait(700);
      await go(p, colors.nth(0));
    }
    await wait(800);
    await go(p, button(p, 'Continuar'));
    note('Cartel «Beli te está conociendo» (en el video se puede acelerar)');
    await p.getByText('Beli te está conociendo').waitFor({ timeout: 20_000 }).catch(() => undefined);
    await p.getByText('Beli te está conociendo').waitFor({ state: 'hidden', timeout: 120_000 });
    note('Beli terminó: queda en la home');
    await wait(2500);
  }

  // ── 2. La charla con Beli ─────────────────────────────────────────────────
  if (start <= 1) {
    scene(3, 'Beli: lo que encontró y lo que no ve, lo pregunta');
    // La tarjeta de Beli en la home lleva a su mensaje.
    await go(p, p.getByText(/Miré tus|Analicé tu cuenta|encontré/).first());
    await wait(2500);
    await scroll(p, 500);
    await wait(1500);
    await scroll(p, 500);
    await wait(1500);
    for (let k = 0; k < 8; k++) {
      const title = p.getByText(/^Pregunta \d+ de \d+$/).last();
      if (!(await title.isVisible().catch(() => false))) break;
      const box = title.locator('xpath=..');
      const qText = (await box.innerText()).split('\n').slice(1, 2).join(' ');
      const chips = box.getByRole('button');
      const checks = box.getByRole('checkbox');
      const multi = (await checks.count()) > 0;
      const options = multi ? await checks.allInnerTexts() : await chips.allInnerTexts();
      const a = answerFor(qText, options.map((o) => o.replace(/^✓\s*/, '').trim()));
      note(`Pregunta: ${qText.slice(0, 70)}…`);
      await wait(1600);
      if (a.write) {
        // Respuesta con sus palabras: se escribe en el chat.
        await type(p, p.getByLabel('Mensaje para Beli'), a.write);
        await wait(500);
        await p.keyboard.press('Enter');
      } else if (multi) {
        const chosen = a.many?.length ? a.many : [options[0]];
        for (const o of chosen) {
          await go(p, checks.filter({ hasText: o }).first());
          await wait(450);
        }
        await go(p, box.getByRole('button', { name: 'Listo', exact: true }));
      } else {
        await go(p, chips.filter({ hasText: a.one }).first());
      }
      await wait(1300);
    }
    note('Beli arma el plan…');
  }

  // ── 3. El plan ────────────────────────────────────────────────────────────
  if (start <= 2) {
    scene(4, 'El plan y las reglas firmadas con Face ID');
    if (start === 2) await p.goto(`${URL}/beli`);
    await go(p, button(p, 'Ver mi plan'), { timeout: 150_000 });
    await wait(2500);
    await scroll(p, 450);
    await wait(1800);
    await scroll(p, 450);
    await wait(1800);
    await go(p, button(p, 'Activar plan'));
    note('Face ID para firmar las reglas');
    await p.getByText(/Tu plan está activo|Listo\./).first().waitFor({ timeout: 60_000 }).catch(() => undefined);
    await wait(2500);
    await p.goBack();
    await wait(1500);
  }

  // ── 4. Anto le pide una meta ──────────────────────────────────────────────
  if (start <= 3) {
    scene(5, 'Anto le pide una meta en el chat');
    if (!/\/beli/.test(p.url())) await p.goto(`${URL}/beli`);
    await wait(1200);
    await wait(1500);
    let n = await beliCount(p);
    await tellBeli(p, 'Quiero juntar USD 1.420 para una notebook');
    note('Beli pregunta cómo juntarla');
    await beliReply(p, n);
    await wait(2500);
    // Si ofrece opciones, la de 200 por mes (o la primera); si pregunta abierto, se le responde escribiendo.
    n = await beliCount(p);
    const per = p.getByRole('button', { name: /200 por mes/ }).last();
    const anyMonth = p.getByRole('button', { name: /por mes/ }).last();
    if (await per.isVisible().catch(() => false)) await go(p, per);
    else if (await anyMonth.isVisible().catch(() => false)) await go(p, anyMonth);
    else {
      await tellBeli(p, 'De a poco, USD 200 por mes');
    }
    note('Beli anota la meta y busca el mejor precio');
    await beliReply(p, n).catch(() => undefined);
    await wait(4500);
    await scroll(p, 500);
    await wait(2000);
    // La meta queda en el plan: se muestra en «Tus metas».
    await p.goto(`${URL}/plan`);
    await p.getByText('Tus metas').waitFor({ timeout: 30_000 });
    await wait(1200);
    await go(p, p.getByText(/notebook/i).first(), { click: false });
    note('La meta en el plan');
    await wait(3000);
  }

  // ── 5. El momento WOW: llega un cobro ─────────────────────────────────────
  if (start <= 4) {
    scene(6, 'El momento WOW: llega un cobro de USD 1.500');
    await p.goto(`${URL}/inicio`);
    await wait(1800);
    await go(p, p.getByRole('button', { name: 'Tu perfil' }));
    await wait(1500);
    if (!/\/perfil/.test(p.url())) await p.goto(`${URL}/perfil`);
    await wait(1200);
    await scroll(p, 900, 8);
    await wait(900);
    const n = await beliCount(p);
    await go(p, button(p, 'Llega un cobro de USD 1.500 (Acme Inc.)'));
    note('Beli reparte el cobro… (no se recarga la página: cortaría el pedido)');
    await beliReply(p, n, 180_000);
    await wait(1500);
    // Volver a la home y entrar a Beli tocando, como una persona.
    await go(p, p.locator('[aria-label="Volver"]:visible').first(), { timeout: 1500 }).catch(() => undefined);
    await wait(1500);
    if (!/\/inicio/.test(p.url())) await p.goto(`${URL}/inicio`);
    await go(p, p.getByRole('button', { name: 'Beli: ayuda y avisos' }));
    await p.getByText(/USD 1\.500/).last().waitFor({ timeout: 30_000 });
    await wait(2500);
    const how = p.getByText(/^Cómo lo hice/).last();
    if (await how.isVisible().catch(() => false)) {
      await go(p, how);
      await wait(3000);
      await scroll(p, 400);
      await wait(1500);
    }
    scene(7, 'Control humano: aprobar con Face ID');
    const before = await beliCount(p);
    // Lo que espera tu OK está en la charla; si no se ve, en Notificaciones.
    if (!(await button(p, 'Aprobar').isVisible().catch(() => false))) {
      await go(p, p.getByRole('tab', { name: /Notificaciones/ }).first(), { timeout: 5000 }).catch(() => undefined);
      await wait(1200);
    }
    await go(p, button(p, 'Aprobar'), { timeout: 20_000 });
    await beliReply(p, before, 90_000).catch(() => undefined);
    await wait(4000);
  }

  // ── 6. Belo Air entre dos celulares ───────────────────────────────────────
  if (start <= 5) {
    scene(8, 'Belo Air: dividir la cena con alguien que está cerca');
    const half = Math.round(screen.width / 2);
    await windowTo(p, { left: screen.left, top: screen.top, width: half, height: screen.height });
    const juan = await open('Juan', { left: screen.left + half, top: screen.top, width: screen.width - half, height: screen.height });
    const j = juan.page;
    // La segunda cuenta ya entró (en el video es «el celular de otra persona»).
    await j.goto(`${URL}/bienvenida`);
    await j.evaluate(() => localStorage.setItem('beli.session.v2', JSON.stringify({ userId: 'u_juan', name: 'Juan Pérez', handle: '$juanperez', email: 'juan@ejemplo.com', method: 'google' })));
    await j.goto(`${URL}/air/enviar`);
    await wait(2500);

    await p.goto(`${URL}/inicio`);
    await wait(1500);
    await go(p, p.getByRole('button', { name: 'Air', exact: true }).first()).catch(() => undefined);
    await wait(1500);
    if (!/\/air/.test(p.url())) await p.goto(`${URL}/air`);
    await wait(800);
    await go(p, p.getByText('Pedile algo a Beli', { exact: true }).first());
    await wait(1500);
    await type(p, p.getByLabel('Pedido para Beli'), 'Dividí la cena de $ 60.000 entre los que estamos');
    await wait(400);
    await p.keyboard.press('Enter');
    await go(p, button(p, 'Usar Beli Air'), { timeout: 90_000 });
    // Juan abre Beli Air en su celular: aparece cerca.
    await go(j, button(j, 'Usar Beli Air'));
    note('Las dos cuentas se buscan por ubicación');
    await p.getByRole('checkbox', { name: /Juan/ }).first().waitFor({ timeout: 90_000 });
    note('Juan aparece cerca');
    await go(p, p.getByRole('checkbox', { name: /Juan/ }).first());
    await wait(900);
    await go(p, p.getByRole('button', { name: /^Listo/ }).last());
    await wait(1800);
    await go(p, p.getByRole('button', { name: /^Mandar/ }).last());
    note('A la Beli de Juan le llega el pedido');
    await j.getByRole('button', { name: 'Pagar con Face ID', exact: true }).last().waitFor({ timeout: 60_000 });
    note('A Juan le aparece el pedido');
    await go(j, button(j, 'Pagar con Face ID'));
    note('Juan paga con Face ID; la plata se mueve sola en las dos cuentas');
    await p.getByText(/Te llegó|Listo/).last().waitFor({ timeout: 60_000 }).catch(() => undefined);
    await wait(5000);
    await juan.browser.close();
  }

  console.log(`\n■ ${clock()}  Fin de la demo. La ventana queda abierta 10 segundos.`);
  await wait(10_000);
  await anto.browser.close();
}

main().catch(async (e) => {
  console.error(`\n✗ ${clock()}  Se cortó la demo: ${e.message}`);
  if (current) {
    const shot = new globalThis.URL('./.fallo.png', import.meta.url).pathname;
    await current.screenshot({ path: shot }).catch(() => undefined);
    console.error(`  Captura de cómo estaba la pantalla: ${shot}  (URL: ${current.url()})`);
  }
  process.exit(1);
});
