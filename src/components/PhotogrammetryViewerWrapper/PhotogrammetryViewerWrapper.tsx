import { createComponent } from "@lit/react";
import { PhotogrammetryViewer } from "@ulb-darmstadt/photogrammetry-viewer";
import React, { FC, useEffect, useState } from "react";
import { BounceLoader } from "react-spinners";
import { unzip, ZipEntry } from "unzipit";
import { PhotogrammetryViewerWrapperWrapper } from "./PhotogrammetryViewerWrapper.styled";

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

async function entryToDataURL(entry: ZipEntry): Promise<string> {
  try {
    return (await blobToBase64((await entry.blob()) as Blob)) as string;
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

const PhotogrammetryViewerWrapper: FC<PhotogrammetryViewerWrapperProps> = (
  props: PhotogrammetryViewerWrapperProps
) => {
  const [loaded, setLoaded] = useState<boolean>(false);
  const [status, setStatus] = useState<string>("Decompressing...");
  const [error, setError] = useState<string | null>(null);
  const [cameraXml, setCameraXml] = useState<string>("");
  const [gltfData, setGltfData] = useState<string>("");

  function handleError(error: any, when: string) {
    console.error("Error " + when + ":", error);
    setError(truncate(error.message, 1000, "..."));
  }

  useEffect(() => {
    async function parseFile() {
      unzip(props.src)
        .then(async ({ entries }) => {
          setStatus("Loading files...");
          // find xml file in entries
          let cameraFound: boolean = false;
          let gltfFound: boolean = false;
          for (const [name, entry] of Object.entries(entries)) {
            if (name.endsWith(".xml") && !cameraFound) {
              setStatus("Loading camera info...");
              try {
                setCameraXml(await entryToDataURL(entry));
              } catch (error: any) {
                handleError(error, "converting XML to base64");
              }
              cameraFound = true;
            }

            if (name.endsWith(".gltf") && !gltfFound) {
              setStatus("Loading 3D image...");
              try {
                setGltfData(await entryToDataURL(entry));
              } catch (error: any) {
                handleError(error, "converting gltf to base64");
              }
              gltfFound = true;
            }
          }

          window.pvHooks.addFilter(
            "2d-image-url",
            "bernhardwebstudio/3d-specimen-viewer",
            (url: string) => {
              try {
                return entryToDataURL(entries[url]);
              } catch (error: any) {
                handleError(error, "converting 2d entry to base64");
                return url; // return original URL if error occurs
              }
            }
          );

          setStatus("Loaded.");
          setLoaded(true);
        })
        .catch((error) => {
          handleError(error, "decompressing zip file");
        });
    }

    if (!loaded) {
      parseFile();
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
        <BounceLoader color="#32cd32" />
        {status}
      </PhotogrammetryViewerWrapperWrapper>
    );
  } else {
    return (
      <PhotogrammetryViewerWrapperWrapper>
        <PhotogrammetryViewerComponent
          src2D="/"
          src3D={gltfData}
          srcScanInformation={cameraXml}
        />
      </PhotogrammetryViewerWrapperWrapper>
    );
  }
};

export default PhotogrammetryViewerWrapper;
