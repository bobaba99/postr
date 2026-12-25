/** The app's own Glow up code, bundled for Node: for scripts that draw or measure without a browser page of the app. */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** Everything that the named files of src/glowup export, for example 'drawing/lookLayer'. */
export async function loadGlowUpCode(files) {
  const folder = mkdtempSync(path.join(tmpdir(), 'glow-up-code-'));
  const outfile = path.join(folder, 'code.mjs');
  await build({
    stdin: { contents: files.map((file) => `export * from './src/glowup/${file}';`).join('\n'), resolveDir: WEB, loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', outfile, alias: { '@': path.join(WEB, 'src') }, logLevel: 'error',
  });
  const code = await import(pathToFileURL(outfile).href);
  rmSync(folder, { recursive: true, force: true });
  return code;
}
