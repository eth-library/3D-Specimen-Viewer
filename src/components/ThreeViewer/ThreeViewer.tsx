/* eslint react/no-unknown-property: 0 */
import {OrbitControls, Text, useProgress} from '@react-three/drei';
import {Canvas, useLoader, useThree} from '@react-three/fiber';
import {folder, useControls} from 'leva';
import React, {FC, Suspense, useLayoutEffect, useMemo, useState} from 'react';
import {
  Box3,
  BufferGeometry,
  Mesh,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  Scene,
  Vector3,
} from 'three';
import {STLLoader} from 'three/examples/jsm/loaders/STLLoader';
import LoadingIndicator from '../LoadingIndicator/LoadingIndicator';
import {LoadingOverlay, ThreeViewerWrapper} from './ThreeViewer.styled';

export type LoaderProto = Parameters<typeof useLoader>[0];

interface ThreeViewerProps {
  src: string;
  loader: LoaderProto;
}

// progress bar while loading the model, to be rendered outside of the canvas
const ProgressView = () => {
  const {progress} = useProgress();
  return (
    <LoadingOverlay>
      <LoadingIndicator statusMessage={progress + '% loaded'} />
    </LoadingOverlay>
  );
};

interface SuspenseReporterProps {
  onChange: (suspended: boolean) => void;
}

/**
 * Suspense fallback, which only reports whether it is currently shown.
 *
 * This way, the progress can be rendered as a sibling of the canvas, instead of with drei's
 * `Html` inside of it. The latter unmounts its own React root synchronously while React
 * is still rendering, which React logs as an error.
 */
const SuspenseReporter: FC<SuspenseReporterProps> = ({onChange}) => {
  useLayoutEffect(() => {
    onChange(true);
    return () => onChange(false);
  }, [onChange]);
  return null;
};

/**
 * Some loaders (STL, PLY, XYZ) return a bare geometry, which cannot be rendered on its own.
 * Wrap it in a mesh if it describes a surface, or in a point cloud otherwise.
 *
 * @param geometry the geometry as returned by the loader
 * @param isSurface whether the vertices are known to form triangles, even without an index
 * @return the object to add to the scene
 */
const wrapGeometry = (
    geometry: BufferGeometry,
    isSurface: boolean,
): Mesh | Points => {
  const vertexColors = geometry.hasAttribute('color');

  if (!isSurface && geometry.index === null) {
    // fixed size in pixels, as we do not know the scale of the model
    return new Points(
        geometry,
        new PointsMaterial({size: 2, sizeAttenuation: false, vertexColors}),
    );
  }

  if (!geometry.hasAttribute('normal')) {
    // without normals, the lights have no effect and the mesh would be black
    geometry.computeVertexNormals();
  }
  return new Mesh(geometry, new MeshStandardMaterial({vertexColors}));
};

// the 3D model component, uses the provided loader to load the model
const Model: FC<ThreeViewerProps> = (props: ThreeViewerProps) => {
  // reference the camera to set appropriate positions
  const camera = useThree((state) => state.camera);

  const loaderResult = useLoader(props.loader, props.src);
  const modelLoaded = useMemo(
      () =>
        // STL files always contain triangles, but the loader does not index them
        loaderResult?.isBufferGeometry ?
          wrapGeometry(loaderResult, props.loader === STLLoader) :
          loaderResult,
      [loaderResult, props.loader],
  );

  // depending on the loader / the file type, the scene may be wrapped in another object
  const sceneObj = modelLoaded.scene instanceof Scene ? modelLoaded.scene : modelLoaded;
  const isRenderable = typeof sceneObj === 'object' && !Array.isArray(sceneObj);

  // only when the model changes: this traverses the entire model, and moves the camera
  useLayoutEffect(() => {
    if (!isRenderable) return;
    // try to find where to look from, such that the entire model is visible
    try {
      const box = new Box3().setFromObject(sceneObj);
      const size = box.getSize(new Vector3()).length();
      const center = box.getCenter(new Vector3());

      camera.position.set(center.x, center.y, center.z + size * 1.25);
      camera.lookAt(center);
      console.log('Calculated bounding box of model, re-set camera', {box, size, center});
    } catch (error) {
      console.error('Error calculating bounding box of model', error);
    }
  }, [sceneObj, isRenderable, camera]);

  if (isRenderable) {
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
  const [isLoading, setIsLoading] = useState<boolean>(false);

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
        <Suspense fallback={<SuspenseReporter onChange={setIsLoading} />}>
          <ambientLight intensity={ambientIntensity} color={ambientColor} />
          <directionalLight
            intensity={directionalIntensity}
            position={directionalPosition}
          />
          <Model src={props.src} loader={props.loader} />
          <OrbitControls />
        </Suspense>
      </Canvas>
      {isLoading && <ProgressView />}
    </ThreeViewerWrapper>
  );
};

export default ThreeViewer;
