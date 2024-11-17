import { LoaderProto } from "@react-three/fiber";
import React, { FC } from "react";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader";
import { PLYLoader } from "three/examples/jsm/loaders/PLYLoader";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader";
import { XYZLoader } from "three/examples/jsm/loaders/XYZLoader";
import GLBViewer from "../GLBViewer/GLBViewer";
import PhotogrammetryViewerWrapper from "../PhotogrammetryViewerWrapper/PhotogrammetryViewerWrapper";
import ThreeViewer from "../ThreeViewer/ThreeViewer";
import { SpecimenViewer3DWrapper } from "./SpecimenViewer3D.styled";

interface SpecimenViewer3DProps {
  src: string;
  // data?: ArrayBuffer;
  fileName?: string | null;
}

const SpecimenViewer3D: FC<SpecimenViewer3DProps> = (
  props: SpecimenViewer3DProps
) => {
  if (!props.src) {
    return (
      <SpecimenViewer3DWrapper>No 3D file specified.</SpecimenViewer3DWrapper>
    );
  }

  console.log(`Loading 3D model from ${props.src}`);
  const relevantFileName: string =
    props.fileName || props.src.split("/").pop() || "";
  const fileEnding: string = relevantFileName.split(".").pop() as string;
  let fileType: string = fileEnding;
  if (props.src.startsWith("data:") && !props.fileName) {
    fileType = props.src.split(";")[0].split("/")[1] || "";
  }

  // Attempt to detect file type from content-type header if necessary
  let filetype_regex = /^x\-([a-z]+)\-((bin)|(txt)|(text))$/;
  if (filetype_regex.test(fileType)) {
    const match = filetype_regex.exec(fileType);
    if (match && match.length > 1) {
      fileType = match[1];
    }
  }

  let loader: LoaderProto<unknown> | null = null;

  switch (fileType.toLowerCase()) {
    case "gltf":
    case "glb":
      loader = GLTFLoader;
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
      return (
        <SpecimenViewer3DWrapper>
          <PhotogrammetryViewerWrapper
            src={props.src}
          ></PhotogrammetryViewerWrapper>
        </SpecimenViewer3DWrapper>
      );
    default:
      break;
  }

  if (loader !== null) {
    return (
      <SpecimenViewer3DWrapper>
        {/* <GLBViewer src={props.src} /> */}
        <ThreeViewer src={props.src} loader={loader} />
      </SpecimenViewer3DWrapper>
    );
  }

  return (
    <SpecimenViewer3DWrapper>
      SpecimenViewer3D Component. Source with type "{fileType}" is not
      supported.
    </SpecimenViewer3DWrapper>
  );
};

export default SpecimenViewer3D;
