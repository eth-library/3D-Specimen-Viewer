import React from 'react';
import ReactDOM from 'react-dom';
import ThreeViewer from './ThreeViewer';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';

it('It should mount', () => {
  const div = document.createElement('div');
  ReactDOM.render(<ThreeViewer src="" loader={GLTFLoader} />, div);
  ReactDOM.unmountComponentAtNode(div);
});
