import {mkdir,readFile,rename,writeFile,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';

// This module is used only by the loopback server. Construct filenames solely
// from known game and scenario IDs, and keep notebooks outside the static tree.
export function scenarioNotes(root,catalog) {
  const pending=new Map();
  return async function handle(body) {
    const {game,scenario,data,version}=body;
    if (!catalog.get(game)?.has(scenario) || ![game,scenario].every(id=>/^[a-z0-9-]+$/.test(id))) {
      return [404,{error:'Unknown scenario.'}];
    }
    if (data!==undefined && (!data || !Array.isArray(data.blocks) || !Array.isArray(data.pads) ||
        typeof data.scratch!=='string' || !Number.isSafeInteger(version))) return [400,{error:'Invalid notebook.'}];
    const dir=join(root,game), file=join(dir,scenario+'.json');
    const task=(pending.get(file)||Promise.resolve()).catch(()=>{}).then(async()=>{
      let saved={version:0,data:null};
      try {saved=JSON.parse(await readFile(file,'utf8'));}
      catch(e) {if(e.code!=='ENOENT') throw e;}
      if (data===undefined) return [200,saved];
      if (version!==saved.version) {
        return JSON.stringify(data)===JSON.stringify(saved.data) ? [200,{version:saved.version}] : [409,{error:'Notebook changed.'}];
      }
      const updated={game,scenario,version:version+1,data};
      await mkdir(dir,{recursive:true});
      const temp=file+'.'+randomUUID()+'.tmp';
      try {
        await writeFile(temp,JSON.stringify(updated,null,2)+'\n',{flag:'wx',mode:0o600});
        await rename(temp,file);
      } finally {await unlink(temp).catch(()=>{});}
      return [200,{version:updated.version}];
    });
    pending.set(file,task);
    try {return await task;}
    finally {if (pending.get(file)===task) pending.delete(file);}
  };
}
