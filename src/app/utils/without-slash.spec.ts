import { withoutSlash } from './without-slash';

describe('withoutSlash', () => {
  it('should replace every slash with a space', () => {
    expect(withoutSlash('ac/dc/live')).toBe('ac dc live');
  });

  it('should leave other characters untouched', () => {
    expect(withoutSlash("l'été 80 & co")).toBe("l'été 80 & co");
  });
});
