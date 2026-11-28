// Wrangler empaqueta estos archivos dentro del Worker (ver "rules" en wrangler.jsonc).
declare module '*.html' {
  const text: string;
  export default text;
}
declare module '*.webmanifest' {
  const text: string;
  export default text;
}
declare module '*.png' {
  const data: ArrayBuffer;
  export default data;
}
