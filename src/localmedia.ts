/*
 * PZ Online Decoration Tool
 * Copyright (C) 2026 PZ Online Decoration Tool contributors
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
namespace PZODT {
  export const MAX_MEDIA_FILES=100000;
  export const MAX_MEDIA_BYTES=16*1024*1024*1024;
  type LocalPermission='granted'|'denied'|'prompt';
  type LocalDirectory=FileSystemDirectoryHandle & {
    queryPermission(options:{mode:'read'}):Promise<LocalPermission>;
    requestPermission(options:{mode:'read'}):Promise<LocalPermission>;
  };
  export class LocalMediaFolder {
    static supported():boolean{return typeof (window as Window & {showDirectoryPicker?:unknown}).showDirectoryPicker==='function'&&typeof indexedDB!=='undefined';}
    static async choose():Promise<LocalDirectory>{
      return (window as unknown as Window & {showDirectoryPicker(options:{mode:'read';id:string}):Promise<LocalDirectory>}).showDirectoryPicker({mode:'read',id:'pzodt-media'});
    }
    private static async database():Promise<IDBDatabase>{
      return new Promise((resolve,reject)=>{
        const r=indexedDB.open('pzodt-local-media',1);
        r.onupgradeneeded=()=>{r.result.createObjectStore('settings');};
        r.onerror=()=>reject(r.error);
        r.onsuccess=()=>resolve(r.result);
        r.onblocked=()=>reject(new Error('Local media storage is blocked by another tab.'));
      });
    }
    static async remembered():Promise<LocalDirectory|null>{
      const db=await this.database();
      try{return await new Promise((resolve,reject)=>{
        const t=db.transaction('settings','readonly'),r=t.objectStore('settings').get('folder');
        t.onabort=()=>reject(t.error); r.onerror=()=>reject(r.error);
        r.onsuccess=()=>resolve(r.result?.kind==='directory'?r.result as LocalDirectory:null);
      });}finally{db.close();}
    }
    static async remember(folder:LocalDirectory|null):Promise<void>{
      const db=await this.database();
      try{await new Promise<void>((resolve,reject)=>{
        const t=db.transaction('settings','readwrite'),store=t.objectStore('settings');
        t.oncomplete=()=>resolve();t.onabort=()=>reject(t.error);t.onerror=()=>reject(t.error);
        if(folder)store.put(folder,'folder');else store.delete('folder');
      });}finally{db.close();}
    }
    static async files(folder:LocalDirectory):Promise<File[]>{
      const files:File[]=[];let count=0,bytes=0;
      async function traverse(dir:FileSystemDirectoryHandle,prefix:string,depth:number):Promise<void>{
        if(depth>64)throw new Error('The selected folder has too many nested directories.');
        for await(const h of (dir as FileSystemDirectoryHandle & {values():AsyncIterable<FileSystemHandle>}).values()){
          if(++count>MAX_MEDIA_FILES)throw new Error('The selected folder contains too many entries. Select the media folder itself.');
          if(h.kind==='directory'){await traverse(h as FileSystemDirectoryHandle,prefix+h.name+'/',depth+1);continue;}
          if(!/\.(png|pack|tiles|lotheader|lotpack)$/i.test(h.name)&&!/^worldmap\.xml$/i.test(h.name))continue;
          const f=await (h as FileSystemFileHandle).getFile();
          bytes+=f.size;if(bytes>MAX_MEDIA_BYTES)throw new Error('The selected media folder exceeds the browser safety limit.');
          // Preserve the same relative paths as the standard directory input.
          Object.defineProperty(f,'webkitRelativePath',{value:prefix+f.name,configurable:true});
          files.push(f);
        }
      }
      await traverse(folder,folder.name+'/',0);
      return files;
    }
  }
}
