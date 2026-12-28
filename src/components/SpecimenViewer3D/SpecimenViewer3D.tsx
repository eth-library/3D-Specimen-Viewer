import React, { FC } from "react";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader";
import { PLYLoader } from "three/examples/jsm/loaders/PLYLoader";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader";
import { XYZLoader } from "three/examples/jsm/loaders/XYZLoader";
import { detectFileType, getFileName } from "../../utils/file-type-utils";
import { truncate } from "../../utils/string-utils";
import GLBViewer from "../GLBViewer/GLBViewer";
import PhotogrammetryViewerWrapper from "../PhotogrammetryViewerWrapper/PhotogrammetryViewerWrapper";
import ThreeViewer from "../ThreeViewer/ThreeViewer";
import { SpecimenViewer3DWrapper } from "./SpecimenViewer3D.styled";

interface SpecimenViewer3DProps {
  src: string;
  fileName?: string | null;
  fileType?: string | null; // allow manually passing the file type (extension or MIME-like)
}

/**
 * Choose the appropriate component to display the file, based on its type
 *
 * @param props the props of the SpecimenViewer3D
 * @returns the element to display
 */
function renderViewer({ src, fileName, fileType: providedType }: SpecimenViewer3DProps) {
  if (!src) {
    return "No 3D file set to display.";
  }

  const fileType = detectFileType(src, fileName, providedType);

  switch (fileType.toLowerCase()) {
    case "gltf":
    case "glb":
      // for now, the model viewer from Google is better than what we do
      // -> use that one instead of the ThreeViewer
      return <GLBViewer src={src} />;
    case "obj":
      return <ThreeViewer src={src} loader={OBJLoader} />;
    case "fbx":
      return <ThreeViewer src={src} loader={FBXLoader} />;
    case "ply":
      return <ThreeViewer src={src} loader={PLYLoader} />;
    case "stl":
      return <ThreeViewer src={src} loader={STLLoader} />;
    case "xyz":
      return <ThreeViewer src={src} loader={XYZLoader} />;
    case "p3v":
    case "zip":
      // yay, we support 3D files in ZIP archives
      // in this particular format
      return <PhotogrammetryViewerWrapper key={src} src={src} />;
    // also support some non-3D files, just because we can
    case "jpg":
    case "png":
    case "jpeg":
      return <img src={src} alt={fileName || getFileName(src)} />;
    case "mp4":
    case "ogv":
    case "webm":
      return <video src={src} controls autoPlay />;
    case "mp3":
    case "wav":
    case "ogg":
      return <audio src={src} controls autoPlay />;
    default:
      return (
        <>
          <p>SpecimenViewer3D Component.</p>
          <p style={{ color: "red" }}>
            Source with type "{fileType}" from "{truncate(src, 50, "…")}" is
            currently not supported.
          </p>
        </>
      );
  }
}

const SpecimenViewer3D: FC<SpecimenViewer3DProps> = (
  props: SpecimenViewer3DProps
) => {
  if (props.src) {
    // data URLs may be several MB long
    console.log(`Loading 3D model from ${truncate(props.src, 200, "…")}`);
  }

  return (
    <SpecimenViewer3DWrapper>{renderViewer(props)}</SpecimenViewer3DWrapper>
  );
};

export default SpecimenViewer3D;
