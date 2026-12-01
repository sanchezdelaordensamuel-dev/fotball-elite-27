// Compila el cliente (React + motor WebGL) y el servidor (Node) con esbuild.
// Uso: node scripts/build.mjs [--watch] [--dev]
import { build, context } from 'esbuild';
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const watch = process.argv.includes('--watch');
const dev = watch || process.argv.includes('--dev');
mkdirSync(join(root, 'dist/public'), { recursive: true });
copyFileSync(join(root, 'client/index.html'), join(root, 'dist/public/index.html'));

const clientOpts = {
  entryPoints: [join(root, 'client/src/main.tsx')],
  outdir: join(root, 'dist/public'),
  entryNames: 'main',
  bundle: true,
  format: 'esm',
  target: ['es2020', 'chrome100', 'firefox100', 'safari15'],
  jsx: 'automatic',
  minify: !dev,
  sourcemap: true,
  define: { 'process.env.NODE_ENV': JSON.stringify(dev ? 'development' : 'production') },
  logLevel: 'info',
};
const serverOpts = {
  entryPoints: [join(root, 'server/index.ts')],
  outfile: join(root, 'dist/server.js'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  external: ['bufferutil', 'utf-8-validate'],
  sourcemap: true,
  logLevel: 'info',
};

if (!watch) {
  await Promise.all([build(clientOpts), build(serverOpts)]);
  console.log('\n✅ Compilación lista en dist/. Ejecuta: npm start');
} else {
  let server = null;
  const restart = () => {
    if (server) server.kill();
    server = spawn(process.execPath, ['--enable-source-maps', join(root, 'dist/server.js')], { stdio: 'inherit', env: { ...process.env } });
  };
  const c1 = await context(clientOpts);
  const c2 = await context({ ...serverOpts, plugins: [{ name: 'restart', setup(b) { b.onEnd((r) => { if (!r.errors.length) restart(); }); } }] });
  await Promise.all([c1.watch(), c2.watch()]);
  console.log('👀 Modo desarrollo: recompilando al guardar. Abre http://localhost:3000');
}
