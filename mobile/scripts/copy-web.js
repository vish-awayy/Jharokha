// Copies the website into mobile/www and points flight lookups at the live API.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(__dirname, '..', 'www');
const API = process.env.JK_API_BASE || 'https://jharokha-three.vercel.app';
const FILES = ['index.html', 'styles.css', 'engine.js', 'data.js', 'airports.js', 'app.js', 'story.js', 'airlines.js', 'studio.js', 'extras.js', 'manifest.webmanifest'];
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 'icons'), { recursive: true });
for (const f of FILES) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
for (const f of fs.readdirSync(path.join(ROOT, 'icons'))) fs.copyFileSync(path.join(ROOT, 'icons', f), path.join(OUT, 'icons', f));
const page = path.join(OUT, 'index.html');
const html = fs.readFileSync(page, 'utf8'), tag = html.match(/<script src="engine\.js[^"]*"><\/script>/);
if (!tag) throw new Error('Could not find the engine.js script tag in index.html');
fs.writeFileSync(page, html.replace(tag[0], `<script>window.JK_API_BASE = ${JSON.stringify(API)};</script>\n${tag[0]}`));
console.log(`Copied the site into ${OUT} (API: ${API})`);
