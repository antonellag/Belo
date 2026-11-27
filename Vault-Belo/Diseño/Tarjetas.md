---
tags: [belo, diseno, tarjetas]
actualizado: 2026-11-27
---

# Tarjetas

Belo tiene **tres tarjetas**. No confundirlas: es lo que más se presta a error.

| Tarjeta | Para qué | Formato | Red | Diseño |
|---|---|---|---|---|
| **Tarjeta Local** | Compras en Argentina, con beneficios. Usa tus pesos | Virtual y física | Mastercard prepaga | Violeta belo con filo menta, chip, contactless, logo de belo y Mastercard (referencia de Anto) |
| **Tarjeta Global LUX** (Belo Lux) | Compras en el exterior sin impuestos. Usa tus dólares | Virtual | Visa Platinum | Holográfica multicolor plateada, "Global", "Terminada en 2991" (referencia de Anto) |
| **Beli Card** | La plata que administra Beli: rinde, paga suscripciones y metas | Virtual | Mastercard | Degradado de luz en turquesa y menta de belo, "Virtual ✦", chip y Mastercard plateados |

> [!warning] Belo Lux es la tarjeta de la persona. La Beli Card es la del agente. En QR se paga con Belo Lux, pesos o dólar digital, nunca con la Beli Card.

## Beli Card: cómo llegamos al diseño
1. **Primera versión:** violeta con el degradado del diagnóstico.
2. **Segunda (VIP):** negra metálica con brillo violeta, filo dorado, la orbe de Beli y "World Elite". Anto: "no me gusta mucho".
3. **Actual:** estilo "glow" como una tarjeta de referencia de Anto (degradado de luz difuminado, esquina oscura, destello claro abajo, arcos finos), pero en el turquesa y menta de belo y más parecida en espíritu a la Global LUX. Anto: "me re gusta".

Detalles técnicos: está dibujada con degradados radiales en SVG (`mobile/src/components/cards/CardArt.tsx`), con nombres únicos por tarjeta para que en la web no se mezclen los degradados de varias tarjetas en pantalla.

## Sección Tarjetas
- **Vitrina 3D** (referencia: animación de tarjetas de Revolut): la tarjeta flota inclinada, se balancea y cada 2,6 s gira de canto para mostrar la siguiente. Tocarla abre esa tarjeta. Se apaga si el teléfono tiene "reducir movimiento".
- **Una tarjeta**: la Local tiene pestañas Virtual / Física (al cambiar, media vuelta); las otras dicen "Solo virtual". Ver datos o PIN con Face ID, pausar (o congelar la Beli Card), billetera o detalle, beneficios.

Ver [[Mapa de la app]] y [[Funcionalidades]].
