/** Preguntas frecuentes que responde Beli. Antes de entrar y con sesión iniciada. */
export type HelpTopic = { q: string; a: string };

export const HELP_BEFORE_LOGIN: HelpTopic[] = [
  { q: 'No me llega el código', a: 'Revisá la carpeta de spam o promociones. Si pasaron 30 segundos, podés pedir otro desde la misma pantalla.' },
  { q: 'Ya no uso ese email', a: 'Entrá con Google o Apple si los usaste al crear la cuenta. Si no, te paso con una persona del equipo con tu caso ya armado.' },
  { q: 'Mi cuenta está pausada', a: 'Te digo qué documentación falta y cuánto suele tardar. No hace falta que lo expliques de nuevo cuando te atienda una persona.' },
];

export const HELP_IN_APP: HelpTopic[] = [
  { q: '¿Dónde está mi plata?', a: 'Te muestro el estado de cada movimiento: si está en proceso, por qué y cuánto suele tardar.' },
  { q: '¿Cuánto me cuesta cambiar de moneda?', a: 'Antes de cada cambio te muestro la cotización y el costo del spread. Sin sorpresas.' },
  { q: 'Quiero hablar con una persona', a: 'Te paso con alguien del equipo con todo tu caso ya armado, para que no tengas que explicarlo de nuevo.' },
];
