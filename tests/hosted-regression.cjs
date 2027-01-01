const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),cp=require('node:child_process');
const {makeFixture}=require('./hosted-fixture.cjs');
const ctx=vm.createContext({console,addEventListener(){},File,Blob,URL,TextDecoder,TextEncoder,crypto:crypto.webcrypto,AbortController,setTimeout,clearTimeout,fetch,createImageBitmap:async()=>({width:64,height:128,close(){}})});
vm.runInContext(fs.readFileSync('dist/app.js','utf8'),ctx);
const P=ctx.PZODT;
(async()=>{
 const f=makeFixture(),requests=[],request=async u=>{const p=new URL(u).pathname;requests.push(p);return new Response(f.files.get(p)||'not found',{status:f.files.has(p)?200:404});};
 const client=new P.HostedMediaClient('/hosted-media/manifest.json','https://example.test',request),index=await client.load();
 assert.equal(requests.length,2);
 const assets=new P.AssetManager(),importer=new P.PZWorldImportManager();assets.registerHosted(index,client);const maps=importer.registerHosted(index,client);assert.equal(maps.length,1);assert.equal(requests.length,2,'no atlas or map eager fetch');
 const a=assets.asset(f.name);assert(a);
 await Promise.all([assets.bitmap(a.sourceId),assets.bitmap(a.sourceId)]);assert.equal(requests.length,3,'shared texture request');
 const result=await importer.importLocation({datasetId:'test',x:0,y:0,mode:'area',margin:0,areaWidth:1,areaHeight:1});
 assert.equal(result.map.stack(0,0,0)[0],f.name);assert.equal(result.importedSprites,1);assert.equal(requests.length,5,'only requested cell');
 assert.match(await importer.worldMapFile('test').text(),/feature/);assert.equal(requests.length,6);
 await assert.rejects(client.read({...f.atlas,sha256:'0'.repeat(64)}),/integrity/);
 assert.throws(()=>P.validateHostedFile({...f.atlas,path:'versions/synthetic-r1/../test.png'},index.datasetId,1e6,'.png'),/invalid file/);
 assert.throws(()=>P.validateHostedIndex({...f.index,gameVersion:'different'},f.manifest),/version mismatch/);
 assert.throws(()=>new P.HostedMediaClient('https://elsewhere.test/manifest.json','https://example.test',request),/same-origin/);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pz-hosted-test-'));
 try {
  const media=path.join(dir,'media'),out=path.join(dir,'out');
  fs.mkdirSync(path.join(media,'textures'),{recursive:true});fs.mkdirSync(path.join(media,'maps','Test'),{recursive:true});
  const copy=(ref,dest)=>fs.writeFileSync(path.join(media,dest),f.files.get('/hosted-media/'+ref.path));
  copy(f.atlas,'textures/floors_test.png');copy(f.header,'maps/Test/0_0.lotheader');copy(f.pack,'maps/Test/world_0_0.lotpack');copy(f.worldMap,'maps/Test/worldmap.xml');
  const run=cp.spawnSync(process.execPath,['tools/build-hosted-media.cjs','--authorized','--media',media,'--out',out,'--dataset-id','test-r1','--game-version','synthetic-test'],{encoding:'utf8'});
  assert.equal(run.status,0,run.stdout+'\n'+run.stderr);const manifest=JSON.parse(fs.readFileSync(path.join(out,'manifest.json'))),data=fs.readFileSync(path.join(out,manifest.index.path)),packed=P.validateHostedIndex(JSON.parse(data),P.validateHostedManifest(manifest));assert.equal(packed.assets.length,1);assert.equal(packed.maps.length,1);assert.equal(crypto.createHash('sha256').update(data).digest('hex'),manifest.index.sha256);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
 console.log('PASS: hosted manifest/index validation, lazy verified texture and map import, world-map file, integrity/security failures, offline packaging');
})().catch(e=>{console.error(e);process.exitCode=1});
