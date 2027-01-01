/* SPDX-License-Identifier: GPL-2.0-or-later */
namespace PZODT {
  export type WallEdge='N'|'E'|'S'|'W';
  export interface RoomWallGeometry{kind:'wall'|'trim'|'post';edges:Set<WallEdge>;}
  const enabled=(value:string)=>!/^(false|0|no|off)$/i.test(String(value).trim());
  export function structuralEdges(properties:TileProperties):Set<WallEdge>{
    const edges=new Set<WallEdge>();
    for(const [key,value] of Object.entries(properties)){
      if(!enabled(value))continue;
      const m=key.match(/^(?:wall|doorwall|door|windowwall|window|cut|collide)(NW|SE|N|E|S|W)(?:trans)?$/i);
      if(m)for(const d of m[1].toUpperCase())edges.add(d as WallEdge);
    }
    return edges;
  }
  /** Trim follows a wall, rather than closing off a room. A post occupies a corner
   * vertex rather than a wall edge. Keep these distinct from physical boundaries. */
  export function roomWallGeometry(name:string,properties:TileProperties,orientations:readonly string[]=[],catalogTrim=false):RoomWallGeometry{
    const canonical=canonicalSprite(name),keys=Object.entries(properties).filter(([,v])=>enabled(v)).map(([k])=>k.toLowerCase());
    // The reported exterior brick pillar has no dependable blocking-edge metadata.
    // WallSE is also used for corner posts; do not mistake it for two solid walls.
    if(canonical==='walls_exterior_house_02_67'||(keys.includes('wallse')&&!keys.some(k=>/^wall(?:nw|n|e|s|w)(?:trans)?$/.test(k))))return{kind:'post',edges:new Set()};
    if(catalogTrim||/(^|_)walls?_.*detailing(?:_|$)/i.test(canonical)){
      const attached=new Set<WallEdge>();
      for(const k of keys){const m=k.match(/^(?:attached|attach)(n|e|s|w)$/);if(m)attached.add(m[1].toUpperCase() as WallEdge);}
      const hints=new Set(orientations.map(o=>o.toUpperCase()).filter(o=>/^[NESW]$/.test(o)) as WallEdge[]);
      return{kind:'trim',edges:attached.size?attached:hints.size===1?hints:structuralEdges(properties)};
    }
    return{kind:'wall',edges:structuralEdges(properties)};
  }
  /** Only actual front boundary sprites, their trim and attached corner posts are
   * hidden. Masks never change stored tiles or use trim/posts as room barriers. */
  export function roomOccluders(map:PZMapModel,p:{x:number;y:number},classify:(n:string)=>ViewCategory,geometryFor:(n:string)=>RoomWallGeometry,memo?:Map<string,Set<string>>):Set<string>{
    const result=new Set<string>(),z=map.currentLevel,valid=(x:number,y:number)=>x>=0&&y>=0&&x<map.width&&y<map.height;
    if(!valid(p.x,p.y))return result;
    const cacheKey=`${z}:${p.x}:${p.y}`,cached=memo?.get(cacheKey);if(cached)return cached;
    if(!map.baseStacks.get(z)?.size&&!map.layers.some(l=>l.level===z&&l.cells.size))return result;
    const layers=map.layers.filter(l=>l.level===z),cache=new Map<number,Array<{entry:SceneEntry;geometry:RoomWallGeometry}>>();
    const walls=(x:number,y:number)=>{if(!valid(x,y))return [];const k=map.key(x,y);let rows=cache.get(k);if(!rows){rows=map.cellEntries(z,x,y,classify,layers).filter(e=>e.category==='Wall'||e.category==='Doors & Windows').map(entry=>({entry,geometry:geometryFor(entry.name)}));cache.set(k,rows);}return rows;};
    const directions:Array<[number,number,WallEdge,WallEdge]>=[[1,0,'E','W'],[0,1,'S','N'],[-1,0,'W','E'],[0,-1,'N','S']];
    const blocks=(x:number,y:number,edge:WallEdge)=>walls(x,y).some(w=>w.geometry.kind==='wall'&&w.geometry.edges.has(edge));
    const visited=new Set<number>(),queue=[p];visited.add(map.key(p.x,p.y));let enclosed=true;
    for(let i=0;i<queue.length&&enclosed;i++){const {x,y}=queue[i];for(const [dx,dy,side,opposite] of directions){const nx=x+dx,ny=y+dy;if(blocks(x,y,side)||blocks(nx,ny,opposite))continue;if(!valid(nx,ny)){enclosed=false;break;}const k=map.key(nx,ny);if(!visited.has(k)){visited.add(k);queue.push({x:nx,y:ny});if(queue.length>4096){enclosed=false;break;}}}}
    // Imported room geometry is a conservative fallback for unknown tile orientation.
    const room=map.roomRegions.filter(r=>r.level===z&&r.rects.some(q=>p.x>=q.x&&p.x<q.x+q.w&&p.y>=q.y&&p.y<q.y+q.h)).sort((a,b)=>a.rects.reduce((n,q)=>n+q.w*q.h,0)-b.rects.reduce((n,q)=>n+q.w*q.h,0))[0];
    if(enclosed&&room&&queue.some(q=>!room.rects.some(r=>q.x>=r.x&&q.x<r.x+r.w&&q.y>=r.y&&q.y<r.y+r.h)))enclosed=false;
    if(!enclosed&&!room){memo?.set(cacheKey,result);return result;}
    const inside=(x:number,y:number)=>valid(x,y)&&(enclosed?visited.has(map.key(x,y)):!!room?.rects.some(q=>x>=q.x&&x<q.x+q.w&&y>=q.y&&y<q.y+q.h));
    const hide=(x:number,y:number,w:{entry:SceneEntry})=>result.add(sceneSpriteKey(z,x,y,w.entry.entryId));
    const hidePosts=(x:number,y:number)=>{for(const w of walls(x,y))if(w.geometry.kind==='post')hide(x,y,w);};
    const hideSide=(x:number,y:number,edge:WallEdge,opposite:WallEdge,unknownWallFallback:boolean)=>{
      const rows=walls(x,y),front=rows.filter(w=>w.geometry.kind==='wall'&&(w.geometry.edges.has(edge)||(unknownWallFallback&&w.geometry.edges.size===0)));
      for(const w of front)hide(x,y,w);
      // A trim's W/N appearance denotes its wall axis. Opposite-facing trim
      // can share the same physical wall; only allow that when the wall is here.
      const competing=rows.some(w=>w.geometry.kind==='wall'&&[...w.geometry.edges].some(d=>d!==edge&&d!==opposite));
      let trimHidden=false;for(const w of rows)if(w.geometry.kind==='trim'){
        const edges=w.geometry.edges;
        if(edges.has(edge)||(front.length>0&&edges.has(opposite))||(front.length>0&&!edges.size&&!competing)){hide(x,y,w);trimHidden=true;}
      }
      return front.length>0||trimHidden;
    };
    const boundary=(x:number,y:number)=>{
      let frontEast=false,frontSouth=false;
      for(const [dx,dy,side,opposite] of directions.slice(0,2)){
        const nx=x+dx,ny=y+dy;if(inside(nx,ny))continue;
        const a=hideSide(x,y,side,opposite,false),b=hideSide(nx,ny,opposite,side,!enclosed);
        if(a||b){hidePosts(x,y);hidePosts(nx,ny);if(dx)frontEast=true;else frontSouth=true;}
      }
      // The outer vertex of two front walls is stored on the diagonal square
      // in some tilesets (rather than either cardinal boundary square).
      if(frontEast&&frontSouth&&!inside(x+1,y+1))hidePosts(x+1,y+1);
    };
    if(enclosed){for(const q of queue)boundary(q.x,q.y);}else if(room){for(const r of room.rects){for(let y=r.y;y<r.y+r.h;y++)boundary(r.x+r.w-1,y);for(let x=r.x;x<r.x+r.w;x++)boundary(x,r.y+r.h-1);}}
    if(enclosed){for(const q of queue)memo?.set(`${z}:${q.x}:${q.y}`,result);}else memo?.set(cacheKey,result);
    return result;
  }
}
