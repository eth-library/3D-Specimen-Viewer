import React, { FC } from "react";
import { DAEModel, DirectionLight, GltfModel, OBJModel } from "react-3d-viewer";
import { SpecimenViewer3DWrapper } from "./SpecimenViewer3D.styled";
import PhotogrammetryViewerWrapper from "../PhotogrammetryViewerWrapper/PhotogrammetryViewerWrapper";

interface SpecimenViewer3DProps {
  src: string;
}

const SpecimenViewer3D: FC<SpecimenViewer3DProps> = (
  props: SpecimenViewer3DProps
) => {
  const fileEnding: string = props.src.split(".").pop() as string;

  switch (fileEnding.toLowerCase()) {
    case "gltf":
      return (
        <SpecimenViewer3DWrapper>
          <GltfModel src={props.src}></GltfModel>
        </SpecimenViewer3DWrapper>
      );
    case "obj":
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
      SpecimenViewer3D Component
    </SpecimenViewer3DWrapper>
  );
};

export default SpecimenViewer3D;
