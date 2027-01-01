/*
 * PZ Online Decoration Tool
 * Copyright (C) 2026 PZ Online Decoration Tool contributors
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
namespace PZODT {
  interface SearchRecord<T>{hit:T;doc:CatalogSearchDocument;}
  const collator=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
  export function tileCategory(name:string,tags:readonly string[],properties:TileProperties,view:ViewCategory):TileCatalogCategory{
    // Respect accepted decoration/grime/rug classification rules.
    if(view==='Grime'||view==='Decor / Overlay')return view;
    if(view==='Furniture'&&/rugs?|vegetation_indoor/i.test(name))return 'Furniture';
    const n=normalizeSearchText(name),keys=new Set(Object.entries(properties).filter(([,v])=>!['false','0','no','off'].includes(String(v).trim().toLowerCase())).map(([k])=>k.toLowerCase()));
    const tag=(...values:string[])=>values.some(v=>tags.includes(v)),has=(...values:string[])=>values.some(v=>keys.has(v));
    if(tag('Doors','Door Frames'))return 'Doors';
    if(tag('Windows','Curtains','Shutters'))return 'Windows';
    if(tag('Ceilings'))return 'Ceilings';
    if(tag('Stairs'))return 'Stairs';
    if(tag('Roof Caps','Roof Slopes','Roof Tops'))return 'Roofs';
    if(tag('Floors'))return 'Floors';
    if(view==='Doors & Windows'||view==='Wall'||view==='Other'){
      if(has('doorn','doorw','doorwalln','doorwallw','door')||/\bdoors?\b/.test(n))return 'Doors';
      if(has('windown','windoww','window')||/\b(windows?|curtains?|shutters?)\b/.test(n))return 'Windows';
    }
    if(view!=='Furniture'&&view!=='Fences & Railings'&&/\bceilings?\b/.test(n))return 'Ceilings';
    if(view!=='Furniture'&&view!=='Fences & Railings'&&/\bstairs?\b/.test(n))return 'Stairs';
    if(view==='Roof')return 'Roofs';
    if(view==='Floor')return 'Floors';
    if(tag('Exterior Walls','Interior Walls','Trim - Exterior Walls','Trim - Interior Walls')||view==='Wall')return 'Walls';
    // Do not guess the type of an ambiguous door/window tile.
    if(view==='Doors & Windows')return 'Other';
    return view;
  }
  function pageOf<T>(hits:T[],page:number,pageSize:number):CatalogPage<T>{
    const size=Math.max(1,Math.floor(pageSize)),pageCount=Math.max(1,Math.ceil(hits.length/size)),p=Math.max(0,Math.min(pageCount-1,Math.floor(page)||0));
    return{items:hits.slice(p*size,(p+1)*size),total:hits.length,page:p,pageCount};
  }
  function ranked<T>(rows:SearchRecord<T>[],query:string,filter:(hit:T)=>boolean):T[]{
    const q=catalogQuery(query);
    if(!q.tokens.length)return rows.filter(r=>filter(r.hit)).map(r=>r.hit);
    const hits:Array<{hit:T;score:number;order:number}>=[];
    for(let i=0;i<rows.length;i++){const r=rows[i];if(!filter(r.hit))continue;const score=catalogScore(r.doc,q);if(score>=0)hits.push({hit:r.hit,score,order:i});}
    return hits.sort((a,b)=>b.score-a.score||a.order-b.order).map(r=>r.hit);
  }
  export class CatalogManager{
    catalog:FurnitureCatalog=BUILTIN_FURNITURE_CATALOG;furnitureTiles=new Set<string>();private tileMatches=new Map<string,FurnitureTileMatch[]>();private tileMatchesByKey=new Map<string,FurnitureTileMatch[]>();
    private furnitureRows:SearchRecord<FurnitureHit>[]|null=null;
    private tileRows:SearchRecord<TileCatalogHit>[]|null=null;
    private indexedCatalog:FurnitureCatalog|null=null;
    private byDef=new Map<FurnitureDef,FurnitureHit>();
    private alternativeCache=new Map<string,string[]>();
    private roomGeometryCache=new Map<string,RoomWallGeometry>();
    private lastFurniture:{key:string;hits:FurnitureHit[]}|null=null;
    private lastTiles:{key:string;hits:TileCatalogHit[]}|null=null;
    constructor(public assets:AssetProvider,public tileDefs:TileDefDatabase){for(let gi=0;gi<this.catalog.groups.length;gi++){const g=this.catalog.groups[gi];for(let fi=0;fi<g.furniture.length;fi++){const d=g.furniture[fi];for(const e of d.entries)for(const cell of e.cells){const name=cell[2],p=parseTileName(name),canonical=`${p.tilesetName.toLowerCase()}_${p.tileIndex}`;this.furnitureTiles.add(name.toLowerCase());this.furnitureTiles.add(canonical);const match={group:g,def:d,groupIndex:gi,furnitureIndex:fi,orient:e.orient,dx:cell[0],dy:cell[1],tileName:name};const a=this.tileMatches.get(name)??[];a.push(match);this.tileMatches.set(name,a);const k=`${p.tilesetName.toLowerCase()}:${p.tileIndex}`,b=this.tileMatchesByKey.get(k)??[];b.push(match);this.tileMatchesByKey.set(k,b);}}}}
    categories():string[]{return this.catalog.groups.map(g=>g.label).filter((v,i,a)=>a.indexOf(v)===i).sort();}
    displayName(d:FurnitureDef,g:FurnitureGroup|null):string{const counts=new Map<string,number>(),seen=new Set<string>();for(const e of d.entries)for(const c of e.cells){const tile=c[2];if(seen.has(tile))continue;seen.add(tile);const name=this.tileDefs.displayName(tile);if(name&&name!==tile)counts.set(name,(counts.get(name)??0)+1);}const best=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0];if(best)return best;const group=(g?.label??'Furniture').replace(/^Location\s*-\s*/i,'').replace(/\s*-\s*/g,' · ');return `${group} #${d.index}`;}
    invalidateSearch():void{this.alternativeCache.clear();this.roomGeometryCache.clear();this.furnitureRows=null;this.tileRows=null;this.lastFurniture=null;this.lastTiles=null;this.byDef.clear();}
    appearanceAvailable(entry:FurnitureEntry):boolean{return entry.cells.length>0&&entry.cells.every(c=>!!this.assets.asset(c[2]));}
    tileLabel(name:string):string{const label=this.tileDefs.displayName(name);if(label!==name)return label;const p=parseTileName(name);return p.tilesetName.replace(/_/g,' ').replace(/\b[a-z]/g,c=>c.toUpperCase())+' · #'+p.tileIndex;}
    rawAlternatives(name:string):string[]{const key=canonicalSprite(name),cached=this.alternativeCache.get(key);if(cached)return cached;const result=this.computeRawAlternatives(name);this.alternativeCache.set(key,result);if(result.length>1)for(const n of result)this.alternativeCache.set(canonicalSprite(n),result);return result;}
    private computeRawAlternatives(name:string):string[]{
      const matches=this.matchesTile(name,false),defs=[...new Map(matches.map(m=>[JSON.stringify(m.def.entries.map(e=>JSON.stringify([e.orient,e.cells.map(c=>[c[0],c[1],canonicalSprite(c[2])])])).sort()),m.def])).values()];
      if(defs.length===1&&defs[0].entries.every(e=>e.cells.length===1)){
        const names=defs[0].entries.filter(e=>this.appearanceAvailable(e)).map(e=>e.cells[0][2]);
        return [...new Map(names.map(n=>[canonicalSprite(n),n])).values()];
      }
      if(defs.length)return [name];
      const meta=(n:string)=>{const props=this.tileDefs.properties(n),val=(key:string)=>Object.entries(props).find(([k])=>k.toLowerCase()===key)?.[1]?.trim()??'',edge=structuralEdges(props),facing=val('facing').toUpperCase()||(edge.size===1?[...edge][0]:''),group=val('groupname'),custom=val('customname');
        return custom&&/^[NESW]$/.test(facing)?{key:group.toLowerCase()+'|'+custom.toLowerCase(),facing}:null;};
      const source=meta(name);if(!source)return [name];const set=parseTileName(name).tilesetName.toLowerCase(),byFacing=new Map<string,string>();
      for(const asset of this.assets.catalogAssets()){if(asset.tilesetName.toLowerCase()!==set)continue;const m=meta(asset.name);if(!m||m.key!==source.key)continue;if(byFacing.has(m.facing)&&canonicalSprite(byFacing.get(m.facing)!)!==canonicalSprite(asset.name))return [name];byFacing.set(m.facing,asset.name);}
      if(!byFacing.has(source.facing))return [name];return ['N','E','S','W'].map(d=>byFacing.get(d)).filter((v):v is string=>!!v);
    }
    roomGeometry(name:string):RoomWallGeometry{const key=canonicalSprite(name),cached=this.roomGeometryCache.get(key);if(cached)return cached;const matches=this.matchesTile(name,false).filter(m=>m.def.layer.toLowerCase()==='walloverlay'||m.group.label.toLowerCase().startsWith('walls - detailing')),tags=this.tileDefs.buildingCategories(name),trim=matches.length>0||(tags.some(c=>c.startsWith('Trim - '))&&!tags.some(c=>c==='Exterior Walls'||c==='Interior Walls'));const result=roomWallGeometry(name,this.tileDefs.properties(name),matches.map(m=>m.orient),trim);this.roomGeometryCache.set(key,result);return result;}
    availableOrientations(def:FurnitureDef):string[]{return def.entries.filter(e=>this.appearanceAvailable(e)).map(e=>e.orient);}
    private furnitureIndex():SearchRecord<FurnitureHit>[]{
      if(this.furnitureRows&&this.indexedCatalog===this.catalog)return this.furnitureRows;
      this.indexedCatalog=this.catalog;this.byDef.clear();this.lastFurniture=null;
      const rows:SearchRecord<FurnitureHit>[]=[];
      for(let gi=0;gi<this.catalog.groups.length;gi++){
        const group=this.catalog.groups[gi];
        for(let fi=0;fi<group.furniture.length;fi++){
          const def=group.furniture[fi],names=[...new Set(def.entries.flatMap(e=>e.cells.map(c=>c[2])))],total=names.length;
          const available=names.filter(n=>!!this.assets.asset(n)).length,name=this.displayName(def,group),readyAppearances=def.entries.filter(e=>this.appearanceAvailable(e)).length;
          const id='object:'+encodeURIComponent(group.label.toLowerCase())+':'+def.index;
          const hit={id,name,group,def,groupIndex:gi,furnitureIndex:fi,available,total,readyAppearances};
          this.byDef.set(def,hit);
          const meta=names.map(n=>this.tileDefs.searchText(n)).join(' ');
          rows.push({hit,doc:catalogDocument(name,group.label+' '+def.layer,names.join(' ')+' '+id+' #'+def.index,meta)});
        }
      }
      rows.sort((a,b)=>collator.compare(a.hit.group.label,b.hit.group.label)||collator.compare(a.hit.name,b.hit.name)||a.hit.def.index-b.hit.def.index||a.hit.furnitureIndex-b.hit.furnitureIndex);
      return this.furnitureRows=rows;
    }
    hitForDef(def:FurnitureDef):FurnitureHit|null{this.furnitureIndex();return this.byDef.get(def)??null;}
    private furnitureResults(query:string,category:string,availableOnly:boolean):FurnitureHit[]{
      const rows=this.furnitureIndex(),c=category.toLowerCase(),key=JSON.stringify([normalizeSearchText(query),c,availableOnly]);
      if(this.lastFurniture?.key===key)return this.lastFurniture.hits;
      const hits=ranked(rows,query,h=>(!c||h.group.label.toLowerCase()===c)&&(!availableOnly||h.readyAppearances>0));
      this.lastFurniture={key,hits};return hits;
    }
    search(query:string,category='',limit=350,availableOnly=false):FurnitureHit[]{return this.furnitureResults(query,category,availableOnly).slice(0,limit);}
    furniturePage(query:string,category:string,availableOnly:boolean,page:number,pageSize=80):CatalogPage<FurnitureHit>{return pageOf(this.furnitureResults(query,category,availableOnly),page,pageSize);}
    private tilesIndex():SearchRecord<TileCatalogHit>[]{
      if(this.tileRows)return this.tileRows;
      const rows:SearchRecord<TileCatalogHit>[]=[];
      for(const asset of this.assets.catalogAssets()){
        const id=tileCatalogId(asset.tilesetName,asset.tileIndex),name=this.tileLabel(asset.name),tags=this.tileDefs.buildingCategories(asset.name);
        const view=this.tileDefs.classify(asset.name,this.furnitureTiles,this.viewCategoryOverride(asset.name)),category=tileCategory(asset.name,tags,this.tileDefs.properties(asset.name),view);
        const hit={id,asset,name,category,tags};
        rows.push({hit,doc:catalogDocument(name,[category,...tags,view].join(' '),asset.name+' '+asset.tilesetName+' '+id,this.tileDefs.searchText(asset.name))});
      }
      rows.sort((a,b)=>collator.compare(a.hit.name,b.hit.name)||collator.compare(a.hit.asset.name,b.hit.asset.name)||a.hit.id.localeCompare(b.hit.id));
      return this.tileRows=rows;
    }
    tilePage(query:string,category:string,tileset:string,buildingOnly:boolean,page:number,pageSize=120):CatalogPage<TileCatalogHit>{
      const rows=this.tilesIndex(),key=JSON.stringify([normalizeSearchText(query),category,tileset,buildingOnly]);
      if(this.lastTiles?.key!==key){
        const hits=ranked(rows,query,h=>(!category||h.category===category)&&(!tileset||h.asset.tilesetName.toLowerCase()===tileset.toLowerCase())&&(!buildingOnly||(BUILDING_CATALOG_CATEGORIES as readonly string[]).includes(h.category)));
        this.lastTiles={key,hits};
      }
      return pageOf(this.lastTiles.hits,page,pageSize);
    }
    entry(d:FurnitureDef,o:string):FurnitureEntry|null{return d.entries.find(e=>e.orient===o)??d.entries[0]??null;}
    orientations(d:FurnitureDef):string[]{return d.entries.map(e=>e.orient);}
    viewCategoryOverride(name:string):{category:ViewCategory;rule:string}|null{const matches=this.matchesTile(name,false),labels=[...new Set(matches.map(x=>x.group.label))],find=(test:(label:string)=>boolean)=>labels.find(test);let rule:string|undefined;
      const furnitureLayer=matches.find(m=>{const x=m.def.layer.toLowerCase();return x==='wallfurniture'||x==='furniture';});if(furnitureLayer)return{category:'Furniture',rule:`Furniture layer: ${furnitureLayer.def.layer} · ${furnitureLayer.group.label}`};
      rule=find(label=>label.toLowerCase().startsWith('walls - detailing'));if(rule)return{category:'Wall',rule};
      rule=find(label=>{const x=label.toLowerCase();return x==='walls - grime'||x==='floors - grime';});if(rule)return{category:'Grime',rule};
      rule=find(label=>{const x=label.toLowerCase();return x.startsWith('floors - rugs')||x==='vegetation - gardening - planters'||x==='vegetation - plants'||x.startsWith('fixtures - counters')||x==='fixtures - fireplaces'||x==='fixtures - bathroom'||x==='fixtures - elevators & escalators'||x==='location - farm - accessories'||x==='crafting - farming';});if(rule)return{category:'Furniture',rule};
      rule=find(label=>{const x=label.toLowerCase();return x.startsWith('walls - decoration')||x==='walls - graffiti'||x==='walls - messages'||x==='walls - trash'||x==='floors - trash'||x==='location - community - school - boards'||x==='location - entertainment - gallery - paintings'||x==='signs - advertising - wall';});if(rule)return{category:'Decor / Overlay',rule};
      rule=find(label=>label==='Street - Decoration'||label==='Street - Road Signs');if(rule)return{category:'Exterior',rule};
      rule=find(label=>label==='Vegetation - Farm'||label==='Vegetation - Farming');if(rule)return{category:'Vegetation',rule};
      return null;}
    matchesTile(name:string,multiOnly=true):FurnitureTileMatch[]{const p=parseTileName(name),k=`${p.tilesetName.toLowerCase()}:${p.tileIndex}`,a=this.tileMatches.get(name)??this.tileMatchesByKey.get(k)??[];return multiOnly?a.filter(x=>(this.entry(x.def,x.orient)?.cells.length??0)>1):[...a];}
  }
}
