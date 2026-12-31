/* 用移动端仓库的 Playwright 离线渲染，cwebp 生成上线用图。 */
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chromium}=require('../../../aio-life-mobile/node_modules/playwright');
const {seasons,holidays,periods,yearRange,eventDates}=require('./calendar');
const {render,frame}=require('./art');
const output=process.argv[2];
const appearance=process.argv[3]||'light';
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');

function write(file,data){
  const dest=path.join(output,file);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,data,{flag:'wx'});
}

// 检查矢量原画及压缩后的实际移动端文件，覆盖 296–416px 宽度下两个文字框的并集。
async function raster({src,width,height,frame,ink,date,exportFiles}){
  const img=new Image();
  img.src=src;
  await img.decode();
  if(img.naturalWidth!==width||img.naturalHeight!==height)throw Error('尺寸不符');
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(img,0,0);
  const pixels=ctx.getImageData(0,0,width,height).data;
  const linear=Array.from({length:256},(_,v)=>{
    const t=v/255;
    return t<=.04045?t/12.92:((t+.055)/1.055)**2.4;
  });
  const lum=(r,g,b)=>.2126*linear[r]+.7152*linear[g]+.0722*linear[b];
  const scale=width/frame.width;
  const minWidth=296;
  function contrast(color,top,bottom){
    const fg=lum(...color.slice(1).match(/../g).map(p=>parseInt(p,16)));
    // 图片贴底等比缩放。最窄时文字上沿在原画中最高，标准宽度时下沿最低。
    const start=Math.floor(height-(frame.height-top)*width/minWidth);
    const end=Math.ceil(height-(frame.height-bottom)*scale);
    let min=Infinity;
    for(let y=start;y<end;y++)for(let x=width/2;x<width;x++){
      const p=(y*width+x)*4;
      const bg=lum(pixels[p],pixels[p+1],pixels[p+2]);
      min=Math.min(min,(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05));
    }
    return min;
  }
  // 覆盖标题上沿（距底 16px + 行高 24px），并保留原有下沿的余量。
  const minContrast=Math.min(contrast(date,14,34),contrast(ink,frame.height-40,frame.height-12));
  let detail=0;
  for(let y=0;y<frame.height;y++)for(let x=0;x<frame.width/2;x++){
    const p=(Math.floor((y+frame.sky)*scale)*width+Math.floor(x*scale))*4;
    if(pixels[p+3]!==255)throw Error('无效的透明区域');
    if([0,1,2].some(j=>Math.abs(pixels[p+j]-pixels[p+j+4*Math.round(scale)])>24))detail++;
  }
  if(!exportFiles)return {minContrast,detail};
  const mobilePng=canvas.toDataURL('image/png').split(',')[1];
  canvas.height=frame.height*scale;
  ctx.drawImage(img,0,-frame.sky*scale);
  return {minContrast,detail,mobilePng,png:canvas.toDataURL('image/png').split(',')[1],
    webp:canvas.toDataURL('image/webp',.96).split(',')[1]};
}
async function main(){
  if(!output||fs.existsSync(output))throw Error('请指定一个新的输出目录。');
  if(!['light','dark'].includes(appearance))throw Error('外观必须是 light 或 dark');
  const mobile={width:frame.width*2.5,height:(frame.height+frame.sky)*2.5};
  const manifest={appearance,width:frame.width*4,height:frame.height*4,mobile,timeZone:'Asia/Shanghai',periods,yearRange,
    seasons:seasons.map(({id,name})=>({id,name})),holidays,calendar:{},images:[]};
  for(let y=yearRange[0];y<=yearRange[1];y++)manifest.calendar[y]=eventDates(y);
  const browser=await chromium.launch({channel:fs.existsSync(chromium.executablePath())?'chromium':'chrome'});
  const seen=new Set(),warnings=[];
  let min=Infinity,minKey;
  try{
    const page=await browser.newPage({offline:true});
    for(const theme of [...seasons,...holidays]){
      for(const period of periods){
        const {svg,...meta}=render(theme.id,period.id,false,appearance);
        const full=render(theme.id,period.id,true,appearance).svg;
        if(/<text\b|undefined|NaN|<script\b|<image\b/i.test(full))throw Error('无效的 SVG '+meta.key);
        if(/<mask\b|\bmask(?:-image)?\s*[:=]/i.test(full))throw Error('原图不能含遮罩 '+meta.key);
        const art=await page.evaluate(raster,{...meta,frame,src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(full),
          width:manifest.width,height:(frame.height+frame.sky)*4,exportFiles:true});
        const compressed=execFileSync('cwebp',['-quiet','-resize',String(mobile.width),String(mobile.height),
          '-q','85','-m','5','-o','-','--','-'],{input:Buffer.from(art.mobilePng,'base64')});
        const deployed=await page.evaluate(raster,{...meta,frame,...mobile,src:'data:image/webp;base64,'+compressed.toString('base64')});
        const minContrast=Math.min(art.minContrast,deployed.minContrast);
        const detail=Math.min(art.detail,deployed.detail);
        if(minContrast<min){min=minContrast;minKey=meta.key}
        if(minContrast<4.5||detail<70)warnings.push([meta.key,detail,minContrast.toFixed(2)]);
        if(seen.has(art.png))throw Error('PNG 重复 '+meta.key);
        seen.add(art.png);
        const files={webp:'webp/'+meta.key+'.webp',png:'png/'+meta.key+'.png',
          svg:'svg/'+meta.key+'.svg',mobile:'mobile/'+meta.key+'.webp'};
        write(files.svg,svg);
        write(files.png,Buffer.from(art.png,'base64'));
        const webp=Buffer.from(art.webp,'base64');
        if(webp.toString('ascii',8,12)!=='WEBP')throw Error('WebP 导出失败');
        write(files.webp,webp);
        write(files.mobile,compressed);
        manifest.images.push({...meta,...files});
      }
    }
  }finally{await browser.close()}
  console.log(JSON.stringify({count:seen.size,lowestContrast:min.toFixed(2),minKey,warnings}));
  if(warnings.length)throw Error('请先处理构图或对比度问题，未生成同步清单');
  const html=read('index.html').replace('<html lang="zh-CN">','<html lang="zh-CN" data-appearance="'+appearance+'">')
    .replace(/<script src="([\w.-]+)"><\/script>/g,
    (_,source)=>'<script>\n'+read(source)+'\n</script>');
  write('index.html',html);
  write('calendar.js',read('calendar.js'));
  write('manifest.json',JSON.stringify(manifest,null,2)+'\n');
  write('README.md',read('README.md').split('## 维护与导出')[0]);
}
main().catch(error=>{console.error(error);process.exitCode=1});
