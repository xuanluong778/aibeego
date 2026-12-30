const Module=require('node:module'),path=require('node:path');
process.env.LP_UI_GROUP='phase1';const load=Module._load;
Module._load=function(request,parent,...rest){if(request==='./landing-page-phase1-ui-cases.cjs')return load.call(this,path.join(__dirname,'ui-cases.cjs'),parent,...rest);return load.call(this,request,parent,...rest);};
require('../landing-page-ui-worker.cjs');
