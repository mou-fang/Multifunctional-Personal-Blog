/* Optional Chromium check. Runs the untouched Worker over loopback, with
 * its actual import requests and WASM, through ready. No GL, game input,
 * second city or page-hosting requirement. Needs Playwright and Chromium. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {release}=require('./city-shuttle-quality.cjs'),N=require('../js/city-shuttle-night-lot');
const root=path.join(__dirname,'..'),registry=release().map(([name])=>name);
const core=registry.find(n=>n.endsWith('.wasm'));
const main=registry.find(n=>n.startsWith('city-shuttle-worker.js?'));
const wasm=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
const files=new Map(registry.map(key=>key===core?['/'+wasm,wasm]:['/js/'+key,'js/'+key.split('?')[0]]));
async function run(){
  const server=http.createServer((req,res)=>{
    if(req.url==='/')return res.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><title>QA</title>');
    const allowed=files.get(req.url);
    if(!allowed)return res.writeHead(404).end();
    res.writeHead(200,{'content-type':allowed===wasm?'application/wasm':'application/javascript',
      'cache-control':'no-store'}).end(fs.readFileSync(path.join(root,allowed)));
  });
  let browser;
  try{
    await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
    const executablePath=process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
    browser=await chromium.launch({headless:true,executablePath,args:['--disable-gpu']});
    const page=await browser.newPage();
    await page.goto('http://127.0.0.1:'+server.address().port+'/');
    const result=await page.evaluate(({spawn,main,wasm})=>new Promise((resolve,reject)=>{
      const worker=new Worker('/js/'+main);
      const timeout=setTimeout(()=>{worker.terminate();reject(Error('ready timeout'));},60000);
      worker.onerror=e=>reject(Error(e.message));
      worker.onmessage=({data})=>{
        if(data.type==='error')return reject(Error(data.message));
        if(data.type!=='ready')return;
        clearTimeout(timeout);worker.terminate();
        resolve({objects:data.objects,solids:data.collisionObjects,resources:data.qualitySources});
      };
      worker.postMessage({type:'init',control:'walk',spawn,stride:26,checkSources:true,
        wasmUrl:new URL(wasm,document.baseURI).href});
    }),{main,wasm,spawn:N.SPAWN});
    assert.ok(result.objects>result.solids&&result.solids>0);
    const seen=new Set(result.resources);
    console.log(JSON.stringify({objects:result.objects,solids:result.solids,expected:registry.length,
      observed:seen.size,missing:registry.filter(n=>!seen.has(n)).slice(0,4)}));
    assert.deepEqual(result.resources,registry);
  }finally{
    await browser?.close();
    server.closeAllConnections();
    await new Promise(ok=>server.close(ok));
  }
}
run().catch(err=>{console.error(err.message);process.exitCode=1;});
