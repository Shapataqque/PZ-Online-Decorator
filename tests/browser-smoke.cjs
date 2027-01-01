const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
// Install optional test dependencies outside the site: npm install --prefix /tmp/pz-test puppeteer-core @sparticuz/chromium
// Run from the repo root: PZ_TEST_MODULES=/tmp/pz-test node tests/browser-smoke.cjs
const testRequire=process.env.PZ_TEST_MODULES?require('node:module').createRequire(path.join(process.env.PZ_TEST_MODULES,'package.json')):require;
const puppeteer=testRequire('puppeteer-core');
const chromiumModule=testRequire('@sparticuz/chromium'),chromium=chromiumModule.default||chromiumModule;
const root=process.cwd();
const {makeFixture}=require('./hosted-fixture.cjs');let hostedFixture=null;const hostedRequests=[];
const srv=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost'),f=path.join(root,u.pathname==='/'?'index.html':u.pathname);
  if(hostedFixture?.files.has(u.pathname)){hostedRequests.push(u.pathname);res.writeHead(200);res.end(hostedFixture.files.get(u.pathname));return;}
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
    await page.waitForFunction(()=>!!window.pzOnlineDecorationTool&&!window.pzOnlineDecorationTool.mediaBusy,{timeout:15000});
    const debugMode=await page.evaluate(()=>{const a=window.pzOnlineDecorationTool,old=a.editor.tool;a.editor.setTool('debug');const selected=a.editor.tool==='debug';a.editor.setTool(old);return {configured:window.PZODT_RELEASE_CONFIG.devTools===true,selected,button:!!document.querySelector('[data-tool=debug]'),audit:!!document.querySelector('#exportFilterAuditBtn')};});
    assert.equal(debugMode.selected,debugMode.configured,'debug tool gate');
    assert.equal(debugMode.button,debugMode.configured,'debug UI only on dev');
    assert.equal(debugMode.audit,debugMode.configured,'audit UI only on dev');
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
    await page.evaluate(()=>{
      const a=window.pzOnlineDecorationTool;
      a.map.setStack(0,3,3,['floors_test_0','furniture_test_0']);
      a.editor.setTool('stack');a.editor.onStackCandidates(a.editor.candidatesAt({x:3,y:3},true),{x:3,y:3});
    });
    assert.equal(await page.$eval('#stackDialog',e=>e.open),true);
    assert.match(await page.$eval('#stackChoices .stackRow:first-child small',e=>e.textContent),/furniture_test_0/);
    await page.click('#stackChoices .stackRow:first-child button:last-child');
    assert.match(await page.$eval('#stackChoices .stackRow:first-child small',e=>e.textContent),/floors_test_0/);
    await page.click('#stackCloseBtn');
    await page.click('#undoBtn');
    assert.equal(await page.evaluate(()=>window.pzOnlineDecorationTool.editor.candidatesAt({x:3,y:3},true)[0].name),'furniture_test_0');
    await page.click('#redoBtn');
    assert.equal(await page.evaluate(()=>window.pzOnlineDecorationTool.editor.candidatesAt({x:3,y:3},true)[0].name),'floors_test_0');
    await page.evaluate(()=>{const a=window.pzOnlineDecorationTool;const data=a.map.toJSON();a.validateProjectData(data);const malformed={...data,stackOrders:[['0:999:999',['x']]]};let rejected=false;try{a.validateProjectData(malformed)}catch{rejected=true}if(!rejected)throw Error('Malformed order was accepted');});
    // Use the reported catalog alias with synthetic texture data, not game assets.
    await page.evaluate(async()=>{
      const a=window.pzOnlineDecorationTool,c=document.createElement('canvas');c.width=64;c.height=128;c.getContext('2d').fillRect(0,0,10,10);
      const blob=await new Promise(r=>c.toBlob(r,'image/png')),sid=a.assets.addImageSource('synthetic picker fixture',blob,64,128);
      const add=(tileIndex)=>a.assets.addAsset({name:'location_community_school_01_'+tileIndex,sourceId:sid,tilesetName:'location_community_school_01',tileIndex,sx:0,sy:0,sw:64,sh:128,frameW:64,frameH:128,offsetX:0,offsetY:0,scale:1});
      for(const i of [30,31,22,23])add(i);
      a.map.setStack(0,4,4,['floors_test_0','location_community_school_01_31']);a.map.setStack(0,4,5,['location_community_school_01_30']);a.catalog.invalidateSearch();a.editor.setTool('picker');
      a.showPickerChoices(a.editor.candidatesAt({x:4,y:4}),{x:4,y:4});
    });
    assert.equal(await page.$$eval('#pickerChoices .pickerFurnitureChoice',e=>e.length),1,'one complete furniture row');
    assert.equal(await page.$$eval('#pickerChoices .pickerRawAction',e=>e.length),1,'single tile is a compact secondary action');
    await page.click('#pickerChoices .pickerRawAction');
    assert.equal(await page.evaluate(()=>window.pzOnlineDecorationTool.editor.selectedAsset),'location_community_school_01_31');
    assert.equal(await page.$eval('#pickerDialog',e=>e.open),false);
    // Media index outcome: unrelated folder, texture-only, paired dataset, and an unreadable pack.
    const loadFixture=async(kind)=>page.evaluate(async(kind)=>{
      const app=window.pzOnlineDecorationTool,c=document.createElement('canvas');c.width=64;c.height=128;c.getContext('2d').fillRect(0,0,64,128);
      const blob=await new Promise(r=>c.toBlob(r,'image/png')),f=(data,name,path)=>{const file=new File([data],name);Object.defineProperty(file,'webkitRelativePath',{value:path});return file;};
      let files=[];
      if(kind==='wrong')files=[f(blob,'photo.png','Pictures/photo.png')];
      if(kind==='partial'||kind==='full')files=[f(blob,'fixture_test.png','media/textures/fixture_test.png')];
      if(kind==='full')files.push(f('header fixture','0_0.lotheader','media/maps/Test/0_0.lotheader'),f('pack fixture','world_0_0.lotpack','media/maps/Test/world_0_0.lotpack'));
      if(kind==='broken')files=[f('invalid pack','bad.pack','media/texturepacks/bad.pack')];
      await app.loadMediaSelection(files);return {open:document.querySelector('#mediaResultDialog').open,state:document.querySelector('#mediaResultDialog').dataset.result,title:document.querySelector('#mediaResultTitle').textContent,loadDisabled:document.querySelector('#loadLocationBtn').disabled};
    },kind);
    let result=await loadFixture('wrong');assert.equal(result.open,true);assert.equal(result.state,'error');assert.match(result.title,/failed/i);await page.click('#mediaResultOkBtn');
    result=await loadFixture('partial');assert.equal(result.state,'partial');assert.equal(result.loadDisabled,true);await page.click('#mediaResultOkBtn');
    result=await loadFixture('full');assert.equal(result.state,'success');assert.equal(result.loadDisabled,false);await page.click('#mediaResultOkBtn');
    result=await loadFixture('wrong');assert.equal(result.state,'error');assert.equal(result.loadDisabled,false,'valid old media stays available after wrong folder');await page.click('#mediaResultOkBtn');
    result=await loadFixture('broken');assert.equal(result.state,'error');assert.equal(result.loadDisabled,true);await page.click('#mediaResultOkBtn');
    assert.equal(errors.length,0,errors.join('\n'));
    if(debugMode.configured&&await page.evaluate(()=>!!window.PZODT_RELEASE_CONFIG.hostedMediaManifest)){
      hostedFixture=makeFixture();const p2=await browser.newPage();p2.on('pageerror',e=>errors.push(String(e)));
      await p2.evaluateOnNewDocument(()=>localStorage.setItem('pzodt.tutorialSeen','1'));
      await p2.goto('http://127.0.0.1:'+srv.address().port+'/',{waitUntil:'load'});
      await p2.waitForFunction(()=>window.pzOnlineDecorationTool?.mediaReadySignature.startsWith('hosted:')&&!window.pzOnlineDecorationTool.mediaBusy,{timeout:15000});
      assert(!hostedRequests.some(p=>p.endsWith('.lotpack')||p.endsWith('.lotheader')), 'map loaded only on demand');
      const online=await p2.evaluate(async()=>{const a=window.pzOnlineDecorationTool,asset=a.assets.asset('floors_hosted_test_0'),b=await a.assets.bitmap(asset.sourceId);document.querySelector('#worldX').value='0';document.querySelector('#worldY').value='0';document.querySelector('#areaW').value='1';document.querySelector('#areaH').value='1';await a.loadLocation();return {width:b.width,height:b.height,tile:a.map.stack(0,0,0)[0],dataset:a.map.properties['pzodt.assetDataset']};});
      assert.equal(online.width,64);assert.equal(online.height,128);assert.equal(online.tile,hostedFixture.name);assert.equal(online.dataset,'synthetic-r1');assert(hostedRequests.some(p=>p.endsWith('.lotpack')));
      await p2.close();assert.equal(errors.length,0,errors.join('\n'));console.log('PASS: Chromium automatic online startup, real PNG decode, lazy map import and version stamp');
    }
    console.log('PASS: Chromium WebGL startup, Building filters, sticky search, pagination, search, selection, unavailable appearances, stack modal, Undo/Redo, JSON validation, Picker deduplication, media success/partial/error dialogs');
  }finally{if(browser)await browser.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
