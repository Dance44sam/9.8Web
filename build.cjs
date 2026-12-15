const fs = require('node:fs');
const path = require('node:path');

const source = __dirname;
const lite = process.argv.includes('--lite');
const output = path.join(source, lite ? 'dist-lite' : 'dist');
if (path.resolve(output) === path.resolve(source)) throw new Error('Refusing to overwrite the source folder.');
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

const excluded = new Set(['dist', 'dist-lite', '.github', '.gitignore', 'README.md', 'package.json', 'server.cjs', 'build.cjs']);
for (const item of fs.readdirSync(source, { withFileTypes: true })) {
  if (excluded.has(item.name)) continue;
  const from = path.join(source, item.name);
  const to = path.join(output, item.name);
  fs.cpSync(from, to, {
    recursive: true,
    filter(current) {
      const relative = path.relative(source, current).replaceAll('\\', '/');
      if (relative === 'node_modules') return true;
      if (relative.startsWith('node_modules/')) return relative === 'node_modules/three' || relative.startsWith('node_modules/three/');
      return true;
    }
  });
}

if (lite) {
  const planet = path.join(output, 'assets', 'planets', 'qelnara');
  const low = path.join(planet, '1024');
  const optimized = path.join(planet, '2048');
  for (const texture of ['albedo_atlas.png', 'normal_atlas.png', 'material_atlas.png', 'metadata.json']) {
    fs.copyFileSync(path.join(low, texture), path.join(optimized, texture));
  }
  const indexPath = path.join(output, 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');
  const tierTag = /<script src="core\/graphics-tier\.js[^"]*"><\/script>/;
  if (!tierTag.test(html)) throw new Error('Could not locate graphics-tier startup tag in index.html');
  html = html.replace(tierTag, `<script>try{if(!localStorage.getItem('neon-rockets-graphics-tier'))localStorage.setItem('neon-rockets-graphics-tier','low3d')}catch(e){}</script>$&`);
  fs.writeFileSync(indexPath, html);
}

fs.writeFileSync(path.join(output, '.nojekyll'), '');
console.log(`Built ${lite ? 'lite' : 'full'} static web app at ${output}`);
