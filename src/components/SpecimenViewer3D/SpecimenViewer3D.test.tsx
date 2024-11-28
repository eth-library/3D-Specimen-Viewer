import React from 'react';
import SpecimenViewer3D from './SpecimenViewer3D';
import {createRoot} from 'react-dom/client';

it('It should mount', () => {
  const div = document.createElement('div');
  const root = createRoot(div);
  root.render(<SpecimenViewer3D src="" />);
  root.unmount();
});
