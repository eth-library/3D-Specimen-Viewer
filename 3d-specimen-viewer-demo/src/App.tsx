import React from "react";
import "./App.css";
import logo from "./logo.svg";

import { SpecimenViewer3D } from "3d-specimen-viewer";

interface AppProps {}

function App() {
  const [file, setFile] = React.useState<string>("");

  return (
    <div className="App">
      <header className="App-header">
        <img src={logo} className="App-logo" alt="logo" />
      </header>

      <input
        type="file"
        value={file}
        onChange={(e) => {
          setFile(e.target.value);
        }}
      />

      <hr />
      <SpecimenViewer3D src={file} />
    </div>
  );
}

export default App;
