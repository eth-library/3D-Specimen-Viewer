import React from 'react';
import ReactDOM from 'react-dom';
import PhotogrammetryViewerWrapper from './PhotogrammetryViewerWrapper';

it('It should mount', () => {
  const div = document.createElement('div');
  ReactDOM.render(<PhotogrammetryViewerWrapper src="" />, div);
  ReactDOM.unmountComponentAtNode(div);
});
