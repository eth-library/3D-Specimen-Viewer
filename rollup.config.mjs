import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import typescript from "@rollup/plugin-typescript";
import dts from "rollup-plugin-dts";
import path from "path";
import packageJson from "./package.json" with { type: "json" };

import postcss from "rollup-plugin-postcss";

import terser from "@rollup/plugin-terser";
import peerDepsExternal from "rollup-plugin-peer-deps-external";

// Extract the output directories
const esmDir = path.dirname(packageJson.module);
const cjsDir = path.dirname(packageJson.main);

export default [
  {
    input: "src/index.ts",
    output: [
      {
        dir: esmDir,
        format: "esm",
        sourcemap: true,
        entryFileNames: path.basename(packageJson.module),
      },
    ],
    plugins: [
      peerDepsExternal(),
      resolve(),
      commonjs(),
      typescript({
        tsconfig: "./tsconfig.json",
        outDir: esmDir,
        declaration: true,
        declarationDir: esmDir,
      }),
      terser(),
    ],
  },
  {
    input: "src/index.ts",
    output: [
      {
        dir: cjsDir,
        format: "cjs",
        sourcemap: true,
        entryFileNames: path.basename(packageJson.main),
      },
    ],
    plugins: [
      peerDepsExternal(),
      resolve(),
      commonjs(),
      typescript({
        tsconfig: "./tsconfig.json",
        outDir: cjsDir,
      }),
      terser(),
    ],
  },
  {
    input: "dist/esm/index.d.ts",
    output: [{ file: "dist/index.d.ts", format: "esm" }],
    plugins: [dts()],
    external: [/\.(css|less|scss)$/],
  },
];
