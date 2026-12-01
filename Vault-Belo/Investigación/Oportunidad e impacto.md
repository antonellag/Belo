---
tags: [belo, investigacion, final]
actualizado: 2026-12-01
---

# Oportunidad e impacto para belo

Datos para la presentación de la final: la oportunidad de mercado, la validación de la solución y cuánta plata le puede dar Beli a belo. Cada cifra tiene su fuente al final. Lo que es supuesto mío está marcado como supuesto.

> [!important] Qué uso en la final (revisado el 1/12)
> Después de ensayarlo, me quedo solo con lo que puedo defender:
> - **Costo de la IA:** lo medido por consulta en las 20 pruebas, con Claude Opus 5.5 a precio de lista. Una charla con Beli cuesta unos USD 0,03, un cobro USD 0,06 (el código reparte y la IA escribe el porqué) y un pedido de Beli Air USD 0,01. Aprobar, rechazar y validar no usan IA. Saqué los USD 0,45 por usuario al mes, porque suponían un uso que no medí, y las bajas estimadas a 0,29, 0,20 y 0,12.
> - **Impacto:** en la final no muestro números de impacto. El modelo de tres años quedó validado (corregí la tarjeta de 1 % a 0,5 %: USD 3,6 M, 10,1 M y 21,5 M), pero sigue dependiendo de adopción y márgenes que solo conoce belo. En su lugar, la presentación cierra con un roadmap funcional frente a Revolut: ver [[Revolut frente a Beli]].
> - **Competencia:** Nubank lanzó Nu Global en septiembre de 2026, una cuenta en dólares y euros para más de 35 países, y Revolut llevó AIR a Europa. Por eso el hueco del mapa es «en Argentina», no «en el mundo».
>
> Lo que sigue en esta nota queda como trabajo de investigación, no como números de la presentación.

## 1. La oportunidad

**La tendencia global: la plata ya no vive en una sola moneda, cuenta ni país.**
- Entre 154 y 435 millones de personas trabajan online para clientes de cualquier país: hasta el 12 % de la fuerza laboral mundial (Banco Mundial, 2023).
- Personas y pymes movieron USD 44 billones entre países en 2025, y van a ser USD 67 billones en 2033 (FXC Intelligence).
- Las pymes de América Latina dejan unos USD 23.000 millones por año en cambio y pagos al exterior, y 9 de cada 10 está abierta a cambiar de proveedor (FXC Intelligence para Mastercard, 2026).
- Entre USD 3 y 5 billones de consumo mundial pueden pasar por agentes de IA en 2030 (McKinsey, 2025).
- El 49 % ya usó IA para decidir sobre ahorros o inversiones (EY, 18.000 personas en 23 países, 2026) y el 24 % la usó para manejar su plata en el último año (PYMNTS, 2026).
- Revolut superó los 70 millones de clientes: la cuenta en varias monedas ya es masiva.

**El caso más claro, y por donde empecé: quien cobra de afuera.**

**Cada vez más gente cobra del exterior, y en dólares.**
- La cantidad de argentinos que cobran del exterior se multiplicó por 30 en tres años y subió 27 % entre 2025 y 2026 (Takenos, usuarios de su plataforma).
- El 93 % de los freelancers argentinos retira en dólares (Deel).
- La economía del conocimiento ya emplea a unos 350.000 trabajadores formales y exporta más de USD 10.000 millones por año (Argencon). Los freelancers que cobran por su cuenta no entran en ese número: el mercado real es mayor.

**Cobran montos que cambian mucho de un mes a otro.**
- Mediana de USD 941 y promedio de USD 1.613 por mes para freelancers; mediana de USD 1.800 para quienes trabajan para una sola empresa (Takenos).
- Los freelancers reciben unos tres pagos chicos por mes, de varios clientes (Takenos).
- El caso de Anto: entre mayo y octubre cobró de USD 700 a USD 2.200; su mejor mes triplicó al peor.

**Nadie les ordena la plata.**
- Cada persona opera con 4 entidades financieras en promedio: nadie tiene la foto completa (Stefanini).
- El 79 % dejó al menos una obligación pendiente en los últimos tres meses (Reale Dalla Torre).
- Los grandes jugadores apostaron a asistentes generales. Nadie resuelve la plata que vive en varias monedas y cruza fronteras, que es justo el terreno de belo.

**La puerta ya está abierta.**
- belo lanzó su MCP de banca agéntica el 7/10, pero hoy lo usan desarrolladores: no hay un agente dentro de la app.
- La barrera es la confianza: al 77 % le preocupa darle permiso a un agente para mover su plata (Morning Consult). Por eso el diseño de Beli parte de límites firmados y aprobación.

## 2. La validación de la solución

- **Funciona:** 20 de 20 en evals de seguridad, de no inventar, de cuentas exactas y de control humano, con Claude Opus.
- **Es barata:** unos USD 0,02 por interacción, unos USD 0,45 por usuario activo al mes. Repartir un cobro no usa IA.
- **Ya habla con belo:** lee la cuenta real por el MCP, con permisos de solo lectura.
- **Probada por personas:** al probarla otra persona aparecieron dos fallas que no veíamos (Beli Air y las metas), y se corrigieron.

## 3. Lo que pasó cuando otros sumaron un agente

| Quién | Qué pasó |
|---|---|
| Nubank | Su asesor con IA llega a más de 15 millones de usuarios activos por mes (cerca del 11 % de sus 139 millones de clientes), y el Pix con IA, a 10 millones. |
| Bank of America | Erica: 20,6 millones de usuarios y casi 700 millones de interacciones en 2025. |
| Cleo | Una app que solo es un asistente financiero con IA llegó a USD 400 millones de ingresos anuales recurrentes (dato del Radar). |

La lectura: cuando el agente es útil, la gente lo usa todas las semanas, y la app pasa de ser un lugar de paso a la cuenta principal.

## 4. Cuánto vale cada usuario de Beli para belo

Beli gana para belo por tres caminos. Ninguno es una comisión nueva: es plata que hoy pasa por otras plataformas o no se queda en belo.

1. **Cambio de moneda:** cada mes, Beli convierte la parte del sueldo que se usa en pesos. belo gana el spread (estimado entre 0,5 % y 1,5 % sobre el dólar MEP).
2. **Saldo que se queda rindiendo:** el colchón y el ahorro quedan en belo, y belo gana un margen sobre esos saldos (supuesto).
3. **La Beli Card:** los gastos fijos y las suscripciones se pagan con la tarjeta, y belo cobra el intercambio (supuesto).

| Escenario | Ingreso mensual del freelancer | Cambio | Saldo | Tarjeta | **Por usuario al año** | Costo de la IA |
|---|---|---|---|---|---|---|
| Conservador | USD 941 (mediana) | USD 23 | USD 8 | USD 14 | **USD 45** | 12 % |
| Base | USD 1.613 (promedio) | USD 97 | USD 30 | USD 36 | **USD 163** | 3 % |
| Optimista | USD 1.613 | USD 139 | USD 63 | USD 65 | **USD 267** | 2 % |

**Cada 10.000 freelancers que hacen de belo su cuenta principal:**

| Usuarios de Beli | Conservador | Base | Optimista |
|---|---|---|---|
| 10.000 | USD 0,45 M | USD 1,6 M | USD 2,7 M |
| 25.000 | USD 1,1 M | USD 4,1 M | USD 6,7 M |
| 50.000 | USD 2,3 M | USD 8,1 M | USD 13,3 M |
| 100.000 | USD 4,5 M | USD 16,3 M | USD 26,7 M |

Cada freelancer con Beli mueve además entre USD 11.000 y USD 19.000 por año por belo.

**Para dimensionar:** 50.000 usuarios son el 1,5 % de los 3,3 millones que tiene belo hoy, o menos del 1 % de los 6 millones a los que apunta. Nubank llegó a que el 11 % de sus clientes use su asesor con IA.

### Supuestos del modelo
| Supuesto | Conservador | Base | Optimista |
|---|---|---|---|
| Parte del ingreso que se pasa a pesos | 40 % | 50 % | 60 % |
| Spread de cambio | 0,5 % | 1 % | 1,2 % |
| Saldo promedio que queda en belo | USD 800 | USD 1.500 | USD 2.500 |
| Margen anual de belo sobre ese saldo | 1 % | 2 % | 2,5 % |
| Gasto mensual con la Beli Card | USD 150 | USD 300 | USD 450 |
| Intercambio de la tarjeta | 0,8 % | 1 % | 1,2 % |

### Lo que no sé
- **Cuántos usuarios de belo cobran hoy del exterior.** No es público. Por eso el modelo se cuenta por cada 10.000 usuarios y no sobre toda la base.
- **El margen real de belo** sobre los saldos y la tarjeta. belo no publica sus ingresos; Dealroom los estima entre USD 1 M y 10 M por año. Los márgenes son supuestos míos y belo los puede reemplazar por los reales.
- **Qué parte es nueva.** Si el freelancer ya usaba belo, una parte de ese ingreso ya existía. Lo nuevo es que el sueldo entre por belo y se quede.

## 4b. Todos los perfiles, en tres años

Lo que se muestra en la presentación. Mismas reglas que el freelancer: spread de 1 % (0,8 % para empresas), margen anual de 2 % sobre el saldo e intercambio de 1 % en la tarjeta. Todo es supuesto mío.

| Perfil | Supuesto base | Por cuenta al año |
|---|---|---|
| Freelancer | Cobra USD 1.613 por mes de afuera | USD 163 |
| Persona | Saldo de USD 300, tarjeta USD 120 y ahorro en dólares USD 80 por mes | USD 30 |
| Comercio | Vende USD 6.000 por mes, pasa el 30 % de moneda y deja USD 3.000 de saldo | USD 276 |
| Empresa | Mueve USD 20.000 por mes con el exterior, cambia la mitad y deja USD 15.000 | USD 1.260 |

| | Año 1 | Año 2 | Año 3 |
|---|---|---|---|
| Freelancers | 25.000 | 50.000 | 75.000 |
| Personas | 0 | 100.000 | 230.000 |
| Comercios | 0 | 2.000 | 6.000 |
| Empresas | 0 | 0 | 3.000 |
| **Ingreso por año** | **USD 4,1 M** | **USD 11,7 M** | **USD 24,6 M** |

En el año 3 son 314.000 cuentas, el 9,5 % de los 3,3 millones de usuarios de belo (Nubank llegó al 11 % con su asesor). Las empresas son el 1 % de las cuentas y casi el 15 % del ingreso.

**El costo de la IA y cómo baja.** Hoy, USD 0,45 por usuario activo al mes (medido). Lo que sigue es una estimación:
| Paso | Costo por usuario al mes |
|---|---|
| Hoy, medido | USD 0,45 |
| Automatizar los pedidos frecuentes con reglas y respuestas listas (−35 %) | USD 0,29 |
| RAG: solo el contexto necesario de la cuenta y de la ayuda de belo (−30 %) | USD 0,20 |
| Caché y un modelo más chico para lo simple (−40 %) | USD 0,12 |

En el año 3, la IA pasaría de USD 1,7 M (7 % del ingreso) a USD 0,46 M (menos del 2 %). Para un freelancer, del 3 % al 1 % de lo que genera.

## 5. Por qué crece más allá de los freelancers

Lo que no entra en el modelo, y es lo que más vale a largo plazo:
- **Cuenta principal:** quien cobra, ahorra y paga por belo deja de usarla de paso.
- **Menos soporte:** Beli explica cada movimiento antes de que la persona pregunte, y el soporte es la queja número uno en las reseñas.
- **Expansión:** belo ya opera en seis países y apunta a 6 millones de usuarios. Beli usa las herramientas del MCP, que son las mismas en todos los mercados.
- **Más allá de las personas:** con la misma base, Beli puede leer comprobantes y tickets (ya lo hace), coordinar cuentas entre sí (Beli Air) y llevar a comercios y empresas.

## Fuentes
- Takenos (cantidad, crecimiento e ingresos): [La Nación](https://www.lanacion.com.ar/tecnologia/un-informe-revelo-cuanto-ganan-los-argentinos-que-trabajan-para-el-exterior-nid07082026/), [Infobae](https://www.infobae.com/economia/2026/08/15/a-que-se-dedican-los-argentinos-que-trabajan-para-el-exterior-cuanto-ganan-y-como-cobran/), [La Gaceta](https://www.lagaceta.com.ar/nota/1149814/economia/argentinos-trabajan-para-exterior-cuanto-cobran.html) y [Mercado](https://mercado.com.ar/tendencias/takenos-radiografio-a-argentinos-que-cobran-del-exterior-software-concentra-34)
- Deel, 93 % en dólares: [iProUP](https://www.iproup.com/empleo/71195-cuantos-freelancers-argentinos-cobran-en-usdc-y-usdt) y [BeInCrypto](https://es.beincrypto.com/freelancers-argentinos-stablecoins-deel/)
- Argencon, economía del conocimiento: [Ámbito](https://www.ambito.com/economia/mas-argentinos-cobran-dolares-el-exterior-gracias-al-auge-la-del-conocimiento-n6309488) y [Rosario Finanzas](https://rosariofinanzas.ar/noticias/economia-del-conocimiento-exportaciones-de-servicios-superan-los-us-10-000-millones-y-desafian-a-la-mineria)
- Stefanini, 4 entidades: [Mercado](https://mercado.com.ar/tendencias/stefanini-group-midio-multibancarizacion-el-usuario-argentino-opera-con-cuatro-entidades-promedio)
- Reale Dalla Torre, 79 %: [Grupo La Provincia](https://grupolaprovincia.com/contenido/603064/encuesta-deudas-argentina-pagos-pendientes-falta-plata)
- belo, usuarios y metas: [Valora Analitik](https://www.valoraanalitik.com/?p=583712), [Infonegocios](https://infonegocios.info/amp/plus/belo-no-tiene-techo-atencion-humana-24-7-desembarco-en-brasil-y-el-lanzamiento-de-lux-para-comerse-el-mercado-regional) y [Dealroom](https://dealroom.co/companies/belo/)
- Spread de belo: [Rankia](https://www.rankia.com.ar/blog/cripto/7420144-belo-opiniones-comisiones-argentina) y [Hace Cuentas](https://hacecuentas.com/calculadora-dolar-bolsa-vs-cripto-arbitraje-spread-real) (orientativo)
- Nubank, IA: [Mobile Time](https://www.mobiletime.com.br/noticias/14/05/2026/pix-ia-nubank-10-mi/) y [resultados Q2 2026](https://international.nubank.com.br/en/newsroom/company/nu-holdings-ltd-reports-second-quarter-2026-financial-results)
- Bank of America, Erica: [comunicado de marzo 2026](https://newsroom.bankofamerica.com/content/newsroom/press-releases/2026/03/bofa-ai-and-digital-innovations-fuel-30-billion-client-interacti.html)
- Confianza (77 %), Cleo y el resto del contexto de mercado: [Radar](https://belohackathon30x.vercel.app/radar/)
- Banco Mundial, trabajo online: [Working Without Borders](https://openknowledge.worldbank.org/entities/publication/ebc4a7e2-85c6-467b-8713-e2d77e954c6c)
- FXC Intelligence: [tamaño del mercado 2026](https://www.fxcintel.com/research/press-releases/the-cross-border-payments-market-grows-to-208tn-but-revenue-take-rates-tighten) y [pymes de América Latina con Mastercard](https://www.fxcintel.com/research/analysis/latin-america-sme-trends-mastercard-white-paper)
- McKinsey, comercio con agentes: [The agentic commerce opportunity](https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-agentic-commerce-opportunity-how-ai-agents-are-ushering-in-a-new-era-for-consumers-and-merchants)
- EY, IA para ahorrar e invertir: [comunicado](https://www.ey.com/en_gl/newsroom/2026/04/nearly-half-of-global-consumers-now-use-ai-to-guide-savings-and-investment-decisions) · PYMNTS: [The Money Prompt](https://www.pymnts.com/report/study/the-money-prompt-consumers-want-advice-without-giving-up-control/)
- Revolut, 70 millones de clientes: [Revolut](https://www.revolut.com/blog/post/revolut-number-of-customers/)
