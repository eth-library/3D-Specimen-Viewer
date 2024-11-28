/* eslint react/no-unknown-property: 0 */
import {Html, OrbitControls, Text, useProgress} from '@react-three/drei';
import {Canvas, LoaderProto, useLoader} from '@react-three/fiber';
import {folder, useControls} from 'leva';
import React, {FC, Suspense} from 'react';
import {Scene} from 'three';
import LoadingIndicator from '../LoadingIndicator/LoadingIndicator';
import {ThreeViewerWrapper} from './ThreeViewer.styled';

interface ThreeViewerProps {
  src: string;
  loader: LoaderProto<unknown>;
}

/**
 * A general purpose 3D viewer component, using three.js and react-three-fiber.
 * Comes with basic controls for environment and direct lighting.
 *
 * @param props
 * @returns
 */
const ThreeViewer: FC<ThreeViewerProps> = (props: ThreeViewerProps) => {
  // setup the controls using leva
  const {
    ambientIntensity,
    directionalIntensity,
    directionalPosition,
    ambientColor,
  } = useControls(
      'Environment',
      {
        Light: folder({
          ambientIntensity: {
            min: 0,
            max: 5,
            step: 0.1,
            value: 1,
          },
          ambientColor: '#c4c4c4',
          directionalIntensity: {
            min: 0,
            max: 5,
            step: 0.1,
            value: Math.PI / 2,
          },
          directionalPosition: [0, 10, 10],
        }),
      },
      {
        collapsed: true,
      },
  );

  // progress bar while loading the model
  const ProgressView = () => {
    const {progress} = useProgress();
    return (
      <Html
        center
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <LoadingIndicator statusMessage={progress + '% loaded'} />
      </Html>
    );
  };

  // the 3D model component, uses the provided loader to load the model
  const Model = () => {
    const modelLoaded = useLoader(props.loader, props.src);

    // depending on the loader / the file type, a different primitive is returned
    if (modelLoaded instanceof Scene) {
      return <primitive object={modelLoaded} scale={1} />;
    } else if (modelLoaded.scene && modelLoaded.scene instanceof Scene) {
      return <primitive object={modelLoaded.scene} scale={1} />;
    } else if (
      typeof modelLoaded == 'object' &&
      !Array.isArray(modelLoaded) &&
      modelLoaded !== null
    ) {
      // fallback as long as the loaded model is an object
      return <primitive object={modelLoaded} scale={1} />;
    }

    // otherwise, in this case, log an error and display a message
    // so far, only happens if the source is not valid, have yet to find other examples
    console.log('Loaded model did not support any available option', {
      model: modelLoaded,
      src: props.src,
      loader: props.loader,
    });
    return (
      <Text position={[0, 0, 0]} color="red">
        Failed to load model.
      </Text>
    );
  };

  // the actual 3D viewer component
  return (
    <ThreeViewerWrapper
      style={{
        backgroundColor: ambientColor,
      }}
    >
      <Canvas
        camera={{
          position: [5, 5, 5],
          fov: 75,
        }}
      >
        <Suspense fallback={<ProgressView />}>
          <ambientLight intensity={ambientIntensity} color={ambientColor} />
          <directionalLight
            intensity={directionalIntensity}
            position={directionalPosition}
          />
          <Model />
          <OrbitControls />
        </Suspense>
      </Canvas>
    </ThreeViewerWrapper>
  );
};

export default ThreeViewer;
