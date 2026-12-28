/**
 * Stand-in for the photogrammetry viewer web component, whose bundle cannot even be
 * imported in jsdom, as it relies on constructable style sheets (and later on WebGL).
 * Declares the properties which our wrapper sets.
 */
export class PhotogrammetryViewer extends HTMLElement {
  src2D = '';
  src3D = '';
  srcScanInformation = '';
  viewSettings = null;
}

customElements.define('photogrammetry-viewer', PhotogrammetryViewer);
