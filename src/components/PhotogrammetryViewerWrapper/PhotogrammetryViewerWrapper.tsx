import { createComponent } from "@lit/react";
import { PhotogrammetryViewer } from "@ulb-darmstadt/photogrammetry-viewer";
import { PhotogrammetryViewerSettings } from "@ulb-darmstadt/photogrammetry-viewer/dist/public-settings";
import React, { FC, useEffect, useState } from "react";
import { unzip, ZipEntry } from "unzipit";
import { truncate } from "../../utils/string-utils";
import LoadingIndicator from "../LoadingIndicator/LoadingIndicator";
import { PhotogrammetryViewerWrapperWrapper } from "./PhotogrammetryViewerWrapper.styled";
import { fetchOrLoadFromCache, cleanupCache } from "../../utils/network-utils";
import { CommonZipFile, LocalZipFile } from "../../utils/remote-or-local-zip";
import { RemoteZip } from "remote-zip";

interface PhotogrammetryViewerWrapperProps {
  src: string;
}

// translate the lit element to a react component
const PhotogrammetryViewerComponent = createComponent({
  tagName: "photogrammetry-viewer",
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
    private zip: CommonZipFile,
    hdr: string | null
  ) {
    // disable skybox image for now, 
    // since we first have to detect their validity 
    // (google model viewer crashes otherwise, e.g. with png files, that are not obviously HDR)
    // this.skyBoxImage = hdr;
  }

  skyBoxImage: string | null;

  /**
   * Loads a 2D image file from the ZIP file, returns its content as an URL
   *
   * @param key the 2D image file name
   * @returns a promise to the 2D image file URL
   */
  async resolve2dFileURL(key: string): Promise<string> {
    let filePath: string | null = null;
    let entries = await this.zip.getFileList();
    const rootPath: string = entries[0];
    if (key in entries) {
      filePath = key;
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

      for (const possiblePrefix of possiblePrefixes) {
        for (const possibleSuffix of possibleSuffixes) {
          const possibleFile = possiblePrefix + key + possibleSuffix;
          if (possibleFile in entries) {
            filePath = possibleFile;
            break;
          }
        }
      }

      // we did not find the target file in the zip with our default heuristics
      // => search for all files which contain the key in their name, use the first one
      if (filePath == null) {
        // iterate keys of `entries` to find one containing `key`
        for (const entryKey of entries) {
          if (entryKey.includes(key)) {
            filePath = entryKey;
            break;
          }
        }
      }
    }
    if (filePath != null) {
      console.log("Resolved 2D file " + key + " to path in ZIP: " + filePath);
      return this.zip.getFileAsObjectURL(filePath);
    } else {
      // raise error
      throw new Error(`File not found in Zip: ${key}`);
    }
  }
}

/**
 * The React wrapper for the PhotogrammetryViewer lit element.
 *
 * @param props
 * @returns
 */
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

  /**
   * Log an error, as well as set it, such that it will be displayed to the user
   *
   * @param error the error to log
   * @param when the error message suffix for the user
   */
  function handleError(error: any, when: string) {
    console.error("Error " + when + ":", error);
    setError(truncate(error.message, 1000, "..."));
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
      setStatus(`Downloading...`);
      // first, try with the remote zip to save on bandwidth
      let zip: CommonZipFile | null = null;
      let fileList: string[] = [];
      try {
        zip = new RemoteZip(props.src);
        fileList = await zip.getFileList();
      } catch (error: any) {
        // if the remote zip failed, try with the "local zip"
        let response: Response = await fetchOrLoadFromCache(props.src, {
          onProgress(progress) {
            setStatus(`Downloading... ${Math.floor(progress.percentage)}%`);
          },
        });
        let blob = await response.blob();
        zip = await LocalZipFile.create(blob);
        fileList = await zip.getFileList();
      }

      setStatus("Parsing files...");
      try {
        // find xml file in entries
        let cameraFound: boolean = false;
        let gltfFound: boolean = false;
        console.log("Entries: ", fileList);
        let hdr: string | null = null;
        for (const name of fileList) {
          if (name.endsWith(".xml") && !cameraFound) {
            logAndSetStatus("Loading camera info from " + name + "...");
            try {
              setCameraXml(await zip.getFileAsObjectURL(name));
            } catch (error: any) {
              handleError(error, "converting XML to base64");
            }
            cameraFound = true;
          }

          if ((name.endsWith(".gltf") || name.endsWith(".glb")) && !gltfFound) {
            logAndSetStatus("Loading 3D image from " + name + "...");
            try {
              setGltfData(await zip.getFileAsObjectURL(name));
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
        for (const file of fileList) {
          for (const possibleHDRFile of possibleHDRfiles) {
            if (file.endsWith(possibleHDRFile)) {
              logAndSetStatus("Loading HDR image from " + file + "...");
              try {
                hdr = await zip.getFileAsObjectURL(file);
              } catch (error: any) {
                handleError(error, "converting HDR to base64");
              }
              break;
            }
          }
        }

        if (gltfFound && cameraFound) {
          setViewerSettings(new MyPhotogrammetryViewerSettings(zip, hdr));

          setStatus("Loaded.");
          setLoaded(true);
        } else {
          let errorText: string = "Did not find required files in the package.";
          if (!gltfFound) {
            errorText += "\n3D image data has not been found.";
          }
          if (!cameraFound) {
            errorText += "\nNo XML file with camera info has been found.";
          }
          setError(errorText);
          console.log(gltfFound, cameraFound);
        }
      } catch (error: any) {
        handleError(error, "while parsing files");
      }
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
