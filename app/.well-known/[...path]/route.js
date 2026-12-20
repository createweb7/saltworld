// Nothing is published under /.well-known. Without this, the old-blog route
// ([legacySlug]/[legacyId]) answers with a web page and a 200 status, which
// tools read as a broken file instead of a missing one.
export function GET() {
  return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
}
