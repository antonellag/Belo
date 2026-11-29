/**
 * Chequeo de la presentación: que no haya ninguna imagen ni archivo roto.
 * Busca en presentacion/index.html todo lo que apunta a assets/ y a los prototipos, también las capturas
 * que arma el script (SHOT('…')), y falla si alguno no existe. Corre en cada PR.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'presentacion';
const html = readFileSync(join(dir, 'index.html'), 'utf8');

const refs = new Set<string>();
for (const m of html.matchAll(/(?:src|href|poster)=["'](assets\/[^"'\s?#]+)/g)) refs.add(m[1]);
for (const m of html.matchAll(/url\(\s*["']?(assets\/[^)"'\s]+)/g)) refs.add(m[1]);
for (const m of html.matchAll(/["'`](assets\/[^"'`\s$]+\.(?:png|jpe?g|webp|svg|gif|avif|mp4|webm))["'`]/g)) refs.add(m[1]);
for (const m of html.matchAll(/SHOT\('([^']+)'\)/g)) refs.add(`assets/app/${m[1]}.jpg`);
const prototypes = [...html.matchAll(/href=["']\.\.\/(prototipos\/[^"']+)["']/g)].map((m) => m[1]);

// Las rutas armadas con ${…} se revisan aparte (SHOT, arriba).
for (const r of [...refs]) if (r.includes('${')) refs.delete(r);

const missing = [...[...refs].filter((r) => !existsSync(join(dir, r))), ...prototypes.filter((p) => !existsSync(p))];

// La presentación tiene que funcionar aunque se abra sin la barra final (/presentacion): si no, todas las rutas relativas se rompen.
const slashGuard = html.includes("location.pathname.endsWith('/presentacion')");

console.log(`Presentación: ${refs.size} archivos y ${prototypes.length} prototipos revisados.`);
if (!slashGuard) console.error('Falta la redirección de /presentacion a /presentacion/ (sin ella se rompen las imágenes).');
if (missing.length) console.error(`Faltan ${missing.length}:\n${missing.map((m) => `  - ${m}`).join('\n')}`);

// Las diapositivas (diapositivas/index.html): mismas reglas.
const deckHtml = readFileSync(join('diapositivas', 'index.html'), 'utf8');
const deckRefs = new Set([...deckHtml.matchAll(/(?:src|href)=["'](img\/[^"'\s?#]+)/g)].map((m) => m[1]));
const deckMissing = [...deckRefs].filter((r) => !existsSync(join('diapositivas', r)));
const deckBlobs = deckHtml.includes('/_blob/');
const deckSlash = deckHtml.includes("location.pathname.endsWith('/')");
console.log(`Diapositivas: ${deckRefs.size} imágenes revisadas.`);
if (deckMissing.length) console.error(`Faltan en diapositivas:\n${deckMissing.map((m) => `  - ${m}`).join('\n')}`);
if (deckBlobs) console.error('Las diapositivas todavía apuntan a /_blob/ (imágenes del artifact privado).');
if (!deckSlash) console.error('Falta la redirección de /diapositivas a /diapositivas/.');

if (missing.length || !slashGuard || deckMissing.length || deckBlobs || !deckSlash) process.exit(1);
console.log('Todo en su lugar: ninguna imagen rota.');
