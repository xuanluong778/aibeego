const fs=require('node:fs'),path=require('node:path');
/** A Windows reader/AV can briefly withhold FILE_SHARE_DELETE. Keep atomic
 * replacement and bounded retry, scoped only to this lab's own reports. */
module.exports=function scopedAtomic(original,scope,{rename=fs.renameSync,sleep=ms=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms)}={}){
 const base=path.resolve(scope)+path.sep;
 return (file,data)=>{
  if(!path.resolve(file).startsWith(base))return original(file,data);
  fs.mkdirSync(path.dirname(file),{recursive:true});const temporary=file+'.tmp';fs.writeFileSync(temporary,JSON.stringify(data));
  for(let attempt=0;;attempt++){
   try{rename(temporary,file);return;}
   catch(error){if(!['EPERM','EBUSY','EACCES'].includes(error.code)||attempt>=49)throw error;sleep(20);}
  }
 };
};
