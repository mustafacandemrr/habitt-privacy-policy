const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const root=process.argv[2], out=process.argv[3];
const types={'.html':'text/html','.js':'text/javascript','.png':'image/png','.ttf':'font/ttf','.json':'application/json'};
const s=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory())f=path.join(root,'index.html');r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
(async()=>{await new Promise(r=>s.listen(0,r));const b=await chromium.launch();
for(const [n,u,t] of [['home','/?state=fresh','Recent Transactions'],['budgets','/budgets?state=fresh','Category Budgets'],['daily','/daily-limit?state=fresh','Last 7 Days'],['stats','/stats?state=fresh&plus=yearly','Spending Breakdown'],['goals','/goals?state=fresh','Completed'],['goal','/goal/g1?state=fresh',null],['history','/transactions?state=fresh','Transactions'],['balance','/balance?state=fresh','Category Breakdown']]){
const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,locale:'en-US'});const p=await c.newPage();
await p.goto(`http://127.0.0.1:${s.address().port}${u}`);if(t)await p.getByText(t,{exact:true}).first().waitFor({timeout:8000});else await p.waitForTimeout(2500);await p.waitForTimeout(800);
await p.screenshot({path:path.join(out,n+'.png')});await c.close();}
await b.close();s.close();})();
