/*
 * PZ Online Decoration Tool
 * Copyright (C) 2026 PZ Online Decoration Tool contributors
 * SPDX-License-Identifier: GPL-2.0-or-later
 */
namespace PZODT {
  export interface CatalogSearchDocument{
    name:string;category:string;identity:string;metadata:string;
    nameWords:Set<string>;categoryWords:Set<string>;identityWords:Set<string>;
  }
  export function catalogDocument(name:string,category:string,identity:string,metadata=''):CatalogSearchDocument{
    const n=normalizeSearchText(name),c=normalizeSearchText(category),i=normalizeSearchText(identity);
    const words=(s:string)=>new Set(s.split(' ').filter(Boolean));
    return{name:n,category:c,identity:i,metadata:normalizeSearchText(metadata),nameWords:words(n),categoryWords:words(c),identityWords:words(i)};
  }
  export interface CatalogQuery{text:string;tokens:string[];}
  export function catalogQuery(query:string):CatalogQuery{
    const text=normalizeSearchText(query);
    return{text,tokens:[...new Set(text.split(' ').filter(Boolean))]};
  }
  function fieldToken(text:string,words:Set<string>,token:string,weights:[number,number,number]):number{
    if(words.has(token))return weights[0];
    if(token.length>1&&text.includes(token)){
      if([...words].some(w=>w.startsWith(token)))return weights[1];
      if(token.length>2)return weights[2];
    }
    return 0;
  }
  // Exact display names/IDs outrank loose metadata hits and aliases.
  // All query tokens must match, but they may match different fields.
  export function catalogScore(doc:CatalogSearchDocument,q:CatalogQuery):number{
    if(!q.tokens.length)return 0;
    let score=0;
    const tokenScore=(t:string)=>Math.max(
      fieldToken(doc.name,doc.nameWords,t,[140,84,24]),
      fieldToken(doc.category,doc.categoryWords,t,[64,42,12]),
      fieldToken(doc.identity,doc.identityWords,t,[78,48,16]),
      t.length>1&&doc.metadata.includes(t)?5:0
    );
    for(const t of q.tokens){
      const direct=tokenScore(t),alias=Math.max(0,...searchAliases(t).map(a=>tokenScore(a)*.48));
      const best=Math.max(direct,alias);if(!best)return -1;score+=best;
    }
    if(doc.name===q.text)score+=2000;
    else if(doc.name.startsWith(q.text+' '))score+=650;
    else if(doc.name.includes(q.text))score+=220;
    if(doc.identity===q.text)score+=1450;
    else if(doc.identity.startsWith(q.text+' '))score+=1100;
    else if((' '+doc.identity+' ').includes(' '+q.text+' '))score+=450;
    if(doc.category===q.text)score+=450;
    return score;
  }
}
