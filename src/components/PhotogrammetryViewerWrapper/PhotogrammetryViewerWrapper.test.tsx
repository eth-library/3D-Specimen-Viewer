import React, {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {RemoteZip} from 'remote-zip';
import PhotogrammetryViewerWrapper from './PhotogrammetryViewerWrapper';

// jsdom has neither `fetch` nor the cache API
jest.mock('remote-zip');
jest.mock('../../utils/network-utils');

let div: HTMLDivElement;
let root: Root;

/**
 * Render the component with a ZIP archive that contains the specified files
 *
 * @param files the names of the files in the archive
 */
async function renderWithFiles(files: string[]) {
  (RemoteZip as unknown as jest.Mock).mockImplementation(() => ({
    getFileList: async () => files,
    getFileAsObjectURL: async (name: string) => `blob:${name}`,
  }));
  await act(async () => root.render(<PhotogrammetryViewerWrapper src="model.zip" />));
}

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
  await renderWithFiles(['cameras.xml', 'model.glb', 'edof/img_1.png']);

  const viewer = div.querySelector('photogrammetry-viewer');
  expect(viewer).toHaveProperty('src3D', 'blob:model.glb');
  expect(viewer).toHaveProperty('srcScanInformation', 'blob:cameras.xml');
  await expect((viewer as any).viewSettings.resolve2dFileURL('img_1')).resolves.toBe('blob:edof/img_1.png');
});

it.each([
  ['the redof folder', 'redof/img_1.jpg'],
  ['a nested redof folder', 'specimen/redof/img_1.png'],
])('It should prefer 2D images in %s', async (_, expected) => {
  await renderWithFiles(['cameras.xml', 'model.glb', 'raw/img_1.png', 'edof/img_1.png', 'redof/img_10.jpg', expected]);

  const {viewSettings} = div.querySelector('photogrammetry-viewer') as any;
  await expect(viewSettings.resolve2dFileURL('img_1')).resolves.toBe(`blob:${expected}`);
  // not in any of the preferred folders
  await expect(viewSettings.resolve2dFileURL('raw/img_1')).resolves.toBe('blob:raw/img_1.png');
  await expect(viewSettings.resolve2dFileURL('img_2')).rejects.toThrow('File not found in Zip: img_2');
});

it('It should show an error if the archive is incomplete', async () => {
  await renderWithFiles(['model.glb']);

  expect(div.querySelector('photogrammetry-viewer')).toBeNull();
  expect(div.textContent).toContain('No XML file with camera info has been found.');
});
