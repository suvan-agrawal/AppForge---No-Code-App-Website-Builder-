import { backgroundOf, mailtoHref, parseItems, parseLines, splitList, videoEmbedUrl } from './blocks';

describe('block helpers', () => {
  it('parses pipe separated items and drops blank lines', () => {
    expect(parseItems('⚡ | Fast | Quick\n\n  Safe | Locked down ')).toEqual([
      ['⚡', 'Fast', 'Quick'],
      ['Safe', 'Locked down'],
    ]);
  });

  it('splits lists and lines', () => {
    expect(splitList('a; b ;; c')).toEqual(['a', 'b', 'c']);
    expect(parseLines('x\n \ny')).toEqual(['x', 'y']);
  });

  it('builds a gradient only when a second colour is set', () => {
    expect(backgroundOf('#111', '')).toBe('#111');
    expect(backgroundOf('#111', '#222')).toContain('linear-gradient');
  });

  it('only embeds YouTube and Vimeo links', () => {
    expect(videoEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(videoEmbedUrl('https://youtu.be/dQw4w9WgXcQ')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(videoEmbedUrl('https://vimeo.com/123456789')).toBe('https://player.vimeo.com/video/123456789');
    expect(videoEmbedUrl('https://evil.example/embed/dQw4w9WgXcQ')).toBeNull();
    expect(videoEmbedUrl('javascript:alert(1)')).toBeNull();
    expect(videoEmbedUrl('')).toBeNull();
  });

  it('validates email for mailto links', () => {
    expect(mailtoHref('hi@cafe.com')).toBe('mailto:hi@cafe.com');
    expect(mailtoHref('not an email')).toBe('');
  });
});
