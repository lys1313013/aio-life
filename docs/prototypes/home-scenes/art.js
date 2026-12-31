/* 无字矢量插画。416 × 124 为标准构图，移动端另留顶部天空供窄屏取景。 */
(function(root) {
  'use strict';
  const node=typeof module!=='undefined' && module.exports;
  const cal=node?require('./calendar.js'):root.HomeCalendar;
  const layers=node?require('./layers.js'):root.HomeLayers;
  const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const n=x=>Number(x.toFixed(2));
  const path=(d,c,a=1)=>`<path d="${d}" fill="${c}" opacity="${a}"/>`;
  const line=(d,c,s=1,a=1)=>`<path d="${d}" stroke="${c}" stroke-width="${s}" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="${a}"/>`;
  const rect=(x,y,w,h,c,r=0,a=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" opacity="${a}"/>`;
  const dot=(x,y,r,c,a=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${a}"/>`;
  const oval=(x,y,w,h,c,a=1)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}" opacity="${a}"/>`;
  const group=(transform,body,a=1)=>`<g transform="${transform}" opacity="${a}">${body}</g>`;
  const pos=(x,y,scale,body,angle=0)=>group(`translate(${x} ${y}) rotate(${angle}) scale(${scale})`,body);
  const radial=(count,fn,offset=0)=>list(count,i=>group(`rotate(${n(offset+i*360/count)})`,fn(i)));
  const use=(id,x=0,y=0,s=1,c='#fff',a=1)=>`<use href="#${id}" color="${c}" opacity="${a}" transform="translate(${x} ${y}) scale(${s})"/>`;
  const sun=(x,y,r,c='#fff5ce')=>dot(x,y,r*1.48,c,.2)+dot(x,y,r,c);
  const moon=(x,y,r)=>dot(x,y,r*1.55,'#ffffdf',.1)+pos(x,y,r/20,path('M4-20A20 20 0 1 0 20 5 17 17 0 0 1 4-20','#fff2c4'));
  const snow=()=>list(32,i=>dot(182+i*47%219,4+(i*39+i*i*5)%94,.65+(i%3)*.4,'#fff',.87));
  const clouds=(x,y,s)=>use('puff',x,y,s,'#fffef0',.85)+use('puff',x+99,y-15,s*.58,'#fffefa',.76);
  const fireflies=()=>list(15,i=>{const x=201+(i*47)%188,y=34+((i*i+17)*7)%61;
    return dot(x,y,4,'#e6ff7c',.12)+dot(x,y,1+(i%2)*.5,'#fff490')});
  const flower=(x,y,r,c,center='#ffcf5d',petals=5)=>pos(x,y,r/10,
    radial(petals,()=>oval(0,-5,3.45,5,c))+dot(0,0,2.5,center));
  function hills(far,near,front) {
    return path('M8 104C55 92 161 108 185 92Q202 82 221 57Q241 42 268 56T320 48Q368 22 406 49V105Z',far)+
      path('M45 104C105 97 183 109 199 78Q205 69 215 69C273 69 299 96 345 63L400 44V104Z',near)+
      path('M150 104Q206 93 249 80C290 80 343 81 400 60V104Z',front);
  }
  function lake(water,shimmer) {
    return path('M14 104C72 97 166 110 190 88Q208 74 226 74H400V104H0Z',water)+
      list(13,i=>rect(211+i*67%169,77+(i*17%27),5+i%4*4,1+(i%2)*.55,shimmer,1,.65));
  }
  function sail(x,y,s,hull,sailColor){
    return pos(x,y,s,path('M-23 0H23L16 5H-16Z',hull)+line('M3-37V1',hull,1.4)+
      path('M0-34V-2H-19Q-4-17 0-34M6-24 20-2H6Z',sailColor));
  }
  function pineRow(x,y,color){
    return list(7,i=>{const size=.32+.11*((i*3)%5);return use('fir',x+i*11,n(y-size*48),n(size),color)});
  }
  function city(c1,c2,glass,windows=true) {
    return [c1,c2].map((ink,k)=>list(13,i=>{
      const x=183+18*i+k*8, h=(k?12:26)+(i*23+k*17)%27;
      return rect(x,84-h,19,h+20,ink)+
        (i%3===1?rect(x+4,79-h,11,6,ink):'')+
        (windows?list(Math.floor((h-4)/7),j=>rect(x+3+j*5%13,88-h+j*7,3,2,glass,.3,.9)):'');
    })).join('');
  }
  function arch(x,y,s,ink,trim) {
    return pos(x,y,s,path('M-61 0Q0-58 61 0H34A36 25 0 0 0-34 0Z',ink)+
      path('M-61 0Q0-58 61 0H34A36 25 0 0 0-34 0Z',trim,.24)+
      line('M-59-6Q0-62 59-6M-60 0Q0-56 60 0',trim,2)+
      list(11,i=>{const a=i*11-55;return rect(a,n(-37+29*a*a/3600),2,9,trim,.8)}));
  }
  function willow(x,y,s,ink,leaf) {
    return pos(x,y,s,path('M13 100C3 63 6 32-35 22L-70 14Q-30 15-12 24L-27 3Q-18 4-9 17L8 33V100Z',ink)+
      list(11,i=>{
        const u=-75+7*i,v=n(15+Math.abs(u+65)*.23);
        return pos(u,v,1,line('M0 0Q-8 20-1 '+(22+((i*13)%23)),leaf,1.2)+
          list(4+i%3,j=>pos(-4,n(1+j*6),.9,path('M0 0Q-9 2-7 9Q-2 6 0 0',leaf),j%2?0:-65)));
      }));
  }
  function peaks(a,b,c){
    return path('M19 104 65 99 108 101 170 97 186 89 212 42 234 57 279 18 323 58 356 33 404 65V104Z',a)+
      path('M194 65 212 42 226 52 215 50 210 56 206 51ZM236 56 279 18 317 53 293 42 283 47 275 32 269 49 264 39ZM330 54 356 33 378 49 360 44 354 49 351 42Z',b)+
      path('M50 104 128 101 178 97 210 65 244 76 313 48 354 70 404 50V104Z',c);
  }
  function snowfield([ridge,bank,front]=['#eefaff','#b6d5ec','#fff']) {
    return path('M6 104C63 97 143 105 186 93Q227 71 287 79T400 66V104H0Z',ridge)+
      path('M146 104Q210 91 268 89T400 79V104Z',bank)+
      path('M181 104Q285 86 400 97V104Z',front);
  }
  function steam(x,y,light){
    return pos(x,y,1,path('M0 0C8-10-14-13 1-24Q-3-17 4-12 10-5 0 0M11-4Q16-11 12-22C21-18 19-9 11-4',light,.72));
  }
  function cat(x,y,s,c) {
    return pos(x,y,s,line('M6-4Q27-4 31 4C39 15 52 9 47 3',c,4.6)+
      path('M-13 0Q-16-14-8-20L-13-29-13-43-5-38Q1-40 6-38L14-43 13-30 8-21Q17-12 14 0Z',c)+
      line('M-7-20Q0-18 8-20','#ed8e63',2)+dot(3,-18,1.6,'#ffd27d'));
  }
  function roof(x,y,s,c1,c2,light){
    return pos(x,y,s,rect(-22,-18,44,21,c1)+rect(-24,-21,48,4,c2,1)+
      list(4,i=>rect(-19+i*11,-16,6,11,light,.7))+
      path('M-32-25Q-16-20 0-39 16-20 32-25L26-20H-26Z',c2)+
      path('M-31-24Q-11-24 0-40 11-24 31-24Q14-21 0-33-14-20-31-24Z',c1)+
      line('M0-37v-6',c2,1.5)+dot(0,-44,1.7,c2));
  }
  function book(x,y,s,c) {
    return pos(x,y,s,rect(1,1,38,7,'#fff1cc',2)+line('M39 0H3Q0 0 0 4T3 8H39',c,2.3)+line('M6 4H29','#e7c79d',1));
  }
  function lantern(x,y,s,base='#cf3735',light='#ffb447'){
    return pos(x,y,s,line('M0-100V-14','#783338',1.3)+oval(0,0,19,15,base)+
      oval(0,0,14,15,'#ff7550',.65)+oval(0,0,9,15,base)+oval(0,0,5,15,light,.68)+
      rect(-8,-17,16,4,'#ffc255',1)+rect(-7,13,14,4,'#ffc255',1)+
      line('M0 17v5','#9c3330',2)+path('M-2 22H2L4 33H-4Z',light)+dot(0,22,2.7,base));
  }
  function fireworks(x,y,r,c,rotation=0) {
    return pos(x,y,r/24,radial(14,i=>line(i%2?'M0-6V-15':'M0-7V-20',c,1.8)+
      dot(0,i%2?-20:-24,1.25,c))+dot(0,0,2,c),rotation);
  }

  // 32 张日常画面。色板为文字区底色、天色、地平线、主文字、日期。
  const regular = {
    spring: [
      ['春江月影','1b3248 1d4265 7facc0 fffff3 cde3ec',()=>
        use('stardust')+moon(250,29,15)+hills('#557694','#395973','#22435d')+lake('#35607b','#8bd9d0')+
        arch(310,80,1.04,'#1f344b','#92b9c2')+willow(400,0,.85,'#182f43','#215256')+
        path('M219 88h45l-10 5h-27Z','#1b2c46')+line('M229 87Q239 72 251 87','#162a43',3)+
        dot(257,83,6,'#ffce79',.23)+dot(257,83,2.2,'#ffcd77')+fireflies()],
      ['晨雾茶山','eef5df ffe3ac fff1c9 284c3a 43604b',()=>use('tea-hills')],
      ['樱花电车','fcebf0 f6c2d1 fbd2d3 6c374c 805068',()=>use('petal-train')],
      ['纸鸢花田','e4f5ee 8bd1ea ffeab8 205257 405f63',()=>{
        const kite=path('M0-12 15-2 0 21-15-2Z','#f67b54')+path('M0-12V21L15-2Z','#d95150')+
          path('M0-12V-2H-15ZM0-2H15L0 6Z','#ffc450')+
          line('M0 20Q8 33 26 21T49 25','#da7355',1.5)+
          path('M8 23l9 7v-8l-9 8Zm19-1 10-8v9l-10-6Z','#f15e4e');
        return clouds(186,38,.9)+sun(354,25,15)+hills('#92c2b3','#9dc475','#5d9e66')+
          line('M214 97Q258 95 293 36','#fffefa',1.25)+pos(295,28,1.1,kite,-18)+
          pos(236,26,.42,kite,13)+path('M65 104Q155 105 229 88L400 87V104Z','#8ab556')+
          list(43,i=>flower(188+i*41%218,86+(i*5+Math.floor(i/6))%19,2+i%3,['#ffec9b','#ffae70','#fffbe8','#fc8989'][i%4]));
      }],
      ['郁金香风车','fff3df f8d9b1 ffe6be 76402b 885037',()=>{
        const blades=radial(4,()=>line('M0 0V-36','#794e43',2)+path('M1-36H7L6-11H1Z','#fff8cc'),26);
        return sun(247,35,18)+clouds(190,34,.6)+hills('#bcd1b4','#a9c374','#779a5b')+
          use('poplar',277,46,.91,'#537c50')+use('poplar',286,52,.72,'#537c50')+
          path('M306 88 315 38H338L347 88Z','#fff0cf')+path('M328 39H338L347 87H327Z','#e5ca95')+
          path('M307 42Q328 8 345 42Z','#b9493d')+rect(319,72,11,15,'#845448',4)+
          rect(322,53,7,8,'#6ba7a8',2)+pos(326,39,1,blades)+dot(326,39,4.5,'#bf523c')+
          path('M114 104Q242 96 400 76V104Z','#59834f')+
          list(26,i=>pos(189+8.5*i,99-(i%4)*3,.65+(i%3)*.13,
            line('M0 0v15m0-5-4-3','#346c43',1.6)+path('M-5-8-1-5 0-9 2-6 5-9Q6 1 0 1T-5-8',['#e9575c','#ff9697','#fbb435'][i%3])));
      }],
      ['柳岸归燕','f8e4de ebad98 ffdb98 6b3f44 804d53',()=>
        sun(263,39,24)+hills('#c3a098','#987f89','#78647b')+lake('#d79379','#ffe3ae')+
        path('M173 104Q242 90 293 83T400 67V104Z','#674f69')+roof(325,79,.96,'#a45b48','#563948','#ffc875')+
        willow(400,0,.82,'#593f44','#73584d')+use('swift',209,30,1.13,'#382e46')+
        use('swift',237,14,.73,'#382e46')+use('swift',289,23,.55,'#382e46')],
      ['花间夜读','2f2c52 4a4484 d28c9e fff7ec e2dcf7',()=>{
        const sprig=line('M350 72Q351 36 381 17M352 61Q341 40 332 42M361 39l-2-21','#46635d',2);
        return use('stardust')+moon(228,23,14)+hills('#73689a','#605387','#50497c')+
          rect(210,83,190,8,'#a3625b')+rect(218,91,182,14,'#282544')+
          rect(389,-88,14,172,'#332745')+rect(318,-88,5,172,'#312947')+
          book(282,74,1,'#df9560')+book(289,65,1,'#789597')+cat(257,83,1.17,'#171929')+
          sprig+flower(382,18,10,'#f4a0bc')+flower(358,19,7,'#ffcdc7')+flower(335,42,8,'#f692a7')+
          path('M345 55H361Q357 61 365 70Q371 83 358 83H347Q335 83 341 70 349 61 345 55Z','#a5d6c5')+
          line('M341 71Q353 76 365 71','#fce7ba',2.5);
      }],
      ['竹林流萤','112e3c 174f5b 79aaa1 eefff2 c6e6dc',()=>{
        const stem=rect(0,-98,6,218,'#123b3e',2)+list(8,i=>pos(1,i*24-76,1,
          rect(-.8,0,7.8,1.5,'#498477',.75)+path('M0 0Q-9-12-25-10L0 2Q12 1 23-11 6-9 0 0','#195244')));
        return use('stardust')+sun(265,29,13,'#fff5bf')+hills('#407a78','#215c60','#143e4c')+
          path('M254 57H285Q278 76 292 93H241Q260 78 254 57','#90c6c4')+
          line('M262 59Q265 71 254 89m17-29 5 27','#dbfbdf',2,.66)+lake('#226068','#7ab9a7')+
          pos(210,44,.8,stem,8)+pos(329,5,1,stem,-8)+pos(378,-10,1,stem,9)+
          path('M133 104Q182 102 226 95T345 85L400 70V104Z','#0f383d')+fireflies();
      }]
    ],
    summer: [
      ['星轨远航','182646 122f63 8274a8 fff7ed d3dcf8',()=>{
        const trails=list(10,i=>path(`M${195+12*i} 0q-22 22 ${i*5+10} ${33+i*3}q-29-16 ${-10-i*5} ${-33-i*3}Z`,'#91a9fb',.17));
        return trails+use('stardust')+moon(336,25,14)+hills('#605f91','#344977','#243761')+
          lake('#253e67','#94bdda')+sail(273,85,1.16,'#182946','#ffeab0')+
          path('M145 104Q174 92 236 104M313 104 378 87 400 80V104Z','#142443');
      }],
      ['荷塘初醒','e1f2df fce1c0 fce8b0 285343 416955',()=>{
        function lotus(x,y,s){
          return pos(x,y,s,line('M0 0v56','#42816c',2)+
            [-68,-39,0,39,68].map(a=>group('rotate('+a+')',path('M0 0Q-12-8 0-24Q12-8 0 0',a?'#eb81a0':'#f5a3b4'))).join('')+
            path('M-17-5Q-8-9 0-4 10-9 17-5Q0 11-17-5','#ffb6c0')+dot(0,-6,3,'#ffda78'));
        }
        return sun(262,36,18)+hills('#b4cead','#92b997','#6ca58a')+lake('#83bcab','#ddf6c8')+
          oval(287,88,49,8,'#3b977f')+oval(368,82,30,6,'#42866b')+lotus(288,67,1.18)+lotus(363,53,.84)+
          line('M231 28l36 5','#944530',2)+oval(243,24,9,4,'#fffdf0',.9)+oval(238,35,10,3.3,'#fffdf0',.96)+
          dot(232,28,2,'#994a36')+oval(209,99,45,7,'#4c9d70')+oval(365,102,62,11,'#247964');
      }],
      ['海岸灯塔','e3f4f7 8ad1e9 c3eaf4 14465d 3b6474',()=>use('sea-beacon')],
      ['云上漫游','e6f6f3 90dce9 c3eff3 235263 456678',()=>use('sky-meadow')],
      ['海边假日','fff1d7 f4d090 a5e3ea 674127 794b31',()=>{
        const palm=path('M0 0Q-10-36 0-64L5-64Q-3-28 10 0Z','#8e613b')+
          [-88,-51,-16,19,58,104,138].map(a=>pos(1,-62,1,path('M0 0Q-6-26 34-27L20-20 22-18 11-15 15-13Q7-8 0 0','#2f8864'),a)).join('');
        return sun(234,33,17)+clouds(270,22,.77)+lake('#45bac8','#faffdd')+
          path('M66 104Q220 82 400 57V104Z','#fbe0a4')+pos(373,87,1,palm,-10)+
          pos(276,51,1,line('M0 0v43','#9d643c',2)+path('M-41 8Q0-31 41 8Z','#f15f4d')+
            path('M-23 8Q0-31 23 8Z','#fff4d1')+path('M-8 8Q0-31 8 8Z','#f15f4d'),-14)+
          line('M289 85l33-3 14-19M295 85l-6 10m32-11 6 9','#95643e',2.5)+
          line('M289 82l31-4 12-15','#fff',4)+dot(247,91,10,'#fff4cd')+path('M237 91q9-13 17-7l-7 7 7 7q-10 7-17-7','#ea614f');
      }],
      ['落日帆影','ffe8dc f2948a ffbd96 6f3343 84424d',()=>use('sail-sunset')],
      ['星河露营','292948 232557 936ba9 fff9eb deddf5',()=>use('star-camp')],
      ['月下海豚','122e4e 244976 44989c f1fff8 c3e4eb',()=>{
        const dolphin=path('M-36 10Q-25-11-8-12L-15-21Q-4-21 4-13 22-13 27-5L38-4Q38 1 27 1L8 0 14 9Q5 9-4 0-18-2-33 13L-29 23-38 16-49 18Q-47 12-36 10Z','#143857')+
          path('M-30 6Q-6-11 27 0L5 1Q-11-4-30 6Z','#9fd9d9')+dot(22,-5,1,'#fff');
        return use('stardust')+sun(304,42,27,'#fff4cd')+lake('#1e5b81','#85e0db')+
          pos(303,53,1.11,dolphin,-16)+pos(224,66,.51,dolphin,-10)+
          path('M93 104Q171 105 224 88T329 82Q370 56 400 74V104Z','#2d8b9a')+
          path('M170 104Q260 82 311 93T400 83V104Z','#144d71')+
          list(16,i=>dot(231+(i*13)%154,70+(i*7)%31,1+i%2,'#befff6',.9));
      }]
    ],
    autumn: [
      ['芦苇白鹭','202944 394575 a58894 fff9ea e4dfeb',()=>{
        const heron=line('M-6-2-8 22M4 0 13 17H2','#d99364',1.6)+
          path('M-25-12Q-15-8 10-11 18-10 10-3Q-3 6-25-12Z','#fff3e1')+
          line('M9-6C26-17 1-25 16-32','#fff4e7',4.5)+oval(17,-32,5,3,'#fff4e7')+
          dot(18,-32,1,'#273444')+path('M21-34 37-30H21Z','#f8ae60');
        const reeds=list(9,i=>pos(3+i*6,i%3*5,.8+i%2*.38,
          line('M0 0Q4-26 0-40','#503b50',1.5)+oval(0,-38,2.5,10,'#975856'),(i%4)*11-14));
        return use('stardust')+sun(255,33,21,'#fff2cf')+hills('#766887','#4b4b71','#343c57')+
          lake('#5c5a82','#efc99f')+pos(302,68,1.1,heron)+pos(363,102,1.24,reeds)+
          pos(196,106,.71,reeds)+path('M103 104Q184 83 261 104M326 104Q370 84 400 89V104Z','#322e48');
      }],
      ['稻田晨曦','fff1da fdbf92 ffe8ac 6c3b21 784d2b',()=>{
        const wheat=line('M0 7V-42','#b56723',1.2)+list(6,i=>pos(0,-i*5-13,1,
          path('M0 0Q-9-1-7-11-1-8 0 0M0 0Q8-1 7-11 1-8 0 0','#db8e2a')))+
          path('M0-42Q-6-47 0-55 6-47 0-42','#d58829');
        return sun(264,41,24)+use('flock',215,20,.7,'#9b5735')+hills('#ddb475','#afb66d','#e6ae3c')+
          path('M292 78V56L306 46H330L341 56V78Z','#fff2c2')+
          path('M288 56 304 43H328L345 56H318L304 47 292 57Z','#b15440')+
          rect(299,61,10,15,'#8b5740')+rect(322,60,9,8,'#8b5740')+
          path('M84 104Q180 109 349 78L400 67V104Z','#f4c654')+
          list(4,i=>line(`M${175+i*50} 106Q${255+i*30} 83 329 75`,'#ffe395',5))+
          list(7,i=>pos(337+i*10,105,1+i%2*.21,wheat,i*6-24));
      }],
      ['秋日小径','fff3dc f9c084 ffe1ad 713817 895329',()=>use('amber-trail')],
      ['苹果园','fff2df aacfc4 c7e9d5 643e28 73512f',()=>{
        const apple=(x,y,s)=>pos(x,y,s,
          path('M0 0C14-6 9 19 2 14L0 13Q-4 17-7 12C-11 7-11-4 0 0','#cf4331')+
          path('M0 0Q-5-10-10-6Q-7 1 0 0','#274d3a')+line('M0 1l1-6','#654439',1.5)+dot(-5,4,1.6,'#ffb276'));
        return clouds(211,24,.96)+hills('#b9c792','#83ae69','#719254')+
          path('M83 104Q231 101 400 77V104Z','#c4c679')+
          rect(348,32,10,65,'#885133')+line('M354 65 327 40m27 16 20-22','#885133',5)+
          dot(320,35,24,'#76a854')+dot(354,25,29,'#88aa4e')+dot(382,37,26,'#518b48')+
          list(7,i=>apple(307+i*13,16+(i*17)%27,.69))+
          pos(282,91,1,line('M-18 0V-65M2 0V-65M-18-11H2M-18-22H2M-18-33H2M-18-44H2M-18-55H2','#a86c3f',3),22)+
          path('M204 78h54l-7 20h-40Z','#bb7137')+list(5,i=>apple(210+i*10,70+(i%2)*-6,.85))+
          line('M204 80h54m-50 8h46','#f9b661',4)+apple(324,84,1);
      }],
      ['银杏单车','fff3de f4c388 ffdea3 674022 764b29',()=>{
        const wheel=dot(0,0,14,'#423640')+dot(0,0,11.8,'#ffedc1')+
          radial(8,()=>line('M0 0V-12','#c88d68',.7));
        return sun(231,40,20)+hills('#e6b785','#dfa464','#dfa05b')+
          path('M30 104C181 103 235 86 400 80V104Z','#fce49b')+
          use('canopy',252,37,.8,'#ffb94f')+use('canopy',369,6,1.46,'#e8a32d')+use('canopy',397,13,1.4,'#f7c74b')+
          path('M69 104C177 100 254 86 400 84V104Z','#ffefba')+
          path('M71 104Q166 100 235 92L400 83V85L235 94Q166 102 85 104Z','#d79a56')+
          oval(309,94,47,1.7,'#dca354',.5)+pos(286,80,1,wheel)+pos(332,80,1,wheel)+
          line('M286 80l14-18h24l-18 18h-20m20 0-12-26m38 26-11-30h10','#187772',2.8)+
          path('M287 52h14v4h-14Z','#693833')+dot(306,80,3,'#7b5d4d')+
          path('M327 55h18l-4 10h-11Z','#ba6939')+
          use('autumn-leaf',142,100,.74,'#edac43')+use('autumn-leaf',192,95,.6,'#e79537')+
          use('autumn-leaf',349,100,.95,'#f0a93f')+
          list(10,i=>use('autumn-leaf',189+i*17,14+i*17%69,.8,'#ef9530'));
      }],
      ['枫湖小鹿','ffe0cb f19473 ffd182 663244 793d42',()=>{
        const deer=path('M0-5Q16-18 34-11L43-31 41-38 53-33 62-27 57-23 48-24 46-6 41-3 37 17H34L32 1 14 1 4 17H1L5-1-5-13Z','#723834')+
          line('M46-33 39-41 37-50M40-40 32-43M49-33 52-46 58-51M52-45 50-53','#723834',2)+
          dot(53,-29,1,'#ffedc2')+dot(14,-7,1.6,'#efd2a3')+dot(20,-9,1.6,'#efd2a3')+dot(26,-6,1.6,'#efd2a3');
        return sun(264,49,28)+hills('#db8060','#b65345','#85403c')+lake('#e59060','#ffe69f')+
          use('canopy',379,11,1.32,'#b7312d')+use('canopy',398,23,1.14,'#e5602d')+
          path('M133 104Q209 105 292 87T400 76V104Z','#833739')+pos(356,71,.91,group('scale(-1 1)',deer))+
          list(7,i=>use('autumn-leaf',214+i*25,12+(i*19)%45,.68,'#b83e2b'));
      }],
      ['蓝调大桥','efedff 818bce ffbed2 393664 555178',()=>use('violet-bridge')],
      ['屋顶猫咪','232040 352b68 8b6093 fff5ef dddcf3',()=>
        use('stardust')+moon(243,28,18)+city('#4f4d83','#373661','#ffcf88')+
        path('M14 104Q110 95 174 99L194 82 235 87 291 94 328 73 400 80V104Z','#211d3a')+
        rect(328,61,32,31,'#211d3a')+rect(324,55,39,8,'#312744')+cat(342,56,.96,'#17152b')+
        line('M268 94V58m-13 4h24m-18 7h14','#191730',2)+
        line('M268 62Q322 97 400 24','#211a35',1.2)]
    ],
    winter: [
      ['极光鲸湾','0e314a 0e3157 329d9c effff8 c1e7e6',()=>use('whale-bay')],
      ['雪岭日出','ffeae0 d7c2dd ffc096 583649 734959',()=>
        sun(242,32,20)+peaks('#bfa6bf','#fff2e4','#a18da7')+pineRow(184,90,'#836f91')+snowfield()+
        use('snow-fir',352,20,1.56,'#485670')+use('snow-fir',380,44,1.04,'#495e79')+
        list(9,i=>oval(312-i*11,82+(i*2.6)+(i%2)*2,1.2+i*.24,1.1,'#879cb3'))],
      ['山间缆车','e4f3ff 87b9dc c6e2fb 244564 416687',()=>{
        const car=path('M-2 0V10H3V0Z','#35465e')+rect(-16,8,32,26,'#df5241',8)+rect(-13,12,26,14,'#426480',3)+
          path('M-12 22-5 12H1L-10 26H-13Z','#81b4ce')+rect(-2,11,3,17,'#d4554c');
        return clouds(182,17,.83)+peaks('#8fb1cf','#fff','#6086ae')+snowfield()+
          line('M188 50 400 5M188 54 400 9M185 50h9m-5 0v31m-5 0 5-18 5 18','#455675',1.8)+pos(334,22,1.12,car)+pos(234,42,.65,car)+
          use('snow-fir',386,42,1.3,'#275370')+use('snow-fir',366,70,.73,'#2c6087');
      }],
      ['浮冰企鹅','e5f6fc 98def5 c8edee 1b4b65 345f75',()=>{
        const penguin=oval(0,0,13,23,'#253757')+oval(0,5,10,17,'#fffefa')+
          oval(-6,-10,5,7,'#fffefa')+oval(6,-10,5,7,'#fffefa')+dot(-5,-10,1.5,'#142438')+dot(5,-10,1.5,'#142438')+
          path('M-4-7 0-11 5-7 0-4Z','#ff9b32')+oval(-7,22,6,2,'#ff9b32')+oval(7,22,6,2,'#ff9b32')+
          path('M-12-8Q-29 8-21 10L-10 4M12-8Q29 8 21 10L10 4','#263857');
        return sun(243,31,18)+peaks('#a0d6e7','#fff','#72b3cf')+lake('#64c7e2','#d6f7ff')+
          path('M210 85 278 73 357 75 383 88 354 96 245 96Z','#fff')+
          path('M211 85 246 91H352L383 88 352 101H249Z','#bde8fc')+
          pos(293,58,1.25,penguin)+pos(331,68,.74,penguin,6);
      }],
      ['围巾雪人','e7effd bbbadd ffddc9 384267 525c7c',()=>{
        return hills('#9faecc','#7990b3','#47628d')+snowfield()+use('snow-fir',227,31,1.27,'#507590')+
          use('snow-fir',375,16,1.74,'#395071')+line('M289 65 259 45m8 5v-9m67 20 22-16m-9 6 11 2','#895e48',2.4)+
          dot(313,72,25,'#f8fbff')+dot(313,37,18,'#fff')+
          path('M293 35Q292 11 308 11T330 28Z','#d54b55')+line('M292 33 330 27','#f89d83',6)+dot(306,10,6,'#fff')+
          dot(304,38,1.9,'#2c4652')+dot(317,36,1.9,'#2c4652')+path('M310 39 293 44 311 44Z','#fb9538')+
          line('M296 50Q310 55 329 49L337 74','#c94055',7)+line('M332 61l6-2m-4 8 6-2','#ffb976',2.3)+
          dot(311,68,2.2,'#604348')+dot(311,79,2.2,'#604348')+snow();
      }],
      ['冬日列车','ffeae5 d09492 fbc480 643048 734157',()=>
        sun(268,42,21)+peaks('#b798b1','#ffeadf','#8b7b9b')+pineRow(187,82,'#525675')+
        use('snow-fir',367,22,1.32,'#594f72')+use('snow-fir',390,9,1.65,'#404861')+
        rect(187,82,215,5,'#57415a')+line('M206 91V37m-9 4h19m-10 0 194-13','#674961',1.5)+
        use('rail-car',219,62)+use('rail-car',269,62)+use('rail-car',319,62)+
        path('M8 104C78 99 156 105 233 87T400 82V104H0Z','#d6d1e8')+
        path('M174 104Q253 85 325 96L400 89V104Z','#ffeff0')+snow()],
      ['雪松小屋','222b50 324781 9ca7d6 fff9ea d5e3fb',()=>
        use('stardust')+use('winter-cottage')+dot(310,70,16,'#ffbf51',.1)+dot(309,68,9,'#ffbd44',.17)],
      ['夜空观测站','1b2545 1a2464 795792 f5f3ff cfd9fb',()=>{
        const dome=rect(-28,0,56,29,'#7181af')+path('M-28 0A28 28 0 0 1 28 0Z','#b4c7e2')+
          path('M-17 0Q-15-20-4-28H4Q-6-11-4 0Z','#1f3260')+
          rect(-31,-2,62,5,'#3e4d78')+list(4,i=>rect(-21+i*12,10,6,9,'#ffd187',1))+
          pos(-9,-13,1,rect(-43,-4,43,8,'#8992bd',2)+rect(-44,-6,9,12,'#475677',1),31);
        return use('stardust')+moon(228,26,13)+peaks('#555d91','#a6c0e4','#383e74')+
          pineRow(187,97,'#252b50')+pos(318,57,1,dome)+
          path('M104 104Q232 101 290 83T400 77V104Z','#6874ac')+
          path('M187 104Q289 94 362 86T403 89V104Z','#343e73')+
          use('snow-fir',372,43,1.3,'#1c2853')+use('fir',396,30,1.53,'#1e2753');
      }]
    ]
  };

  function definitions(body) {
    const used=new Set();
    function collect(text){
      for(const [,key] of text.matchAll(/(?:href="#|url\(#)([\w-]+)/g)){
        if(!used.has(key)&&layers[key]){
          used.add(key);
          collect(layers[key]);
        }
      }
    }
    collect(body);
    return Array.from(used,k=>layers[k]).join('\n');
  }
  const frame={width:416,height:124,sky:52};

  // 沿用图层的局部坐标，围绕左下角等比构图。额外的天空只在窄屏露出。
  function compose(theme,i,body){
    const whale=theme==='winter'&&i===0;
    const scale=whale?1.04:.94;
    const scene=group(`translate(${whale?416:372} ${n(frame.height-104*scale)}) scale(${-scale} ${scale})`,body);
    const upper=i===0||i>=6
      ? list(19,k=>dot(8+(k*67+i*23)%188,-48+(k*37+i*11)%69,.5+k%4*.16,'#fff8df',.52+k%3*.19))+
        use('spark',83+i*8,-23,.7,'#fff')
      : use('puff',38+i*9,-29,.96,'#fffdf3',.58)+use('puff',146,-12,.6,'#fffdf5',.54);
    return upper+scene;
  }
  function lightPicture(theme,i){
    const [,colors,draw]=regular[theme.id]?regular[theme.id][i]:festival(theme,i);
    const [background,top,bottom,ink,date]=colors.split(' ').map(s=>'#'+s);
    const defs=`
    <linearGradient id="sky" gradientUnits="userSpaceOnUse" x1="6" y1="-25" x2="270" y2="98">
      <stop stop-color="${top}"/><stop offset=".32" stop-color="${bottom}"/>
      <stop offset=".66" stop-color="${blend(background,bottom,.14)}"/><stop offset="1" stop-color="${background}"/>
    </linearGradient>`;
    return {background,ink,date,defs,body:compose(theme.id,i,draw())};
  }
  function render(themeId,periodId,extended=false,appearance='light') {
    const i=cal.periods.findIndex(v=>v.id===periodId);
    const theme=[...cal.seasons,...cal.holidays].find(v=>v.id===themeId);
    if(!theme||i<0)throw new Error('未知画面 '+themeId+'/'+periodId);
    const title=regular[themeId]?.[i][0]||theme.name;
    const {background,ink,date,defs,body}=appearance==='dark'?darkPicture(themeId,i):lightPicture(theme,i);
    const {width,height,sky}=frame;
    const extra=extended?sky:0;
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 ${-extra} ${width} ${height+extra}" width="${width*4}" height="${(height+extra)*4}">
  <defs>
    ${defs}
    ${definitions(body)}
  </defs>
  <rect y="${-sky}" width="${width}" height="${height+sky}" fill="url(#sky)"/>
  ${body}
</svg>`.replaceAll(' href="#',' xlink:href="#');
    return {key:themeId+'/'+periodId,theme:theme.name,period:cal.periods[i].name,title,background,ink,date,svg};
  }
  // 每个节日有独立的场景，晨、昼、夕、夜改变天体、亮灯、云层和环境颜色。
  const festivePalette = {
    coral:  'ffede4 ffb396 ffe3aa 772f31 804948 74203b c54439',
    rose:   'ffedf2 f6b0c2 ffdecb 632443 82435d 652550 d76078',
    jade:   'e4f5e8 98d4ba e8efb3 1a493a 376352 164a46 4a9a67',
    violet: 'f4edff c6b2ed ffceca 4d3265 684982 352660 8160b3',
    blue:   'e5f2ff 8ccbe7 ffe5c2 283d62 455a76 143766 337fb6',
    orange: 'fff1d9 fdb563 ffd89c 65311d 794934 692836 ca6539',
    mint:   'e0f6f1 8dd8d4 f8e3bd 164846 35635e 114857 2b8c8b',
    ice:    'e9f3ff 9fbee2 f5dadd 233c5f 405a73 21335b 5475ac'
  };
  function blend(one,two,f) {
    const a=one.replace('#',''),b=two.replace('#','');
    return '#'+[0,2,4].map(k=>Math.round(parseInt(a.slice(k,k+2),16)*(1-f)+parseInt(b.slice(k,k+2),16)*f).toString(16).padStart(2,'0')).join('');
  }
  const holidayMood = {
    'new-year':'blue','spring-eve':'coral','spring-festival':'coral',lantern:'rose',
    valentine:'rose','womens-day':'violet',qingming:'jade',labour:'blue',children:'mint',
    'dragon-boat':'mint',qixi:'violet',teachers:'orange','mid-autumn':'blue',national:'coral',
    'double-nine':'orange',halloween:'violet',solstice:'ice','christmas-eve':'ice',
    christmas:'mint','year-end':'blue'
  };
  function lighting(id,i){
    const [paper,top,horizon,title,date,plum,accent]=festivePalette[holidayMood[id]].split(' ').map(v=>'#'+v);
    const dark=i===0||i>=6;
    const left=[blend(plum,'12192f',.58),blend(paper,'ffe6b8',.53),paper,blend(paper,'ecfcff',.37),blend(paper,'f9e2b3',.46),
      blend(paper,'ffd1c2',.55),blend(plum,'212043',.24),blend(plum,'171934',.52)][i];
    const zenith=[blend(plum,'090f2b',.69),blend(top,'f6ac95',.55),top,blend(top,'7ac7f2',.5),
      blend(top,'ffe688',.27),blend(top,'e17e8d',.68),blend(plum,'222e68',.45),blend(plum,'101b48',.52)][i];
    const bottom=[blend(accent,'19275a',.63),'#fff1ba',horizon,blend(horizon,'b8f3fa',.62),
      blend(horizon,'ffdb7f',.4),'#ffbb7c',blend(accent,'ed9095',.28),blend(accent,'383363',.52)][i];
    const far=blend(accent,bottom,dark?.24:.5),mid=blend(accent,plum,dark?.55:.14);
    return {i,dark,far,mid,accent,light:dark?'#ffd886':'#fff7d8',
      edge:dark?blend(plum,'11112d',.51):blend(plum,accent,.42),
      shadow:dark?blend(plum,'090d21',.62):plum,
      water:blend(mid,bottom,.44),tint:dark?'#f6cd8c':'#fff9dc',
      palette:[left,zenith,bottom,dark?'#fff8eb':title,dark?'#f2e3e2':date].map(c=>c.slice(1)).join(' ')};
  }
  function skyFor(id,e) {
    const {i,dark,shadow}=e;
    const twilight = i===5;
    let stars=dark?use('stardust'):'';
    if(i===0)stars+=line('M189 29 206 15 231 21 251 11','#e6edff',.65,.45)+
      [[189,29],[206,15],[231,21],[251,11]].map(([x,y])=>dot(x,y,1.3,'#fff7d8')).join('');
    if(i===7)stars+=path('M194 34 261 0 196 36Z','#fff4d5',.48)+use('spark',195,35,.8,'#fff1c1');
    if(id==='qingming')return stars+list(32,k=>pos(188+(k*47+i*11)%230,7+(k*13)%88,1,
      line('M0 0l-4 8',dark?'#bcecf5':'#558f89',.95,.45)));
    if(id==='mid-autumn'||id==='qixi')return stars;
    if(dark&&['new-year','spring-festival','year-end','national'].includes(id))return stars;
    if(id==='spring-eve'&&dark)return stars+moon(206,43,10);
    if(dark&&['valentine','children','dragon-boat','womens-day'].includes(id))return stars+moon(207,19,10);
    if(dark)return stars+(i===6?moon(229,25,13):i===7?moon(365,23,11):moon(294,31,10));
    if(i===1)return sun(225,52,21,'#ffaf68')+path('M196 48h67l-43 3Z','#fff4d7',.8);
    if(i===2)return clouds(195,28,.94)+use('flock',257,12,.55,shadow,.8);
    if(i===3)return clouds(201,37,.65)+sun(260,19,12,'#ffffec');
    if(twilight)return sun(243,46,27,'#fff5b4')+use('swift',209,16,.65,shadow);
    return sun(222,31,17)+clouds(230,17,.76);
  }
  function confetti(e,x=189) {
    const colors=e.dark?['#fff7cb','#ffc240','#ff747e']:['#d64942','#f19a23','#388396'];
    return list(21,k=>pos(x+(k*29+e.i*11)%210,8+(k*17+e.i*9)%56,1,
      k%3===1?dot(0,0,1.6,colors[k%3]):rect(0,0,2,5,colors[k%3],.7),k*37+e.i*14));
  }
  function celebration(e,x=215,y=37) {
    if(!e.dark&&e.i!==5)return confetti(e);
    return fireworks(x+e.i*3,y,[19,15,17,21,24,17,26,22][e.i],'#ffcf6f',e.i*7)+
      fireworks(376,17+(e.i*7)%21,17,'#ffd38d',e.i*3)+use('spark',278,13,.87,'#ffe9a0');
  }
  function sparkle(x,y,s,c){
    return pos(x,y,s,path('M0-10 2.7-3 10-3 4 1.5 6.5 9 0 5-6.5 9-4 1.5-10-3-2.7-3Z',c));
  }
  function bowl(x,y,s,body,trim,food){
    return pos(x,y,s,rect(-14,18,28,6,trim,2)+path('M-38 0Q-34 23 0 23T38 0Z',body)+
      oval(0,0,38,8,trim)+oval(0,0,35,6,'#fcd892')+food+path('M-37 0Q0 11 37 0L34 7Q0 18-34 7Z',body)+
      line('M-34 7Q0 18 34 7',trim,2));
  }
  function dumpling(x,y,s,a){
    return pos(x,y,s,path('M-15 3Q-13-12-5-11Q0-15 6-10Q15-10 16 3Q0 10-15 3Z','#fff5d7')+
      line('M-10-1l3-8m2 6 3-7M2-4l2-5m3 7 1-5','#eac292',1.7),a);
  }
  function gifts(x,y,s,c,ribbon){
    return pos(x,y,s,rect(-14,-21,28,21,c,1.8)+rect(-16,-23,32,6,c,1)+
      rect(-3,-23,6,23,ribbon)+line('M-14-17h28','#541730',1.5,.26)+
      line('M0-23C-17-41-15-21 0-23 17-41 15-21 0-23',ribbon,2.4));
  }
  const festivalPaint = {
    'new-year'(e) {
      const {i,far,mid,shadow,light,dark}=e;
      const clock=dot(0,0,19,'#473750')+dot(0,0,16.6,'#fff0c4')+
        radial(12,()=>line('M0-14v1.8','#aa7641',1.35))+
        pos(0,0,1,line('M0 1V-9','#392848',2.25),-(cal.periods[i].start%12)*30)+
        line('M0 1V-13','#432948',1.45)+dot(0,0,2,'#bb4f47');
      return city(far,mid,light,dark)+lake(e.water,e.tint)+celebration(e,209,35)+
        rect(298,34,44,63,shadow)+path('M290 35 307 21 320 5 332 21 350 35Z',mid)+
        line('M295 34h51m-49 41h45','#f6bd67',3)+dot(320,7,3,'#ffd880')+pos(320,54,1,clock)+
        list(4,k=>rect(305+9*k,80,4,14,light,2))+
        path('M104 104 180 98 203 78 253 94 311 90 354 96 400 77V104Z',shadow)+
        list(10,k=>dot(203+20*k,86+(k*7)%14,1.5,'#ffdc86'));
    },
    'spring-eve'(e) {
      const {i,far,mid,edge,light,shadow}=e;
      return hills(far,mid,edge)+roof(260,74,.7,mid,shadow,light)+
        (e.dark?fireworks(256,26,15,'#ffcd6f',i*11):'')+
        rect(377,-88,8,170,shadow)+rect(387,-88,15,170,shadow)+
        lantern(359,26,.86)+lantern(323,16,.52)+path('M120 104C202 101 202 73 400 74V104Z','#9e3536')+
        steam(268,63,'#fff9dc')+bowl(269,73,.99,'#faf3cf','#338394',
          dumpling(-20,-3,.84,-18)+dumpling(0,-10,1,2)+dumpling(19,-3,.83,18)+dumpling(-3,0,.87,-9))+
        rect(313,85,45,11,'#f55432',1)+dot(339,90,4,'#ffd770')+
        dot(358,75,11,'#ff992b')+dot(378,80,12,'#ffc041')+use('autumn-leaf',356,65,1.3,'#41804a')+
        use('autumn-leaf',375,68,1.3,'#337549');
    },
    'spring-festival'(e) {
      const {far,mid,shadow,light,i}=e;
      return hills(far,mid,shadow)+celebration(e,208,34)+roof(250,95,.78,mid,shadow,light)+
        roof(330,101,1.23,'#c23630',shadow,light)+roof(393,97,.76,'#bd322d',shadow,light)+
        path('M248 -10Q314 -4 400 -29V14Q351 11 299 4L272 -2 255 -3Z',shadow)+
        lantern(295,22,.69,'#d52223','#ffcc56')+lantern(352,31,1.27,'#d82322','#ffb742')+
        line('M400 29Q379 32 366 52L350 64m34-26 3 22',shadow,2.6)+
        flower(379,40,8,'#fa777c')+flower(366,52,6,'#ffa2a2')+flower(389,28,7,'#ffa8a2')+
        flower(387,59,5,'#ff6580')+path('M133 104Q218 96 295 104M339 104Q369 90 400 91V104Z',shadow)+
        list(8,k=>use('autumn-leaf',190+(k*31+i*13)%193,34+(k*19+i*7)%63,.64,'#ffd061'));
    },
    lantern(e) {
      return hills(e.far,e.mid,e.edge)+lake(e.water,e.tint)+arch(242,84,.73,e.edge,e.shadow)+
        list(7,k=>{const x=189+31*k,y=9+(k*23+e.i*7)%57;return rect(x,y,8,11,'#ff8e35',2)+rect(x+2,y+4,4,7,'#ffe190',1)})+
        lantern(356,25,.91,'#ee524c','#ffa82f')+lantern(388,17,.51)+
        path('M229 104Q308 79 400 76V104Z',e.shadow)+
        pos(295,56,1,oval(-10,-14,6,17,'#fff1cb')+oval(8,-16,6,19,'#fff6dd')+
          oval(-10,-14,2.5,12,'#f4ac9d')+oval(8,-16,2.5,13,'#f4ac9d')+
          oval(0,7,23,21,'#fff4be')+dot(-10,5,2,'#5c3541')+dot(10,5,2,'#5c3541')+
          oval(-15,11,4,2.5,'#f09885')+oval(15,11,4,2.5,'#f09885')+
          line('M-4 10q4 5 8 0','#ac5555',1.3)+rect(-12,25,24,4,'#e94b3f',2))+
        bowl(352,81,.8,'#fff9db','#d65b40',list(5,k=>dot(-23+k*12,-3-(k%2)*6,8,'#fffce8')));
    },
    valentine(e) {
      const heart=c=>path('M0 25C-7 14-29 7-28-10-27-27-9-28 0-16 10-28 27-27 28-10Q30 5 0 25Z',c)+
        path('M-21-11Q-20-19-11-19L-19-6Z','#fff3ef',.58);
      return city(e.far,e.mid,e.light,e.dark)+path('M71 104C202 102 227 69 400 84V104Z',e.edge)+
        [[255,41,.64,'#e75472'],[354,33,.8,'#ff8e79'],[302,33,1.1,'#ec3d65']].map(([x,y,s,c],k)=>
          line(`M${x} ${y+10}Q${x-12} 71 306 92`,e.shadow,1.35)+
          pos(x,y,s,heart(c),[-12,8,1][k]+(e.i-4)*1.9)).join('')+
        gifts(304,98,.89,'#ffeee0','#ed4063')+confetti(e,194);
    },
    'womens-day'(e) {
      return hills(e.far,e.mid,e.edge)+list(16,k=>pos(307,98,1,
        path('M0 0Q-29-33 0-77 14-32 0 0',k%2?'#296c60':'#4f956d'),k*8-60))+
        [[258,45,19],[349,42,22],[285,28,20],[318,23,19],[313,53,25],[280,62,16],[362,65,12]].map(([x,y,r],k)=>
          flower(x,y,r,['#fff2cf','#ed6075','#ffa76d','#fffbe7','#ff7887','#ffbf46','#f57172'][k],'#a3533f',8)).join('')+
        path('M259 61 308 80 361 58 343 104H278Z','#fff2ce')+path('M259 61 338 95 342 104H275Z','#e6b578')+
        line('M277 90h68M310 90q-35-26-22-6Q303 99 310 90q31-28 21-7-6 10-21 7','#b73c5c',4)+
        list(8,k=>use('autumn-leaf',186+(k*27+e.i*11)%200,32+(k*26)%63,.8,'#f58d92'));
    },
    qingming(e) {
      return hills(e.far,e.mid,e.edge)+lake(e.water,e.light)+arch(253,84,.86,e.edge,e.shadow)+
        willow(399,-3,1,e.shadow,e.edge)+willow(375,-6,.78,e.shadow,e.mid)+
        path('M227 104Q296 83 395 84L404 104Z',e.edge)+
        pos(315,48,.91,line('M0-15V40','#75543e',1.9)+
          path('M-37 3Q0-29 37 3L18 6 0 3-18 6Z','#e79157')+
          path('M-16 5Q0-28 16 5L0 3Z','#fff1cf')+line('M0-12-24 5M0-12 24 5','#fff3b0',1))+
        use('swift',204,33,.71,e.shadow)+use('swift',228,19,.5,e.shadow);
    },
    labour(e) {
      const beam=line('M0 80V5H8V80M-69 5H41V12H-69ZM0 5V-5L-52 5M8 5V-5L35 5',e.dark?'#eca957':e.shadow,2)+
        list(8,k=>pos(0,k*9+10,1,line('M0 0 8 9M8 0 0 9',e.shadow,1.3)))+
        line('M-50 12V'+(25+e.i*2),e.shadow,1.4)+rect(-64,25+e.i*2,28,6,'#f99826',.6)+
        rect(24,6,15,12,'#e48036',1)+rect(27,7,8,5,'#fff1b3',1);
      return city(e.far,e.mid,e.light,e.dark)+pos(340,14,1,beam)+path('M75 104C201 103 277 67 400 78V104Z',e.shadow)+
        pos(266,78,1,radial(10,()=>rect(-4,-24,8,10,'#91afb8',1))+dot(0,0,19,'#91afb8')+dot(0,0,10,e.shadow))+
        path('M290 86Q292 52 324 52T359 86Z','#fab431')+rect(284,83,82,8,'#e68916',4)+
        rect(319,49,13,30,'#ffd255',3)+line('M303 75q3-11 9-13','#ffe995',3);
    },
    children(e) {
      const ferris=dot(0,0,39,'#fff7dc',.3)+line('M-28 52 0 0 28 52','#d74f4a',5)+
        line('M0-38A38 38 0 1 1-.01-38Z','#fb674f',2.4)+
        radial(10,k=>line('M0 0V-38','#fdf6cf',1.6)+dot(0,-38,6.5,['#fd8e38','#fc646c','#357ca3'][k%3])+dot(0,-38,3.5,'#fff6bf'),e.i*11)+
        dot(0,0,8,'#e64e50')+dot(0,0,4,'#ffd35c');
      return hills(e.far,e.mid,e.edge)+pos(315,50,.94,ferris)+
        use('balloon',216,39,.56,'#f74e75')+use('balloon',378,19,.41,'#ffab25')+
        path('M142 104Q203 96 244 95T400 90V104Z','#89b660')+
        rect(211,75,50,25,'#fff4ce')+rect(220,74,8,26,'#fa7360')+rect(244,74,8,26,'#fa7360')+
        path('M204 76 237 53 269 76Z','#fa6350')+path('M222 76 237 53 249 76Z','#ffd658')+
        confetti(e);
    },
    'dragon-boat'(e) {
      const head=path('M0 0Q-9-11-3-26L-19-40-15-26-27-31-21-16-32-15-24-1-10-5-15 7Z','#cb4331')+
        path('M0 6Q24 1 21-13L33-11 40-19 35-24 20-22Q0-40-10-18L-6-8H1L-11-3Z','#f89b26')+
        path('M-3-25-6-39 0-33 5-43 6-29 19-33 14-24Z','#ffcc4b')+
        dot(10,-18,6,'#fff4d9')+dot(11,-18,3.2,'#34303c')+dot(32,-19,1.8,'#9c4036')+
        line('M20-12Q41 1 51-18M24-11Q44 3 47 7','#fdbd3f',1.7);
      return hills(e.far,e.mid,e.edge)+lake(e.water,'#f1ffea')+
        path('M218 61Q279 83 349 62L330 87H243Z','#d64a28')+
        path('M223 68Q276 83 343 69L335 79Q280 93 233 78Z','#ffb532')+
        list(6,k=>pos(248+15*k,71,.82,line('M0-7 9 23','#794235',2.6)+rect(6,16,6,12,'#ffdc84',1.5),e.i%2?6:-8))+
        pos(332,66,1,head)+line('M282 66V25',e.shadow,1.7)+
        path('M281 25Q263 16 243 25L255 32 244 40Q262 34 281 43Z','#e43e38')+
        dot(266,30,4.5,'#ffd563')+path('M112 104Q163 101 234 96T344 90Q380 83 400 95V104Z',e.mid)+
        list(6,k=>pos(215+k*32,89+(k*7)%15,1,line('M0 0q6-6 15 0','#d4ffe2',1.7)));
    },
    qixi(e) {
      const bridge=path('M174 104Q270 5 405 86V101Q277 23 187 104Z',e.edge);
      return (e.dark?'':sun(318,33,40,'#fff1e4'))+hills(e.far,e.mid,e.mid)+lake(e.water,e.light)+
        bridge+list(14,k=>use('swift',191+15*k,n(49+.003*(k*17-120)**2),.74,e.shadow))+
        path('M141 104Q180 100 219 86L272 104M316 104Q369 87 400 72V104Z',e.shadow)+
        line('M243 25Q291 70 345 20',e.dark?'#ffe4bb':'#c1597a',1.7)+
        [[244,24],[345,20]].map(([x,y])=>dot(x,y,15,'#ffd786',.3)+
          use('spark',x,y,2.5,e.dark?'#fff8ba':'#e86d67')).join('')+
        list(9,k=>use('spark',213+k*21,12+(k*19+e.i*7)%28,.63,e.light))+
        pos(294,32,.55,path('M0 10C-25-3-7-17 0-6 10-17 24-3 0 10','#f56179'));
    },
    teachers(e) {
      const pencil=c=>rect(-4,-55,8,67,c,1.2)+path('M-4-55 0-69 4-55Z','#efbd7f')+path('M-1.4-64 0-69 1.4-64Z','#293141');
      return hills(e.far,e.mid,e.edge)+rect(195,91,205,13,e.shadow)+
        book(223,78,1.68,'#a34032')+book(233,64,1.61,'#347776')+book(227,50,1.57,'#efa23e')+
        oval(258,38,13,13,'#d74631')+oval(270,38,13,13,'#e95634')+
        path('M264 28Q257 14 249 22Q255 28 264 28M264 28Q267 9 280 16Q273 28 264 28','#537544')+
        pos(337,82,.94,pencil('#ed5a34'),-24)+pos(342,83,1,pencil('#f9bd3e'),0)+pos(347,80,.88,pencil('#5f9e90'),19)+
        path('M318 53H366L360 91H325Z','#327f84')+rect(317,51,50,6,'#efd378',2)+
        flower(342,72,11,'#fff4d4')+use('spark',291,19,1,e.light);
    },
    'mid-autumn'(e) {
      const rabbit=oval(0,0,15,18,'#fff6e4')+dot(-6,-20,12,'#fff6e4')+
        pos(-11,-39,.95,oval(0,0,4,15,'#fff6e4')+oval(0,0,1.7,11,'#f6b697'),-8)+
        pos(0,-39,.95,oval(0,0,4,15,'#fff6e4')+oval(0,0,1.7,11,'#f6b697'),17)+
        dot(-13,-20,1.8,'#613e38')+dot(13,8,6,'#fff');
      const cake=oval(0,0,22,10,'#bd6232')+rect(-22,-8,44,9,'#bd6232')+
        oval(0,-8,23,10,'#ffc966')+oval(0,-8,17,7,'#d07637')+oval(0,-8,12,5,'#ef9d40')+
        pos(0,-8,.7,group('scale(1 .5)',flower(0,0,10,'#ffdb7a')));
      return sun(267,43,34,e.dark?'#ffe693':'#ffbd5f')+
        dot(254,31,7,'#f8d78c',.55)+dot(266,25,3,'#e69950',.2)+
        use('puff',188+e.i*6,45,.95,e.light,.83)+use('puff',288-e.i*4,24,.72,e.light,.92)+
        path('M135 104C202 103 207 66 241 79T335 66L400 49V104Z',e.mid)+
        path('M147 104Q236 90 249 95T304 84Q347 75 400 72V104Z',e.edge)+
        pos(335,70,1.1,rabbit)+pos(289,90,1,cake)+
        line('M400 6Q383 11 362 43M384 19l-25 1',e.shadow,2.8)+
        [[371,30],[360,21],[381,17],[365,43],[395,10]].map(([x,y])=>flower(x,y,6,'#ffb334')).join('');
    },
    national(e) {
      const gate=rect(-59,-18,118,19,'#ab2f25')+rect(-45,-38,90,20,'#d8432a')+
        list(9,k=>rect(-42+k*10,-34,4,13,'#832832'))+
        path('M-62-44Q-47-40-38-51H38Q47-40 62-44L53-36H-53Z','#ed8e21')+
        path('M-70-24Q-58-20-51-27H51Q58-20 70-24L61-17H-61Z','#fbb93e')+
        line('M-51-37H51M-59-17H59','#803821',2.4)+
        list(5,k=>pos((k-2)*20,0,k===2?1:.72,path('M-6 1V-6A6 6 0 0 1 6-6V1Z','#641f28')))+
        list(4,k=>pos([-53,-42,42,53][k],-32,1,line('M0 1V-25',e.shadow,1)+path('M0-25 10-21 0-16Z','#ea3723')));
      return hills(e.far,e.mid,e.edge)+celebration(e,210,34)+
        path('M120 104Q191 99 245 87H400V104Z','#9d302b')+
        pos(309,89,1.12,gate)+path('M166 104Q221 87 272 104M322 104Q357 80 403 89V104Z','#cb432e')+
        list(14,k=>flower(198+16*k,95+(k*17)%11,4+k%3,k%2?'#ffc239':'#ff793f'));
    },
    'double-nine'(e) {
      return peaks(e.far,e.light,e.mid)+hills(e.far,e.mid,e.edge)+
        roof(311,49,.94,e.mid,e.shadow,e.light)+roof(311,67,1.13,e.mid,e.shadow,e.light)+
        path('M140 104Q246 97 281 68T388 78L400 58V104Z',e.edge)+
        path('M218 104Q230 84 302 79T308 66Q371 74 324 81T255 104Z','#ecc690')+
        use('canopy',376,23,1.25,'#d45026')+use('canopy',351,49,.84,'#fa9629')+
        list(8,k=>flower(304+k*14,90+(k*5)%15,9+k%3,k%2?'#f6b839':'#ffdc6d','#c26726',12));
    },
    halloween(e) {
      const bat=path('M-19-6Q-12-10-4-2L-3-8 0-4 4-8 4-2Q14-10 19-6 12-4 13 3 4 0 0 8-6 0-13 3-12-4-19-6Z',e.shadow);
      const pumpkin=rect(-2,-21,5,14,'#625331',2)+oval(0,0,23,17,'#dd541b')+
        oval(0,0,17,17,'#f67522')+oval(0,0,9,17,'#ff9826')+
        path('M-14 0-10-8-4 0ZM14 0 10-8 4 0ZM-12 4H-6V7H-3V4H5V7H8V4H12Q0 20-12 4Z',e.dark?'#fff185':'#552438');
      return hills(e.far,e.mid,e.edge)+
        list(3,k=>pos(298+k*31,84,[.71,1.04,.86][k],rect(-14,-47,28,54,e.shadow)+
          path('M-20-47 0-76 20-47Z',e.shadow)+rect(-6,-38,11,17,'#ffb02f',5)+rect(-1,-38,2,18,e.shadow)))+
        path('M114 104 188 98 288 78 358 84 400 55V104Z',e.shadow)+pos(269,78,1.2,pumpkin)+pos(225,88,.74,pumpkin)+
        pos(248,30,.71,bat,13)+pos(205,52,.41,bat,-17)+pos(378,17,.63,bat,9);
    },
    solstice(e) {
      return peaks(e.far,e.light,e.mid)+pineRow(202,85,e.edge)+snowfield(e.snowColors)+
        use('snow-fir',369,12,1.66,e.shadow)+use('snow-fir',391,43,1.16,e.shadow)+
        rect(191,95,209,9,e.edge)+steam(292,45,e.light)+steam(321,48,e.light)+
        line('M316 67 363 14M324 68 371 17','#a3562f',3)+
        bowl(298,64,1.3,'#eba054','#ad412e',dumpling(-22,-4,.8,-32)+dumpling(4,-8,1,13)+
          dot(24,-1,9,'#fffcde')+dot(-6,0,9,'#fff6db')+dot(10,0,7,'#f39996'))+snow();
    },
    'christmas-eve'(e) {
      const reindeer=oval(0,0,14,7,'#925332')+line('M9-3 17-13','#925332',6)+
        oval(19,-14,7,4.6,'#a7633d')+dot(26,-15,2.5,'#ec3930')+dot(19,-16,1,'#241b21')+
        line('M14-16 10-27M11-22l-7-3M16-17l5-11m-2 6 6-3M-10 2-18 8-22 7M-3 3l-9 10M10 2l6 7 9-1M5 3l5 8 7 1','#6d3a2e',2.4);
      return peaks(e.far,e.light,e.mid)+pineRow(199,87,e.edge)+snowfield(e.snowColors)+
        use('snow-fir',367,46,1.09,e.shadow)+use('snow-fir',389,22,1.55,e.shadow)+
        pos(266,50,1,gifts(-16,-4,.84,'#27926b','#ffd980')+
          path('M-37-9Q-30-5 2-8 20-6 25-14 23 9-4 9H-22Z','#d93438')+
          line('M-27 14H9Q23 14 27 6M-23 9V13M5 8V13','#fff0a3',2)+
          line('M19-4Q39 4 67-3T100-9','#f2b752',1.4)+pos(55,-2,.83,reindeer)+pos(92,-9,.8,reindeer),-9)+snow();
    },
    christmas(e) {
      const tree=rect(-6,-8,12,10,'#803b2d')+
        path('M0-82-22-47-13-49-32-26-20-28-42-2Q0 8 42-2L20-28 32-26 13-49 22-47Z','#147451')+
        path('M0-82 0 3 42-2 20-28 32-26 13-49 22-47Z','#0d5646')+
        path('M-21-48-10-66-4-62 1-65 7-62 11-65 22-48 6-52-8-47Z','#259363')+
        line('M-16-56Q1-45 16-56M-25-34Q0-19 25-35M-35-12Q0 4 35-12','#ffdb6d',1.8)+
        sparkle(0,-81,1,'#ffbb2a')+dot(0,-81,14,'#ffe776',.19)+
        [[-12,-55],[10,-45],[4,-61],[-14,-32],[0,-24],[23,-32],[21,-14],[-25,-16],[-8,-9]].map(([x,y],k)=>
          dot(x,y,4.2,k%3===0?'#fc4d3a':k%3===1?'#ffcf63':'#fff3df')+dot(x-1,y-1,1,'#fff')).join('');
      return hills(e.far,e.mid,e.edge)+pineRow(192,90,e.shadow)+pineRow(337,88,e.shadow)+snowfield(e.snowColors)+
        pos(313,94,1,tree)+gifts(266,98,.88,'#dd3e3f','#fff3c4')+gifts(365,98,1.06,'#be3a29','#ffd153')+
        gifts(340,102,.63,'#fdac22','#fffac2')+snow();
    },
    'year-end'(e) {
      return city(e.far,e.mid,e.light,true)+lake(e.water,e.light)+
        celebration(e,211,39)+fireworks(295,25,21,'#ffe173',e.i*11)+
        path('M302 81 317 47 321 9 327 47 342 81H331Q322 54 312 81Z',e.shadow)+
        dot(321,42,8,'#f07056')+dot(321,19,4,'#ffc165')+rect(305,58,32,4,'#f5a25e',1.4)+
        line('M321 8V3M309 69H335',e.shadow,2)+
        line('M311 85h20m-29 5h38m-25 4h14m-21 4h25','#ffd48a',1.7)+
        path('M100 104Q165 102 224 92L281 104ZM342 104 400 86V104Z',e.shadow);
    }
  };
  function festival(theme,i) {
    const e=lighting(theme.id,i);
    return [theme.name,e.palette,()=>skyFor(theme.id,e)+festivalPaint[theme.id](e)];
  }

  const darkPicture=(node?require('./dark.js'):root.HomeDarkArt)({
    list, path, line, rect, dot, oval, group, pos, radial, use, moon, snow, fireflies, flower, hills, lake, sail,
    pineRow, city, arch, willow, peaks, cat, roof, book, fireworks, blend, holidayMood, festivalPaint, frame
  });
  const api={render,frame};
  if(node)module.exports=api;
  else root.HomeArt=api;
})(globalThis);
