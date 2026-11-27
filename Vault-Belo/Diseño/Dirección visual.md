---
tags: [belo, diseno]
actualizado: 2026-11-27
---

# Dirección visual

## Idea
Pasar a un **negro elegante, moderno y futurista**, con efecto vidrio, bordes muy redondeados y animaciones. Estilo Apple, Google, Figma: tipografías claras, amigables y juveniles. No se borra la identidad de Belo: sus colores pasan a ser **acentos** de una versión más premium.

## Paleta usada en el prototipo v3 (provisoria)
| Token | Valor | Uso |
|---|---|---|
| Negro pantalla | `#050507` | Fondo |
| Vidrio | blanco al 6–10% + desenfoque | Tarjetas |
| Violeta Belo | `#7B4DFF` / `#A98BFF` | Acento, brillo inferior, mensajes del usuario |
| Menta sonrisa | `#6EF2B5` | Acción principal, éxito, la sonrisa de Beli |
| Papel | `#F4F2F8` | Tarjetas de contraste (recibo, mejor oferta) |
| Ámbar / coral | `#FFC15E` / `#FF7A6B` | Aviso / riesgo |

## Tipografía
Igual en la web y en la app (desde el 26/11):
- **Outfit fina** (Light) para títulos y montos grandes.
- **Figtree** para todo lo demás (Regular y SemiBold): geométrica, amigable, estilo Figma.
- **Geist Mono** para etiquetas técnicas.

## Componentes clave
- Saldo grande con decimales chicos.
- Botones redondos de acción rápida y barra de navegación flotante.
- Tarjeta metálica o con brillo (tarjeta de Beli).
- Hojas que suben desde abajo con vidrio.
- Pantalla bloqueada con avisos apilados.

## Movimiento
Regla: **una animación protagonista por pantalla**; el resto, respuesta sutil al toque.
- **Orbe viva de Beli**: los colores de adentro giran despacio y, cada 2 a 5 s, parpadea, mira a un costado o sonríe más. Solo donde Beli es protagonista (novedad y charla vacía).
- **Carruseles**: sin puntos; la tarjeta siguiente asoma al costado para que se entienda que se desliza. Se arrastran con el dedo o el mouse.
- **Hojas desde abajo**: para elegir (moneda, filtros, tipo de cambio, "¿Cómo funciona?"). No tapan toda la pantalla.
- **Vitrina 3D de tarjetas**, **radar y brillo de Belo Air**, **visor del QR** con línea que barre.
- Todo se apaga si el teléfono tiene "reducir movimiento".

## Textos
- Voseo rioplatense en toda la app ("Elegí", "Acercá", "¿Cuánto querés recibir?").
- Montos siempre concretos; rendimientos y descuentos siempre "estimados".

## Referencias (Pinterest)
Tablero: [Propuesta Belo](https://ar.pinterest.com/antogisegon/propuesta-belo/) (71 pines, pide iniciar sesión).
- [E-wallet app design](https://ar.pinterest.com/pin/833447474838537611/): fondo oscuro con verde, tarjeta metálica.
- [Finance Mobile App](https://ar.pinterest.com/pin/833447474838529634/): negro, saldo grande, botones redondos.
- [Home para app de trading](https://ar.pinterest.com/pin/833447474838532735/)
- [Shop UI oscura](https://ar.pinterest.com/pin/1108378158349137816/): tarjetas blancas sobre negro, barra flotante.
- [Fitness app concept](https://ar.pinterest.com/pin/1125337025668233935/)

Ver [[Personaje Beli]].

## Ilustraciones de belo
belo tiene un estilo propio de ilustración. Lo usamos en lo más visual: novedades de la home, recomendaciones, categorías y tarjetas promocionales.

**Cómo es el estilo**
- Isométrico, en 3D plano: el volumen sale de un canto negro, no de sombras realistas.
- Objetos violeta saturado (`#5A34F0` a `#6E1CFF`) con un **contorno menta grueso**, como un neón.
- **Hologramas**: a veces el objeto se dibuja solo con líneas menta y sale del celular con un haz de luz menta.
- La **sonrisa de belo** o un ✓ en la pantalla del celular.
- Escenario: fondo azul noche que se va a violeta (`#0A0628` a `#4B1FD8`). Sobre fondos claros o menta el contorno se pierde: no usarlas ahí.
- Un objeto por ilustración y mucho aire. Detalles de línea fina (monedas, anillos) flotando.

**Las que tenemos** (`mobile/assets/ilustraciones/`, componente `Illustration`)
| Archivo | Qué muestra | Dónde va |
|---|---|---|
| `cupula-cripto` | Cúpula con monedas cripto (trae su círculo de fondo) | Categoría Cripto en Mercado |
| `celular-dolar` | Celular con un $ holográfico | Categoría Dólar digital, novedad "Tus pesos rinden" |
| `alcancia-holograma` | Alcancía holográfica saliendo del celular | Encabezado de la Alcancía, novedad "Tu sueldo propio" |
| `banco-plataformas` | Banco con Deel, Payoneer, PayPal, Airbnb, Upwork | Novedad "Cobrá de afuera" (lleva a Ingresar → Plataformas) |
| `tarjeta-global` | Tarjeta con el mundo saliendo del celular | Novedad "Comprá afuera" |
| `posnet-tarjeta` | Posnet con la tarjeta belo y un ✓ | Novedad "Black Friday" |
| `qr-pago` | QR holográfico y celular con ✓ | Novedad "Pagá con Pix" |
| `valijas` | Dos valijas (banner con fondo pintado) | Objetivos de viaje en la Alcancía |
| `tienda-cripto`, `monedas-cripto`, `tarjeta-belo`, `belotag`, `libros` | Local "Virtual", monedas, tarjeta belo, chapitas $BELOTAG, libros con celular | Libres para Ingresar, Tarjetas, Enviar y guías |

Acciones y Oro se dibujaron en SVG con las mismas reglas (caras violeta o doradas, canto negro, contorno menta). Las ilustraciones en render 3D realista (tarjeta con monedas, tarjeta con cashback) son de otro estilo: no mezclarlas con las isométricas en una misma sección.

La novedad de la **Beli Card** muestra la misma tarjeta que la sección Tarjetas.

**Componentes con el estilo de belo**
- `PromoCard`: tarjeta publicitaria con el escenario de belo y una ilustración grande a la derecha. En Descubrir (Acciones y Beneficios).
- `ServiceIcon`: ícono de cada servicio de Descubrir. Placa violeta con canto negro y contorno menta; el dibujo en línea menta con sombra negra.

