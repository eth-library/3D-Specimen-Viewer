import React from 'react';
import GLBViewer from './GLBViewer';
import {createRoot} from 'react-dom/client';

it('It should mount', () => {
  const div = document.createElement('div');
  const root = createRoot(div);
  root.render(<GLBViewer src="" />);
  root.unmount();
});
