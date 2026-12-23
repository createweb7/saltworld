// Runs once when the server starts (Next.js instrumentation hook).
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { installIstDefault } = await import('./lib/ist-default.js');
    installIstDefault();
  }
}
