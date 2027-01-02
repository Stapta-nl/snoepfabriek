import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** What search engines and shared links get to see. */
const SITE = 'https://stapta-nl.github.io/snoepfabriek/';
const PAGES = { '': 'index.html', 'gratis-typecursus/': 'public/gratis-typecursus/index.html' };
const read = (path: string) => readFileSync(path, 'utf8');
const find = (html: string, pattern: RegExp) => pattern.exec(html)?.[1] ?? '';

describe.each(Object.entries(PAGES))('page /%s', (path, file) => {
  const html = read(file);

  it('has a title and description that fit in a search result', () => {
    expect(find(html, /<title>(.*?)<\/title>/)).toMatch(/^.{20,60}$/);
    expect(find(html, /name="description" content="(.*?)"/)).toMatch(/^.{70,160}$/);
  });

  it('names its own address, which is in the sitemap', () => {
    expect(find(html, /rel="canonical" href="(.*?)"/)).toBe(SITE + path);
    expect(read('public/sitemap.xml')).toContain(`<loc>${SITE}${path}</loc>`);
  });

  it('has a picture that exists', () => {
    const image = find(html, /property="og:image" content="(.*?)"/);
    expect(image.startsWith(SITE)).toBe(true);
    expect(existsSync(`public/${image.slice(SITE.length)}`)).toBe(true);
  });
});

it('the page for parents loads nothing from elsewhere', () => {
  const html = read(PAGES['gratis-typecursus/']);
  expect(html).not.toMatch(/src="(https?:)?\/\//);
  expect(html).not.toMatch(/rel="(stylesheet|preload|preconnect)"|@import|url\(/);
  expect(() => JSON.parse(find(html, /ld\+json">([\s\S]*?)<\/script>/))).not.toThrow();
});
