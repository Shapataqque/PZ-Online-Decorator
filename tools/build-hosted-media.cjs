#!/usr/bin/env node
/* Build an offline package from owner-supplied, authorized local media.
 * No downloads, uploads or Cloudflare changes. Requires Node.js 22+. */
const fs=require('node:fs'),fsp=require('node:fs/promises'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const {Readable,Transform}=require('node:stream'),{pipeline}=require('node:stream/promises');
const repo=path.resolve(__dirname,'..'),args=process.argv.slice(2),arg=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:undefined;};
const media=arg('--media'),out=arg('--out'),id=arg('--dataset-id'),version=arg('--game-version');
if(!args.includes('--authorized')||!media||!out||!id||!version||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(id)||version.length>80){
  console.error('Usage: node tools/build-hosted-media.cjs --authorized --media "/path/to/ProjectZomboid/media" --out "/new/output-directory" --dataset-id pz-42-example-r1 --game-version 42.x');process.exit(2);
}
const input=path.resolve(media),dest=path.resolve(out),within=(a,b)=>a===b||a.startsWith(b+path.sep);
if(within(dest,repo)||within(dest,input)||within(input,dest)||fs.existsSync(dest)){console.error('Output must be a new directory outside the repository and media directory.');process.exit(2);}
let temp;const ctx=vm.createContext({console,File,Blob,URL,TextDecoder,TextEncoder,crypto:crypto.webcrypto,addEventListener(){},setTimeout,clearTimeout,fetch});
vm.runInContext(fs.readFileSync(path.join(repo,'dist/app.js'),'utf8'),ctx);const P=ctx.PZODT;
const prefix='versions/'+id+'/',refs=[],pending=[];
function filePath(rel){return path.join(temp,...rel.split('/'));}
async function writeBlob(blob,rel,max){if(!blob.size||blob.size>max)throw Error('Unsupported file size for '+rel);const target=filePath(rel);await fsp.mkdir(path.dirname(target),{recursive:true});const h=crypto.createHash('sha256');await pipeline(Readable.fromWeb(blob.stream()),new Transform({transform(chunk,_enc,cb){h.update(chunk);cb(null,chunk);}}),fs.createWriteStream(target,{flags:'wx'}));return{path:rel,bytes:blob.size,sha256:h.digest('hex')};}
async function asFile(p,relative){const st=await fsp.stat(p),blob=await fs.openAsBlob(p),f=new File([blob],path.basename(p),{lastModified:st.mtimeMs});Object.defineProperty(f,'webkitRelativePath',{value:relative});return f;}
async function walk(dir,prefix=''){let list=[];for(const ent of await fsp.readdir(dir,{withFileTypes:true})){const relative=prefix+ent.name,p=path.join(dir,ent.name);if(ent.isSymbolicLink())continue;if(ent.isDirectory())list.push(...await walk(p,relative+'/'));else if(ent.isFile()&&(/\.(png|pack|tiles|lotheader|lotpack)$/i.test(ent.name)||/^worldmap\.xml$/i.test(ent.name)))list.push({p,relative});if(list.length>100000)throw Error('Too many files. Select media directory only.');}return list;}
(async()=>{
  await fsp.access(input);if(await fsp.realpath(input)!==input)throw Error('Use the resolved local media directory (not a symlink).');
  const parent=await fsp.realpath(path.dirname(dest));if(within(parent,repo)||within(parent,input))throw Error('Output parent must be outside repository and media.');temp=await fsp.mkdtemp(path.join(parent,path.basename(dest)+'.tmp-'));const all=await walk(input),defs=new P.TileDefDatabase(),assets=new P.AssetManager();
  const definitions=all.filter(f=>/\.tiles$/i.test(f.relative));for(const row of definitions)await defs.loadFiles([await asFile(row.p,row.relative)]);
  let seq=0;assets.addImageSource=(label,blob,width,height)=>{const sourceId='atlas-'+(++seq);pending.push({id:sourceId,blob,width,height});return sourceId;};
  const flush=async()=>{while(pending.length){const {id,blob,width,height}=pending.shift();refs.push({id,width,height,file:await writeBlob(blob,prefix+'textures/'+id+'.png',P.MAX_PNG_BYTES)});}};
  const packs=all.filter(f=>/^texturepacks\//i.test(f.relative)&&/\.pack$/i.test(f.relative)),pngs=all.filter(f=>/^textures\//i.test(f.relative)&&/\.png$/i.test(f.relative)).sort((a,b)=>Number(/\/2x\//i.test(b.relative))-Number(/\/2x\//i.test(a.relative)));
  for(const row of [...packs,...pngs]){await assets.loadMediaFiles([await asFile(row.p,row.relative)],undefined,Promise.resolve(n=>defs.tilesetCount(n)));await flush();assets.sheets.clear();}
  const spriteRefs=assets.catalogAssets(),used=new Set(spriteRefs.map(a=>a.sourceId)),sources=refs.filter(r=>used.has(r.id));for(const r of refs)if(!used.has(r.id))await fsp.unlink(filePath(r.file.path));
  if(!spriteRefs.length)throw Error('No supported texture atlases found. Select the authorized media directory containing texturepacks/textures.');
  const groups=new Map();
  for(const f of all){if(!/^maps\//i.test(f.relative))continue;const dir=path.posix.dirname(f.relative),name=path.posix.basename(f.relative),header=name.match(/^(-?\d+)_(-?\d+)\.lotheader$/i),pack=name.match(/^world_(-?\d+)_(-?\d+)\.lotpack$/i);if(!header&&!pack&&!/^worldmap\.xml$/i.test(name))continue;let group=groups.get(dir);if(!group){group={headers:new Map(),packs:new Map(),worldMap:null};groups.set(dir,group);}if(header||pack){const hit=header||pack;group[header?'headers':'packs'].set(Number(hit[1])+','+Number(hit[2]),f);}else group.worldMap=f;}
  const maps=[];
  for(const [dir,g] of groups){const pairs=[...g.headers.keys()].filter(k=>g.packs.has(k));if(!pairs.length)continue;const mapId='map-'+crypto.createHash('sha256').update(dir).digest('hex').slice(0,16),cells=[];for(const k of pairs){const [x,y]=k.split(',').map(Number),base=prefix+'maps/'+mapId+'/'+x+'_'+y;cells.push({x,y,header:await writeBlob(await fs.openAsBlob(g.headers.get(k).p),base+'.lotheader',64*1024*1024),pack:await writeBlob(await fs.openAsBlob(g.packs.get(k).p),base+'.lotpack',P.HOSTED_PACK_LIMIT)});}
    const worldMap=g.worldMap?await writeBlob(await fs.openAsBlob(g.worldMap.p),prefix+'maps/'+mapId+'/worldmap.xml',96*1024*1024):undefined;maps.push({id:mapId,label:path.posix.basename(dir),cells,...(worldMap?{worldMap}:{})});
  }
  const index={format:'PZODTHostedIndex',schemaVersion:1,datasetId:id,gameVersion:version,sources,assets:spriteRefs,properties:[...defs.props],maps};
  const indexRef=await writeBlob(new Blob([JSON.stringify(index)]),prefix+'index.json',P.HOSTED_INDEX_LIMIT);
  const manifest={format:'PZODTHostedMedia',schemaVersion:1,datasetId:id,gameVersion:version,index:indexRef};
  P.validateHostedIndex(JSON.parse(JSON.stringify(index)),P.validateHostedManifest(manifest));await fsp.writeFile(path.join(temp,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
  if(fs.existsSync(dest))throw Error('Output directory already exists.');await fsp.rename(temp,dest);
  console.log('Prepared '+spriteRefs.length+' sprites, '+sources.length+' atlases, '+defs.props.size+' tile property sets, '+maps.length+' map datasets.');
  console.log('Index bytes: '+indexRef.bytes+'. Package is local only. Review rights, supported game build and storage/transfer budget before hosting.');
  if(!maps.length||!defs.props.size)console.warn('Warning: package is incomplete (map dataset or tile definition metadata missing).');
})().catch(async err=>{console.error(err.message||err);if(temp)await fsp.rm(temp,{recursive:true,force:true});process.exitCode=1;});
