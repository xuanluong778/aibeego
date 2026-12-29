const path=require('node:path');
const{createLab}=require('./lab-server.cjs');
const root=path.resolve(__dirname,'../..');
createLab({root,port:4382,output:path.join(root,'tmp/test-lab-spa-home-prototype'),suites:[{
 id:'aibeego-spa-home-prototype',title:'AiBeeGo · Trang chủ Spa tương tác (bản mẫu)',count:4,kind:'ui',worker:'aibeego-spa-home-prototype-worker.cjs',
 description:'4 Chromium cases: trang chủ/tab/menu/FAQ, demo nhận khách/lịch/chăm sóc, chọn gói/validation/xác nhận mẫu, responsive320/390/768/1024 và light/dark. Source/DB website không thay đổi; không gửi form/lead/tin nhắn thật. Cleanup browser/context/server và baseline riêng.'
}]}).listen().then(console.log).catch(e=>{console.error(e.message);process.exitCode=1;});
