import { Html, OrbitControls, Text, useProgress } from "@react-three/drei";
import { Canvas, LoaderProto, useLoader } from "@react-three/fiber";
import { folder, useControls } from "leva";
import React, { FC, Suspense } from "react";
import { Scene } from "three";
import { ThreeViewerWrapper } from "./ThreeViewer.styled";

interface ThreeViewerProps {
  src: string;
  loader: LoaderProto<unknown>;
}

const ThreeViewer: FC<ThreeViewerProps> = (props: ThreeViewerProps) => {
  const {
    ambient_intensity,
    directional_intensity,
    directional_position,
    ambient_color,
  } = useControls(
    "Environment",
    {
      Light: folder({
        ambient_intensity: {
          min: 0,
          max: 10,
          step: 0.1,
          value: Math.PI / 2,
        },
        ambient_color: "#ffffff",
        directional_intensity: {
          min: 0,
          max: 10,
          step: 0.1,
          value: Math.PI / 2,
        },
        directional_position: [0, 10, 10],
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
    <ThreeViewerWrapper
      style={{
        backgroundColor: ambient_color,
      }}
    >
      <Canvas>
        <Suspense fallback={<ProgressView />}>
          <ambientLight intensity={ambient_intensity} color={ambient_color} />
          <directionalLight
            intensity={directional_intensity}
            position={directional_position}
          />
          <Model />
          <OrbitControls />
        </Suspense>
      </Canvas>
    </ThreeViewerWrapper>
  );
};

export default ThreeViewer;
