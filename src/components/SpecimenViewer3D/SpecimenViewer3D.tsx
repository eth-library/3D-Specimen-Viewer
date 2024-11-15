import React, { FC } from "react";
import { DAEModel, DirectionLight, GltfModel, OBJModel } from "react-3d-viewer";
import PhotogrammetryViewerWrapper from "../PhotogrammetryViewerWrapper/PhotogrammetryViewerWrapper";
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
    fileType = props.src.split(";")[0].split("/")[1];
  }

  switch (fileType.toLowerCase()) {
    case "gltf":
    case "glb":
    case "x-gltf-bin":
      return (
        <SpecimenViewer3DWrapper>
          <GltfModel src={props.src}>
            {/* <AmbientLight color={0xffffff} /> */}
          </GltfModel>
        </SpecimenViewer3DWrapper>
      );
    case "obj":
    case "x-obj-bin":
      return (
        <SpecimenViewer3DWrapper>
          <OBJModel src={props.src} texPath="" />
        </SpecimenViewer3DWrapper>
      );
    case "dae":
      return (
        <SpecimenViewer3DWrapper>
          <DAEModel src={props.src}>
            <DirectionLight color={0xdddddd} />
          </DAEModel>
        </SpecimenViewer3DWrapper>
      );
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

  return (
    <SpecimenViewer3DWrapper>
      SpecimenViewer3D Component. Source with type "{fileType}" is not
      supported.
    </SpecimenViewer3DWrapper>
  );
};

export default SpecimenViewer3D;
