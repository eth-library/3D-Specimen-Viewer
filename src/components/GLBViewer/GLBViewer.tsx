import {ModelViewerElement} from '@google/model-viewer';
import {createComponent} from '@lit/react';
import React, {FC} from 'react';
import {GLBViewerWrapper} from './GLBViewer.styled';
import {folder, useControls} from 'leva';

interface GLBViewerProps {
  src: string;
}

const ModelViewerComponent = createComponent({
  tagName: 'model-viewer',
  elementClass: ModelViewerElement,
  react: React,
});

const GLBViewer: FC<GLBViewerProps> = (props: GLBViewerProps) => {
  const {intensity, background} = useControls(
      'Environment',
      {
        background: '#fff',
        Light: folder({
          intensity: {
            min: 0,
            max: 5,
            step: 0.1,
            value: 1,
          },
        }),
      },
      {
        collapsed: true,
      },
  );

  return (
    <GLBViewerWrapper
      style={{
        backgroundColor: background,
      }}
    >
      <ModelViewerComponent
        src={props.src}
        camera-controls
        disable-tap
        camera-orbit="0deg 90deg auto"
        max-camera-orbit="Infinity 157.5deg auto"
        min-camera-orbit="-Infinity 22.5deg auto"
        camera-target="0m 0m 0m"
        shadow-intensity="0"
        exposure={intensity}
        alt="3D image"
        interaction-prompt="none"
      />
    </GLBViewerWrapper>
  );
};

export default GLBViewer;
