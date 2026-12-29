/* 用移动端仓库已有的 Playwright 和本机 Chrome 将原画离线渲染为 PNG 和 WebP。 */
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('../../../aio-life-mobile/node_modules/playwright');
const {seasons,holidays,periods,yearRange,eventDates}=require('./calendar');
const {render}=require('./art');
const output=process.argv[2];
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');

function write(file,data){
  const dest=path.join(output,file);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,data,{flag:'wx'});
}
async function renderPng({svg,ink,date}){
  const img=new Image();
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  await img.decode();
  if(img.naturalWidth!==1600||img.naturalHeight!==416)throw Error('尺寸不符');
  const canvas=document.createElement('canvas');
  canvas.width=1600;canvas.height=416;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,0,0);
  const pixels=ctx.getImageData(0,0,1600,416).data;
  function lum(rgb){
    const [r,g,b]=Array.from(rgb,v=>v/255).map(t=>t<=.04045?t/12.92:((t+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  }
  const at=(x,y)=>pixels.subarray((1600*y+x)*4,(1600*y+x)*4+3);
  const fg=[ink,date].map(c=>lum(c.slice(1).match(/../g).map(p=>parseInt(p,16))));
  let minContrast=Infinity;
  for(let y=104;y<=312;y+=8){
    for(let x=72;x<=696;x+=8){
      const a=fg[y<220?0:1],b=lum(at(x,y));
      minContrast=Math.min(minContrast,(Math.max(a,b)+.05)/(Math.min(a,b)+.05));
    }
  }
  let detail=0;
  for(let y=10;y<414;y+=4)for(let x=790;x<1590;x+=4){
    const rgb=at(x,y);
    if(!pixels[(1600*y+x)*4+3])throw Error('无效的透明区域');
    if(rgb.some((v,j)=>Math.abs(v-at(x+4,y)[j])>24))detail++;
  }
  return {minContrast,detail,png:canvas.toDataURL('image/png').split(',')[1],
    webp:canvas.toDataURL('image/webp',.96).split(',')[1]};
}
async function main(){
  if(!output||fs.existsSync(output))throw Error('请指定一个新的输出目录。');
  const manifest={width:1600,height:416,timeZone:'Asia/Shanghai',periods,yearRange,
    seasons:seasons.map(({id,name})=>({id,name})),holidays,calendar:{},images:[]};
  for(let y=yearRange[0];y<=yearRange[1];y++)manifest.calendar[y]=eventDates(y);
  const browser=await chromium.launch({channel:'chrome'});
  const seen=new Set(),warnings=[];
  let min=Infinity,minKey;
  try{
    const page=await browser.newPage({offline:true});
    for(const theme of [...seasons,...holidays]){
      for(const period of periods){
        const {svg,...meta}=render(theme.id,period.id);
        if(/<text\b|undefined|NaN|<script\b|<image\b/.test(svg))throw Error('无效的 SVG '+meta.key);
        const {png,webp,detail,minContrast}=await page.evaluate(renderPng,{...meta,svg});
        if(minContrast<min){min=minContrast;minKey=meta.key}
        if(minContrast<4.5||detail<70)warnings.push([meta.key,detail,minContrast.toFixed(2)]);
        if(seen.has(png))throw Error('PNG 重复 '+meta.key);
        seen.add(png);
        const files={webp:'webp/'+meta.key+'.webp',png:'png/'+meta.key+'.png',svg:'svg/'+meta.key+'.svg'};
        write(files.svg,svg);
        write(files.png,Buffer.from(png,'base64'));
        const compressed=Buffer.from(webp,'base64');
        if(compressed.toString('ascii',8,12)!=='WEBP')throw Error('WebP 导出失败');
        write(files.webp,compressed);
        manifest.images.push({...meta,...files});
      }
    }
  }finally{await browser.close()}
  const html=read('index.html').replace(/<script src="([\w.-]+)"><\/script>/g,
    (_,source)=>'<script>\n'+read(source)+'\n</script>');
  write('index.html',html);
  write('calendar.js',read('calendar.js'));
  write('manifest.json',JSON.stringify(manifest,null,2)+'\n');
  write('README.md',read('README.md').split('## 维护与导出')[0]);
  console.log(JSON.stringify({count:seen.size,lowestContrast:min.toFixed(2),minKey,warnings}));
  if(warnings.length)process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exitCode=1});
