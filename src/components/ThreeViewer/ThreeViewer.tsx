import { Html, OrbitControls, Text, useProgress } from "@react-three/drei";
import { Canvas, LoaderProto, useLoader } from "@react-three/fiber";
import { folder, useControls } from "leva";
import React, { FC, Suspense } from "react";
import { ThreeViewerWrapper } from "./ThreeViewer.styled";
import { BufferGeometry, Scene } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";

interface ThreeViewerProps {
  src: string;
  loader: LoaderProto<unknown>;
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

  const ProgressView = () => {
    const { active, progress, errors, item, loaded, total } = useProgress();
    return <Html center>{progress} % loaded</Html>;
  };

  const Model = () => {
    const modelLoaded = useLoader(props.loader, props.src);

    if (modelLoaded instanceof Scene) {
      return <primitive object={modelLoaded} scale={1} />;
    } else if (modelLoaded.scene && modelLoaded.scene instanceof Scene) {
      return <primitive object={modelLoaded.scene} scale={1} />;
    } else if (
      typeof modelLoaded == "object" &&
      !Array.isArray(modelLoaded) &&
      modelLoaded !== null
    ) {
      return <primitive object={modelLoaded} scale={1} />;
    }

    console.log("Loaded model", modelLoaded);
    return (
      <Text position={[0, 0, 0]} color="red">
        Failed to load model.
      </Text>
    );
  };

  return (
    <ThreeViewerWrapper>
      <Canvas>
        <Suspense fallback={<ProgressView />}>
          <ambientLight intensity={intensity} color={color} />
          <directionalLight />
          <Model />
          <OrbitControls />
        </Suspense>
      </Canvas>
    </ThreeViewerWrapper>
  );
};

export default ThreeViewer;
