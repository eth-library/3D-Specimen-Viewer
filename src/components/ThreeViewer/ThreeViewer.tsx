/* eslint react/no-unknown-property: 0 */
import {Html, OrbitControls, Text, useProgress} from '@react-three/drei';
import {Canvas, ConstructorRepresentation, useLoader, useThree} from '@react-three/fiber';
import {folder, useControls} from 'leva';
import React, {FC, Suspense} from 'react';
import {Box3, Scene, Vector3} from 'three';
import LoadingIndicator from '../LoadingIndicator/LoadingIndicator';
import {ThreeViewerWrapper} from './ThreeViewer.styled';
import * as THREE from 'three';

// as copied from node_modules/@react-three/fiber/dist/declarations/src/core/hooks.d.ts
type InputLike = string | string[] | string[][] | Readonly<string | string[] | string[][]>;
type LoaderLike = THREE.Loader<any, InputLike>;
export type LoaderProto = LoaderLike | ConstructorRepresentation<LoaderLike>;

interface ThreeViewerProps {
  src: string;
  loader: LoaderProto;
}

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
const Model: FC<ThreeViewerProps> = (props: ThreeViewerProps) => {
  // reference the camera to set appropriate positions
  const {camera} = useThree();

  const modelLoaded = useLoader(props.loader, props.src);

  // depending on the loader / the file type, a different primitive is returned
  let sceneObj: any = null;
  if (modelLoaded instanceof Scene) {
    sceneObj = modelLoaded;
  } else if (modelLoaded.scene && modelLoaded.scene instanceof Scene) {
    sceneObj = modelLoaded.scene;
  } else if (
    typeof modelLoaded == 'object' &&
    !Array.isArray(modelLoaded) &&
    modelLoaded !== null
  ) {
    // fallback as long as the loaded model is an object
    sceneObj = modelLoaded;
  }

  if (sceneObj !== null) {
    // try to find where to look from, such that the entire model is visible
    try {
      const box = new Box3().setFromObject(sceneObj);
      const size = box.getSize(new Vector3()).length();
      const center = box.getCenter(new Vector3());

      camera.position.set(center.x, center.y, center.z + size * 1.25);
      camera.lookAt(center);
      console.log('Calculated bounding box of model, re-set camera', {
        box: box,
        size: size,
        center: center,
      });
    } catch (error) {
      console.error('Error calculating bounding box of model', error);
    }

    return <primitive object={sceneObj} scale={1} />;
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

  // the actual 3D viewer component
  return (
    <ThreeViewerWrapper
      style={{
        backgroundColor: ambientColor,
      }}
    >
      <Canvas
        camera={{
          position: [15, 15, 15],
        }}
        style={{
          width: '100%',
          height: '100%',
        }}
      >
        <Suspense fallback={<ProgressView />}>
          <ambientLight intensity={ambientIntensity} color={ambientColor} />
          <directionalLight
            intensity={directionalIntensity}
            position={directionalPosition}
          />
          <Model src={props.src} loader={props.loader} />
          <OrbitControls />
        </Suspense>
      </Canvas>
    </ThreeViewerWrapper>
  );
};

export default ThreeViewer;
