/** The version of the web: the commit its build was made from; none in a build made by hand. */
export const WEB_VERSION: string | null =
  (import.meta.env['VITE_WEB_VERSION'] as string | undefined)?.slice(0, 7) || null;
