// Bundles stress.mts with the creator's own code and runs it in a real browser, without the site.
import {createRequire} from 'node:module';import fs from 'node:fs';import path from 'node:path';
import {fileURLToPath} from 'node:url';
const WORK=process.env.STUDIO_TEST_WORK,HERE=fileURLToPath(new URL('.',import.meta.url)),P=path.resolve(HERE,'../../..'),tools=createRequire(WORK+'/package.json');
const esbuild=tools('esbuild'),{chromium}=tools('playwright');fs.mkdirSync(WORK+'/out',{recursive:true});
const FONTS=['Baloo Bhaijaan 2','Blaka','Comic Neue','Creepster','Handjet','Luckiest Guy','Marhey','Noto Naskh Arabic','Patrick Hand','Permanent Marker','Playpen Sans Arabic','Rakkas','Rubik Wet Paint','Special Elite','Bangers','Barlow','Cairo','Lalezar'];
const plugin={name:'x',setup(b){b.onResolve({filter:/^next\/font\/google$/},()=>({path:'f',namespace:'font'}));b.onLoad({filter:/.*/,namespace:'font'},()=>({contents:FONTS.map(f=>`export const ${f.replace(/ /g,'_')}=()=>({className:'',variable:'',style:{fontFamily:"'${f}'"}});`).join('\n')}));
 b.onResolve({filter:/^@\//},a=>b.resolve('./'+a.path.slice(2),{resolveDir:P,kind:a.kind}));}};
const names=process.argv.slice(2),entry=HERE+'stress.mts';
await esbuild.build({entryPoints:[entry],bundle:true,outfile:WORK+'/out/stress.js',format:'iife',globalName:'sheets',plugins:[plugin],nodePaths:[P+'/node_modules'],logLevel:'error',loader:{'.png':'dataurl'},define:{'process.env.NODE_ENV':'"development"'}});
const css='https://fonts.googleapis.com/css2?'+[['Baloo Bhaijaan 2','800'],['Blaka',''],['Comic Neue','700'],['Creepster',''],['Handjet','500;800'],['Luckiest Guy',''],['Marhey','500;700'],['Noto Naskh Arabic','500;700'],['Patrick Hand',''],['Permanent Marker',''],['Playpen Sans Arabic','500;800'],['Rakkas',''],['Rubik Wet Paint',''],['Special Elite',''],['Bangers',''],['Barlow','400;600;700'],['Cairo','600;700'],['Lalezar','']].map(([f,w])=>'family='+f.replace(/ /g,'+')+(w?':wght@'+w:'')).join('&')+'&display=block';
const br=await chromium.launch();const pg=await br.newPage({viewport:{width:1400,height:900}});
pg.on('console',m=>['error','warning','log'].includes(m.type())&&console.log('['+m.type()+']',m.text().slice(0,400)));pg.on('pageerror',e=>console.log('PAGE ERROR',e.stack?.slice(0,900)));
await pg.route('http://bench.local/**',r=>{const u=new URL(r.request().url());if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:`<!doctype html><link rel="stylesheet" href="${css}"><body>`});const f=P+'/public'+decodeURIComponent(u.pathname);return fs.existsSync(f)?r.fulfill({path:f}):r.fulfill({status:404})});
await pg.goto('http://bench.local/');await pg.addScriptTag({path:WORK+'/out/stress.js'});
const all=await pg.evaluate(()=>Object.keys(window.sheets??sheets));
for(const n of names.length?names:all){const t=Date.now();const url=await pg.evaluate(async n=>{const c=await sheets[n]();return typeof c==='string'?c:c?.toDataURL?c.toDataURL('image/png'):null},n);if(url?.startsWith('data:')){fs.writeFileSync(WORK+'/out/'+n+'.png',Buffer.from(url.split(',')[1],'base64'));console.log(n,'ok',Date.now()-t+'ms')}else{console.log(n,url);if(!/no problems/.test(url))process.exitCode=1}}
await br.close();
