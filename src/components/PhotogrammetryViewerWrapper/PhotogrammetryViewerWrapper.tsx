import {createComponent} from '@lit/react';
import {PhotogrammetryViewer} from '@ulb-darmstadt/photogrammetry-viewer';
import {PhotogrammetryViewerSettings} from '@ulb-darmstadt/photogrammetry-viewer/dist/public-settings';
import fetchProgress, {FetchProgressInitOptions} from 'fetch-progress';
import React, {FC, useEffect, useState} from 'react';
import {unzip, ZipEntry} from 'unzipit';
import {truncate} from '../../utils/string-utils';
import LoadingIndicator from '../LoadingIndicator/LoadingIndicator';
import {PhotogrammetryViewerWrapperWrapper} from './PhotogrammetryViewerWrapper.styled';

interface PhotogrammetryViewerWrapperProps {
  src: string;
}

/**
 * Convert a zip entry to an URL that can be used to load the file, e.g. using `fetch`.
 *
 * Note that this function returns a Promise that resolves to an object URL,
 * which is not automatically invalidated/revoked.
 * If you can, try to invalidate the URL when you're done with it.
 *
 * @param entry the zip entry to convert to an object (formerly data) URL
 * @returns
 */
async function entryToURL(entry: ZipEntry): Promise<string> {
  try {
    return URL.createObjectURL(await entry.blob());
  } catch (error) {
    console.error(`Error reading entry: ${error}`, error);
    throw error;
  }
}

// translate the lit element to a react component
const PhotogrammetryViewerComponent = createComponent({
  tagName: 'photogrammetry-viewer',
  elementClass: PhotogrammetryViewer,
  react: React,
});

/**
 * Overrides the settings in order to do manual loading of the 2D images
 */
class MyPhotogrammetryViewerSettings implements PhotogrammetryViewerSettings {
  /**
   * Constructor for the settings, imposing the ZIP entries
   *
   * @param entries the ZIP entries
   * @param hdr the path to the HDR (skybox) image
   */
  constructor(
    private entries: { [key: string]: ZipEntry },
    hdr: string | null,
  ) {
    this.skyBoxImage = hdr;
  }

  skyBoxImage: string | null;

  /**
   * Loads a 2D image file from the ZIP file, returns its content as an URL
   *
   * @param key the 2D image file name
   * @returns a promise to the 2D image file URL
   */
  resolve2dFileURL(key: string): Promise<string> {
    let file: ZipEntry | null = null;
    const rootPath: string = Object.keys(this.entries)[0];
    if (key in this.entries) {
      file = this.entries[key];
    } else {
      // the "in" operator should be much faster
      // than the search for the key as a substring in all keys
      // it should therefore be generally worth it to check
      // some defaults paths here
      const possiblePrefixes = [
        'redof/',
        'edof/',
        rootPath + 'redof/',
        rootPath + 'edof/',
      ];
      const possibleSuffixes = [
        '.jpg',
        '.png',
        '.jpeg',
        '.JPG',
        '.PNG',
        '.JPEG',
        '.gif',
        '.GIF',
      ];

      for (const possiblePrefox of possiblePrefixes) {
        for (const possibleSuffix of possibleSuffixes) {
          const possibleFile = possiblePrefox + key + possibleSuffix;
          if (possibleFile in this.entries) {
            file = this.entries[possibleFile];
            break;
          }
        }
      }

      // we did not find the target file in the zip with our default heuristics
      // => search for all files which contain the key in their name, use the first one
      if (file == null) {
        // iterate keys of `entries` to find one containing `key`
        for (const [entryKey, entry] of Object.entries(this.entries)) {
          if (entryKey.includes(key)) {
            file = entry;
            break;
          }
        }
      }
    }
    if (file != null) {
      console.log('Resolved 2D file ' + key + ' to path in ZIP: ' + file.name);
      return entryToURL(file);
    } else {
      // raise error
      throw new Error(`File not found in Zip: ${key}`);
    }
  }
}

/**
 * Fetch from an URL, and/or read from cache if available.
 * If not available, fetch from the URL and store in cache.
 *
 * @param url the URL to fetch
 * @param progressHandler the progress handler for fetch-progress
 * @returns
 */
function fetchOrLoadFromCache(
    url: string,
    progressHandler: FetchProgressInitOptions,
): Promise<Response> {
  return caches.open('photogrammetry-viewer-cache').then((cache) => {
    return cache.match(url).then((response) => {
      if (response) {
        console.log('Using cached response for ' + url);
        return response;
      }
      return fetch(url)
          .then(fetchProgress(progressHandler))
          .then(async (response) => {
          // only cache http and https schemes, others, such as data or blob, are not supported
          // by the cache API
            if (url.startsWith('http:') || url.startsWith('https:')) {
              console.info('Caching response for ' + url);
              response.headers.append('cached-time', Date.now().toString());
              await cache.put(url, response.clone());
            }
            return response;
          });
    });
  });
}

/**
 * Delete outdated cache entries
 *
 * Since we use relatively large files, it's a good idea to periodically clean up the cache to make space.
 *
 * @returns
 */
function cleanupCache() {
  return caches.open('photogrammetry-viewer-cache').then((cache) => {
    cache.matchAll().then((responses) => {
      responses.forEach((response: Response) => {
        const responseDate: number = parseInt(
            response.headers.get('cached-time') ?? Date.now().toString(),
        );
        // We assume 6 min of time to be an appropriate age to delete the cache entry
        // It's a trade-off between cache efficiency and memory usage
        if ((Date.now() - responseDate) / 1000 > 360) {
          console.log('Deleting outdated cache entry for ' + response.url);
          cache.delete(response.url);
        }
      });
    });
  });
}

/**
 * The React wrapper for the PhotogrammetryViewer lit element.
 *
 * @param props
 * @returns
 */
const PhotogrammetryViewerWrapper: FC<PhotogrammetryViewerWrapperProps> = (
    props: PhotogrammetryViewerWrapperProps,
) => {
  const [loaded, setLoaded] = useState<boolean>(false);
  const [status, setStatus] = useState<string>('Downloading...');
  const [error, setError] = useState<string | null>(null);
  const [cameraXml, setCameraXml] = useState<string>('');
  const [gltfData, setGltfData] = useState<string>('');
  const [viewerSettings, setViewerSettings] = useState<
    PhotogrammetryViewerSettings | undefined
  >(undefined);

  /**
   * Log an error, as well as set it, such that it will be displayed to the user
   *
   * @param error the error to log
   * @param when the error message suffix for the user
   */
  function handleError(error: any, when: string) {
    console.error('Error ' + when + ':', error);
    setError(truncate(error.message, 1000, '...'));
  }

  /**
   * Log and display the current loading status
   *
   * @param status the new status
   */
  function logAndSetStatus(status: string) {
    setStatus(status);
    console.log(status);
  }

  // useEffect to handle the file download and parsing only once per props change
  useEffect(() => {
    /**
     * Parse the zip file and extract the camera and 3D model files,
     * initialize everything as needed
     */
    async function parseFile() {
      // load the zip file
      fetchOrLoadFromCache(props.src, {
        onProgress(progress) {
          setStatus(`Downloading... ${Math.floor(progress.percentage)}%`);
        },
      })
      // convert the zip file
          .then((response) => {
            return response.blob();
          })
          .then((blob) => {
            setStatus('Decompressing...');

            // actually unzip the file
            unzip(blob)
                .then(async ({entries}) => {
                  setStatus('Parsing files...');
                  // find xml file in entries
                  let cameraFound: boolean = false;
                  let gltfFound: boolean = false;
                  console.log('Entries:', Object.keys(entries));
                  let hdr: string | null = null;
                  for (const [name, entry] of Object.entries(entries)) {
                    if (name.endsWith('.xml') && !cameraFound) {
                      logAndSetStatus('Loading camera info from ' + name + '...');
                      try {
                        setCameraXml(await entryToURL(entry));
                      } catch (error: any) {
                        handleError(error, 'converting XML to base64');
                      }
                      cameraFound = true;
                    }

                    if (
                      (name.endsWith('.gltf') || name.endsWith('.glb')) &&
                  !gltfFound
                    ) {
                      logAndSetStatus('Loading 3D image from ' + name + '...');
                      try {
                        setGltfData(await entryToURL(entry));
                      } catch (error: any) {
                        handleError(error, 'converting gltf to base64');
                      }
                      gltfFound = true;
                    }

                    if (gltfFound && cameraFound) {
                      break;
                    }
                  }

                  setStatus('Looking for HDR image...');
                  // check whether there is a HDR image we can/want to use
                  const possibleHDRfiles = [
                    'hdr.jpg',
                    'hdr.jpeg',
                    'hdr.png',
                    'HDR.jpg',
                    'HDR.jpeg',
                    'HDR.png',
                  ];
                  for (const file of possibleHDRfiles) {
                    if (file in entries) {
                      logAndSetStatus('Loading HDR image from ' + file + '...');
                      try {
                        hdr = await entryToURL(entries[file]);
                      } catch (error: any) {
                        handleError(error, 'converting HDR to base64');
                      }
                    }
                  }

                  if (gltfFound && cameraFound) {
                    setViewerSettings(
                        new MyPhotogrammetryViewerSettings(entries, hdr),
                    );

                    setStatus('Loaded.');
                    setLoaded(true);
                  } else {
                    let errorText: string =
                  'Did not find required files in the package.';
                    if (!gltfFound) {
                      errorText += '\n3D image data has not been found.';
                    }
                    if (!cameraFound) {
                      errorText += '\nNo XML file with camera info has been found.';
                    }
                    setError(errorText);
                    console.log(gltfFound, cameraFound);
                  }
                })
                .catch((error) => {
                  handleError(error, 'decompressing zip file');
                });
          })
          .catch((error) => {
            handleError(error, 'loading file');
          });
    }
    if (!loaded) {
      parseFile();
      cleanupCache();
    }
  }, [props.src]);

  if (error != null) {
    // exit with error message if there has been one
    return (
      <PhotogrammetryViewerWrapperWrapper>
        Error: {error}
      </PhotogrammetryViewerWrapperWrapper>
    );
  } else if (!loaded) {
    // display a loading spinner while waiting for the files
    return (
      <PhotogrammetryViewerWrapperWrapper>
        <LoadingIndicator statusMessage={status} />
      </PhotogrammetryViewerWrapperWrapper>
    );
  } else {
    // finally all loaded without errors -> actually show the photogrammetry viewer
    return (
      <PhotogrammetryViewerWrapperWrapper>
        <PhotogrammetryViewerComponent
          src2D="/"
          src3D={gltfData}
          srcScanInformation={cameraXml}
          viewSettings={viewerSettings}
          isYupTransformApplied={true}
        />
      </PhotogrammetryViewerWrapperWrapper>
    );
  }
};

export default PhotogrammetryViewerWrapper;
