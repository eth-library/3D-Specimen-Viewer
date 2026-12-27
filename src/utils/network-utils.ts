import fetchProgress, { FetchProgressInitOptions } from "fetch-progress";

const CACHE_NAME = "photogrammetry-viewer-cache";

/**
 * Fetch from an URL, and/or read from cache if available.
 * If not available, fetch from the URL and store in cache.
 *
 * @param url the URL to fetch
 * @param progressHandler the progress handler for fetch-progress
 * @returns
 */
export async function fetchOrLoadFromCache(
  url: string,
  progressHandler: FetchProgressInitOptions
): Promise<Response> {
  const cache = await caches.open(CACHE_NAME);
  const cachedResponse = await cache.match(url);
  if (cachedResponse) {
    console.log("Using cached response for " + url);
    return cachedResponse;
  }

  const response = await fetch(url).then(fetchProgress(progressHandler));
  // only cache http and https schemes, others, such as data or blob, are not supported
  // by the cache API
  if (url.startsWith("http:") || url.startsWith("https:")) {
    console.info("Caching response for " + url);
    response.headers.append("cached-time", Date.now().toString());
    try {
      await cache.put(url, response.clone());
    } catch (error) {
      console.error(`Error caching response for ${url}:`, error);
    }
  }
  return response;
}

/**
 * Delete outdated cache entries
 *
 * Since we use relatively large files, it's a good idea to periodically clean up the cache to make space.
 *
 * @returns
 */
export async function cleanupCache() {
  const cache = await caches.open(CACHE_NAME);
  // go by the requests, since the stored responses do not know their URL:
  // they were created by fetch-progress, not directly by `fetch`
  for (const request of await cache.keys()) {
    const response = await cache.match(request);
    const responseDate: number = parseInt(
      response?.headers.get("cached-time") ?? Date.now().toString()
    );
    // We assume 6 min of time to be an appropriate age to delete the cache entry
    // It's a trade-off between cache efficiency and memory usage
    if ((Date.now() - responseDate) / 1000 > 360) {
      console.log("Deleting outdated cache entry for " + request.url);
      await cache.delete(request);
    }
  }
}
