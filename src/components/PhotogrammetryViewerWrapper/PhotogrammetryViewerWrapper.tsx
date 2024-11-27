import { createComponent } from "@lit/react";
import { PhotogrammetryViewer } from "@ulb-darmstadt/photogrammetry-viewer";
import { PhotogrammetryViewerSettings } from "@ulb-darmstadt/photogrammetry-viewer/dist/public-settings";
import fetchProgress, { FetchProgressInitOptions } from "fetch-progress";
import React, { FC, useEffect, useState } from "react";
import { BounceLoader } from "react-spinners";
import { unzip, ZipEntry } from "unzipit";
import {
  PhotogrammetryViewerWrapperWrapper,
  StatusWrapper,
} from "./PhotogrammetryViewerWrapper.styled";

interface PhotogrammetryViewerWrapperProps {
  src: string;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, _) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(blob);
  });
}

async function entryToURL(entry: ZipEntry): Promise<string> {
  try {
    return URL.createObjectURL(await entry.blob());
    // return (await blobToBase64((await entry.blob()) as Blob)) as string;
  } catch (error) {
    console.error(`Error reading entry: ${error}`, error);
    throw error;
  }
}

const PhotogrammetryViewerComponent = createComponent({
  tagName: "photogrammetry-viewer",
  elementClass: PhotogrammetryViewer,
  react: React,
});

var truncate = function (
  fullStr: string,
  strLen: int,
  separator: string | null = null
) {
  if (fullStr.length <= strLen) return fullStr;

  separator = separator || "...";

  var sepLen = separator.length,
    charsToShow = strLen - sepLen,
    frontChars = Math.ceil(charsToShow / 2),
    backChars = Math.floor(charsToShow / 2);

  return (
    fullStr.substr(0, frontChars) +
    separator +
    fullStr.substr(fullStr.length - backChars)
  );
};

class MyPhotogrammetryViewerSettings implements PhotogrammetryViewerSettings {
  constructor(
    private entries: { [key: string]: ZipEntry },
    hdr: string | null
  ) {
    this.skyBoxImage = hdr;
  }

  skyBoxImage: string | null;

  resolve2dFileURL(key: string): Promise<string> {
    var file: ZipEntry | null = null;
    const rootPath: string = Object.keys(this.entries)[0];
    if (key in this.entries) {
      file = this.entries[key];
    } else {
      // the "in" operator should be much faster
      // than the search for the key as a substring in all keys
      // it should therefore be generally worth it to check
      // some defaults paths here
      const possiblePrefixes = [
        "redof/",
        "edof/",
        rootPath + "redof/",
        rootPath + "edof/",
      ];
      const possibleSuffixes = [
        ".jpg",
        ".png",
        ".jpeg",
        ".JPG",
        ".PNG",
        ".JPEG",
        ".gif",
        ".GIF",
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
      console.log("Resolved 2D file " + key + " to path in ZIP: " + file.name);
      return entryToURL(file);
    } else {
      // raise error
      throw new Error(`File not found in Zip: ${key}`);
    }
  }
}

/**
 * Fetch from an URL, and/or read from cache if available
 *
 * @param url the URL to fetch
 * @param progressHandler the progress handler for fetch-progress
 * @returns
 */
function fetchOrLoadFromCache(
  url: string,
  progressHandler: FetchProgressInitOptions
): Promise<Response> {
  return caches.open("photogrammetry-viewer-cache").then((cache) => {
    return cache.match(url).then((response) => {
      if (response) {
        console.log("Using cached response for " + url);
        return response;
      }
      return fetch(url)
        .then(fetchProgress(progressHandler))
        .then(async (response) => {
          response.headers.append("cached-time", Date.now().toString());
          await cache.put(url, response.clone());
          return response;
        });
    });
  });
}

/**
 * Delete outdated cache entries
 *
 * @returns
 */
function cleanupCache() {
  return caches.open("photogrammetry-viewer-cache").then((cache) => {
    cache.matchAll().then((responses) => {
      responses.forEach((response: Response) => {
        const responseDate: number = parseInt(
          response.headers.get("cached-time") ?? Date.now().toString()
        );
        // 6 min of time
        if ((Date.now() - responseDate) / 1000 > 360) {
          console.log("Deleting outdated cache entry for " + response.url);
          cache.delete(response.url);
        }
      });
    });
  });
}

const PhotogrammetryViewerWrapper: FC<PhotogrammetryViewerWrapperProps> = (
  props: PhotogrammetryViewerWrapperProps
) => {
  const [loaded, setLoaded] = useState<boolean>(false);
  const [status, setStatus] = useState<string>("Downloading...");
  const [error, setError] = useState<string | null>(null);
  const [cameraXml, setCameraXml] = useState<string>("");
  const [gltfData, setGltfData] = useState<string>("");
  const [viewerSettings, setViewerSettings] = useState<
    PhotogrammetryViewerSettings | undefined
  >(undefined);

  function handleError(error: any, when: string) {
    console.error("Error " + when + ":", error);
    setError(truncate(error.message, 1000, "..."));
  }

  function logAndSetStatus(status: string) {
    setStatus(status);
    console.log(status);
  }

  useEffect(() => {
    async function parseFile() {
      const cache = await caches.open("photogrammetry-viewer-cache");

      fetchOrLoadFromCache(props.src, {
        onProgress(progress) {
          setStatus(`Downloading... ${Math.floor(progress.percentage)}%`);
        },
      })
        .then((response) => {
          return response.blob();
        })
        .then((blob) => {
          setStatus("Decompressing...");

          unzip(blob)
            .then(async ({ entries }) => {
              setStatus("Parsing files...");
              // find xml file in entries
              let cameraFound: boolean = false;
              let gltfFound: boolean = false;
              console.log("Entries:", Object.keys(entries));
              let hdr: string | null = null;
              for (const [name, entry] of Object.entries(entries)) {
                if (name.endsWith(".xml") && !cameraFound) {
                  logAndSetStatus("Loading camera info from " + name + "...");
                  try {
                    setCameraXml(await entryToURL(entry));
                  } catch (error: any) {
                    handleError(error, "converting XML to base64");
                  }
                  cameraFound = true;
                }

                if (
                  (name.endsWith(".gltf") || name.endsWith(".glb")) &&
                  !gltfFound
                ) {
                  logAndSetStatus("Loading 3D image from " + name + "...");
                  try {
                    setGltfData(await entryToURL(entry));
                  } catch (error: any) {
                    handleError(error, "converting gltf to base64");
                  }
                  gltfFound = true;
                }

                if (gltfFound && cameraFound) {
                  break;
                }
              }

              setStatus("Looking for HDR image...");
              // check whether there is a HDR image we can/want to use
              const possibleHDRfiles = [
                "hdr.jpg",
                "hdr.jpeg",
                "hdr.png",
                "HDR.jpg",
                "HDR.jpeg",
                "HDR.png",
              ];
              for (const file of possibleHDRfiles) {
                if (file in entries) {
                  logAndSetStatus("Loading HDR image from " + file + "...");
                  try {
                    hdr = await entryToURL(entries[file]);
                  } catch (error: any) {
                    handleError(error, "converting HDR to base64");
                  }
                }
              }

              if (gltfFound && cameraFound) {
                setViewerSettings(
                  new MyPhotogrammetryViewerSettings(entries, hdr)
                );

                setStatus("Loaded.");
                setLoaded(true);
              } else {
                setError("Did not find required files in the package.");
                console.log(gltfFound, cameraFound);
              }
            })
            .catch((error) => {
              handleError(error, "decompressing zip file");
            });
        })
        .catch((error) => {
          handleError(error, "loading file");
        });
    }
    if (!loaded) {
      parseFile();
      cleanupCache();
    }
  }, [props.src]);

  if (error != null) {
    return (
      <PhotogrammetryViewerWrapperWrapper>
        Error: {error}
      </PhotogrammetryViewerWrapperWrapper>
    );
  } else if (!loaded) {
    return (
      <PhotogrammetryViewerWrapperWrapper>
        <StatusWrapper>
          <BounceLoader color="#32cd32" />
          {status}
        </StatusWrapper>
      </PhotogrammetryViewerWrapperWrapper>
    );
  } else {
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
