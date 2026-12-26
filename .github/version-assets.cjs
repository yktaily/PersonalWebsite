// Node built-ins only. Pages continues to upload the checked-in static tree.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
process.chdir(path.resolve(__dirname, '..'));
const check = process.argv.includes('--check');
const dir = 'assets/runtime';
const digest = bytes => createHash('sha256').update(bytes).digest();
if (!check) fs.mkdirSync(dir, {recursive:true});

function snapshot(file, bytes) {
  const {name, ext} = path.parse(file);
  const hash = digest(bytes);
  const url = dir+'/'+name+'.'+hash.toString('hex').slice(0,20)+ext;
  if (!check && !fs.existsSync(url)) fs.writeFileSync(url, bytes, {flag:'wx'});
  if (!fs.existsSync(url) || !fs.readFileSync(url).equals(bytes)) {
    throw new Error('Missing or changed snapshot for '+file+': '+url);
  }
  return {url, integrity:'sha256-'+hash.toString('base64')};
}

const engine='assets/vendor/three.r160.3e690ac7d180b0aa.js';
if (digest(fs.readFileSync(engine)).toString('hex')!=='3e690ac7d180b0aadf0891bea39eec643e29e2d3e75c99b18689518665f69ba6'){
  throw new Error('Changed Three.js module');
}
const original = fs.readFileSync('index.html','utf8');
const tags = ['styles.css','soap-lab.css','soap-studio.css','script.js','stream.js','flow.js','scenery.js','soap-lab.js','soap-studio.js'].map(file=>{
  // Older documents still request the unversioned root URLs.
  const source = ['styles.css','script.js','scenery.js'].includes(file) ? 'src/'+file : file;
  let bytes = fs.readFileSync(source);
  const css = file.endsWith('.css');
  if (file==='styles.css') {
    // A CSS URL is relative to the snapshot, not to index.html.
    const ester = snapshot('ester.svg',fs.readFileSync('assets/ester.svg'));
    bytes = Buffer.from(bytes.toString().replace('url(assets/ester.svg)','url('+path.basename(ester.url)+')'));
  }
  const {url,integrity} = snapshot(file,bytes);
  return css
    ? '  <link rel="stylesheet" href="'+url+'" integrity="'+integrity+'">'
    : '  <script src="'+url+'" integrity="'+integrity+'" defer></script>';
});
const start = '  <!-- Runtime start -->', end = '  <!-- Runtime end -->';
const i=original.indexOf(start), j=original.indexOf(end);
if (i<0 || j<i) throw new Error('Missing runtime markers in index.html');
const html=original.slice(0,i)+[start,...tags,end].join('\n')+original.slice(j+end.length);
if (html!==original) {
  if (check) throw new Error('Stale runtime tags. Run node .github/version-assets.cjs');
  fs.writeFileSync('index.html',html);
}
for(const name of fs.readdirSync(dir)){
  const [,stamp]=name.match(/\.([a-f0-9]{20})\.(?:css|js|svg)$/)||[];
  if(stamp!==digest(fs.readFileSync(dir+'/'+name)).toString('hex').slice(0,20)){
    throw new Error('Invalid snapshot '+name);
  }
}
console.log('Checked three stylesheets, six scripts, Three.js, ester fallback and retained snapshots.');
