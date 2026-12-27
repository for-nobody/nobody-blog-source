// Deterministic and offline. Only this one HTML file belongs on Pages.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import render from './render.cjs';
const result=render();
const url=new URL('dist/ihateit/index.html',import.meta.url);
mkdirSync(new URL('.',url),{recursive:true});
writeFileSync(url,result);
console.log(fileURLToPath(url), Buffer.byteLength(result),createHash('sha256').update(result).digest('hex'));
