/*
 * Copia os arquivos do app web para www/, a pasta que o Capacitor empacota no app iOS.
 * O site (GitHub Pages) continua sendo servido direto da raiz do repositório.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'www');
const items = ['index.html', 'manifest.webmanifest', 'css', 'js', 'icons', 'sounds'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
for (const item of items) {
  fs.cpSync(path.join(root, item), path.join(out, item), { recursive: true });
}
console.log(`www/ pronto: ${items.join(', ')}`);
