// `napi create-npm-dirs` takes the latest @napi-rs/wasm-runtime from the npm
// registry, so overwrite the wasm dependencies with the locally installed ones.
import { readFileSync, writeFileSync } from 'node:fs';

const readJson = (path) =>
  JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const installedVersion = (name) =>
  readJson(`node_modules/${name}/package.json`).version;

const path = 'npm/wasm32-wasi/package.json';
const packageJson = readJson(path);

delete packageJson.cpu;
packageJson.dependencies = {
  '@emnapi/core': installedVersion('@emnapi/core'),
  '@emnapi/runtime': installedVersion('@emnapi/runtime'),
  '@napi-rs/wasm-runtime': `^${installedVersion('@napi-rs/wasm-runtime')}`,
};

writeFileSync(
  new URL(`../${path}`, import.meta.url),
  JSON.stringify(packageJson, null, 2) + '\n',
);
