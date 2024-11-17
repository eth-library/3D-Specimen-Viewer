import { Html, OrbitControls, useProgress } from "@react-three/drei";
import { Canvas, LoaderProto, useLoader } from "@react-three/fiber";
import { folder, useControls } from "leva";
import React, { FC, Suspense } from "react";
import { ThreeViewerWrapper } from "./ThreeViewer.styled";

interface ThreeViewerProps<T = unknown> {
  src: string;
  loader: LoaderProto<T>;
}

function ProgressView() {
  const { active, progress, errors, item, loaded, total } = useProgress();
  return <Html center>{progress} % loaded</Html>;
}

const ThreeViewer: FC<ThreeViewerProps> = (props: ThreeViewerProps) => {
  const { intensity, color } = useControls(
    "Environment",
    {
      Light: folder({
        intensity: {
          min: 0,
          max: 10,
          step: 0.1,
          value: Math.PI / 2,
        },
        color: "#ffffff",
      }),
    },
    {
      collapsed: true,
    }
  );

  const Model = () => {
    const gltf = useLoader(props.loader, props.src);
    return <primitive object={gltf.scene} scale={1} />;
  };
  return (
    <ThreeViewerWrapper>
      <Canvas>
        <Suspense fallback={<ProgressView />}>
          <ambientLight intensity={intensity} color={color} />
          <Model />
          <OrbitControls />
        </Suspense>
      </Canvas>
    </ThreeViewerWrapper>
  );
};

export default ThreeViewer;
