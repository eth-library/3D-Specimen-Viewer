import {cleanupCache} from './network-utils';

it('It should only delete outdated cache entries', async () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  const minutesAgo = (minutes: number) => (Date.now() - minutes * 60 * 1000).toString();
  const cachedTimes: Record<string, string | null> = {
    'https://example.com/old.zip': minutesAgo(7),
    'https://example.com/new.zip': minutesAgo(5),
    'https://example.com/unknown.zip': null,
  };
  // jsdom does not provide the cache API
  const cache = {
    keys: async () => Object.keys(cachedTimes).map((url) => ({url})),
    // as in browsers, responses that were not created by `fetch` have no URL
    match: async ({url}: Request) => ({url: '', headers: {get: () => cachedTimes[url]}}),
    delete: jest.fn(async () => true),
  };
  Object.assign(globalThis, {caches: {open: async () => cache}});

  await cleanupCache();
  expect(cache.delete.mock.calls).toEqual([[{url: 'https://example.com/old.zip'}]]);
});
