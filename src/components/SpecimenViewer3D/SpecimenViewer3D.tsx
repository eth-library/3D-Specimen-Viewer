import React, { FC } from "react";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader";
import { PLYLoader } from "three/examples/jsm/loaders/PLYLoader";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader";
import { XYZLoader } from "three/examples/jsm/loaders/XYZLoader";
import { truncate } from "../../utils/string-utils";
import GLBViewer from "../GLBViewer/GLBViewer";
import PhotogrammetryViewerWrapper from "../PhotogrammetryViewerWrapper/PhotogrammetryViewerWrapper";
import ThreeViewer, {
  LoaderProto,
} from "../ThreeViewer/ThreeViewer";
import { SpecimenViewer3DWrapper } from "./SpecimenViewer3D.styled";

interface SpecimenViewer3DProps {
  src: string;
  // data?: ArrayBuffer;
  fileName?: string | null;
  fileType?: string | null; // allow manually passing the file type (extension or MIME-like)
}

const SpecimenViewer3D: FC<SpecimenViewer3DProps> = (
  props: SpecimenViewer3DProps
) => {
  if (!props.src) {
    return (
      <SpecimenViewer3DWrapper>
        No 3D file set to display.
      </SpecimenViewer3DWrapper>
    );
  }

  console.log(`Loading 3D model from ${props.src}`);
  // we allow multiple paths to detect the file type from the URL
  // this is useful for when we have both local and remote files,
  // as well as to compensate for data URLs, for example.
  
  // Clean the URL by removing query parameters and hash fragments
  const cleanUrl = props.src.split('?')[0].split('#')[0];
  const relevantFileName: string =
    props.fileName || cleanUrl.split("/").pop() || "";

  // Determine fileType with precedence: manual prop > auto-detection
  let fileType: string = "";
  const providedType = (props.fileType ?? "").trim();

  if (providedType) {
    // Accept either extension-like ("glb") or MIME-like ("model/gltf-binary")
    const maybeSubtype = providedType.includes("/")
      ? providedType.split("/")[1]
      : providedType;
    fileType = maybeSubtype || "";
  } else {
    // Fallback to file name or data URL-derived type
    const fileEnding: string = (relevantFileName.split(".").pop() as string) || "";
    fileType = fileEnding;
    if (props.src.startsWith("data:") && !props.fileName) {
      fileType = props.src.split(";")[0].split("/")[1] || "";
    }
  }

  // Attempt to detect file type from content-type header if necessary
  // this is needed e.g. for EasyDB
  const filetypeRegex = /^x\-([a-z]+)\-((bin)|(txt)|(text))$/;
  if (filetypeRegex.test(fileType)) {
    const match = filetypeRegex.exec(fileType);
    if (match && match.length > 1) {
      fileType = match[1];
    }
  }

  // Normalize some known subtypes to the expected extensions
  switch ((fileType || "").toLowerCase()) {
    case "gltf-binary":
      fileType = "glb";
      break;
    case "gltf+json":
      fileType = "gltf";
      break;
    default:
      break;
  }

  let loader: LoaderProto | null = null;

  // actually choose the appropriate loader or display component based on the file type
  switch (fileType.toLowerCase()) {
    case "gltf":
    case "glb":
      loader = GLTFLoader;
      // for now, the model viewer from Google is better than what we do
      // -> use that one instead of the ThreeViewer
      return (
        <SpecimenViewer3DWrapper>
          <GLBViewer src={props.src} />
        </SpecimenViewer3DWrapper>
      );
    case "obj":
      loader = OBJLoader;
      break;
    case "fbx":
      loader = FBXLoader;
      break;
    case "ply":
      loader = PLYLoader;
      break;
    case "stl":
      loader = STLLoader;
      break;
    case "xyz":
      loader = XYZLoader;
      break;
    case "p3v":
    case "zip":
      // yay, we support 3D files in ZIP archives
      // in this particular format
      return (
        <SpecimenViewer3DWrapper>
          <PhotogrammetryViewerWrapper
            src={props.src}
          ></PhotogrammetryViewerWrapper>
        </SpecimenViewer3DWrapper>
      );
    // also support some non-3D files, just because we can
    case "jpg":
    case "png":
    case "jpeg":
      return (
        <SpecimenViewer3DWrapper>
          <img src={props.src} alt={relevantFileName} />
        </SpecimenViewer3DWrapper>
      );
    case "mp4":
    case "ogv":
    case "webm":
      return (
        <SpecimenViewer3DWrapper>
          <video src={props.src} controls autoPlay />
        </SpecimenViewer3DWrapper>
      );
    case "mp3":
    case "wav":
    case "ogg":
      return (
        <SpecimenViewer3DWrapper>
          <audio src={props.src} controls autoPlay />
        </SpecimenViewer3DWrapper>
      );
    default:
      break;
  }

  if (loader !== null) {
    // default to our ThreeViewer for all loader types as specified above
    return (
      <SpecimenViewer3DWrapper>
        <ThreeViewer src={props.src} loader={loader} />
      </SpecimenViewer3DWrapper>
    );
  }

  // if no loader was found or the file type is not supported, display an error message
  return (
    <SpecimenViewer3DWrapper>
      <p>SpecimenViewer3D Component.</p>
      <p style={{ color: "red" }}>
        Source with type "{fileType}" from "{truncate(props.src, 50, "…")}" is
        currently not supported.
      </p>
    </SpecimenViewer3DWrapper>
  );
};

export default SpecimenViewer3D;
