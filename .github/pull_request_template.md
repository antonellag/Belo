<!-- Título del PR: <tipo>(<alcance>): <qué cambia>. Ej.: feat(enviar): envíos a wallets por red -->

## Qué cambia
<!-- En una o dos frases. -->

## Por qué
<!-- El problema o el pedido. Si hay una decisión con un porqué, anotala también en Vault-Belo/Proyecto/Decisiones.md. -->

## Cómo se probó
- [ ] `npm run typecheck`
- [ ] `BELI_MODE=guion npm run test:agent`
- [ ] `cd mobile && npx tsc --noEmit && npx expo lint`
- [ ] Probado a mano en la app web: <!-- qué pantallas y qué recorrido -->

## Capturas
<!-- Antes y después, si cambia algo visual. -->

## Checklist
- [ ] Es chico: una sección o funcionalidad, hasta ~400 líneas sin lockfiles
- [ ] Textos con voseo; montos y rendimientos "estimados" donde corresponde
- [ ] Sin claves ni datos reales de personas
- [ ] Registro de cambios del vault actualizado
