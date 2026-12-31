// Original vector landscapes for practice and the prompt gallery.
export function poster(index) {
  const [sky, light, far, near, ink] = [
    ["#ef7559", "#ffe8a6", "#be5444", "#783742", "#301f35"],
    ["#4e5aab", "#ffd4ae", "#564884", "#343269", "#181d3e"],
    ["#69b8b0", "#fff7cc", "#438e87", "#226366", "#10333f"],
  ][index % 3];
  const sun = [245, 395, 166][index % 3];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="1280" height="800">
  <defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".72" stop-color="${light}"/></linearGradient></defs>
  <rect width="640" height="400" fill="url(#a)"/>
  <circle cx="${sun}" cy="148" r="82" fill="${light}"/>
  <path fill="${far}" d="M0 197L130 121 240 210 358 153 413 191 528 119 640 183V400H0Z"/>
  <path fill="${near}" d="M0 126Q75 203 171 214T340 272Q400 226 465 222T640 162V400H0Z"/>
  <path fill="${light}" d="M340 272 Q80 300 311 318T212 400H490Q570 349 336 320T340 272"/>
  <path fill="${ink}" d="M0 210Q110 287 160 305T256 400H0ZM640 207Q589 284 507 308T414 400H640Z"/>
  <g stroke="${ink}" fill="none" stroke-width="3"><path d="M297 88q12 0 18 9q7 -9 18 -9M336 69q8 0 13 7q5 -7 13 -7"/></g></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
