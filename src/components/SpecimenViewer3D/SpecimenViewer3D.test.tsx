import React, {act} from 'react';
import SpecimenViewer3D from './SpecimenViewer3D';
import {createRoot, Root} from 'react-dom/client';

// the viewers have their own tests, here, only the selection of the viewer is relevant
jest.mock('../GLBViewer/GLBViewer', () => () => 'GLBViewer');
jest.mock('../PhotogrammetryViewerWrapper/PhotogrammetryViewerWrapper', () => () => 'PhotogrammetryViewer');
jest.mock('../ThreeViewer/ThreeViewer', () => ({loader}: {loader: {name: string}}) => loader.name);

let div: HTMLDivElement;
let root: Root;

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  div = document.createElement('div');
  root = createRoot(div);
});

afterEach(async () => {
  await act(async () => root.unmount());
  jest.restoreAllMocks();
});

it('It should mount', async () => {
  await act(async () => root.render(<SpecimenViewer3D src="" />));
  expect(div.textContent).toBe('No 3D file set to display.');
});

it.each([
  [{src: 'https://example.com/model.glb?v=1.2#a'}, 'GLBViewer'],
  [{src: 'data:model/gltf-binary;base64,AAAA'}, 'GLBViewer'],
  [{src: 'https://example.com/1', fileType: 'model/gltf-binary'}, 'GLBViewer'],
  [{src: 'blob:1', fileName: 'model.zip'}, 'PhotogrammetryViewer'],
  [{src: 'model.OBJ'}, 'OBJLoader'],
  [{src: 'model.fbx'}, 'FBXLoader'],
  [{src: 'model.ply'}, 'PLYLoader'],
  [{src: 'model.stl'}, 'STLLoader'],
  [{src: 'model.xyz'}, 'XYZLoader'],
  [{src: 'model.abc'}, 'currently not supported'],
])('It should select the viewer for %j', async (props, expected) => {
  await act(async () => root.render(<SpecimenViewer3D {...props} />));
  expect(div.textContent).toContain(expected);
});

it('It should display images', async () => {
  await act(async () => root.render(<SpecimenViewer3D src="a/image.png" />));
  expect(div.querySelector('img')?.getAttribute('src')).toBe('a/image.png');
});
