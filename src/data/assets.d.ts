// Lets us import the raw text of a .csv (or any file) via Vite's `?raw` suffix.
declare module '*?raw' {
  const content: string;
  export default content;
}
