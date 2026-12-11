const { chromium } = require('C:/Users/DuowngTora/AppData/Roaming/nvm/v20.13.1/node_modules/@executeautomation/playwright-mcp-server/node_modules/playwright-core');
const fs = require('fs'); const path = require('path');
const [src, x, y, w, h, out, sc] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ headless: true, channel: 'chromium' });
  const p = await b.newPage({ viewport: { width: w * sc, height: h * sc } });
  const data = fs.readFileSync(src).toString('base64');
  await p.setContent(`<body style="margin:0"><canvas id=c width=${w * sc} height=${h * sc}></canvas><script>
  const i=new Image();i.onload=()=>{const c=document.getElementById('c').getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(i,${x},${y},${w},${h},0,0,${w * sc},${h * sc});document.title='ok'};i.src='data:image/png;base64,${data}';</script></body>`);
  await p.waitForFunction(() => document.title === 'ok');
  await p.screenshot({ path: out });
  await b.close();
})();
