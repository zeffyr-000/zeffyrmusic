/**
 * A search term usable as one path segment: Apache answers 404 to an encoded slash,
 * and the API reads « ac dc » the same way as « ac/dc ».
 */
export function withoutSlash(term: string): string {
  return term.replaceAll('/', ' ');
}
