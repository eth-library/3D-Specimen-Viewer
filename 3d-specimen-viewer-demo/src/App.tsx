import {useState} from 'react';
import './App.css';

import {SpecimenViewer3D} from '3d-specimen-viewer';
import React from 'react';

/**
 * A basic file selector which passes the selected file to the specimen-3D-viewer component.
 *
 * @returns things for React to render
 */
function App() {
  const [model, setModel] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');

  const query = new URLSearchParams(window.location.search);
  const asset: string | null = query.get('asset');

  if (asset) {
    return (
      <div className="App full-height">
        <h1>Example 3D Viewer App</h1>
        <SpecimenViewer3D src={asset} fileName={''} />
      </div>
    );
  }

  /**
   * When a file was selected, this function is called.
   * It sets the model state with the file content as an object URL.
   *
   * @param event the event that was triggered by the file selection
   * @returns void
   */
  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      setFileName(file.name);
      setModel(URL.createObjectURL(file));
    }
  }

  return (
    <div className="App full-height">
      <h1>Example 3D Viewer App</h1>

      <div className="padded">
        <label>
          3D file
          <input type="file" onChange={handleFileSelect} />
        </label>
      </div>
      <hr />

      <SpecimenViewer3D src={model} fileName={fileName} />
    </div>
  );
}

export default App;
