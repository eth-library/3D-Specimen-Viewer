import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import typescript from "@rollup/plugin-typescript";
import dts from "rollup-plugin-dts";
import { rmSync } from "fs";
import path from "path";
import packageJson from "./package.json" with { type: "json" };

import terser from "@rollup/plugin-terser";
import peerDepsExternal from "rollup-plugin-peer-deps-external";

let cleaned = false;

/**
 * Remove the output of previous builds.
 *
 * Only add this to the first config: rollup builds the configs in order,
 * and the later ones add to (or even read from) the same directory.
 */
const cleanDist = () => ({
  name: "clean-dist",
  buildStart() {
    // in watch mode, only clean once, as unaffected configs are not rebuilt
    if (!cleaned) {
      rmSync("dist", { recursive: true, force: true });
      cleaned = true;
    }
  },
});

/**
 * Get the config to bundle the library
 *
 * @param file the path of the output file
 * @param format the module format of the output
 * @param typescriptOptions additional options for the TypeScript plugin
 */
const bundle = (file, format, typescriptOptions = {}) => ({
  input: "src/index.ts",
  output: [
    {
      dir: path.dirname(file),
      format,
      sourcemap: true,
      entryFileNames: path.basename(file),
    },
  ],
  plugins: [
    peerDepsExternal(),
    resolve(),
    commonjs(),
    typescript({
      tsconfig: "./tsconfig.json",
      outDir: path.dirname(file),
      ...typescriptOptions,
    }),
    terser(),
  ],
});

const esmBundle = bundle(packageJson.module, "esm", {
  declaration: true,
  declarationDir: path.dirname(packageJson.module),
});

export default [
  { ...esmBundle, plugins: [cleanDist(), ...esmBundle.plugins] },
  bundle(packageJson.main, "cjs"),
  {
    input: "dist/esm/index.d.ts",
    output: [{ file: "dist/index.d.ts", format: "esm" }],
    plugins: [dts()],
  },
];
