/* RTM published data: Supabase is authoritative; historical GitHub files are read-only fallback. */
(function(root){'use strict';
const cfg=()=>root.RKBOOnlineConfig||{}, url=()=>String(cfg().url||'').replace(/\/$/,'');
const pathEncode=p=>p.split('/').map(encodeURIComponent).join('/');
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const textPath=p=>/^data\/(?:card-images|team-backgrounds|special-cards|seasons|imports|autochess-60|season60-defense-audit)\.json$/.test(p)||/^data\/(?:seasons\/[1-9]\d{0,2}\.json|season-supplements\/[1-9]\d{0,2}-audit\.json|season-fielding\/[1-9]\d{0,2}\.tsv|season60-fielding\.tsv|season60-defense-changes\.csv)$/.test(p);
const archivePath=p=>/^imports\/[a-zA-Z0-9가-힣_./() -]+\.b64$/.test(p)&&!p.includes('..');
const imagePath=p=>/^assets\/(?:cards|team-backgrounds|special-backgrounds|special-emblems)\/[^/]+\.webp$/.test(p)&&!p.includes('..');
const publicPath=p=>textPath(p)&&p!=='data/imports.json';
const known=new Map(),client=()=>root.RKBOOnline.getClient();
const uuid=()=>crypto.randomUUID();
async function publicRow(path,signal){
 if(!publicPath(path)||!url())return null;
 const endpoint=new URL(url()+'/rest/v1/rkbo_dynamic_files');endpoint.searchParams.set('select','path,content,revision');endpoint.searchParams.set('path','eq.'+path);
 const res=await fetch(endpoint,{headers:{apikey:cfg().publishableKey},cache:'no-store',signal:signal||AbortSignal.timeout(6000)});
 if(!res.ok)throw Error('Supabase 자료 조회 실패 (HTTP '+res.status+')');
 const rows=await res.json();return rows[0]||null;
}
async function publicFetch(input,options={}){
 const u=new URL(input,document.baseURI),m=u.pathname.match(/(?:^|\/)(data\/.+)$/);
 if(m&&publicPath(decodeURIComponent(m[1]))){
  try{const row=await publicRow(decodeURIComponent(m[1]),options.signal);if(row)return new Response(row.content,{status:200,headers:{'Content-Type':m[1].endsWith('.json')?'application/json; charset=utf-8':'text/plain; charset=utf-8'}})}
  catch(e){console.warn('[RTM data] public fallback',e.message)}
 }
 return fetch(input,options);
}
function assetURL(path,commit,rev){
 const revision=String(commit||'').replace(/^sb-/,'');
 if(!String(commit||'').startsWith('sb-')||!UUID.test(revision)||!imagePath(path)||!url())return '';
 return url()+'/storage/v1/object/public/rtm-public-art/'+pathEncode(revision+'/'+path)+(rev?'?v='+encodeURIComponent(rev):'');
}
async function adminRow(path){
 const c=await client(),{data,error}=await c.from('rkbo_dynamic_files').select('path,content,storage_key,revision').eq('path',path).maybeSingle();
 if(error)throw Error(error.message);known.set(path,data?.revision||null);return data;
}
async function readText(path){
 if(!textPath(path)&&!archivePath(path))throw Error('허용되지 않은 자료 경로');
 const row=await adminRow(path);
 if(row){if(row.storage_key){const c=await client(),{data,error}=await c.storage.from('rtm-private-archives').download(row.storage_key);if(error)throw Error(error.message);return {sha:row.revision,content:await data.text()}}
  return {sha:row.revision,content:row.content};}
 // All existing mutable core files were migrated. This fallback is only for legacy audit/archive files.
 const res=await fetch('./'+pathEncode(path)+'?v='+Date.now(),{cache:'no-store'});
 if(res.status===404)return {sha:null,content:null};if(!res.ok)throw Error('기존 자료 조회 실패: '+res.status);
 return {sha:null,content:await res.text()};
}
async function readJson(path){const f=await readText(path);return {sha:f.sha,data:f.content===null?null:JSON.parse(f.content)}}
function assertText(path,content){
 if((!textPath(path)&&!archivePath(path))||typeof content!=='string')throw Error('허용되지 않은 자료: '+path);
 if(path.endsWith('.json'))JSON.parse(content);
}
async function publishBatch(entries,message,onProgress,explicit=new Map()){
 if(!Array.isArray(entries)||!entries.length||entries.length>240)throw Error('게시 파일 수는 1~240개여야 합니다.');
 const paths=new Set();for(const f of entries){assertText(f.path,f.content);if(paths.has(f.path))throw Error('중복 자료: '+f.path);paths.add(f.path)}
 const c=await client(),batch=uuid();let completed=0;
 try{
  for(const f of entries){
   let expected=explicit.has(f.path)?explicit.get(f.path):known.has(f.path)?known.get(f.path):(await adminRow(f.path))?.revision||null;
   let row={batch_id:batch,path:f.path,expected_revision:expected,content:f.content,storage_key:null};
   if(archivePath(f.path)){
    const key=batch+'/'+f.path,body=new Blob([f.content],{type:'text/plain'});
    if(body.size>50*1024*1024)throw Error('원본 조각이 50MB를 초과합니다.');
    const {error}=await c.storage.from('rtm-private-archives').upload(key,body,{contentType:'text/plain',upsert:false});
    if(error)throw Error(error.message);row.content=null;row.storage_key=key;
   }
   const {error}=await c.from('rkbo_dynamic_stage').insert(row);if(error)throw Error(error.message);
   onProgress?.({completed:++completed,total:entries.length+1,message:'자료 준비: '+f.path});
  }
  const {data,error}=await c.rpc('rkbo_publish_dynamic',{p_batch:batch});if(error)throw Error(error.message);
  if(!UUID.test(String(data)))throw Error('게시 버전을 확인하지 못했습니다.');
  for(const f of entries)known.set(f.path,data);
  onProgress?.({completed:entries.length+1,total:entries.length+1,message:'Supabase 원자적 게시 완료'});
  return data;
 }catch(e){try{await c.from('rkbo_dynamic_stage').delete().eq('batch_id',batch)}catch{}throw e}
}
async function writeText(path,content,sha){const id=await publishBatch([{path,content}],'자료 저장',undefined,new Map([[path,sha||null]]));return {commit:{sha:id},content:{sha:id}}}
async function writeJson(path,data,sha){return writeText(path,JSON.stringify(data,null,2)+'\n',sha)}
async function uploadBinary(path,blob){
 if(!imagePath(path)||!(blob instanceof Blob)||blob.size>3145728)throw Error('WebP 이미지는 3MB 이하만 가능합니다.');
 const c=await client(),id=uuid();
 const {error}=await c.storage.from('rtm-public-art').upload(id+'/'+path,blob,{contentType:'image/webp',cacheControl:'31536000',upsert:false});
 if(error)throw Error(error.message);return {commit:{sha:'sb-'+id},content:{sha:'sb-'+id}};
}
root.RKBOData={publicRow,fetch:publicFetch,assetURL,readText,readJson,writeText,writeJson,publishBatch,uploadBinary,clearVersions:()=>known.clear()};
})(window);
