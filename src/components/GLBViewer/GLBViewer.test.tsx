import React, {act} from 'react';
import GLBViewer from './GLBViewer';
import {createRoot} from 'react-dom/client';

it('It should mount', async () => {
  const div = document.createElement('div');
  const root = createRoot(div);
  await act(async () => root.render(<GLBViewer src="model.glb" />));

  const viewer = div.querySelector('model-viewer');
  expect(viewer).toHaveProperty('src', 'model.glb');
  expect(viewer).toHaveProperty('exposure', 1);

  await act(async () => root.unmount());
  expect(div.childElementCount).toBe(0);
});
