import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPackFromViteMiddleware } from '../src/assets/CustomPackLoader';

// /custom-pack/* is served only by the Vite dev middleware (vite.config.ts).
// A production build deployed under https://<user>.github.io/<repo-slug>/ must
// never request it: the root-absolute URL escapes the repo subpath and 404s.
describe('custom pack dev middleware probe', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  function stubBrowserWithFetch404() {
    vi.stubGlobal('window', {});
    vi.stubGlobal('document', {});
    const fetchSpy = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
      return new Response('Not Found', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchSpy);
    return fetchSpy;
  }

  it('fires zero network requests in a production build', async () => {
    vi.stubEnv('DEV', false);
    const fetchSpy = stubBrowserWithFetch404();

    const pack = await loadPackFromViteMiddleware();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(pack).toBeNull();
  });

  it('still probes the dev server middleware in dev', async () => {
    vi.stubEnv('DEV', true);
    const fetchSpy = stubBrowserWithFetch404();

    const pack = await loadPackFromViteMiddleware();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0]![0]).toBe('/custom-pack/manifest.json');
    expect(pack).toBeNull();
  });
});
