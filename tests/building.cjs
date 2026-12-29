// Several sessions at once: floors, going in, coming out, ending, same-folder names.
const {chromium}=require('playwright-core');const {spawn,spawnSync}=require('child_process');const fs=require('fs');
const P=require('path').join(__dirname,'../plugins/abaroo-office/scripts/'),OUT=fs.mkdtempSync(require('os').tmpdir()+'/abaroo-'),W=OUT+'/data',PORT='4795',U=`http://127.0.0.1:${PORT}/`;fs.rmSync(W,{recursive:true,force:true});fs.mkdirSync(W+'/log',{recursive:true});fs.mkdirSync(W+'/on',{recursive:true});
const env={...process.env,ABAROO_OFFICE_DATA:W,ABAROO_OFFICE_PORT:PORT,ABAROO_OFFICE_QUIET:'1'};
const log=W+'/log/'+new Date().toISOString().slice(0,10)+'.jsonl',put=(...L)=>fs.appendFileSync(log,L.map(x=>JSON.stringify(x)).join('\n')+'\n'),N=Date.now();
const A='aaaa1111-0000-4000-8000-000000000001',B='bbbb2222-0000-4000-8000-000000000002',C='cccc3333-0000-4000-8000-000000000003',D='dddd4444-0000-4000-8000-000000000004';
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':x)};
put({t:N-9e5,s:A,p:'website',k:'on'},{t:N-3e4,s:A,p:'website',k:'turn',c:[]},{t:N-8e5,s:B,p:'mobile-app',k:'on'});
['Explore','ui-designer','api-builder','code-reviewer','security-auditor','docs-writer','Plan','tester'].forEach((r,i)=>put({t:N-6e4+i,s:B,p:'mobile-app',a:'b'+i,r,task:'Task '+i,k:'start'},{t:N-5e4+i,s:B,p:'mobile-app',a:'b'+i,r,task:'Task '+i,k:'act',x:'Reading',f:'b.md'}));
put({t:N-7e5,s:C,p:'website',k:'on'},{t:N-2e4,s:C,p:'website',a:'c1',r:'copy-editor',task:'Fix words',k:'start'},{t:N-1e4,s:C,p:'website',a:'c1',r:'copy-editor',k:'act',x:'Editing',f:'c.md'},{t:N-6e5,s:D,p:'old-job',k:'on'},{t:N-5e5,s:D,p:'old-job',k:'bye'});
(async()=>{const srv=globalThis.srv=spawn('node',[P+'server.mjs'],{env});await new Promise(r=>setTimeout(r,400));
const b=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch()),p=await b.newPage({viewport:{width:1440,height:900}}),er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>m.type()==='error'&&er.push(m.text()));p.on('request',r=>{if(!r.url().startsWith(U))er.push('OUTSIDE '+r.url())});
const F=()=>p.$$eval('.floor',x=>x.map(y=>y.innerText.replace(/\s+/g,' '))),T=x=>p.textContent(x),w=n=>p.waitForTimeout(n);
p.setDefaultTimeout(5000);await p.goto(U);await w(900);let f=await F();ok('three floors, newest on top, ended one not among them',f.length===3&&/^website.*cccc.*1 agent/.test(f[0])&&/^mobile-app.*8 agents/.test(f[1])&&/^website.*aaaa.*Ready for/.test(f[2]),f);
ok('summary',await T('#sum')==='3 sessions, 1 waiting for you',await T('#sum'));ok('ended one is under Earlier sessions',/old-job/.test(await T('#past')));await p.screenshot({path:OUT+'/building1.png'});
await p.locator('.floor').nth(0).click();await w(700);let tags=await p.$$eval('.tag:not(.idle)',x=>x.map(y=>y.textContent));ok('clicking a floor shows exactly that session',tags.includes('Copy editor')&&!tags.includes('UI designer')&&await T('#name')==='website',tags);
ok('exit button says another floor needs you',/1 waiting/.test(await T('#exit')));await p.screenshot({path:OUT+'/building2.png'});
put({t:Date.now(),s:'eeee5555-0000-4000-8000-000000000005',p:'new-one',k:'on'});await w(1200);ok('a new session does not pull you out',await T('#name')==='website');
await p.click('#exit');await w(400);f=await F();ok('exit returns to the building, with the new floor',f.length===4&&/^new-one/.test(f[0]),f);ok('focus goes back to the floor you left',await p.evaluate(()=>/cccc/.test(document.activeElement.innerText)));
await p.locator('.floor',{hasText:'mobile-app'}).click();await w(500);tags=await p.$$eval('.tag:not(.idle)',x=>x.map(y=>y.textContent));ok('second room has only its own agents',tags.includes('UI designer')&&!tags.includes('Copy editor'),tags);
await p.keyboard.press('Escape');await w(300);ok('Esc comes out',await p.isVisible('#tower'));await p.goBack();await w(300);ok('browser Back works',await T('#name')==='mobile-app');await p.reload();await w(900);ok('reload stays on the same floor',await T('#name')==='mobile-app');
put({t:Date.now(),s:B,p:'mobile-app',k:'off'});await w(900);ok('switched off while inside: says so',/Recording is off/.test(await T('#say')),await T('#say'));await p.click('#exit');await w(300);ok('and its floor is gone',!(await F()).some(x=>/mobile-app/.test(x)));
put({t:Date.now(),s:B,p:'mobile-app',k:'on'});put({t:Date.now()+4000,s:D,p:'old-job',k:'said'});await w(900);f=await F();ok('switching on again and resuming bring floors back',f.length===5,f);
await p.locator('#old button').count()===0?ok('nothing left in Earlier sessions',!(await p.isVisible('#past'))):ok('nothing left in Earlier sessions',false);
const r=spawnSync('node',[P+'switch.mjs',A,'on',W],{env:{...env,CLAUDE_PROJECT_DIR:'/x/website'}}).stdout+'',link=r.match(/http\S+/)?.[0];await p.goto('about:blank');await p.goto(link);await w(900);ok('the link /on prints opens that session',await T('#name')==='website'&&link.endsWith('#aaaa1111'),r);
await p.goto(U+'#zzzz9999');await w(700);ok('an unknown link shows the building',await p.isVisible('#tower'));
await p.setViewportSize({width:420,height:800});await p.goto(U+'#');await w(500);ok('phone width does not scroll sideways',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:OUT+'/building3.png'});
ok('no page errors or outside requests',!er.length,er);await b.close();srv.kill();console.log(bad?bad+' FAILED':'ALL PASSED','Pictures in',OUT);process.exit(bad?1:0)})().catch(e=>{console.log('FAIL',e.message);globalThis.srv?.kill();process.exit(1)})
