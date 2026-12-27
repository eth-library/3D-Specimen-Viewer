import { createComponent } from "@lit/react";
import { PhotogrammetryViewer } from "@ulb-darmstadt/photogrammetry-viewer";
import { PhotogrammetryViewerSettings } from "@ulb-darmstadt/photogrammetry-viewer/dist/public-settings";
import React, { FC, useEffect, useState } from "react";
import { RemoteZip } from "remote-zip";
import { cleanupCache, fetchOrLoadFromCache } from "../../utils/network-utils";
import { CommonZipFile, LocalZipFile } from "../../utils/remote-or-local-zip";
import { truncate } from "../../utils/string-utils";
import LoadingIndicator from "../LoadingIndicator/LoadingIndicator";
import { PhotogrammetryViewerWrapperWrapper } from "./PhotogrammetryViewerWrapper.styled";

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
 * Find the 2D image for a name from the scan information.
 *
 * These names are not necessarily unambiguous, therefore, exact matches are preferred:
 * first the full path, then the images in the folder "redof", then "edof".
 * Otherwise, the first path containing the name is used.
 *
 * @param fileList the paths of the files in the ZIP
 * @param key the name of the image, usually without folder and file extension
 * @returns the path of the image, if there is any
 */
function find2dFile(fileList: string[], key: string): string | undefined {
  const findInFolder = (folder: string) =>
    fileList.find((path) => {
      const [fileName, parent] = path.split("/").reverse();
      return (
        parent === folder &&
        (fileName === key || fileName.replace(/\.[^.]+$/, "") === key)
      );
    });

  return (
    fileList.find((path) => path === key) ??
    findInFolder("redof") ??
    findInFolder("edof") ??
    fileList.find((path) => path.includes(key))
  );
}

/**
 * Overrides the settings in order to do manual loading of the 2D images
 */
class MyPhotogrammetryViewerSettings implements PhotogrammetryViewerSettings {
  /**
   * Constructor for the settings, imposing the ZIP file
   *
   * @param zip the ZIP file to load the 2D images from
   * @param fileList the paths of the files in the ZIP,
   *  passed since listing them anew may require network requests
   */
  constructor(
    private zip: CommonZipFile,
    private fileList: string[],
  ) {}

  // skybox (HDR) images are disabled for now,
  // since we first have to detect their validity
  // (google model viewer crashes otherwise, e.g. with png files, that are not obviously HDR)
  skyBoxImage: string | null = null;

  /**
   * Loads a 2D image file from the ZIP file, returns its content as an URL
   *
   * @param key the 2D image name, see `find2dFile`
   * @returns a promise to the 2D image file URL
   */
  async resolve2dFileURL(key: string): Promise<string> {
    const filePath = find2dFile(this.fileList, key);
    if (filePath === undefined) {
      throw new Error(`File not found in Zip: ${key}`);
    }
    console.log("Resolved 2D file " + key + " to path in ZIP: " + filePath);
    return this.zip.getFileAsObjectURL(filePath);
  }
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

  // download and parse the file
  // the state is not reset here: use `key={src}` to switch to another file
  useEffect(() => {
    /**
     * Parse the zip file and extract the camera and 3D model files,
     * initialize everything as needed
     */
    async function parseFile() {
      // first, try with the remote zip to save on bandwidth
      let zip: CommonZipFile;
      let fileList: string[];
      try {
        zip = new RemoteZip(props.src);
        fileList = await zip.getFileList();
      } catch (error: any) {
        // if the remote zip failed, try with the "local zip"
        const response = await fetchOrLoadFromCache(props.src, {
          onProgress(progress) {
            setStatus(`Downloading... ${Math.floor(progress.percentage)}%`);
          },
        });
        zip = await LocalZipFile.create(await response.blob());
        fileList = await zip.getFileList();
      }

      /**
       * Extract a file from the ZIP, displaying the error if that fails
       *
       * @param name the path of the file in the ZIP
       * @param setUrl the setter to call with the object URL of the file
       */
      async function extractFile(name: string, setUrl: (url: string) => void) {
        try {
          setUrl(await zip.getFileAsObjectURL(name));
        } catch (error: any) {
          handleError(error, "extracting " + name);
        }
      }

      console.log("Entries: ", fileList);
      const cameraFile = fileList.find((name) => name.endsWith(".xml"));
      const modelFile = fileList.find(
        (name) => name.endsWith(".gltf") || name.endsWith(".glb"),
      );

      if (!cameraFile || !modelFile) {
        let errorText: string = "Did not find required files in the package.";
        if (!modelFile) {
          errorText += "\n3D image data has not been found.";
        }
        if (!cameraFile) {
          errorText += "\nNo XML file with camera info has been found.";
        }
        setError(errorText);
        return;
      }

      logAndSetStatus(
        `Loading camera info from ${cameraFile} and 3D image from ${modelFile}...`,
      );
      await Promise.all([
        extractFile(cameraFile, setCameraXml),
        extractFile(modelFile, setGltfData),
      ]);
      setViewerSettings(new MyPhotogrammetryViewerSettings(zip, fileList));
    }
    parseFile();
    cleanupCache();
  }, [props.src]);

  if (error != null) {
    // exit with error message if there has been one
    return (
      <PhotogrammetryViewerWrapperWrapper>
        Error: {error}
      </PhotogrammetryViewerWrapperWrapper>
    );
  } else if (!viewerSettings) {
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
        />
      </PhotogrammetryViewerWrapperWrapper>
    );
  }
};

export default PhotogrammetryViewerWrapper;
