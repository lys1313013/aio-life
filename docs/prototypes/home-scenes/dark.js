/* 深色问候栏。与浅色版共用矢量图元，分别绘制天光、景物和局部光源。 */
(function(root){
  'use strict';
  function createDarkArt({
    list, path, line, rect, dot, oval, group, pos, radial, use, moon, snow, fireflies, flower, hills, lake, sail,
    pineRow, city, arch, willow, peaks, cat, roof, book, fireworks, blend, holidayMood, festivalPaint, frame
  }){
    // 同一主题的右侧底色和字色全天稳定。天光随时段在左侧移动，亮点避开两个文字框。
    // 底色、天顶、地平线、天空中段、前景阴影、标题、日期。
    const colors={
      blue:   '111e35 102347 536da5 2d426a 0e192b f6efdc cedcf4',
      coral:  '2c1927 311c37 a45353 552134 230f22 ffedda e6cbbe',
      rose:   '2a192e 321e42 a84b75 632f52 25112d ffeee5 f0cddd',
      violet: '201b37 231941 8964b0 443067 17132d fbf1ff d4ceef',
      jade:   '11272a 133238 47917d 245653 0b1d25 e5f7ee c4e3da',
      mint:   '102732 142e4a 3894a3 194666 102333 e3f5ef bdd9df',
      orange: '2b1b20 321e2b b76c43 633541 241322 ffeedd e7cbbf',
      ice:    '131f37 1c254d 6797c8 304d7a 101832 eff6ff c2d7ee'
    };
    const mood={spring:'jade',summer:'mint',autumn:'orange',winter:'ice',...holidayMood};
    const halo=(x,y,r)=>dot(x,y,r,'url(#halo)');
    const lamp=(x,y,r=2)=>halo(x,y,r*5)+dot(x,y,r,'#ffda88');
    const orb=(x,y,r,c='#ffd493')=>halo(x,y,r*1.9)+dot(x,y,r,c);
    const mist=(x,y,s=1)=>use('puff',x,y,s,'#98b9d6',.24);
    const meteor=(x,y,s)=>pos(x,y,s,path('M0 0 57-28 2 2Z','#fff0cc',.38)+use('spark',0,0,.82,'#fff5d9'));
    const ridge=(e)=>hills(e.far,e.mid,e.edge);
    const ripples=(x,y,c)=>list(6,k=>rect(x-(k*5)%13-4,y+k*3,7+k*7%19,1.3,c,.6,.9-k*.1));
    const windows=(x,y,count)=>list(count,k=>rect(x+k*8,y,5,6,k%3===1?'#d48862':'#ffda82',.8));
    const train=(x,y)=>pos(x,y,1,rect(0,0,47,17,'#ae3f50',2)+rect(0,2,47,10,'#262238',1)+
      windows(2,4,6)+line('M0 14H47','#f09660',1.4)+rect(3,17,40,3,'#14162e'));
    const fogSnow=['#49698b','#364f72','#263957'];
    function environment(id,i){
      const [background,top,horizon,base,shadow,ink,date]=colors[mood[id]].split(' ').map(v=>'#'+v);
      const tint=['#303573','#ff9a68',horizon,horizon,'#f5b461','#ff6c56','#914ca0','#294289'][i];
      const glow=blend(horizon,tint,[.68,.48,0,0,.32,.55,.34,.63][i]);
      const middle=blend(base,tint,[.2,.16,0,0,.11,.19,.2,.19][i]);
      const far=blend(middle,glow,.41),mid=blend(middle,shadow,.33);
      return {i,dark:true,background,top,glow,middle,shadow,ink,date,far,mid,edge:blend(mid,shadow,.53),
        water:blend(mid,'#155982',.46),light:'#f8c979',tint:'#fcd087',snowColors:fogSnow};
    }
    function sky(e){
      const {i,glow,middle,top,background}=e;
      const x=[74,121,94,94,64,88,103,82][i],y=[64,103,83,83,80,102,77,63][i];
      return `
      <radialGradient id="sky" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="194" gradientTransform="translate(0 ${y*.4}) scale(1 .6)">
        <stop stop-color="${glow}"/><stop offset=".46" stop-color="${middle}"/><stop offset=".83" stop-color="${top}"/><stop offset="1" stop-color="${background}"/>
      </radialGradient>
      <radialGradient id="halo"><stop stop-color="#ffd36d" stop-opacity=".47"/><stop offset="1" stop-color="#ff9d45" stop-opacity="0"/></radialGradient>
      <linearGradient id="beam"><stop stop-color="#ffeab8" stop-opacity="0"/><stop offset="1" stop-color="#ffe8a3" stop-opacity=".55"/></linearGradient>
      <linearGradient id="water" x2=".1" y2="1"><stop stop-color="#28788c"/><stop offset="1" stop-color="#133b58"/></linearGradient>`;
    }

    // 节日保留各自的标志性景物。清明用雨幕，七夕、中秋把主光源留给星桥和月亮。
    function festivalSky(id,e){
      const {i}=e;
      if(id==='qingming')return list(38,k=>pos(188+(k*47+i*11)%227,7+(k*13)%88,1,
        line('M0 0l-4 8','#a7dbdd',.85,.47)))+mist(245,16,.95);
      if(id==='mid-autumn'||id==='qixi')return i===7?meteor(213,18,.55):'';
      if(i===0)return line('M194 23 211 8 232 15 249 3','#bbcdee',.65,.6)+
        [[194,23],[211,8],[232,15],[249,3]].map(([x,y])=>use('spark',x,y,.44,'#ffefc1')).join('');
      if(i===7)return meteor(206,26,.93)+meteor(341,7,.46);
      if(['new-year','spring-eve','spring-festival','national','year-end'].includes(id))return i===1||i===5?mist(252,6,.92):'';
      if(id==='children'||id==='lantern')return i===6?moon(263,10,8):mist(220+i*7,8+i,.66);
      if(i===1)return orb(222,49,13,'#f5a469')+mist(195,43,.77);
      if(i===4)return mist(212,16,.8)+mist(339,5,.63)+use('flock',211,8,.6,e.shadow);
      if(i===5)return orb(227,44,17,'#ffab68')+line('M201 47h43m-27 5h32','#ffc18c',1.4,.6);
      return i===6?moon(211,18,11):i===2?mist(194,24,.82)+use('swift',232,12,.66,e.shadow):mist(208,15,.56);
    }
    function yearEnd(e){
      const k=e.i-2;
      return city(e.far,e.mid,e.light)+lake(e.water,'#80acc7')+
        halo(301,21,30)+fireworks(297,22,20+k,'#ffcd74',23+k*11)+fireworks(242+k*4,29-k*2,12,'#ff9474',15-k*5)+
        fireworks(377,16+k,13,'#88ddee',27+k*9)+
        list(8,j=>use('spark',222+(j*41)%156,5+(j*13)%32,.45+j%2*.26,'#ffebbf',.89))+
        path('M302 81 317 47 321 9 327 47 342 81H331Q322 54 312 81Z',e.shadow)+
        line('M321 8V3M309 69H335',e.shadow,2)+halo(321,42,16)+dot(321,42,8,'#f27057')+
        halo(321,19,12)+dot(321,19,4,'#ffc165')+rect(305,58,32,3,'#f5a25e',1.4)+
        line('M311 85h20m-29 5h38m-25 4h14m-21 4h25','#ffd48a',1.7)+
        path('M100 104Q165 102 224 92L281 104ZM342 104 400 86V104Z',e.shadow);
    }
    const lights={
      'new-year':()=>halo(320,54,37)+halo(320,7,14),
      'spring-eve':()=>halo(359,26,24)+halo(323,16,14)+halo(272,69,25),
      'spring-festival':()=>halo(295,22,19)+halo(352,31,29),
      lantern:e=>halo(356,25,22)+list(7,k=>halo(193+31*k,14+(k*23+e.i*7)%57,11)),
      valentine:()=>halo(304,90,16)+use('spark',282,14,.94,'#ffeda7'),
      'womens-day':()=>list(5,k=>lamp(222+k*37,22+(k*19)%35,1.2)),
      qingming:()=>lamp(318,51,2.5)+ripples(219,83,'#9dbfab'),
      labour:()=>lamp(341,10,2.4)+halo(371,24,13),
      children:e=>pos(315,50,.94,radial(10,()=>halo(0,-38,12),e.i*11)),
      'dragon-boat':()=>halo(343,48,11)+ripples(250,87,'#f1c478'),
      qixi:()=>halo(244,24,26)+halo(345,20,26)+ripples(299,81,'#c4a7db'),
      teachers:()=>halo(291,19,20)+lamp(219,47,1.7),
      'mid-autumn':()=>halo(267,43,44)+use('spark',222,17,.83,'#ffe6ac'),
      national:()=>list(9,k=>rect(262+k*11.2,54,3,8,'#ffb348',.6,.95)),
      'double-nine':()=>halo(311,43,26)+list(4,k=>lamp(248+k*14,94-k*5,1.55)),
      halloween:()=>halo(269,78,23)+halo(225,88,16)+halo(329,48,20),
      solstice:()=>halo(292,53,32)+halo(321,56,17),
      'christmas-eve':()=>list(9,k=>lamp(192+6*k,73-2*k,1+k%2*.5)),
      christmas:()=>halo(313,13,20)+halo(301,39,12)+halo(336,62,14)+halo(288,78,16)
    };
    function holiday(id,e){
      if(id==='year-end')return yearEnd({...e,far:'#365483',mid:'#1b3964',water:'#174066'});
      const light=id==='spring-festival'?{...e,far:'#863749',mid:'#5b2840'}:e;
      return festivalPaint[id](light)+lights[id](light);
    }

    function spring(e){
      switch(e.i){
        case 0: // 春江月影
          return moon(245,22,14)+mist(240,27,.7)+ridge(e)+lake('#194358','#76bec8')+
            arch(319,81,1.09,'#122839','#539090')+willow(402,0,.8,e.shadow,'#267365')+
            path('M210 84h46l-9 6h-30Z','#101929')+line('M215 83q12-21 27 0','#282339',4)+
            lamp(250,80,2.8)+ripples(249,92,'#ffca7a')+fireflies();
        case 1: // 层叠的茶垄
          return orb(245,42,15)+mist(199,36,.8)+ridge(e)+roof(328,67,.65,'#844138',e.shadow,e.light)+
            list(7,k=>use('poplar',283+7*k,37+k%2*8,.72,e.edge))+
            list(5,k=>path(`M${87+k*33} 104Q${195+k*36} ${107-k*8} 400 ${62+k*10}V104Z`,
              ['#387461','#194e46','#30775a','#124238','#23644a'][k]))+
            halo(331,60,18)+mist(241,55,1.45)+line('M210 79q35-14 78-10','#e9d7bb',2,.38);
        case 2: // 樱花电车
          return moon(228,24,14)+peaks('#48567e','#bc99b7','#293350')+
            line('M186 87V39m-6 4h15m138 39V33m-8 3h18M188 43Q262 56 335 36',e.shadow,1.6)+
            train(210,61)+train(260,61)+train(310,61)+rect(182,81,224,5,e.shadow)+
            path('M63 104Q179 102 226 87L400 79V104Z','#192940')+
            line('M409 0Q367 34 303 22M374 18 348-2','#422641',6)+
            list(31,k=>use('sakura',294+k*41%109,2+k*23%34,.53+k%4*.21,['#e58daa','#a55481','#e5adbc'][k%3]))+
            list(19,k=>use('sakura',186+k*37%215,86+k*23%20,.48+k%3*.36,k%2?'#c86994':'#8a476f'))+
            lamp(210,71,2.3)+halo(235,67,18)+halo(282,67,17);
        case 3: {
          const kite=path('M0-14 15-3 0 21-15-3Z','#ee7053')+path('M0-14V21L15-3Z','#b34254')+
            path('M0-14V-3H-15ZM0-3H15L0 6Z','#ffd374')+line('M0 21Q9 37 28 22T54 26','#ecad61',1.5);
          return mist(192,28,.79)+orb(366,23,11)+ridge(e)+line('M207 94Q262 89 290 30','#add5d8',1.1)+
            pos(296,23,1.16,kite,-17)+pos(231,19,.48,kite,9)+halo(296,23,19)+
            path('M65 104Q177 106 235 87L400 72V104Z','#194138')+
            list(40,k=>flower(188+k*41%217,86+k*11%20,1.7+k%3,['#f1cc7a','#c96553','#c4dfc1','#da8197'][k%4]));
        }
        case 4: {
          const blades=radial(4,()=>line('M0 0V-35','#362637',2)+path('M1-35H7L5-10H1Z','#d2bb94'),26);
          return orb(243,35,15)+mist(199,33,.82)+ridge(e)+
            use('poplar',265,45,1,'#1e5344')+use('poplar',278,55,.81,e.edge)+
            path('M306 88 315 38H338L347 88Z','#9e6972')+path('M328 39H338L347 87H327Z','#634456')+
            path('M307 42Q328 8 345 42Z','#913b41')+rect(319,72,11,15,e.shadow,4)+
            rect(322,53,7,8,'#ffda80',2)+halo(326,57,18)+pos(326,39,1,blades)+lamp(326,39,3)+
            path('M103 104Q217 98 400 75V104Z','#203c36')+
            list(25,k=>pos(194+k*8.6,98-k%4*3,.65+k%3*.16,line('M0 0v15m0-4-4-3','#438869',1.7)+
              path('M-5-8-1-5 0-9 2-6 5-9Q6 1 0 1T-5-8',['#dd5a68','#ec8b76','#f9b540'][k%3])));
        }
        case 5:
          return orb(257,39,19,'#ff975d')+ridge(e)+lake('#363754','#d08c76')+ripples(254,79,'#ffd693')+
            path('M173 104Q242 90 293 83T400 67V104Z',e.edge)+roof(326,79,1,'#9e443f',e.shadow,e.light)+
            halo(326,69,22)+willow(402,0,.8,e.shadow,'#30544a')+
            use('swift',209,32,1.13,e.shadow)+use('swift',227,17,.73,e.shadow)+use('swift',272,16,.62,e.shadow);
        case 6:
          return moon(223,20,13)+ridge(e)+rect(208,83,198,8,'#77434f')+rect(220,91,186,14,e.shadow)+
            rect(386,-75,12,159,e.shadow)+rect(319,-75,5,159,e.shadow)+
            book(284,74,1,'#d57b41')+book(286,65,1,'#508799')+cat(254,83,1.19,'#101524')+
            line('M350 72Q351 36 381 17M352 61Q341 40 332 42M361 39l-2-21','#526750',2)+
            flower(381,17,10,'#de81a4')+flower(358,19,7,'#ffbcb6')+flower(335,42,8,'#ed8494')+
            path('M345 55H361Q357 61 365 70Q371 83 358 83H347Q335 83 341 70 349 61 345 55Z','#53a498')+
            rect(297,49,8,16,'#ffd689',2)+halo(301,52,29)+lamp(301,47,2.5);
        case 7: {
          const bamboo=rect(0,-90,6,205,'#0e292c',2)+list(7,k=>pos(1,k*24-63,1,
            rect(-.8,0,8,1.5,'#438476')+path('M0 0Q-9-12-25-10L0 2Q12 1 23-11 6-9 0 0','#1a5b49')));
          return orb(263,27,13,'#f6edbd')+ridge(e)+path('M250 52H284L291 87H240Z','#5f9599')+
            lake('#1e4c53','#63a9a6')+ripples(265,80,'#c9dda8')+pos(202,42,.9,bamboo,8)+
            pos(335,6,1,bamboo,-8)+pos(377,-11,1,bamboo,9)+fireflies();
        }
      }
    }

    function beacon(){
      return use('puff',205,27,.76,'#5587a3',.4)+use('puff',276,7,1.02,'#6086a5',.35)+
        path('M176 86Q210 49 244 61T305 62L400 43V86Z','#2b526a')+
        path('M12 104C73 100 177 109 194 80Q226 70 270 72T400 69V104Z','url(#water)')+
        path('M146 104Q196 98 213 84T291 75Q221 74 209 83T146 104','#448698')+
        line('M190 83h16m-26 9h35m-46 5h14m65-19h19m5 18h8m-7-15h15m-76 17h17m74-24h12','#81c7d0',1,.82)+
        sail(249,82,.72,'#152d47','#a1d5d6')+path('M341 22 204 53 214 23Z','url(#beam)')+
        use('swift',232,19,.8,'#122c41')+use('swift',255,13,.6,'#122c41')+
        pos(341,12,1,path('M-7 20H7L12 64H-12Z','#c0cfd0')+path('M1 20H7L12 64H2Z','#628fa3')+
          path('M-8 29H8L9 39H-9ZM-10 48H10L11 58H-11Z','#eb6b54')+
          rect(-6,8,12,11,'#182e4d')+path('M-10 9 0 2 10 9Z','#ee6658')+line('M0 0v4M-10 19H10m-7 4h1m-2 20h1','#132b43',2)+
          halo(0,13,19)+rect(-4,10,8,6,'#ffdc85',1))+
        path('M353 69v-7l8-6h19v16Z','#6095a0')+path('m350 63 10-8h14l9 8Z','#bd5c45')+
        rect(359,64,4,4,'#ffe59b')+path('M262 104Q304 74 332 72T400 59V104','#23565a')+
        path('M260 104 285 92 307 91 314 83 335 83 356 76 375 77 388 72 400 73V104Z','#102943')+
        path('M286 104 311 92 314 84 334 83 322 95 340 97 353 80 370 78 363 98 389 82 400 83V104Z','#111e33');
    }

    function summer(e){
      switch(e.i){
        case 0:
          return list(8,k=>path(`M${203+17*k} -35q-28 42 20 61q-31-18-20-61Z`,'#88b2ff',.21))+
            moon(340,20,13)+ridge(e)+lake('#18406b','#70a1c4')+ripples(341,75,'#e5cea0')+
            sail(283,84,1.21,e.shadow,'#ffdf98')+lamp(281,82,2)+sail(214,80,.47,e.edge,'#a1cbd3')+
            path('M139 104Q192 96 240 104M290 104L405 74V104Z',e.shadow);
        case 1: {
          const lotus=(x,y,s)=>pos(x,y,s,line('M0 0v46','#326862',2)+
            [-68,-39,0,39,68].map(a=>group('rotate('+a+')',path('M0 0Q-12-8 0-24Q12-8 0 0',a?'#d65b87':'#ffacb4'))).join('')+
            path('M-17-5Q-8-9 0-4 10-9 17-5Q0 11-17-5','#fe9eae')+lamp(0,-6,2.5));
          return orb(212,39,13)+ridge(e)+lake('#174d56','#76a995')+ripples(214,79,'#fda468')+
            oval(291,88,51,8,'#247967')+oval(366,82,30,6,'#206454')+lotus(288,68,1.2)+lotus(364,53,.84)+
            line('M231 24l36 5','#b5615e',2)+oval(243,20,9,4,'#aecbd5')+oval(238,31,10,3.3,'#a7d5c9')+
            oval(197,101,43,7,'#216b51')+oval(366,101,62,11,'#124b48')+fireflies();
        }
        case 2:return beacon();
        case 3:
          return mist(194,37,1.2)+mist(328,25,1.21)+hills('#347780','#215660','#184451')+
            list(11,k=>use('poplar',202+k*19,56+k*11%14,.46+k%3*.16,e.edge))+
            path('M125 104Q254 95 302 73Q344 67 405 71V104Z','#20625a')+
            path('M151 104Q266 96 400 82V104Z','#102f3f')+
            path('M240 104Q332 83 317 80T382 70Q319 80 338 82T296 104Z','#518b7b')+
            [[306,36,1,'#ec6a4b'],[238,25,.53,'#efaa4f'],[362,14,.38,'#d95a62']].map(([x,y,s,c])=>
              use('balloon',x,y,s,c)+lamp(x,y+18*s,s*3)).join('')+use('flock',196,11,.62,e.shadow)+
            list(9,k=>lamp(218+k*20,82+k*11%17,1));
        case 4: {
          const palm=path('M0 0Q-10-36 0-64L5-64Q-3-28 10 0Z','#362d32')+
            [-88,-51,-16,19,58,104,138].map(a=>pos(1,-62,1,path('M0 0Q-6-26 34-27L20-20 22-18 11-15 15-13Q7-8 0 0','#16534e'),a)).join('');
          return orb(221,26,14)+mist(263,27,.8)+lake('#16576a','#67cbca')+sail(254,72,.41,e.shadow,'#c5b69f')+
            path('M96 104Q194 101 267 78L400 57V104Z','#92624e')+pos(373,87,1,palm,-10)+
            pos(276,52,1,line('M0 0v43','#543746',2)+path('M-41 8Q0-31 41 8Z','#df504f')+
              path('M-23 8Q0-31 23 8Z','#ffca98')+path('M-8 8Q0-31 8 8Z','#df504f'),-14)+
            line('M289 85l33-3 14-19M295 85l-6 10m32-11 6 9',e.shadow,3)+
            line('M289 82l31-4 12-15','#deb994',4)+lamp(291,64,3)+dot(247,91,10,'#eac99c')+
            path('M237 91q9-13 17-7l-7 7 7 7q-10 7-17-7','#dd4f4c');
        }
        case 5:
          return orb(254,52,22,'#ffa76d')+mist(215,23,1.26)+mist(348,10,.86)+
            path('M152 89L213 69 270 73 367 44 404 53V90Z','#493556')+lake('#463354','#cc7a6b')+
            ripples(248,79,'#ffc081')+sail(314,86,1.47,'#211d36','#ffc199')+lamp(300,85,2.1)+
            sail(199,77,.52,'#211d36','#ef9890')+use('flock',267,12,.82,e.shadow)+
            path('M110 104Q179 100 241 101T400 84V104Z','#1a203b');
        case 6:
          return meteor(201,34,.89)+meteor(284,23,1.16)+moon(364,12,11)+peaks('#425386','#7082b1','#23375b')+
            pineRow(191,94,e.shadow)+pineRow(346,89,e.shadow)+use('fir',379,5,1.95,e.shadow)+
            path('M108 104Q203 96 285 74L400 93V104Z','#132038')+
            path('M276 86 321 32 361 86Z','#eb8740')+path('M235 84 277 33H321L276 86Z','#bc524d')+
            path('M302 86 321 43 340 86Z','#ffd77e')+halo(320,73,39)+
            line('M220 95l26-6m-25 0 25 6','#88503c',4)+
            path('M232 65Q229 76 224 81T235 93Q246 91 241 77L238 82Z','#f8762c')+lamp(234,85,5)+
            list(5,k=>dot(222+k*7,66-k*13%23,.98,'#ffc169'));
        case 7: {
          const dolphin=path('M-36 10Q-25-11-8-12L-15-21Q-4-21 4-13 22-13 27-5L38-4Q38 1 27 1L8 0 14 9Q5 9-4 0-18-2-33 13L-29 23-38 16-49 18Q-47 12-36 10Z','#0e2038')+
            path('M-30 6Q-6-11 27 0L5 1Q-11-4-30 6Z','#77bec4')+dot(22,-5,1,'#c9eeee');
          return orb(304,38,24,'#ffdeab')+lake('#114166','#579ab6')+pos(303,50,1.17,dolphin,-16)+
            pos(224,66,.5,dolphin,-10)+path('M93 104Q171 105 224 88T329 82Q370 56 400 74V104Z','#207689')+
            path('M170 104Q260 82 311 93T400 83V104Z','#103b59')+
            list(17,k=>dot(223+k*23%168,69+k*7%31,1+k%2,'#a2ebdd',.89));
        }
      }
    }

    function autumn(e){
      const leaf=(x,y,s,c)=>use('autumn-leaf',x,y,s,c);
      const trees=(x,y,s)=>use('canopy',x,y,s,'#a84331')+use('canopy',x+29,y-9,s*1.19,'#d67835');
      switch(e.i){
        case 0: {
          const heron=line('M-6-4-8 21M4 0 13 17H2','#da925a',1.6)+
            path('M-25-12Q-15-8 10-11 18-10 10-3Q-3 6-25-12Z','#ecd3ba')+
            line('M9-6C26-17 1-25 16-32','#f6ddc9',4.5)+oval(17,-32,5,3,'#f6ddc9')+
            dot(18,-32,1,'#30263b')+path('M21-34 37-30H21Z','#f6a15a');
          const reeds=list(9,k=>pos(3+k*6,k%3*5,.8+k%2*.38,line('M0 0Q4-26 0-40','#382535',1.6)+
            oval(0,-38,2.5,10,k%2?'#a25540':'#c18355'),(k%4)*11-14));
          return orb(250,26,17,'#ffdaad')+hills('#634263','#443650','#342b43')+lake('#473557','#d28c83')+
            ripples(250,78,'#f6cfa3')+pos(303,68,1.13,heron)+pos(360,104,1.22,reeds)+pos(190,106,.7,reeds)+
            path('M103 104Q184 83 261 104M326 104Q370 84 400 89V104Z','#241726');
        }
        case 1: {
          const wheat=line('M0 7V-42','#a96731',1.4)+list(6,k=>pos(0,-k*5-13,1,
            path('M0 0Q-9-1-7-11-1-8 0 0M0 0Q8-1 7-11 1-8 0 0',k%2?'#d58931':'#edaf4e')))+
            path('M0-42Q-6-47 0-55 6-47 0-42','#fcc473');
          return orb(253,47,18,'#ffb563')+use('flock',206,21,.68,e.shadow)+ridge(e)+
            path('M292 78V56L306 46H330L341 56V78Z','#86534a')+
            path('M288 56 304 43H328L345 56H318L304 47 292 57Z','#3b2136')+
            rect(299,61,10,15,e.shadow)+windows(317,61,2)+halo(323,64,18)+
            path('M84 104Q180 109 349 78L400 67V104Z','#754033')+
            list(5,k=>line(`M${169+k*40} 106Q${247+k*30} 83 329 75`,'#bd6831',3))+
            list(7,k=>pos(337+k*10,105,1+k%2*.21,wheat,k*6-24));
        }
        case 2:
          return mist(218,26,1.4)+moon(283,20,11)+ridge(e)+trees(207,30,.93)+trees(347,12,1.6)+
            path('M105 104Q232 89 278 71L400 75V104Z','#482531')+
            path('M177 104Q271 91 291 72L301 72Q302 91 354 104Z','#935345')+
            list(3,k=>pos(254+k*8,88-k*6,1-k*.19,line('M0 0V-47h-8',e.shadow,2)+
              rect(-12,-47,8,11,'#ffbd60',2)+halo(-8,-42,19)))+
            list(17,k=>leaf(189+k*37%215,10+k*31%95,.58+k%3*.22,k%2?'#ffbb5f':'#ed6645'));
        case 3: {
          const apple=(x,y,s)=>pos(x,y,s,path('M0 0C14-6 9 19 2 14L0 13Q-4 17-7 12C-11 7-11-4 0 0','#dc453d')+
            path('M0 0Q-5-10-10-6Q-7 1 0 0','#5e9758')+line('M0 1l1-6',e.shadow,1.5)+dot(-5,4,1.6,'#ffb276'));
          return mist(216,21,.86)+hills('#82544d','#54433a','#243434')+
            path('M83 104Q231 101 400 77V104Z','#433536')+rect(348,32,10,65,e.shadow)+
            line('M354 65 327 40m27 16 20-22',e.shadow,5)+dot(320,35,24,'#406249')+
            dot(354,25,29,'#547249')+dot(382,37,26,'#23443c')+
            list(7,k=>apple(307+k*13,16+k*17%27,.69))+
            pos(282,91,1,line('M-18 0V-65M2 0V-65M-18-11H2M-18-22H2M-18-33H2M-18-44H2M-18-55H2','#c7824e',3),22)+
            path('M204 78h54l-7 20h-40Z','#884036')+list(5,k=>apple(210+k*10,70-k%2*6,.85))+
            line('M204 80h54m-50 8h46','#de914f',4)+apple(324,84,1)+
            line('M200 21Q255 47 307 35',e.shadow,1)+list(6,k=>lamp(208+k*17,25+12*Math.sin(k*.42),1.9));
        }
        case 4: {
          const wheel=dot(0,0,14,e.shadow)+dot(0,0,11.8,'#7c4a39')+radial(8,()=>line('M0 0V-12','#daa76f',.8));
          return orb(267,26,15)+ridge(e)+use('canopy',223,32,.92,'#bc753a')+
            use('canopy',368,6,1.46,'#db8b35')+use('canopy',397,13,1.4,'#e6aa42')+
            path('M69 104C177 100 254 86 400 84V104Z','#64383b')+
            line('M213 99 388 86','#edaf64',1.4,.55)+pos(286,80,1,wheel)+pos(332,80,1,wheel)+
            line('M286 80l14-18h24l-18 18h-20m20 0-12-26m38 26-11-30h10','#50b0a3',2.8)+
            path('M287 52h14v4h-14Z',e.shadow)+dot(306,80,3,'#c2a58b')+
            path('M327 55h18l-4 10h-11Z','#d58743')+lamp(343,65,2.4)+
            list(13,k=>leaf(188+k*17,14+k*17%88,.79,k%2?'#ffb43b':'#d65b24'));
        }
        case 5: {
          const deer=path('M0-5Q16-18 34-11L43-31 41-38 53-33 62-27 57-23 48-24 46-6 41-3 37 17H34L32 1 14 1 4 17H1L5-1-5-13Z','#291725')+
            line('M46-33 39-41 37-50M40-40 32-43M49-33 52-46 58-51M52-45 50-53','#291725',2)+
            dot(53,-29,1,'#ffedc2')+list(3,k=>dot(14+k*6,-7-k%2*2,1.4,'#e9bd77'));
          return orb(245,44,21,'#ff9f50')+ridge(e)+lake('#753b44','#ee9f5f')+ripples(246,79,'#ffbe74')+
            trees(370,6,1.42)+path('M133 104Q209 105 292 87T400 76V104Z','#3e1f31')+
            pos(354,71,.91,group('scale(-1 1)',deer))+list(9,k=>leaf(208+k*21,10+k*19%52,.75,'#f2753b'));
        }
        case 6:
          return moon(282,28,16)+city('#493757','#242442','#e9a485')+lake('#312c4a','#ce8f87')+
            path('M181 59H411V65H181Z','#141731')+line('M190 59H403','#ee8765',1.7)+
            line('M221 81V21m134 59V15M188 49Q214 36 221 21Q287 88 355 15Q370 36 401 43','#191733',3)+
            list(15,k=>{const y=21+33*Math.sin(k*Math.PI/14)-6*k/14;
              return line(`M${221+k*9.57} ${y}V59`,'#18152a',1.1)+lamp(221+k*9.57,59,1.1)})+
            lamp(221,21,1.7)+lamp(355,15,1.7)+ripples(221,82,'#e3875c')+ripples(354,85,'#e3875c');
        case 7:
          return meteor(257,12,.72)+moon(226,25,16)+city('#52344c','#332742','#ffc979')+
            path('M14 104Q110 95 174 99L194 82 235 87 291 94 328 73 400 80V104Z','#171528')+
            rect(328,61,32,31,'#171528')+rect(324,55,39,8,'#3d2537')+cat(342,56,.96,'#101225')+
            line('M268 94V58m-13 4h24m-18 7h14M268 62Q322 97 400 24','#161228',2)+lamp(339,39,1.15);
      }
    }

    function winter(e){
      const fir=(x,y,s)=>use('snow-fir',x,y,s,'#142a42');
      const summit=()=>peaks('#40527b','#91b5cf','#293456');
      const drift=()=>path('M19 104Q154 106 206 88T400 70V104Z','#48668a')+
        path('M121 104Q234 93 269 90T400 77V104Z','#32496a')+
        path('M165 104Q306 84 400 97V104Z','#233051');
      switch(e.i){
        case 0: // 极光和鲸尾只占左侧，给窄屏最长的称呼留白。
          return path('M184-85V-18Q212 46 265 16T402 2V-85Z','url(#aurora-green)',.78)+
            path('M200-78V2Q242 44 293 27T402 8V-78Z','url(#aurora-mint)',.74)+
            path('M220-45Q248 51 320 12T403 33V-45Z','url(#aurora-green)',.69)+
            peaks('#316080','#80b3c6','#193456')+lake('#155875','#79c5c3')+ripples(270,80,'#80e9d2')+
            path('M297 94Q299 70 278 64T249 37Q276 34 302 56Q322 30 360 35Q344 63 322 64T311 94Z','#0a1d38')+
            line('M252 38Q273 36 302 58Q324 34 356 36','#609da9',2)+
            list(14,k=>dot(267+k*37%84,76+k*23%21,.76+k%3*.36,'#adf5ed'))+
            path('M122 104Q211 102 266 97T400 92V104Z','#0f304d');
        case 1:
          return orb(237,43,19,'#fcb090')+summit()+pineRow(190,88,e.shadow)+drift()+
            fir(348,16,1.6)+fir(380,38,1.16)+fir(322,56,.75)+mist(266,9,.96)+
            list(9,k=>oval(310-k*11,82+k*2.6+k%2*2,1.2+k*.24,1.1,'#80a1b9'));
        case 2: {
          const car=path('M-2 0V10H3V0Z',e.shadow)+rect(-16,8,32,26,'#d35049',8)+
            rect(-13,12,26,14,'#f5bd7c',3)+path('M-12 22-5 12H1L-10 26H-13Z','#ffe3ad')+
            rect(-2,11,3,17,'#973546')+halo(0,18,18)+line('M-5 1H6',e.shadow,2);
          return mist(215,14,.71)+summit()+drift()+
            line('M188 50 400 5M188 54 400 9M185 50h9m-5 0v31m-5 0 5-18 5 18',e.shadow,1.8)+
            pos(334,20,1.13,car)+pos(234,41,.64,car)+fir(385,41,1.31)+fir(362,66,.8);
        }
        case 3: {
          const penguin=oval(0,0,13,23,'#12263f')+oval(0,5,10,17,'#bccfd8')+
            oval(-6,-10,5,7,'#d2e1e0')+oval(6,-10,5,7,'#d2e1e0')+dot(-5,-10,1.6,e.shadow)+dot(5,-10,1.6,e.shadow)+
            path('M-4-7 0-11 5-7 0-4Z','#ff9b32')+oval(-7,22,6,2,'#ff9b32')+oval(7,22,6,2,'#ff9b32')+
            path('M-12-8Q-29 8-21 10L-10 4M12-8Q29 8 21 10L10 4','#1d3455');
          return orb(226,29,13,'#ffe2ab')+peaks('#406998','#9ec9de','#274d6b')+lake('#134660','#85c3ce')+
            path('M210 85 278 73 357 75 383 88 354 96 245 96Z','#77aaca')+
            path('M211 85 246 91H352L383 88 352 101H249Z','#477da4')+
            pos(293,58,1.25,penguin)+pos(331,68,.74,penguin,6)+mist(309,10,.7);
        }
        case 4:
          return ridge(e)+drift()+fir(224,27,1.31)+fir(375,13,1.72)+
            line('M289 65 259 45m8 5v-9m67 20 22-16m-9 6 11 2','#442d3a',2.4)+
            dot(313,72,25,'#91b5d4')+dot(313,37,18,'#b6d4e7')+
            path('M293 35Q292 11 308 11T330 28Z','#d54b55')+line('M292 33 330 27','#f89d83',6)+dot(306,10,6,'#c3d9e4')+
            dot(304,38,1.9,e.shadow)+dot(317,36,1.9,e.shadow)+path('M310 39 293 44 311 44Z','#fb9538')+
            line('M296 50Q310 55 329 49L337 74','#c94055',7)+line('M332 61l6-2m-4 8 6-2','#ffb976',2.3)+
            dot(311,68,2.2,'#604348')+dot(311,79,2.2,'#604348')+line('M265 51v9',e.shadow,1.6)+
            rect(259,59,12,16,e.shadow,2)+rect(261,61,8,11,'#ffcb6c',2)+halo(265,66,23)+snow();
        case 5:
          return orb(243,41,18,'#ff9b62')+summit()+pineRow(182,82,e.shadow)+fir(373,14,1.51)+
            rect(187,82,215,5,'#201f36')+line('M206 91V37m-9 4h19m-10 0 194-13',e.shadow,1.5)+
            train(219,62)+train(269,62)+train(319,62)+lamp(219,74,3.2)+
            path('M8 104C78 99 156 105 233 87T400 82V104H0Z','#6479a1')+
            path('M174 104Q253 85 325 96L400 89V104Z','#31385d')+snow();
        case 6:
          return moon(228,17,13)+summit()+pineRow(194,89,e.shadow)+drift()+
            rect(270,50,77,37,'#703833',2)+path('M255 54 308 21 361 54Z','#332740')+
            rect(325,25,11,20,'#392536')+line('M256 51 308 20 360 51','#a3bbdf',5)+
            path('M332 22q-12-8 0-19t-3-21q24 12 9 26t-6 14','#a3bbdf',.55)+
            windows(274,61,3)+windows(321,61,3)+rect(302,65,14,21,'#291c2d')+
            halo(282,64,22)+halo(333,64,22)+lamp(309,44,4)+fir(379,14,1.8)+fir(241,60,.93)+snow();
        case 7:
          return meteor(202,27,.81)+moon(357,11,12)+summit()+pineRow(187,96,e.shadow)+
            rect(290,57,56,29,'#45608e')+path('M290 57A28 28 0 0 1 346 57Z','#8c9db9')+
            path('M301 57Q303 37 314 29H322Q312 46 314 57Z','#1f3260')+
            rect(287,55,62,5,'#263962')+windows(297,67,5)+halo(314,69,24)+
            pos(309,44,1,rect(-43,-4,43,8,'#7188bd',2)+rect(-44,-6,9,12,'#283c61',1),31)+
            drift()+fir(373,41,1.28)+use('fir',397,30,1.54,e.shadow);
      }
    }

    const seasons={spring,summer,autumn,winter};
    return function darkPicture(id,i){
      const e=environment(id,i);
      const stars=list(32,k=>dot(4+(k*67+i*23)%191,-45+(k*37+i*11)%120,.36+k%4*.13,'#fff5df',.35+k%3*.21));
      const scene=seasons[id]?seasons[id](e):festivalSky(id,e)+holiday(id,e);
      const body=stars+group(`translate(372 ${(frame.height-104*.94).toFixed(2)}) scale(-.94 .94)`,scene);
      return {background:e.background,ink:e.ink,date:e.date,defs:sky(e),body};
    };
  }
  if(typeof module!=='undefined'&&module.exports)module.exports=createDarkArt;
  else root.HomeDarkArt=createDarkArt;
})(globalThis);
