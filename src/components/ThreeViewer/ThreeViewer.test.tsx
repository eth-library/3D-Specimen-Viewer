import React, {act} from 'react';
import ThreeViewer from './ThreeViewer';
import {BoxGeometry, BufferGeometry, Loader, Mesh, Scene, WebGLRenderer} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader';
import {STLLoader} from 'three/examples/jsm/loaders/STLLoader';
import {createRoot, Root} from 'react-dom/client';

// jsdom does not support WebGL
jest.mock('three', () => {
  const three = jest.requireActual('three');
  return {
    ...three,
    WebGLRenderer: jest.fn(({canvas}) => ({
      domElement: canvas,
      render: jest.fn(),
      setPixelRatio: jest.fn(),
      setSize: jest.fn(),
      shadowMap: {},
      xr: {addEventListener: jest.fn(), removeEventListener: jest.fn()},
    })),
  };
});

let div: HTMLDivElement;
let root: Root;
let consoleError: jest.SpyInstance;

/**
 * Let React continue until the condition is fulfilled, as the canvas measures its size
 * and creates its renderer asynchronously.
 *
 * @param condition what to wait for
 */
async function waitFor(condition: () => boolean) {
  for (let i = 0; i < 200; i++) {
    if (condition()) return;
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 10)));
  }
  throw new Error('Timed out waiting for the condition to be fulfilled');
}

/**
 * Render the viewer, with the network request of the loader being replaced
 *
 * @param loader the loader to use
 * @param src the source, has to be unique, since the results are cached
 * @return a function to finish loading with the passed result
 */
async function renderWithLoader(
    loader: typeof GLTFLoader | typeof STLLoader,
    src: string,
): Promise<(result: unknown) => Promise<void>> {
  let onLoad: ((result: any) => void) | undefined;
  jest.spyOn(loader.prototype as Loader, 'load').mockImplementation((_, callback) => {
    onLoad = callback;
  });
  await act(async () => root.render(<ThreeViewer src={src} loader={loader} />));
  await waitFor(() => onLoad !== undefined);
  return (result) => act(async () => onLoad!(result));
}

/**
 * @return the scene, as last passed to the renderer
 */
function getRenderedScene(): Scene | undefined {
  const {results} = (WebGLRenderer as unknown as jest.Mock).mock;
  return results[results.length - 1].value.render.mock.lastCall?.[0];
}

beforeEach(() => {
  // jsdom does not do any layout, but the canvas only renders if it has a size
  const rect = {x: 0, y: 0, top: 0, left: 0, right: 200, bottom: 100, width: 200, height: 100};
  jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(rect as DOMRect);
  globalThis.ResizeObserver = class {
    constructor(private callback: ResizeObserverCallback) {}
    observe() {
      this.callback([], this);
    }
    unobserve() {}
    disconnect() {}
  };
  jest.spyOn(console, 'log').mockImplementation(() => {});
  consoleError = jest.spyOn(console, 'error');

  div = document.createElement('div');
  document.body.appendChild(div);
  root = createRoot(div);
});

afterEach(async () => {
  await act(async () => root.unmount());
  div.remove();
  jest.restoreAllMocks();
});

it('It should mount', async () => {
  const finishLoading = await renderWithLoader(GLTFLoader, 'model.gltf');
  expect(div.querySelector('canvas')).not.toBeNull();
  expect(div.textContent).toContain('% loaded');

  const scene = new Scene().add(new Mesh(new BoxGeometry()));
  await finishLoading({scene});
  await waitFor(() => getRenderedScene()?.getObjectById(scene.id) !== undefined);
  expect(div.textContent).not.toContain('% loaded');
  // in particular, React must not complain about how the progress is removed
  expect(consoleError).not.toHaveBeenCalled();
});

it('It should render bare geometries as mesh', async () => {
  const finishLoading = await renderWithLoader(STLLoader, 'model.stl');

  const geometry: BufferGeometry = new BoxGeometry().toNonIndexed();
  await finishLoading(geometry);
  await waitFor(() => getRenderedScene()?.getObjectByProperty('geometry', geometry) !== undefined);
  const mesh = getRenderedScene()!.getObjectByProperty('geometry', geometry);
  expect(mesh).toBeInstanceOf(Mesh);
});

it('It should only position the camera once per model', async () => {
  const src = 'camera.stl';
  const finishLoading = await renderWithLoader(STLLoader, src);
  const countCameraResets = () => (console.log as jest.Mock).mock.calls
      .filter(([message]) => String(message).startsWith('Calculated bounding box')).length;

  await finishLoading(new BoxGeometry());
  await waitFor(() => countCameraResets() > 0);
  await act(async () => root.render(<ThreeViewer src={src} loader={STLLoader} />));
  expect(countCameraResets()).toBe(1);
});
