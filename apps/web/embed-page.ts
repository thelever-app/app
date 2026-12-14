import type { Connect, Plugin } from 'vite';

/** The page every address under /embed/ gets, as Firebase Hosting rewrites them; others, the same. */
export function embedPageOf(url: string): string {
  if (!url.startsWith('/embed/')) return url;
  const query = url.indexOf('?');
  return `/embed.html${query === -1 ? '' : url.slice(query)}`;
}

/**
 * The widget other websites embed at /embed/daily, served from its own page in development and in
 * the preview of the build, which otherwise give every address the page of the app.
 */
export function embedPage(): Plugin {
  const rewrite: Connect.NextHandleFunction = (request, _response, next) => {
    if (request.url) request.url = embedPageOf(request.url);
    next();
  };
  return {
    name: 'embed-page',
    configureServer: (server) => {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer: (server) => {
      server.middlewares.use(rewrite);
    },
  };
}
