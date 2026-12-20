// Many journal posts were imported from the old site with escape sequences
// stored as literal text — a backslash followed by "t", "n" or "r" — so pages
// showed "\t" / "\n" on screen. Turn them into plain whitespace on display
// (HTML collapses it anyway). A doubled backslash ("\\t") is left alone.

const LITERAL_ESCAPE = /(?<!\\)\\[tnr]/g;

export function cleanBlogHtml(html) {
  return String(html || '')
    .replace(LITERAL_ESCAPE, ' ')
    // The post title is the page's only h1; some imported posts carry another.
    .replace(/<(\/?)h1(?=[\s>])/gi, '<$1h2');
}

export function cleanBlogText(text) {
  return cleanBlogHtml(text).replace(/\s+/g, ' ').trim();
}
