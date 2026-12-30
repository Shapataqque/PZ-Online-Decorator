/*
 * PZ Online Decoration Tool
 * Copyright (C) 2026 PZ Online Decoration Tool contributors
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
namespace PZODT {
  const SEARCH_SYNONYMS:Record<string,string[]>={
    oil:['fuel','gas','petrol'],fuel:['oil','gas','petrol'],gas:['fuel','oil','petrol'],petrol:['fuel','gas','oil'],
    couch:['sofa'],sofa:['couch'],fridge:['refrigerator'],refrigerator:['fridge'],tv:['television'],television:['tv'],
    trash:['garbage','bin'],garbage:['trash','bin'],bin:['trash','garbage'],
    cupboard:['cabinet'],cabinet:['cupboard'],sink:['basin'],basin:['sink'],stove:['cooker'],cooker:['stove'],desk:['workstation'],workstation:['desk'],
    rug:['carpet'],carpet:['rug'],lamp:['light'],light:['lamp'],doors:['door'],windows:['window'],walls:['wall'],floors:['floor']
  };
  export function normalizeSearchText(value:string):string{return String(value??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/([a-z0-9])([A-Z])/g,'$1 $2').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
  export function searchAliases(token:string):readonly string[]{return SEARCH_SYNONYMS[token]??[];}
  export function searchMatches(text:string,query:string):boolean{const hay=normalizeSearchText(text),tokens=normalizeSearchText(query).split(' ').filter(Boolean);return tokens.every(t=>hay.includes(t)||(SEARCH_SYNONYMS[t]??[]).some(s=>hay.includes(s)));}
  export type ToolName='pencil'|'eraser'|'rect'|'picker'|'pan'|'debug'|'furniture'|'stack';
  export type GraphicsQuality='low'|'medium'|'high';
  export type ViewCategory='Floor'|'Wall'|'Doors & Windows'|'Furniture'|'Roof'|'Grime'|'Decor / Overlay'|'Roads & Ground'|'Vegetation'|'Fences & Railings'|'Exterior'|'Other';
  export const VIEW_CATEGORIES:ViewCategory[]=['Floor','Wall','Doors & Windows','Furniture','Roof','Grime','Decor / Overlay','Roads & Ground','Vegetation','Fences & Railings','Exterior','Other'];
  export interface AssetRef{name:string;sourceId:string;tilesetName:string;tileIndex:number;sx:number;sy:number;sw:number;sh:number;frameW:number;frameH:number;offsetX:number;offsetY:number;scale:number;}
  /** Stable identity within the current asset dataset; not affected by zero-padding or casing. */
  export function tileCatalogId(tileset:string,index:number):string{return 'tile:'+tileset.toLowerCase()+':'+index;}
  /** Read-side contract shared by local assets, the catalog and renderer. Hosted data is added in v1.5. */
  export interface AssetProvider{
    hasSource(sourceId:string):boolean;
    catalogAssets():readonly AssetRef[];
    asset(name:string):AssetRef|null;
    resolveAsset(name:string,worldX?:number,worldY?:number):AssetRef|null;
    bitmap(sourceId:string):Promise<ImageBitmap>;
    dominantScale():number;
  }
  export const BUILDING_CATALOG_CATEGORIES=['Walls','Doors','Windows','Floors','Stairs','Roofs','Ceilings'] as const;
  export type BuildingCatalogCategory=typeof BUILDING_CATALOG_CATEGORIES[number];
  export const TILE_CATALOG_CATEGORIES=[...BUILDING_CATALOG_CATEGORIES,'Furniture','Decor / Overlay','Grime','Roads & Ground','Vegetation','Fences & Railings','Exterior','Other'] as const;
  export type TileCatalogCategory=typeof TILE_CATALOG_CATEGORIES[number];
  export interface TileCatalogHit{id:string;asset:AssetRef;name:string;category:TileCatalogCategory;tags:string[];}
  export interface CatalogPage<T>{items:T[];total:number;page:number;pageCount:number;}
  export interface ImageSourceRecord{id:string;label:string;width:number;height:number;blob:Blob;objectUrl:string;}
  export interface FurnitureEntry{orient:string;grime:boolean;cells:Array<[number,number,string]>;}
  export interface FurnitureDef{index:number;layer:string;corners:boolean;entries:FurnitureEntry[];}
  export interface FurnitureGroup{label:string;furniture:FurnitureDef[];}
  export interface FurnitureCatalog{version:number;revision:number;sourceRevision:number;groups:FurnitureGroup[];}
  export interface FurnitureHit{id:string;name:string;readyAppearances:number;group:FurnitureGroup;def:FurnitureDef;groupIndex:number;furnitureIndex:number;available:number;total:number;}
  export interface FurnitureTileMatch{group:FurnitureGroup;def:FurnitureDef;groupIndex:number;furnitureIndex:number;orient:string;dx:number;dy:number;tileName:string;}
  export interface Camera{panX:number;panY:number;zoom:number;}
  export interface TileProperties{[key:string]:string;}
  export interface TileSurfaceInfo{surface:number;itemHeight:number;isSurfaceOffset:boolean;isTable:boolean;isTableTop:boolean;}
  export interface PlacementHeightPreset{label:string;height:number;count:number;}
  export interface PlacementGhostCell{x:number;y:number;z:number;name:string;valid:boolean;height?:number;}
  export interface PickCandidate{entryId?:string;name:string;targetId:string;sourceLabel:string;category:ViewCategory;z:number;x:number;y:number;placementHeight?:number;stackIndex?:number;}
  export interface BaseStackChange{kind:'base';z:number;x:number;y:number;before:string[];after:string[];}
  export interface LayerCellChange{kind:'layer';layerId:string;x:number;y:number;before:string|null;after:string|null;beforeHeight?:number;afterHeight?:number;}
  export interface StackOrderChange{kind:'order';z:number;x:number;y:number;before:string[]|null;after:string[]|null;}
  export type EditChange=BaseStackChange|LayerCellChange|StackOrderChange;
  export interface SceneEntry{entryId:string;name:string;targetId:string;sourceLabel:string;category:ViewCategory;placementHeight:number;stackIndex?:number;}
  export function sceneSpriteKey(z:number,x:number,y:number,id:string){return `${z}:${x}:${y}:${id}`;}
  export function canonicalSprite(name:string):string{return name.toLowerCase().replace(/_0*(\d+)$/,(_,n)=>'_'+Number(n));}
}

namespace PZODT {
  export interface PerformanceStats {
    fps:number;
    frameMs:number;
    visibleChunks:number;
    totalChunks:number;
    visibleSprites:number;
    drawCalls:number;
    activeTextures:number;
    cachedChunkBatches:number;
    dirtyChunks:number;
  }
}
