// Responsive copies of the home photos (public/home/<name>-480/-800/-1200.webp,
// listed in home-image-variants.json). srcSet lets each browser download the
// size it needs instead of the full original.
import VARIANTS from './home-image-variants.json';

const at = (src, w) => src.replace(/\.webp$/, `-${w}.webp`);

export function srcSet(src) {
  const v = VARIANTS[src];
  if (!v) return undefined;
  return [...v.variants.map((w) => `${at(src, w)} ${w}w`), `${src} ${v.w}w`].join(', ');
}

// The smallest copy, for blurred backdrops where detail doesn't show.
export function smallest(src) {
  const v = VARIANTS[src];
  return v?.variants?.length ? at(src, v.variants[0]) : src;
}
