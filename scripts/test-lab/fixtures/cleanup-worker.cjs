if(!process.argv.includes('--cleanup-only'))throw Error('Fixture only supports explicit cleanup mode');
process.stderr.write('fixture cleanup diagnostic\npassword=never-save-cleanup\n');
process.stdout.write('LAB_EVENT '+JSON.stringify({type:'cleanup',status:'PASS',expected:{resources:0},actual:{resources:0}})+'\n');
process.exitCode=1;
