import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:8123/index.html');await new Promise(r=>setTimeout(r,1200));
await p.keyboard.press('Space');await new Promise(r=>setTimeout(r,1200));
const out=await p.evaluate((N)=>{const r=[];for(const n of ['greedy','chargeDash','adaptive','stillCorner'])for(const sd of [11,22,33,44,55,66])r.push(window.__sim(n,130,sd,N));return r;},Number(process.argv[2]||0));
const agg={};for(const r of out)(agg[r.name]??=[]).push(r);
for(const[n,a]of Object.entries(agg))console.log(n.padEnd(12),a.map(x=>`${x.res}@${x.t}s ${x.coll}/${x.quota} hp${x.hp}`).join(' | '));
console.log('errors',errs);await b.close();
