// Synthetic fixture regression — no original game media required.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({console,addEventListener(){},File,URL});
vm.runInContext(fs.readFileSync('dist/app.js','utf8'),ctx);
const P=ctx.PZODT,plain=x=>JSON.parse(JSON.stringify(x));
const map=new P.PZMapModel(8,8),classify=n=>n.startsWith('floor')?'Floor':n.startsWith('wall')?'Wall':n.startsWith('door')?'Doors & Windows':'Furniture';
const p={x:2,y:2};
map.setStack(0,2,2,['floor_old','wall_old','chair_old']);
function add(name,height=0){const l=map.findStackLayer(classify(name),0,[p],true,true);l.set(2,2,8,name);l.setPlacementHeight(2,2,8,height);return l;}
add('floor_new');add('chair_high',40);add('chair_low',10);add('wall_new');
const entries=()=>map.cellEntries(0,2,2,classify),names=()=>plain(entries().map(e=>e.name));
assert.deepEqual(names(),['floor_old','floor_new','wall_old','wall_new','chair_old','chair_low','chair_high']);
const original=entries().map(e=>e.entryId),moved=[...original];[moved[4],moved[5]]=[moved[5],moved[4]];
const history=new P.History();map.setStackOrder(0,2,2,moved);history.push([{kind:'order',z:0,x:2,y:2,before:null,after:moved}]);
assert.deepEqual(names().slice(4),['chair_low','chair_old','chair_high']);
history.undo(map);assert.deepEqual(names().slice(4),['chair_old','chair_low','chair_high']);
history.redo(map);assert.deepEqual(names().slice(4),['chair_low','chair_old','chair_high']);
const restored=P.PZMapModel.fromJSON(plain(map.toJSON()));assert.deepEqual(plain(restored.cellEntries(0,2,2,classify).map(e=>e.name)),names());
assert.equal(restored.layers.find(l=>l.get(2,2,8)==='chair_high').placementHeight(2,2,8),40);
const old=plain(map.toJSON());delete old.stackOrders;old.version=4;assert.equal(P.PZMapModel.fromJSON(old).stackOrders.size,0);
const id=restored.addLayer('new',0).id;assert.equal(restored.layers.filter(l=>l.id===id).length,1);
assert.deepEqual([...P.structuralEdges({WallNW:'true',DoorE:'false',cutS:'1'})].sort(),['N','S','W']);
// 2x2 bounded room. North/west rear edges are not hidden; front edges are.
// On the front-east cell, an unrelated perpendicular wall and chair stay visible.
const room=new P.PZMapModel(8,8);
for(const y of [2,3]){room.setStack(0,2,y,['wall_W']);room.setStack(0,4,y,['wall_W']);}
for(const x of [2,3]){room.setStack(0,x,2,[...room.stack(0,x,2),'wall_N']);room.setStack(0,x,4,['wall_N']);}
room.setStack(0,4,2,['wall_W','wall_N','chair_0']);
const edge=n=>new Set(n==='wall_W'?['W']:n==='wall_N'?['N']:[]);
const mask=P.roomOccluders(room,{x:2,y:2},classify,edge);
assert.equal(mask.size,4);const front=room.cellEntries(0,4,2,classify);assert(mask.has(P.sceneSpriteKey(0,4,2,front[0].entryId)));assert(!mask.has(P.sceneSpriteKey(0,4,2,front[1].entryId)));
assert.equal(P.roomOccluders(room,{x:0,y:0},classify,edge).size,0);
room.setStack(0,4,3,[]);assert.equal(P.roomOccluders(room,{x:2,y:2},classify,edge).size,0);
room.roomRegions=[{id:'r',name:'test',level:0,buildingIndex:0,rects:[{x:2,y:2,w:2,h:2}]}];
assert.equal(P.roomOccluders(room,{x:2,y:2},classify,edge).size,3);
const tiles=[0,1,2].map(tileIndex=>({name:'wall_test_'+tileIndex,tilesetName:'wall_test',tileIndex}));
const assets={asset:n=>tiles.find(a=>a.name===n)||null,catalogAssets:()=>tiles};
const defs=new P.TileDefDatabase();defs.props.set('wall_test:0',{GroupName:'Wood',CustomName:'Wall',WallN:'true'});defs.props.set('wall_test:1',{GroupName:'Wood',CustomName:'Wall',WallW:'true'});defs.props.set('wall_test:2',{GroupName:'Stone',CustomName:'Wall',WallW:'true'});
const catalog=new P.CatalogManager(assets,defs);
assert.deepEqual(plain(catalog.rawAlternatives('wall_test_0')),['wall_test_0','wall_test_1']);assert.deepEqual(plain(catalog.rawAlternatives('wall_test_1')),['wall_test_0','wall_test_1']);
assert.deepEqual(plain(catalog.rawAlternatives('wall_test_2')),['wall_test_2']);
console.log('PASS: semantic stack order, per-cell reorder, Undo/Redo, JSON roundtrip and legacy save, directional room masks, outdoor/open room, metadata alternatives');
