const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
// Install optional test dependencies outside the site: npm install --prefix /tmp/pz-test puppeteer-core @sparticuz/chromium
// Run from the repo root: PZ_TEST_MODULES=/tmp/pz-test node tests/browser-smoke.cjs
const testRequire=process.env.PZ_TEST_MODULES?require('node:module').createRequire(path.join(process.env.PZ_TEST_MODULES,'package.json')):require;
const puppeteer=testRequire('puppeteer-core');
const chromiumModule=testRequire('@sparticuz/chromium'),chromium=chromiumModule.default||chromiumModule;
const root=process.cwd();
const srv=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost'),f=path.join(root,u.pathname==='/'?'index.html':u.pathname);
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return;}
  const ext=path.extname(f),mime={'.html':'text/html','.css':'text/css','.js':'application/javascript'}[ext]||'application/octet-stream';
  res.writeHead(200,{'Content-Type':mime});fs.createReadStream(f).pipe(res);
});
(async()=>{
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));
  let browser;
  try{
    browser=await puppeteer.launch({executablePath:await chromium.executablePath(),args:[...chromium.args,'--enable-unsafe-swiftshader'],headless:true,defaultViewport:{width:1440,height:900}});
    const page=await browser.newPage();const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    await page.evaluateOnNewDocument(()=>{try{localStorage.setItem('pzodt.tutorialSeen','1')}catch{}});
    await page.goto('http://127.0.0.1:'+srv.address().port+'/',{waitUntil:'load'});
    await page.waitForFunction(()=>!!window.pzOnlineDecorationTool,{timeout:15000});
    await page.evaluate(async()=>{
      const a=window.pzOnlineDecorationTool,c=document.createElement('canvas');c.width=64;c.height=128;
      const cx=c.getContext('2d');cx.fillStyle='#80a090';cx.fillRect(0,64,64,32);
      const blob=await new Promise(r=>c.toBlob(r,'image/png')),sourceId=a.assets.addImageSource('test fixture',blob,64,128);
      const add=(tilesetName,tileIndex)=>a.assets.addAsset({name:tilesetName+'_'+tileIndex,sourceId,tilesetName,tileIndex,sx:0,sy:0,sw:64,sh:128,frameW:64,frameH:128,offsetX:0,offsetY:0,scale:1});
      for(let i=0;i<250;i++)add('floors_test',i);
      add('fixtures_doors_test',0);add('fixtures_windows_test',0);add('walls_test',0);add('furniture_test',0);
      a.tileDefs.props.set('fixtures_doors_test:0',{CustomName:'Oak Door',DoorN:'true'});
      a.assets.onChanged();
      a.catalog.catalog={groups:[{label:'Test furniture',furniture:[{index:1,layer:'furniture',corners:false,entries:[{orient:'N',grime:false,cells:[[0,0,'missing_0']]},{orient:'E',grime:false,cells:[[0,0,'furniture_test_0']]}]}]}]};
      a.catalog.invalidateSearch();a.renderFurnitureCategories();a.renderFurniture();
    });
    await page.click('[data-tab="building"]');
    assert.equal(await page.$eval('#tileResultCount',e=>e.textContent),'1–120 of 253');
    await page.select('#tileCategory','Floors');
    assert.equal(await page.$eval('#tileResultCount',e=>e.textContent),'1–120 of 250');
    const scrolled=await page.evaluate(()=>{let search=document.querySelector('#tileSearch'),list=document.querySelector('#tileList'),before=search.getBoundingClientRect().top;list.scrollTop=600;return {before,after:search.getBoundingClientRect().top,top:list.scrollTop};});
    assert(scrolled.top>0);assert.equal(scrolled.before,scrolled.after);
    await page.click('#tileNext');assert.equal(await page.$eval('#tileResultCount',e=>e.textContent),'121–240 of 250');
    await page.click('#tileNext');assert.equal(await page.$eval('#tileResultCount',e=>e.textContent),'241–250 of 250');
    assert(await page.$eval('#tileNext',e=>e.disabled));
    await page.select('#tileCategory','Doors');await page.type('#tileSearch','oak');
    await page.waitForFunction(()=>document.querySelector('#tileList').dataset.query==='oak'&&document.querySelector('#tileList').getAttribute('aria-busy')==='false'&&document.querySelector('#tileResultCount').textContent==='1–1 of 1');
    assert.equal(await page.$eval('#tileList .name',e=>e.textContent),'Oak Door');
    await page.click('#tileList .tilecard');assert(await page.$eval('#tileList .tilecard',e=>e.classList.contains('selected')));
    await page.click('[data-tab="furniture"]');
    assert.equal(await page.$eval('#furnitureResultCount',e=>e.textContent),'1–1 of 1');
    await page.click('#furnitureList .furnitureitem');
    assert.match(await page.$eval('#selectionLabel',e=>e.textContent),/Appearance 2/);
    assert(await page.$eval('#orientationButtons button',e=>e.disabled));
    assert.equal(errors.length,0,errors.join('\n'));
    console.log('PASS: Chromium WebGL startup, Building filters, sticky search, pagination, search, selection, unavailable appearances');
  }finally{if(browser)await browser.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
