// src/ をまとめて、1つの index.html にする
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, charset: 'utf8', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = readFileSync('src/style.css', 'utf8'), html = readFileSync('src/page.html', 'utf8');
writeFileSync('index.html', html.replace('/*CSS*/', () => css).replace('/*JS*/', () => js));
console.log('index.html', (js.length / 1024 | 0) + 'KB');
