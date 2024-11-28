import React from 'react';
import {createRoot} from 'react-dom/client';
import PhotogrammetryViewerWrapper from './PhotogrammetryViewerWrapper';

it('It should mount', () => {
  const div = document.createElement('div');
  const root = createRoot(div);
  root.render(<PhotogrammetryViewerWrapper src="" />);
  root.unmount();
});
