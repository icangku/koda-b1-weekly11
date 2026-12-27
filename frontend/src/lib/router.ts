export type Params = Record<string, string | undefined>

/** Builds a path, leaving out empty parameters. */
export function pathTo(path: string, params: Params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter((entry): entry is [string, string] =>
      Boolean(entry[1]),
    ),
  ).toString()
  return `${path}${query && `?${query}`}`
}

/** Same as a link for the hash router. */
export const href = (path: string, params?: Params) => `#${pathTo(path, params)}`
