# 3D Specimen Viewer

This is a React component library to visualise 3D models,
with a focus on 3D models of various specimen from scientific collections.

Currently, the following file extensions are supported:

- gltf, glb
- stl,
- obj,
- ply,
- fbx,
- p3v

wherein the `p3v` file type is a new one specific to this react component;
it supports using the [https://github.com/ULB-Darmstadt/photogrammetry-viewer](photogrammetry-viewer)
with only one file provided.
This file is a `zip` compressed directory, which must contain

- an `.xml` file, which will be used as the camera and scan information (at the moment, only the xml format from Agisoft is supported),
- an `.gltf` or `.glb` file, which will be used as the 3D file,
- and the 2D images used to produce the 3D file. These may be in any format and folder, in theory, and simply be consistent in their filenames with what the scan information xml provides. However, for performance reasons, and since it is possible that the files suggested by the xml are not unambiguous, we recommend having them in a folder called `redof`, with lowercase file extensions `png` or `jpg`
- (optional) an image called `hdr.png` or `hdr.jpg`, which will be used as the skybox image in the 3D-viewer

## Usage

### Install

```bash
yarn add 3d-specimen-viewer
```

or

```bash
npm i 3d-specimen-viewer
```

### Usage

```javascript
import { SpecimenViewer3D } from "3d-specimen-viewer";

// ...your react javascript code...

return (
  <your-react-jsx-code>
    <SpecimenViewer3D src="https://link.to/your/specimens-3d-file">
  <your-react-js-code>
)
```

## Demo

This repository comes with a demo in [./3d-specimen-viewer-demo](https://gitlab.ethz.ch/betim/3d-specimen-viewer/-/tree/main/3d-specimen-viewer-demo).

> [!WARNING]  
> Data URLs are used to pass data from the `p3v` ZIP file to the photogrammetry-viewer.
> This unfortunately poses a maximum size on the files in the ZIP (here: xml, 3d file and separate images).
> As of 10/2024, these [limits](https://developer.mozilla.org/en-US/docs/Web/URI/Schemes/data#length_limitations) are: 32 MB for Firefox, 512 MB for Chromium browsers, and 2048 MB for Webkit browsers.
