import React from 'react';
import ReactDOM from 'react-dom';
import GLBViewer from './GLBViewer';

it('It should mount', () => {
  const div = document.createElement('div');
  ReactDOM.render(<GLBViewer src="" />, div);
  ReactDOM.unmountComponentAtNode(div);
});
