import { ProfileService } from './profile.service';

describe('ProfileService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts without a level', () => {
    expect(new ProfileService().level()).toBeNull();
  });

  it('stores the chosen level for the next launch', () => {
    const first = new ProfileService();
    first.setLevel('intermediate');

    expect(first.level()).toBe('intermediate');
    expect(localStorage.getItem('mott.level')).toBe('intermediate');
    expect(new ProfileService().level()).toBe('intermediate');
  });

  it('ignores an unknown stored value', () => {
    localStorage.setItem('mott.level', 'expert');
    expect(new ProfileService().level()).toBeNull();
  });
});
