import React from 'react';
import ThreeViewer from './ThreeViewer';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader';
import {createRoot} from 'react-dom/client';

it('It should mount', () => {
  const div = document.createElement('div');
  const root = createRoot(div);
  root.render(<ThreeViewer src="" loader={GLTFLoader} />);
  root.unmount();
});
