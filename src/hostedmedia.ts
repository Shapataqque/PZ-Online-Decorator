/* SPDX-License-Identifier: GPL-2.0-or-later */
namespace PZODT {
  export const HOSTED_SCHEMA=1,HOSTED_INDEX_LIMIT=64*1024*1024,HOSTED_PACK_LIMIT=256*1024*1024;
  export interface HostedFileRef{path:string;bytes:number;sha256:string;}
  export interface MediaReadFile{name:string;size:number;arrayBuffer():Promise<ArrayBuffer>;text():Promise<string>;}
  export interface HostedSource{id:string;width:number;height:number;file:HostedFileRef;}
  export interface HostedCell{x:number;y:number;header:HostedFileRef;pack:HostedFileRef;}
  export interface HostedMap{id:string;label:string;cells:HostedCell[];worldMap?:HostedFileRef;}
  export interface HostedManifest{format:'PZODTHostedMedia';schemaVersion:1;datasetId:string;gameVersion:string;index:HostedFileRef;}
  export interface HostedIndex{format:'PZODTHostedIndex';schemaVersion:1;datasetId:string;gameVersion:string;sources:HostedSource[];assets:AssetRef[];properties:Array<[string,TileProperties]>;maps:HostedMap[];}
  const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const str=(v:unknown,max=160):v is string=>typeof v==='string'&&v.length>0&&v.length<=max;
  const ident=(v:unknown):v is string=>str(v,100)&&/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(v);
  const int=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
  const requireValid=(ok:unknown,msg:string)=>{if(!ok)throw new Error('Hosted media: '+msg);};
  const array=(v:unknown,max:number):unknown[]=>{if(!Array.isArray(v)||v.length>max)throw new Error('Hosted media: invalid array size');return v;};
  export function validateHostedFile(v:unknown,dataset:string,maxBytes:number,extension:string):HostedFileRef{
    if(!record(v)||!str(v.path,400)||!v.path.startsWith('versions/'+dataset+'/')||!v.path.endsWith(extension)||!v.path.split('/').every(x=>/^[a-zA-Z0-9_.-]+$/.test(x)&&x!=='.'&&x!=='..')||!int(v.bytes,1,maxBytes)||typeof v.sha256!=='string'||!/^[0-9a-f]{64}$/.test(v.sha256))throw new Error('Hosted media: invalid file reference');
    return{path:v.path,bytes:v.bytes,sha256:v.sha256};
  }
  export function validateHostedManifest(v:unknown):HostedManifest{
    if(!record(v)||v.format!=='PZODTHostedMedia'||v.schemaVersion!==HOSTED_SCHEMA||!ident(v.datasetId)||!str(v.gameVersion,80))throw new Error('Hosted media: unsupported manifest');
    return{format:'PZODTHostedMedia',schemaVersion:1,datasetId:v.datasetId,gameVersion:v.gameVersion,index:validateHostedFile(v.index,v.datasetId,HOSTED_INDEX_LIMIT,'.json')};
  }
  export function validateHostedIndex(v:unknown,manifest:HostedManifest):HostedIndex{
    if(!record(v)||v.format!=='PZODTHostedIndex'||v.schemaVersion!==HOSTED_SCHEMA||v.datasetId!==manifest.datasetId||v.gameVersion!==manifest.gameVersion)throw new Error('Hosted media: index version mismatch');
    const sources:HostedSource[]=[],bySource=new Map<string,HostedSource>();
    for(const raw of array(v.sources,20000)){if(!record(raw)||!ident(raw.id)||bySource.has(raw.id)||!int(raw.width,1,16384)||!int(raw.height,1,16384)||raw.width*raw.height>64*1024*1024)throw new Error('Hosted media: invalid source');const source={id:raw.id,width:raw.width,height:raw.height,file:validateHostedFile(raw.file,manifest.datasetId,MAX_PNG_BYTES,'.png')};sources.push(source);bySource.set(source.id,source);}
    const assets:AssetRef[]=[],keys=new Set<string>();
    for(const raw of array(v.assets,600000)){
      if(!record(raw)||!str(raw.name,160)||!str(raw.tilesetName,140)||!int(raw.tileIndex,0,1000000)||!ident(raw.sourceId))throw new Error('Hosted media: invalid sprite');
      const source=bySource.get(raw.sourceId),parsed=parseTileName(raw.name),key=tileCatalogId(raw.tilesetName,raw.tileIndex);
      if(!source||keys.has(key)||parsed.tilesetName.toLowerCase()!==raw.tilesetName.toLowerCase()||parsed.tileIndex!==raw.tileIndex||!int(raw.sx,0,source.width-1)||!int(raw.sy,0,source.height-1)||!int(raw.sw,1,source.width)||!int(raw.sh,1,source.height)||raw.sx+raw.sw>source.width||raw.sy+raw.sh>source.height||!int(raw.frameW,1,16384)||!int(raw.frameH,1,16384)||!int(raw.offsetX,-16384,16384)||!int(raw.offsetY,-16384,16384)||!int(raw.scale,1,8))throw new Error('Hosted media: invalid sprite geometry or identity');
      keys.add(key);assets.push({name:raw.name,tilesetName:raw.tilesetName,tileIndex:raw.tileIndex,sourceId:raw.sourceId,sx:raw.sx,sy:raw.sy,sw:raw.sw,sh:raw.sh,frameW:raw.frameW,frameH:raw.frameH,offsetX:raw.offsetX,offsetY:raw.offsetY,scale:raw.scale});
    }
    requireValid(assets.length>0,'empty sprite catalog');
    const properties:Array<[string,TileProperties]>=[],propKeys=new Set<string>();
    for(const row of array(v.properties,600000)){if(!Array.isArray(row)||row.length!==2||!str(row[0],180)||!/:\d+$/.test(row[0])||propKeys.has(row[0])||!record(row[1]))throw new Error('Hosted media: invalid tile properties');const p:TileProperties=Object.create(null),entries=Object.entries(row[1]);requireValid(entries.length<=4096,'too many tile properties');for(const [k,value] of entries){if(!str(k,200)||typeof value!=='string'||value.length>2048||['__proto__','constructor','prototype'].includes(k))throw new Error('Hosted media: invalid tile property');p[k]=value;}propKeys.add(row[0]);properties.push([row[0],p]);}
    const maps:HostedMap[]=[],mapIds=new Set<string>();let cellsTotal=0;
    for(const raw of array(v.maps,128)){if(!record(raw)||!ident(raw.id)||!str(raw.label,160)||mapIds.has(raw.id))throw new Error('Hosted media: invalid map dataset');mapIds.add(raw.id);const cells:HostedCell[]=[],seen=new Set<string>();for(const c of array(raw.cells,30000)){if(!record(c)||!int(c.x,-100000,100000)||!int(c.y,-100000,100000)||++cellsTotal>100000)throw new Error('Hosted media: invalid map cell');const key=c.x+','+c.y;if(seen.has(key))throw new Error('Hosted media: duplicate map cell');seen.add(key);cells.push({x:c.x,y:c.y,header:validateHostedFile(c.header,manifest.datasetId,64*1024*1024,'.lotheader'),pack:validateHostedFile(c.pack,manifest.datasetId,HOSTED_PACK_LIMIT,'.lotpack')});}requireValid(cells.length>0,'empty map dataset');maps.push({id:raw.id,label:raw.label,cells,...(raw.worldMap===undefined?{}:{worldMap:validateHostedFile(raw.worldMap,manifest.datasetId,96*1024*1024,'.xml')})});}
    return{format:'PZODTHostedIndex',schemaVersion:1,datasetId:manifest.datasetId,gameVersion:manifest.gameVersion,sources,assets,properties,maps};
  }
  /** Same-origin, immutable, verified file reads; at most six active downloads.
      Manifest/index fetched once; atlases and map cells fetched only on demand. */
  export class HostedMediaClient{
    private manifestUrl:URL;private root:URL;private active=0;private queue:Array<()=>void>=[];private inFlight=new Map<string,Promise<ArrayBuffer>>();
    manifest:HostedManifest|null=null;index:HostedIndex|null=null;
    constructor(url:string,origin:string=location.origin,private request:typeof fetch=fetch.bind(globalThis)){
      const u=new URL(url,origin);if(u.origin!==origin||u.username||u.password||u.search||u.hash||!/^https?:$/.test(u.protocol))throw new Error('Hosted media: same-origin manifest required');this.manifestUrl=u;this.root=new URL('.',u);
    }
    private async acquire(){if(this.active>=6)await new Promise<void>(r=>this.queue.push(()=>{this.active++;r();}));else this.active++;}
    private release(){this.active--;this.queue.shift()?.();}
    private async download(url:URL,max:number,cache:RequestCache,expected?:number):Promise<ArrayBuffer>{
      await this.acquire();const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000);
      try{const res=await this.request(url.href,{credentials:'omit',redirect:'error',cache,signal:controller.signal});if(!res.ok)throw new Error('Hosted media unavailable (HTTP '+res.status+')');if(!res.body)throw new Error('Hosted media: empty response');const reader=res.body.getReader(),chunks:Uint8Array[]=[];let total=0;try{for(;;){const r=await reader.read();if(r.done)break;total+=r.value.byteLength;if(total>max)throw new Error('Hosted media: response exceeds size limit');chunks.push(r.value);}}catch(err){void reader.cancel().catch(()=>{});throw err;}finally{reader.releaseLock();}if(expected!==undefined&&total!==expected)throw new Error('Hosted media: file size mismatch');const bytes=new Uint8Array(total);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length;}return bytes.buffer;}
      finally{clearTimeout(timer);this.release();}
    }
    private json(data:ArrayBuffer):unknown{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data));}
    async load():Promise<HostedIndex>{const m=validateHostedManifest(this.json(await this.download(this.manifestUrl,65536,'no-cache')));this.manifest=m;const index=validateHostedIndex(this.json(await this.read(m.index)),m);this.index=index;return index;}
    read(ref:HostedFileRef):Promise<ArrayBuffer>{
      const manifest=this.manifest;if(!manifest)throw new Error('Hosted media: manifest not loaded');const checked=validateHostedFile(ref,manifest.datasetId,HOSTED_PACK_LIMIT,'');const key=checked.path+'|'+checked.sha256+'|'+checked.bytes,old=this.inFlight.get(key);if(old)return old;
      const u=new URL(checked.path,this.root);if(u.origin!==this.root.origin||!u.href.startsWith(this.root.href))throw new Error('Hosted media: invalid path');
      const p=(async()=>{const data=await this.download(u,checked.bytes,'force-cache',checked.bytes);const digest=await crypto.subtle.digest('SHA-256',data),actual=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');if(actual!==checked.sha256)throw new Error('Hosted media: integrity check failed');return data;})();this.inFlight.set(key,p);void p.finally(()=>this.inFlight.delete(key)).catch(()=>{});return p;
    }
    file(ref:HostedFileRef):MediaReadFile{return{name:ref.path.split('/').pop()!,size:ref.bytes,arrayBuffer:()=>this.read(ref),text:async()=>new TextDecoder('utf-8',{fatal:true}).decode(await this.read(ref))};}
  }
}
