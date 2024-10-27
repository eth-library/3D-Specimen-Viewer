import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import typescript from "@rollup/plugin-typescript";
import dts from "rollup-plugin-dts";
import path from "path";
import packageJson from "./package.json" with { type: "json" };

export default [
  {
    input: "src/index.ts",
    output: 
      [
      {
        file: packageJson.module,
        format: "esm",
        sourcemap: true,
      }],
    plugins: [
      resolve(),
      commonjs(),
      typescript({ tsconfig: "./tsconfig.json", compilerOptions: { declaration: true, declarationDir: path.dirname(packageJson.module) } }),
    ],
  },
  {
    input: "src/index.ts",
    output: 
      [
        {
        file: packageJson.main,
        format: "cjs",
        sourcemap: true,
      }],
    plugins: [
      resolve(),
      commonjs(),
      typescript({ tsconfig: "./tsconfig.json" }),
    ],
  },
  {
    input: "dist/esm/index.d.ts",
    output: [{ file: "dist/index.d.ts", format: "esm" }],
    plugins: [dts()],
    external: [/\.(css|less|scss)$/],
  },
];
