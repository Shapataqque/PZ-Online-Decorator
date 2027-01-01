/*
 * PZ Online Decoration Tool
 * Copyright (C) 2026 PZ Online Decoration Tool contributors
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
namespace PZODT {
  export class EditorController{
    tool:ToolName='pencil';debugEnabled=false;
    selectedAsset:string|null=null;
    selectedFurniture:FurnitureDef|null=null;
    selectedContext:PickCandidate|null=null;
    furnitureOrient='N';
    placementHeight=0;
    isDown=false;
    pan=false;
    last={x:0,y:0};
    rectStart:{x:number;y:number}|null=null;
    changes=new Map<string,EditChange>();
    private strokeCells=new Set<string>();private strokeId=0;
    onStatus:(s:string)=>void=()=>{};
    onChanged:()=>void=()=>{};
    onSelection:()=>void=()=>{};
    onPickCandidates:(items:PickCandidate[],p:{x:number;y:number})=>void=()=>{};
    onStackCandidates:(items:PickCandidate[],p:{x:number;y:number})=>void=()=>{};
    onDebugCandidates:(items:PickCandidate[],p:{x:number;y:number})=>void=()=>{};
    onEraseCandidates:(items:PickCandidate[],p:{x:number;y:number})=>void=()=>{};

    constructor(
      public renderer:WebGLMapRenderer,
      public map:()=>PZMapModel,
      public catalog:CatalogManager,
      public classifier:(n:string)=>ViewCategory,
      public visible:(n:string)=>boolean,
      public history:History
    ){this.bind();}

    setTool(t:ToolName){if(t==='debug'&&!this.debugEnabled)return;this.tool=t;if(t==='rect'&&this.selectedFurniture&&(this.catalog.entry(this.selectedFurniture,this.furnitureOrient)?.cells.length??0)!==1)this.onStatus('Rectangle supports 1×1 objects only.');this.refreshPlacementGhost();this.onSelection();}
    setPlacementHeight(height:number){this.placementHeight=Math.max(0,Math.min(128,Math.round(Number(height)||0)));this.refreshPlacementGhost();this.onSelection();}
    selectAsset(n:string){this.selectedAsset=n;this.selectedFurniture=null;this.selectedContext=null;this.tool='pencil';this.placementHeight=0;this.refreshPlacementGhost();this.onSelection();}
    selectFurniture(d:FurnitureDef){
      this.selectedFurniture=d;this.selectedAsset=null;this.selectedContext=null;this.tool='furniture';this.placementHeight=0;
      const available=this.catalog.availableOrientations(d);
      this.furnitureOrient=available.includes('N')?'N':available[0]??d.entries[0]?.orient??'N';
      this.refreshPlacementGhost();this.onSelection();
    }
    selectFurnitureAppearance(orient:string){
      const d=this.selectedFurniture;if(!d||!this.catalog.availableOrientations(d).includes(orient))return;
      this.furnitureOrient=orient;this.refreshPlacementGhost();this.onSelection();
    }
    clearSelection(){if(!this.selectedAsset&&!this.selectedFurniture)return;this.selectedAsset=null;this.selectedFurniture=null;this.selectedContext=null;this.placementHeight=0;this.renderer.clearPlacementGhost();this.onStatus('Selection cleared.');this.onSelection();}
    selectRawAppearance(name:string){if(!this.selectedAsset||!this.catalog.rawAlternatives(this.selectedAsset).some(n=>canonicalSprite(n)===canonicalSprite(name)))return;this.selectedAsset=name;this.refreshPlacementGhost();this.onSelection();}
    rotateFurniture(delta=1){
      const d=this.selectedFurniture;if(!d){if(!this.selectedAsset)return;const a=this.catalog.rawAlternatives(this.selectedAsset),i=a.findIndex(n=>canonicalSprite(n)===canonicalSprite(this.selectedAsset!));if(a.length>1)this.selectRawAppearance(a[(i+delta+a.length)%a.length]);else this.onStatus('No verified alternative appearance is available.');return;}
      const a=this.catalog.availableOrientations(d);if(!a.length){this.onStatus('No complete appearance is available.');return;}
      const i=a.indexOf(this.furnitureOrient),next=i<0?(delta<0?a.length-1:0):(i+delta+a.length)%a.length;
      this.selectFurnitureAppearance(a[next]);
    }
    refreshPlacementGhost(){const p=this.renderer.hover;if(p)this.updatePlacementGhost(p);else this.renderer.clearPlacementGhost();}

    private bind(){
      const c=this.renderer.overlay;
      c.tabIndex=0;
      c.addEventListener('contextmenu',e=>e.preventDefault());
      c.addEventListener('pointerdown',e=>this.down(e));
      c.addEventListener('pointermove',e=>this.move(e));
      c.addEventListener('pointerup',e=>this.up(e));
      c.addEventListener('pointercancel',e=>this.up(e));
      c.addEventListener('pointerleave',()=>{if(!this.isDown){this.renderer.hover=null;this.renderer.clearPlacementGhost();this.renderer.request();}});
      c.addEventListener('wheel',e=>this.wheel(e),{passive:false});
      window.addEventListener('keydown',e=>this.key(e));
    }
    private point(e:PointerEvent){const r=this.renderer.overlay.getBoundingClientRect();return this.renderer.screenToTile(e.clientX-r.left,e.clientY-r.top,this.map().currentLevel);}
    private valid(p:{x:number;y:number}){const m=this.map();return p.x>=0&&p.y>=0&&p.x<m.width&&p.y<m.height;}

    private down(e:PointerEvent){
      this.renderer.overlay.focus();this.isDown=true;this.last={x:e.clientX,y:e.clientY};this.pan=this.tool==='pan'||e.button===1||e.button===2||e.shiftKey;this.changes.clear();this.strokeCells.clear();this.strokeId++;this.renderer.overlay.setPointerCapture(e.pointerId);if(this.pan)return;
      const p=this.point(e);if(!this.valid(p))return;
      if(this.tool==='picker'){this.pick(p);return;}
      if(this.tool==='debug'){if(this.debugEnabled)this.debug(p);return;}
      if(this.tool==='stack'){const items=this.candidatesAt(p,true);if(items.length)this.onStackCandidates(items,p);else this.onStatus('Nothing to reorder on this cell.');return;}
      if(this.tool==='eraser'){this.requestErase(p);return;}
      if(this.tool==='rect'){this.rectStart=p;this.updatePlacementGhost(p);return;}
      if(this.selectedFurniture&&(this.tool==='furniture'||this.tool==='pencil')){this.placeFurniture(p);this.commit();this.updatePlacementGhost(p);return;}
      this.paint(p);
    }
    private move(e:PointerEvent){
      const p=this.point(e);this.renderer.hover=this.valid(p)?p:null;this.updatePlacementGhost(p);this.renderer.request();if(!this.isDown)return;
      if(this.pan){const q=this.renderer.ratio();this.renderer.camera.panX+=(e.clientX-this.last.x)*q;this.renderer.camera.panY+=(e.clientY-this.last.y)*q;this.last={x:e.clientX,y:e.clientY};this.renderer.request();return;}
      if(this.tool==='pencil'&&this.valid(p))this.paint(p);
    }
    private up(e:PointerEvent){if(!this.isDown)return;this.isDown=false;if(this.pan){this.pan=false;return;}if(this.tool==='rect'&&this.rectStart){const p=this.point(e);if(this.valid(p))this.rect(this.rectStart,p);this.rectStart=null;this.updatePlacementGhost(p);}this.commit();}
    private wheel(e:WheelEvent){e.preventDefault();const r=this.renderer.overlay.getBoundingClientRect(),q=this.renderer.ratio(),sx=(e.clientX-r.left)*q,sy=(e.clientY-r.top)*q,old=this.renderer.camera.zoom,n=Math.max(.12,Math.min(5,old*Math.exp(-e.deltaY*.0015))),wx=(sx-this.renderer.camera.panX)/old,wy=(sy-this.renderer.camera.panY)/old;this.renderer.camera.zoom=n;this.renderer.camera.panX=sx-wx*n;this.renderer.camera.panY=sy-wy*n;this.renderer.request();}
    private key(e:KeyboardEvent){if(e.key==='Escape'){if(document.querySelector('dialog[open]'))return;e.preventDefault();this.clearSelection();return;}const t=e.target as HTMLElement|null,typing=!!t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable);if(typing||document.querySelector('dialog[open]'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?this.redo():this.undo();return;}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){e.preventDefault();this.redo();return;}if(e.key.toLowerCase()==='r'&&(this.selectedFurniture||this.selectedAsset)){e.preventDefault();this.rotateFurniture(e.shiftKey?-1:1);return;}if((e.key==='+'||e.code==='NumpadAdd')&&(this.selectedAsset||this.selectedFurniture)){e.preventDefault();this.setPlacementHeight(this.placementHeight+1);this.onStatus(`Placement height H${this.placementHeight}.`);return;}if((e.key==='-'||e.code==='NumpadSubtract')&&(this.selectedAsset||this.selectedFurniture)){e.preventDefault();this.setPlacementHeight(this.placementHeight-1);this.onStatus(`Placement height H${this.placementHeight}.`);return;}const k:{[k:string]:ToolName}={'1':'pencil','2':'eraser','3':'rect','4':'picker','5':'pan','6':'debug','7':'stack'};if(k[e.key])this.setTool(k[e.key]);}

    private worldPoint(x:number,y:number){const m=this.map(),ox=Number(m.properties['pzodt.worldOriginX']),oy=Number(m.properties['pzodt.worldOriginY']);return{x:(Number.isFinite(ox)?ox:0)+x,y:(Number.isFinite(oy)?oy:0)+y};}
    private assetAvailable(name:string,x:number,y:number){const w=this.worldPoint(x,y);return !!this.catalog.assets.resolveAsset(name,w.x,w.y);}
    private updatePlacementGhost(p:{x:number;y:number}){
      const m=this.map();
      if((this.tool==='furniture'||this.tool==='pencil')&&this.selectedFurniture){const e=this.catalog.entry(this.selectedFurniture,this.furnitureOrient);if(!e){this.renderer.clearPlacementGhost();return;}const cells:PlacementGhostCell[]=e.cells.map(([dx,dy,name])=>{const x=p.x+dx,y=p.y+dy;return{x,y,z:m.currentLevel,name,valid:x>=0&&y>=0&&x<m.width&&y<m.height&&this.assetAvailable(name,x,y),height:this.placementHeight};});if(cells.some(c=>!c.valid))for(const c of cells)c.valid=false;this.renderer.setPlacementGhost(cells);return;}
      if(this.tool==='rect'){const e=this.selectedFurniture?this.catalog.entry(this.selectedFurniture,this.furnitureOrient):null,single=e?.cells.length===1?e.cells[0]:null,name=this.selectedAsset??single?.[2];if(name){const dx=single?.[0]??0,dy=single?.[1]??0,a=this.rectStart??p,x0=Math.min(a.x,p.x),x1=Math.max(a.x,p.x),y0=Math.min(a.y,p.y),y1=Math.max(a.y,p.y),cells:PlacementGhostCell[]=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const tx=x+dx,ty=y+dy;cells.push({x:tx,y:ty,z:m.currentLevel,name,valid:tx>=0&&ty>=0&&tx<m.width&&ty<m.height&&this.assetAvailable(name,tx,ty),height:this.placementHeight});}this.renderer.setPlacementGhost(cells);return;}}
      if(this.tool==='pencil'&&this.selectedAsset){this.renderer.setPlacementGhost([{x:p.x,y:p.y,z:m.currentLevel,name:this.selectedAsset,valid:this.valid(p)&&this.assetAvailable(this.selectedAsset,p.x,p.y),height:this.placementHeight}]);return;}
      this.renderer.clearPlacementGhost();
    }

    private changeOrder(z:number,x:number,y:number,after:string[]|null){const m=this.map(),before=m.getStackOrder(z,x,y),key=`O:${z}:${x}:${y}`,old=this.changes.get(key) as StackOrderChange|undefined;if(JSON.stringify(before)===JSON.stringify(after))return;if(old)old.after=after;else this.changes.set(key,{kind:'order',z,x,y,before,after});m.setStackOrder(z,x,y,after);}
    private layerChange(l:UserLayerModel,x:number,y:number,after:string|null,afterHeight=0){const m=this.map(),before=l.get(x,y,m.width),beforeHeight=l.placementHeight(x,y,m.width),key=`L:${l.id}:${x}:${y}`,old=this.changes.get(key) as LayerCellChange|undefined,h=Math.max(0,Math.min(128,Math.round(Number(afterHeight)||0)));if(old){old.after=after;old.afterHeight=h;}else this.changes.set(key,{kind:'layer',layerId:l.id,x,y,before,after,beforeHeight,afterHeight:h});if(before&&before!==after){const order=m.getStackOrder(l.level,x,y),entry=m.cellEntries(l.level,x,y,this.classifier).find(e=>e.targetId===l.id);if(order&&entry)this.changeOrder(l.level,x,y,order.filter(id=>id!==entry.entryId));}l.set(x,y,m.width,after);if(after)l.setPlacementHeight(x,y,m.width,h);this.renderer.invalidateCell(l.level,x,y);}
    private baseChange(z:number,x:number,y:number,after:string[]){const m=this.map(),before=[...m.stack(z,x,y)],key=`B:${z}:${x}:${y}`,old=this.changes.get(key) as BaseStackChange|undefined;if(old)old.after=[...after];else this.changes.set(key,{kind:'base',z,x,y,before,after:[...after]});m.setStack(z,x,y,after);this.renderer.invalidateCell(z,x,y);}
    private paint(p:{x:number;y:number},notify=true){const m=this.map(),strokeKey=`${m.currentLevel}:${p.x}:${p.y}`;if(this.tool==='pencil'&&this.strokeCells.has(strokeKey))return;if(this.tool==='pencil')this.strokeCells.add(strokeKey);
      if(this.selectedAsset){const already=m.layers.some(l=>l.level===m.currentLevel&&canonicalSprite(l.get(p.x,p.y,m.width)??'')===canonicalSprite(this.selectedAsset!)&&l.placementHeight(p.x,p.y,m.width)===this.placementHeight)||(this.placementHeight===0&&m.stack(m.currentLevel,p.x,p.y).some(n=>canonicalSprite(n)===canonicalSprite(this.selectedAsset!)));if(!already&&this.assetAvailable(this.selectedAsset,p.x,p.y)){const cat=this.classifier(this.selectedAsset),target=m.findStackLayer(cat,m.currentLevel,[p],true,true);if(target)this.layerChange(target,p.x,p.y,this.selectedAsset,this.placementHeight);}}if(notify){this.renderer.request();this.onChanged();}}

    private rect(a:{x:number;y:number},b:{x:number;y:number}){const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y);if(this.selectedAsset){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)this.paint({x,y},false);}else if(this.selectedFurniture){const e=this.catalog.entry(this.selectedFurniture,this.furnitureOrient),single=e?.cells.length===1?e.cells[0]:null;if(!single){this.onStatus('Rectangle supports 1×1 objects only.');return;}const [dx,dy,name]=single,m=this.map();for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const tx=x+dx,ty=y+dy;if(tx<0||ty<0||tx>=m.width||ty>=m.height||!this.assetAvailable(name,tx,ty))continue;const already=m.layers.some(l=>l.level===m.currentLevel&&canonicalSprite(l.get(tx,ty,m.width)??'')===canonicalSprite(name)&&l.placementHeight(tx,ty,m.width)===this.placementHeight)||(this.placementHeight===0&&m.stack(m.currentLevel,tx,ty).some(n=>canonicalSprite(n)===canonicalSprite(name)));if(already)continue;const target=m.findStackLayer(this.classifier(name),m.currentLevel,[{x:tx,y:ty}],true,true);if(target)this.layerChange(target,tx,ty,name,this.placementHeight);}}else return;this.renderer.request();this.onChanged();}

    candidatesAt(p:{x:number;y:number},includeFiltered=false):PickCandidate[]{const m=this.map(),z=m.currentLevel;return m.cellEntries(z,p.x,p.y,this.classifier).reverse().filter(e=>includeFiltered||this.visible(e.name)&&(e.targetId==='base'?m.baseVisible&&m.baseOpacity>.001:m.layers.some(l=>l.id===e.targetId&&l.visible&&l.opacity>.001))).map(e=>({...e,z,x:p.x,y:p.y}));}
    matchingFootprint(match:FurnitureTileMatch,c:PickCandidate):boolean{
      const m=this.map(),entry=this.catalog.entry(match.def,match.orient);if(!entry||!this.catalog.appearanceAvailable(entry))return false;
      const required=new Map<string,{x:number;y:number;name:string;count:number}>();for(const [dx,dy,name] of entry.cells){const x=c.x-match.dx+dx,y=c.y-match.dy+dy;if(x<0||y<0||x>=m.width||y>=m.height)return false;const n=canonicalSprite(name),key=`${x}:${y}:${n}`,old=required.get(key);if(old)old.count++;else required.set(key,{x,y,name:n,count:1});}
      for(const r of required.values()){const entries=m.cellEntries(c.z,r.x,r.y,this.classifier);const count=entries.filter(e=>canonicalSprite(e.name)===r.name&&(c.targetId==='base'?e.targetId==='base':e.targetId!=='base'&&e.placementHeight===(c.placementHeight??0))).length;if(count<r.count)return false;}return true;
    }
    /** A catalog may list the same object in several categories. The clicked appearance's
     * relative footprint, not its catalog index or display label, identifies a visual choice. */
    pickerMatches(item:PickCandidate):Array<{match:FurnitureTileMatch;complete:boolean}>{
      const unique=new Map<string,{match:FurnitureTileMatch;complete:boolean;available:number}>();
      for(const match of this.catalog.matchesTile(item.name,false)){
        const entry=this.catalog.entry(match.def,match.orient);if(!entry)continue;
        const key=JSON.stringify(entry.cells.map(([x,y,name])=>JSON.stringify([x-match.dx,y-match.dy,canonicalSprite(name)])).sort());
        const complete=this.matchingFootprint(match,item),available=new Set(this.catalog.availableOrientations(match.def)).size,old=unique.get(key);
        if(!old||Number(complete)>Number(old.complete)||(complete===old.complete&&available>old.available))unique.set(key,{match,complete,available});
      }
      return [...unique.values()].sort((a,b)=>Number(b.complete)-Number(a.complete)||b.available-a.available);
    }
    private pick(p:{x:number;y:number}){const items=this.candidatesAt(p);if(!items.length){this.onStatus('Nothing visible to pick on this cell.');return;}if(items.length===1){const item=items[0],matches=this.pickerMatches(item),exact=matches.filter(m=>m.complete);if(exact.length===1){this.applyPickFurniture(exact[0].match,item);return;}if(!matches.length){this.applyPickCandidate(item);return;}}this.onPickCandidates(items,p);}
    reorderCell(p:{x:number;y:number},entryId:string|null,direction=0){const m=this.map(),z=m.currentLevel,before=m.getStackOrder(z,p.x,p.y),entries=m.cellEntries(z,p.x,p.y,this.classifier),ids=entries.map(e=>e.entryId);let after:string[]|null=null;if(entryId!==null){const i=ids.indexOf(entryId),j=i+direction;if(i<0||j<0||j>=ids.length)return;[ids[i],ids[j]]=[ids[j],ids[i]];after=ids;}if(JSON.stringify(before)===JSON.stringify(after))return;m.setStackOrder(z,p.x,p.y,after);this.history.push([{kind:'order',z,x:p.x,y:p.y,before,after}]);this.renderer.invalidateCell(z,p.x,p.y);this.renderer.request();this.onChanged();}
    private debug(p:{x:number;y:number}){const items=this.candidatesAt(p,true);if(!items.length){this.onStatus('Nothing to debug on this cell.');return;}this.onDebugCandidates(items,p);}
    private requestErase(p:{x:number;y:number}){const items=this.candidatesAt(p);if(!items.length){this.onStatus('Nothing visible to erase on this cell.');return;}this.onEraseCandidates(items,p);}
    eraseCandidates(items:PickCandidate[]){if(!items.length)return;const m=this.map();this.changes.clear();this.strokeCells.clear();this.strokeId++;let removed=0;const baseGroups=new Map<string,PickCandidate[]>();for(const item of items){if(item.targetId==='base'){const k=`${item.z}:${item.x}:${item.y}`,a=baseGroups.get(k)??[];a.push(item);baseGroups.set(k,a);continue;}const l=m.layers.find(x=>x.id===item.targetId);if(!l||l.level!==item.z)continue;const current=l.get(item.x,item.y,m.width);if(current!==item.name)continue;this.layerChange(l,item.x,item.y,null,0);removed++;}
      for(const group of baseGroups.values()){const first=group[0],before=[...m.stack(first.z,first.x,first.y)],after=[...before],oldEntries=m.cellEntries(first.z,first.x,first.y,this.classifier).filter(e=>e.targetId==='base').sort((a,b)=>a.stackIndex!-b.stackIndex!),removedIndices=new Set<number>(),indices=group.map(x=>x.stackIndex).filter((x):x is number=>Number.isInteger(x)).sort((a,b)=>b-a);for(const i of indices)if(!removedIndices.has(i)&&i>=0&&i<after.length&&group.some(x=>x.stackIndex===i&&x.name===after[i])){after.splice(i,1);removedIndices.add(i);removed++;}if(after.length!==before.length){const order=m.getStackOrder(first.z,first.x,first.y);this.baseChange(first.z,first.x,first.y,after);if(order){const newEntries=m.cellEntries(first.z,first.x,first.y,this.classifier).filter(e=>e.targetId==='base').sort((a,b)=>a.stackIndex!-b.stackIndex!),remap=new Map<string,string>(),deleted=new Set<string>();let j=0;for(const e of oldEntries){if(removedIndices.has(e.stackIndex!))deleted.add(e.entryId);else remap.set(e.entryId,newEntries[j++].entryId);}this.changeOrder(first.z,first.x,first.y,order.filter(id=>!deleted.has(id)).map(id=>remap.get(id)??id));}}}
      this.commit();this.renderer.request();this.onChanged();this.onStatus(removed?`Erased ${removed} selected object${removed===1?'':'s'}.`:'Nothing was erased.');}
    applyPickCandidate(c:PickCandidate){this.selectedAsset=c.name;this.selectedFurniture=null;this.selectedContext=c;this.tool='pencil';this.placementHeight=0;this.refreshPlacementGhost();this.onStatus(`Picked ${c.name} from ${c.sourceLabel}. New placements start at H0.`);this.onSelection();}
    applyPickFurniture(match:FurnitureTileMatch,c:PickCandidate){this.selectedFurniture=match.def;this.selectedAsset=null;this.selectedContext=c;this.tool='furniture';this.placementHeight=0;this.furnitureOrient=match.orient;this.refreshPlacementGhost();const appearance=Math.max(0,match.def.entries.findIndex(e=>e.orient===match.orient))+1;this.onStatus(`Picked furniture ${match.group.label} · #${match.def.index} (appearance ${appearance}). New placements start at H0.`);this.onSelection();}

    private placeFurniture(p:{x:number;y:number}){
      const d=this.selectedFurniture,e=d?this.catalog.entry(d,this.furnitureOrient):null;if(!d||!e)return;const m=this.map(),cells:Array<{x:number;y:number;name:string}>=[];let missing=0,outside=0;
      for(const [dx,dy,n] of e.cells){const x=p.x+dx,y=p.y+dy;if(x<0||y<0||x>=m.width||y>=m.height){outside++;continue;}if(!this.assetAvailable(n,x,y)){missing++;continue;}cells.push({x,y,name:n});}
      if(outside){this.onStatus('Furniture does not fit inside the current map area.');return;}
      if(missing||!cells.length){this.onStatus('This appearance is missing required tiles. Choose a complete appearance.');return;}
      for(const c of cells){const target=m.findStackLayer(this.classifier(c.name),m.currentLevel,[c],true,true)!;this.layerChange(target,c.x,c.y,c.name,this.placementHeight);}this.onStatus(`${cells.length} furniture tile(s) placed.`);this.renderer.request();this.onChanged();
    }
    private commit(){const c=[...this.changes.values()];this.changes.clear();this.history.push(c);}
    undo(){const c=this.history.undo(this.map());if(c){this.renderer.invalidateChanges(c);this.renderer.request();this.onChanged();}}
    redo(){const c=this.history.redo(this.map());if(c){this.renderer.invalidateChanges(c);this.renderer.request();this.onChanged();}}
  }
}
