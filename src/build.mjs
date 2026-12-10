import esbuild from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

const threeAlias = {
  name: 'three-alias',
  setup(build) {
    build.onResolve({ filter: /^three$/ }, () => ({
      path: path.join(root, 'vendor/three/build/three.module.js'),
    }));
    build.onResolve({ filter: /^three\/addons\// }, (args) => ({
      path: path.join(
        root,
        'vendor/three/examples/jsm',
        args.path.slice('three/addons/'.length)
      ),
    }));
  },
};

await esbuild.build({
  entryPoints: [path.join(root, 'entry.js')],
  bundle: true,
  format: 'esm',
  target: ['es2020'],
  minify: true,
  legalComments: 'none',
  outfile: path.join(root, 'dist/app.js'),
  plugins: [threeAlias],
  logLevel: 'info',
});

console.log('build done');
