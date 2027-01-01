const crypto=require('node:crypto'),zlib=require('node:zlib');
function png(){
 const crc=b=>{let c=0xffffffff;for(const v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;};
 const chunk=(name,data)=>{const n=Buffer.alloc(4),s=Buffer.from(name),c=Buffer.alloc(4);n.writeUInt32BE(data.length);c.writeUInt32BE(crc(Buffer.concat([s,data])));return Buffer.concat([n,s,data,c]);};
 const h=Buffer.alloc(13);h.writeUInt32BE(64,0);h.writeUInt32BE(128,4);h[8]=8;h[9]=6;const raw=Buffer.alloc(128*(64*4+1));for(let y=64;y<96;y++)for(let x=0;x<64;x++){const i=y*257+1+x*4;raw[i]=80;raw[i+1]=160;raw[i+2]=120;raw[i+3]=255;}
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
const i32=n=>{const b=Buffer.alloc(4);b.writeInt32LE(n);return b;},i64=n=>{const b=Buffer.alloc(8);b.writeBigInt64LE(BigInt(n));return b;};
function makeFixture(){
 const files=new Map(),datasetId='synthetic-r1',gameVersion='synthetic-test',prefix='versions/'+datasetId+'/',root='/hosted-media/',name='floors_hosted_test_0';
 const put=(path,data)=>{const b=Buffer.from(data);files.set(root+path,b);return {path,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')};};
 const atlas=put(prefix+'textures/atlas-1.png',png()),header=put(prefix+'maps/test/0_0.lotheader',Buffer.concat([Buffer.from('LOTH'),i32(1),i32(1),Buffer.from(name+'\n'),i32(1),i32(1),i32(0),i32(0),i32(0),i32(0)])),pack=put(prefix+'maps/test/0_0.lotpack',Buffer.concat([Buffer.from('LOTP'),i32(1),i32(1),i64(20),i32(2),i32(0),i32(0)])),worldMap=put(prefix+'maps/test/worldmap.xml','<world><cell x="0" y="0"><feature><coordinates><point x="0" y="0"/><point x="5" y="0"/><point x="5" y="5"/></coordinates><property name="building" value="yes"/></feature></cell></world>');
 const index={format:'PZODTHostedIndex',schemaVersion:1,datasetId,gameVersion,sources:[{id:'atlas-1',width:64,height:128,file:atlas}],assets:[{name,tilesetName:'floors_hosted_test',tileIndex:0,sourceId:'atlas-1',sx:0,sy:0,sw:64,sh:128,frameW:64,frameH:128,offsetX:0,offsetY:0,scale:1}],properties:[['floors_hosted_test:0',{Floor:'true'}]],maps:[{id:'test',label:'Test map',cells:[{x:0,y:0,header,pack}],worldMap}]};
 const manifest={format:'PZODTHostedMedia',schemaVersion:1,datasetId,gameVersion,index:put(prefix+'index.json',JSON.stringify(index))};put('manifest.json',JSON.stringify(manifest));
 return {files,index,manifest,atlas,header,pack,worldMap,name};
}
module.exports={makeFixture};
