const {spawn}=require('child_process');const fs=require('fs');
const port=9333;
const chrome=spawn('/usr/bin/google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port='+port,'--window-size=1440,900','--user-data-dir=/tmp/proto/chrome-prof','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
  let targets;
  for(let i=0;i<40;i++){try{targets=await (await fetch(`http://127.0.0.1:${port}/json`)).json();if(targets.length)break}catch(e){}await sleep(300)}
  const page=targets.find(t=>t.type==='page');
  const ws=new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r=>ws.onopen=r);
  let id=0;const pend={};
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pend[d.id]){pend[d.id](d);delete pend[d.id]}};
  const send=(method,params={})=>new Promise(r=>{const i=++id;pend[i]=r;ws.send(JSON.stringify({id:i,method,params}))});
  const ev=async(expr)=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.result.exceptionDetails)return 'EXC '+JSON.stringify(r.result.exceptionDetails).slice(0,300);return r.result.result.value};
  await send('Page.enable');
  const plan=JSON.parse(fs.readFileSync(process.argv[2]));
  const out={};
  await send('Page.navigate',{url:'file:///workspace/uploads/incoming/rd-workbench.html'});
  await sleep(2500);
  let curRole=null;
  for(const step of plan){
    if(step.role && step.role!==curRole){
      await ev(`localStorage.setItem('rdw.auth','true');localStorage.setItem('rdw.role',JSON.stringify(${JSON.stringify(step.role)}));`);
      await send('Page.navigate',{url:'file:///workspace/uploads/incoming/rd-workbench.html#/workbench'});
      await send('Page.reload');
      await sleep(2000);curRole=step.role;
    }
    if(step.hash){await ev(`location.hash='#/${step.hash}'`);await sleep(step.wait||1200);}
    if(step.js){await ev(step.js);await sleep(step.wait||800)}
    const text=await ev(`(document.querySelector('#screen')||document.body).innerText`);
    const acts=await ev(`Array.from(document.querySelectorAll('#screen [data-act],#screen [data-settings-act]')).map(e=>(e.dataset.act||e.dataset.settingsAct)+'|'+(e.innerText||'').trim().replace(/\\n/g,' ').slice(0,30)).join('\\n')`);
    const h=await ev(`location.hash`);
    out[step.name]={hash:h,text,acts};
    if(step.shot){const s=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(step.shot,Buffer.from(s.result.data,'base64'))}
  }
  fs.writeFileSync(process.argv[3],JSON.stringify(out,null,1));
  chrome.kill();process.exit(0);
}
main().catch(e=>{console.error(e);chrome.kill();process.exit(1)});
