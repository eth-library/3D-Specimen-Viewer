import React from "react";
import "./App.css";

import { SpecimenViewer3D } from "3d-specimen-viewer";

interface AppProps {}

function App() {
  const [model, setModel] = React.useState<string>("");
  const [loading, setLoading] = React.useState<boolean>(false);

  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    setLoading(true);
    if (event.target.files == null) {
      return;
    }
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        console.log(reader, file);
        setModel(reader.result as string);
        setLoading(false);
      };
      reader.readAsDataURL(file);
    }
  }

  const Model = () => {
    if (!loading) {
      return <SpecimenViewer3D src={model} />;
    }
    return <div>Loading...</div>;
  };

  return (
    <div className="App">
      <h1>Example App</h1>

      <input type="file" onChange={handleFileSelect} />

      <hr />

      <Model />
    </div>
  );
}

export default App;
