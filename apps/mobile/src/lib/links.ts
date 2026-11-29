// Las páginas públicas de Rolar (web/legal, publicadas en el repo rolar con GitHub Pages): las que pide Google Play y
// a donde lleva el correo de confirmar la cuenta. Supabase debe permitir https://gerardobr01.github.io/rolar/** como
// dirección de vuelta (Authentication > URL Configuration); si no, el enlace lleva al «Site URL».
const LEGAL = 'https://gerardobr01.github.io/rolar/legal/';

export const PRIVACY_URL = LEGAL;
export const CONFIRMED_URL = `${LEGAL}confirmada.html`;
