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
  const [loading, setLoading] = useState<boolean>(false);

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
   * It sets the model state with the file content as a data or object URL.
   *
   * @param event the event that was triggered by the file selection
   * @returns void
   */
  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    setLoading(true);
    if (event.target.files == null) {
      return;
    }
    const file = event.target.files[0];
    if (file) {
      setFileName(file.name);
      // const reader = new FileReader();
      // reader.onloadend = () => {
      //   console.log(reader, file);
      //   setModel(reader.result as string);
      //   setLoading(false);
      // };
      // reader.readAsDataURL(file);
      setModel(URL.createObjectURL(file));
      setLoading(false);
    }
  }

  /**
   * The component that displays the 3D model.
   */
  const Model = () => {
    if (!loading) {
      return <SpecimenViewer3D src={model} fileName={fileName} />;
    }
    return <div>Loading file...</div>;
  };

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

      <Model />
    </div>
  );
}

export default App;
