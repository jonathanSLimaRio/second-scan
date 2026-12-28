import {readFile,writeFile} from 'node:fs/promises';
const here=name=>new URL('../'+name,import.meta.url);
const stats=JSON.parse(await readFile(here('traces/offline.json'),'utf8'));
const {groups,cases,correct,unsafeReuse}=stats;
const data='window.ScanStats = '+JSON.stringify({groups,cases,correct,unsafeReuse})+';\n';
await writeFile(here('benchmark.js'),data);
let html=await readFile(here('index.html'),'utf8');
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+await readFile(here('style.css'),'utf8')+'</style>');
for(const f of ['dispatch.js','benchmark.js','view.js']){
 const js=await readFile(here(f),'utf8');
 html=html.replace('<script src="'+f+'"></script>',()=>'<script>'+js+'</script>');
}
await writeFile(here('../Second-Scan.html'),html);
console.log('Preview generated. No account or service identifiers included.');

