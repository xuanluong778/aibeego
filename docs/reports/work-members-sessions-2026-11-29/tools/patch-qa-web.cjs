const fs=require('fs'),{spawnSync}=require('child_process');const config='/qa/apps/web/next.config.js';let s=fs.readFileSync(config,'utf8');if(!s.includes('WORK_QA_PROXY'))fs.appendFileSync(config,`
// WORK_QA_PROXY: disposable container only
const originalWorkQaConfig = module.exports;
module.exports = phase => { const c = typeof originalWorkQaConfig === 'function' ? originalWorkQaConfig(phase) : originalWorkQaConfig; c.skipTrailingSlashRedirect = true; const previous = c.rewrites; c.rewrites = async () => [{source:'/api/v1/:path*',destination:'http://127.0.0.1:4000/api/v1/:path*'},{source:'/socket.io/:path*',destination:'http://127.0.0.1:4000/socket.io/:path*'},...(previous ? await previous() : [])]; return c; };
`);