/* SPDX-License-Identifier: GPL-2.0-or-later */
namespace PZODT {
  export type WallEdge='N'|'E'|'S'|'W';
  export function structuralEdges(properties:TileProperties):Set<WallEdge>{
    const edges=new Set<WallEdge>();
    for(const [key,value] of Object.entries(properties)){
      if(/^(false|0|no|off)$/i.test(String(value).trim()))continue;
      const m=key.match(/^(?:wall|doorwall|door|windowwall|window|cut|collide)(NW|SE|N|E|S|W)(?:trans)?$/i);
      if(m)for(const d of m[1].toUpperCase())edges.add(d as WallEdge);
    }
    return edges;
  }
  /** Only actual front boundary sprites are hidden; masks never change stored tiles. */
  export function roomOccluders(map:PZMapModel,p:{x:number;y:number},classify:(n:string)=>ViewCategory,edgeFor:(n:string)=>Set<WallEdge>,memo?:Map<string,Set<string>>):Set<string>{
    const result=new Set<string>(),z=map.currentLevel,valid=(x:number,y:number)=>x>=0&&y>=0&&x<map.width&&y<map.height;
    if(!valid(p.x,p.y))return result;
    const cacheKey=`${z}:${p.x}:${p.y}`,cached=memo?.get(cacheKey);if(cached)return cached;
    if(!map.baseStacks.get(z)?.size&&!map.layers.some(l=>l.level===z&&l.cells.size))return result;
    const layers=map.layers.filter(l=>l.level===z),cache=new Map<number,Array<{entry:SceneEntry;edges:Set<WallEdge>}>>();
    const walls=(x:number,y:number)=>{if(!valid(x,y))return [];const k=map.key(x,y);let rows=cache.get(k);if(!rows){rows=map.cellEntries(z,x,y,classify,layers).filter(e=>e.category==='Wall'||e.category==='Doors & Windows').map(entry=>({entry,edges:edgeFor(entry.name)}));cache.set(k,rows);}return rows;};
    const directions:Array<[number,number,WallEdge,WallEdge]>=[[1,0,'E','W'],[0,1,'S','N'],[-1,0,'W','E'],[0,-1,'N','S']];
    const visited=new Set<number>(),queue=[p];visited.add(map.key(p.x,p.y));let enclosed=true;
    for(let i=0;i<queue.length&&enclosed;i++){const {x,y}=queue[i];for(const [dx,dy,side,opposite] of directions){const nx=x+dx,ny=y+dy;if(walls(x,y).some(w=>w.edges.has(side))||walls(nx,ny).some(w=>w.edges.has(opposite)))continue;if(!valid(nx,ny)){enclosed=false;break;}const k=map.key(nx,ny);if(!visited.has(k)){visited.add(k);queue.push({x:nx,y:ny});if(queue.length>4096){enclosed=false;break;}}}}
    // Imported room geometry is a conservative fallback for unknown tile orientation.
    const room=map.roomRegions.filter(r=>r.level===z&&r.rects.some(q=>p.x>=q.x&&p.x<q.x+q.w&&p.y>=q.y&&p.y<q.y+q.h)).sort((a,b)=>a.rects.reduce((n,q)=>n+q.w*q.h,0)-b.rects.reduce((n,q)=>n+q.w*q.h,0))[0];
    if(enclosed&&room&&queue.some(q=>!room.rects.some(r=>q.x>=r.x&&q.x<r.x+r.w&&q.y>=r.y&&q.y<r.y+r.h)))enclosed=false;
    if(!enclosed&&!room){memo?.set(cacheKey,result);return result;}
    const inside=(x:number,y:number)=>valid(x,y)&&(enclosed?visited.has(map.key(x,y)):!!room?.rects.some(q=>x>=q.x&&x<q.x+q.w&&y>=q.y&&y<q.y+q.h));
    const boundary=(x:number,y:number)=>{for(const [dx,dy,side,opposite] of directions.slice(0,2)){const nx=x+dx,ny=y+dy;if(inside(nx,ny))continue;const a=walls(x,y),b=walls(nx,ny);for(const w of a)if(w.edges.has(side))result.add(sceneSpriteKey(z,x,y,w.entry.entryId));for(const w of b)if(w.edges.has(opposite)||(!enclosed&&w.edges.size===0))result.add(sceneSpriteKey(z,nx,ny,w.entry.entryId));}};
    if(enclosed){for(const q of queue)boundary(q.x,q.y);}else if(room){for(const r of room.rects){for(let y=r.y;y<r.y+r.h;y++)boundary(r.x+r.w-1,y);for(let x=r.x;x<r.x+r.w;x++)boundary(x,r.y+r.h-1);}}
    if(enclosed){for(const q of queue)memo?.set(`${z}:${q.x}:${q.y}`,result);}else memo?.set(cacheKey,result);
    return result;
  }
}
