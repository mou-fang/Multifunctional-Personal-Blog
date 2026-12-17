/* Browser-only verification of the shipped page. --assets stops at WebGL
 * setup to exercise the loader without starting a game. --playtest loads a
 * real city on the normal page, and observes its first console report. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
const path=require('node:path'),crypto=require('node:crypto'),{chromium}=require('playwright');
const {guard,release}=require('./city-shuttle-quality.cjs');
const dir=fs.realpathSync(path.join(__dirname,'..'));
const mime={
  html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',wasm:'application/wasm',
  json:'application/json',woff2:'font/woff2',woff:'font/woff',webp:'image/webp',svg:'image/svg+xml',
  png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',data:'application/octet-stream'
};
function snapshot(){
  const file=fs.readFileSync(path.join(dir,'js/city-shuttle-quality-snapshot.js'),'utf8');
  const {body,checksum}=JSON.parse(file.match(/window\.CityShuttleQualitySnapshot=(.*);\s*$/)[1]);
  assert.equal(crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex'),checksum);
  guard(body.actors.release,release(),true);
  return body;
}
function serve(){
  return http.createServer((req,res)=>{
    const miss=()=>res.writeHead(404).end();
    try{
      if(req.method!=='GET')return miss();
      const target=decodeURIComponent(new URL(req.url,'http://localhost/').pathname);
      const file=target==='/games/city-shuttle'?'index.html':target.slice(1);
      if(file!=='index.html'&&!/^(?:js|css|assets|libs|logo|imge)\//.test(file))return miss();
      const type=mime[path.extname(file).slice(1)];
      if(!type)return miss();
      const actual=fs.realpathSync(path.resolve(dir,file));
      if(!actual.startsWith(dir+path.sep)||!fs.statSync(actual).isFile())return miss();
      res.writeHead(200,{'content-type':type,'cache-control':'no-store'});
      fs.createReadStream(actual).on('error',()=>res.destroy()).pipe(res);
    }catch{miss();}
  });
}
async function trial(browser,origin,missing){
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,
    hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[],reports=[],dropped=[];
  try{
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!==origin)return route.abort();
      if(missing&&url.pathname==='/js/'+missing){
        dropped.push(url.pathname);
        return route.fulfill({status:404,body:'not found'});
      }
      return route.continue();
    });
    page.on('pageerror',e=>errors.push(e.message));
    if(missing){
      // The controller only asks for WebGL after the page finished loading
      // all dependencies. The real "WebGL unavailable" error is the marker.
      await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(name,...args){
          if(name==='webgl2')return null;
          return get.call(this,name,...args);
        };
      });
    }
    let done,fail;
    const first=new Promise((resolve,reject)=>{done=resolve;fail=reject;});
    page.on('console',message=>{
      if(message.type()!=='info'||!message.text().startsWith('[MOD-11A 城市生成质检]'))return;
      reports.push(message.text().split('\n')[0]);
      Promise.all(message.args().map(v=>v.jsonValue())).then(([line,status])=>{
        console.log(line);
        done(status);
      },fail);
    });
    await page.goto(origin+'/games/city-shuttle?playtest=1',{waitUntil:'domcontentloaded'});
    if(missing){
      const hard=missing==='city-shuttle.js';
      await page.waitForFunction(hard=>hard?
        document.querySelector('[data-trailer-state="error"]')!==null:
        document.querySelector('[data-cs-overlay-text]')?.textContent.includes('WebGL2'),hard,{timeout:30000});
      const status=await page.evaluate(()=>({
        controller:!!window.__page_city_shuttle,
        open:!!document.querySelector('[data-trailer-dev-content][open] [data-cs-canvas]'),
        snapshot:!!window.CityShuttleQualitySnapshot
      }));
      assert.deepEqual(dropped,['/js/'+missing]);
      assert.equal(status.controller,!hard);
      assert.equal(status.open,!hard);
      if(!hard)assert.equal(status.snapshot,false);
      assert.equal(reports.length,0);
      assert.deepEqual(errors,[]);
      console.log(JSON.stringify({missing,...status,gameStarted:false}));
      return;
    }
    let timer,report;
    try{
      report=await Promise.race([first,new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(Error('no city report: '+JSON.stringify({errors,reports}))),150000);
      })]);
    }finally{clearTimeout(timer);}
    const state=await page.evaluate(()=>{
      const stage=document.querySelector('[data-cs-stage]'),canvas=document.querySelector('[data-cs-canvas]');
      return {view:canvas.dataset.view,gl:canvas.getContext('webgl2').getError(),
        width:canvas.width,height:canvas.height,objects:Number(stage.dataset.objects),
        solids:Number(stage.dataset.collisionObjects),open:!!stage.closest('dialog[open]')};
    });
    const expected=snapshot();
    assert.equal(state.view,'original');assert.equal(state.gl,0);assert.ok(state.open);
    assert.equal(state.objects,expected.index.compactObjects);assert.ok(state.solids>0&&state.solids<=state.objects);
    assert.deepEqual(reports,['[MOD-11A 城市生成质检] 未完成 · 离线样本与本次场景匹配']);
    assert.equal(report.scene,expected.worldKey);assert.deepEqual(report.index,expected.index);
    assert.equal(report.buildings.observedNonRectangular,expected.buildings.nonRectangular);
    assert.equal(report.props.observedCounts.roadsideParked,expected.props.roadsideParked);
    assert.equal(report.props.observedCounts.projectingSigns,expected.props.projectingSigns);
    assert.equal(report.props.observedCounts.eyeLevelInstances,expected.props.eyeLevelInstances);
    assert.deepEqual(report.voids.observedEmpty,expected.voids.witnesses);
    assert.deepEqual(report.voids.missing,expected.voids.pending);
    const {release:urls,...sample}=expected.actors;
    assert.deepEqual(report.actors.localSample,sample);
    assert.equal(report.status,'incomplete');
    for(const n of [report.buildings.share,report.props.counts,report.voids.count,report.actors.share])
      assert.equal(n,null);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({state,worldKey:report.scene,urls:urls.length,first:reports[0],
      observed:report.voids.observed,missing:report.voids.missing.length,
      witnesses:report.voids.observedEmpty.length,city:report.status}));
  }finally{await page.close();}
}
async function run(){
  const args=process.argv.slice(2);
  if(args.length!==1||!['--assets','--playtest'].includes(args[0]))
    throw Error('Usage: node scripts/city-shuttle-quality-page.cjs --assets|--playtest');
  const assets=args[0]==='--assets',server=serve();
  let browser;
  try{
    await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
    const origin='http://127.0.0.1:'+server.address().port;
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,
      args:assets?['--disable-gpu']:['--use-gl=angle','--use-angle=swiftshader',
        '--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
    if(assets)for(const target of ['city-shuttle-quality.js','city-shuttle-quality-snapshot.js','city-shuttle.js'])
      await trial(browser,origin,target);
    else await trial(browser,origin,null);
  }finally{
    await browser?.close();server.closeAllConnections();
    await new Promise(ok=>server.close(ok));
  }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
