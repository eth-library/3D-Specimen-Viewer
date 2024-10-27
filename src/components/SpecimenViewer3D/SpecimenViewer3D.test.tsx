import React from 'react';
import ReactDOM from 'react-dom';
import SpecimenViewer3D from './SpecimenViewer3D';

it('It should mount', () => {
  const div = document.createElement('div');
  ReactDOM.render(<SpecimenViewer3D src="" />, div);
  ReactDOM.unmountComponentAtNode(div);
});
