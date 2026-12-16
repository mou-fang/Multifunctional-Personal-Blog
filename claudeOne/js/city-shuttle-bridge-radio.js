/* A listening post on the north ring: the bridge stays in Streets. All
 * furniture, paint, path and sounds here are separate from its structure. */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.CityShuttleBridgeRadio=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const ID='north-ring-borrow-the-sea',WEST=1511,MID=1531,EAST=1554;
  const SITE='north-ring-radio',SPUR='north-ring-greenway',GRADE=-.04;
  const BOUNDS=Object.freeze([1500,-2410,1560,-2390]);
  // The first two points are on the real western sidewalk at East Station.
  // Its 51 cm drop to the grass is a barrier in the reverse direction.
  const WALK=Object.freeze([[1699,-2149],[1699,-2159],[1692.24,-2159],
    [1672,-2179],[1620,-2227],[1582,-2298],[1554,-2350],
    [EAST,-2400],[MID,-2400],[WEST,-2400]].map(Object.freeze));
  const STOPS=[
    {at:2,key:'arrow',side:0,code:'300',title:'翻看夹在路牌上的船票',speaker:'桥下绿道 · 一张旧船票',
      line:'“北环末班渡轮，开往桥底。”这儿没有码头。背面盖着收音机形的戳，绿线正往西北拐。'},
    {at:4,key:'hole',side:-1,code:'02',title:'把耳朵贴近听音筒',speaker:'站后 · 铜听筒',
      line:'头顶是列车，筒里却像海浪。末端贴了两枚鱼鳞，一蓝一橙；橙色的尖头和蓝色相反。'},
    {at:5,key:'repair',side:1,code:'06',title:'查看修车架上的字条',speaker:'旧打气筒 · 手写便签',
      line:'“别再把铃铛拆下来录浪花。录音键在老车架旁，倒带的方向问那条不合群的鱼。”'},
    {at:6,key:'bench',side:-1,code:'FM',title:'读长凳边的节目表',speaker:'北环 03 · 昨夜节目表',
      line:'第一首《涨潮》，水声配车铃。第二首《天亮前》，雀鸣配车铃。过了前面那排灯就是自助点播机。'}
  ];
  const INK=[.053,.094,.126],TAR=[.153,.215,.216],IRON=[.222,.29,.317],TILE=[.23,.38,.357],
    MINT=[.068,.791,.661],CYAN=[.19,.731,.839],SEA=[.067,.279,.396],LEAF=[.21,.463,.276],
    ORANGE=[1,.445,.093],GOLD=[1,.745,.239],PAPER=[.89,.865,.723],RUST=[.59,.211,.116],
    WOOD=[.57,.32,.154],RUBBER=[.047,.058,.069],PINK=[.93,.181,.305];
  const lamp=(emission=.58)=>({material:6,emission,solid:false}),metal={material:21},
    stain={material:23,wx:1.4,wy:1.4},paint={material:6,emission:.13,solid:false};
  const signZone=s=>{
    const [x,z]=WALK[s.at];
    return {x:x+s.side*1.55,y:1.26,z:z+(s.side?0:1.55)};
  };
  const close={id:'close',label:'收起'};
  const booth='ring-radio-start',wall='ring-radio-chart',deck='ring-radio-speaker';
  const MISSION={
    tasks:[{id:ID,title:'借一片海',restartAt:'mix',steps:[
      {id:'start',status:'available',targetId:booth,instruction:'从东站西便道沿绿线往西北，找北环桥下的橙色取票机。'},
      {id:'fish',status:'active',targetId:wall,instruction:'顺着脚边的白点向西，看看橙色小鱼往哪游。'},
      {id:'mix',status:'active',targetId:deck,instruction:'去墙画西边的旧单车架旁，给收音机选一面。'},
      {id:'done',status:'complete',instruction:'车铃和浪花都是海。回西头的收音机可重放或换面。'}
    ]}],
    targets:[
      {id:booth,kind:'object',label:'取一张没有船的船票',speaker:'北环桥底 · 取票机',
        zone:{x:EAST,y:1.23,z:-2401.75},reach:2.19,taskId:ID,requiresSight:true,
        objectId:'bridge/'+SITE+'/ticket-slot',entry:{start:'ring-play',fish:'ring-hint',mix:'ring-where',done:'ring-pass'}},
      {id:wall,kind:'object',label:'查看逆游的鱼',speaker:'蓝底墙画 · 向海',
        zone:{x:MID,y:1.36,z:-2401.99},reach:2.36,taskId:ID,requiresSight:true,
        objectId:'bridge/'+SITE+'/chart-wall',entry:{start:'ring-locked',fish:'ring-way',mix:'ring-where',done:'ring-pass'}},
      {id:deck,kind:'object',label:'听听旧收音机',speaker:'03 号双面磁带',
        zone:{x:WEST,y:1.18,z:-2401.76},reach:2.21,taskId:ID,requiresSight:true,
        objectId:'bridge/'+SITE+'/radio-box',entry:{start:'ring-locked',fish:'ring-hint',mix:'ring-mix',done:'ring-replay'}},
      ...STOPS.map(s=>({id:'ring-trail-'+s.key,kind:'object',label:s.title,speaker:s.speaker,
        objectId:'bridge/'+SPUR+'/'+s.key+'-panel',zone:signZone(s),reach:1.88,requiresSight:true,entry:'ring-trail-'+s.key}))
    ],
    nodes:{
      ...Object.fromEntries(STOPS.map(s=>['ring-trail-'+s.key,{text:s.line,choices:[close]}])),
      'ring-play':{text:'票孔吐出一张小纸条：“末班渡轮停航很久了。如果你也想听海，替我把录音带倒回去。”',
        choices:[{id:'ring-print',label:'收下船票',advance:'start',next:'ring-hint'},close]},
      'ring-hint':{text:'中间的墙上画着一群鱼。朝蓝墙看，只有橙色的那一条逆着水游。',choices:[close]},
      'ring-locked':{text:'请先去东头的橙色机器取票。免费，单程，不查行李。',choices:[close]},
      'ring-way':{text:'录音带该往哪头倒？墙上那条逆着鱼群游的橙鱼，正用鼻尖指给你看。',choices:[
        {id:'ring-east',label:'朝右，往取票机',next:'ring-false'},
        {id:'ring-west',label:'朝左，往单车架',advance:'fish',next:'ring-where'},close]},
      'ring-false':{text:'那一头只剩票机卡纸的声音。蓝鱼都朝那边，看看橙鱼的眼睛在尖头哪一侧。',choices:[
        {id:'ring-look-again',label:'再看一眼',next:'ring-way'},close]},
      'ring-where':{text:'顺橙鱼指的方向走到西头，两辆旧单车旁有一台收音机。',choices:[close]},
      'ring-mix':{text:'磁带正面写着“涨潮”，反面写着“天亮前”。塑料壳里夹着一根很短的自行车刹车线。',choices:[
        {id:'ring-tide',label:'A 面 · 涨潮',advance:'mix',selection:'water',next:'ring-sea'},
        {id:'ring-dawn',label:'B 面 · 天亮前',advance:'mix',selection:'birds',next:'ring-sun'},close]},
      'ring-sea':{text:'浪花，接着一声车铃。标签背后写着：“爸，车洗好了。你听，是不是跟码头一样？”',choices:[close]},
      'ring-sun':{text:'小鸟吵醒了修车摊。纸条上写着：“爸，明天你多睡一会儿。我来开摊。”',choices:[close]},
      'ring-pass':{text:'最后一张船票的背面多了个歪歪扭扭的“到岸”戳。西头的录音带还有另一面。',choices:[close]},
      'ring-replay':{text:'另一面还听吗？',choices:[{id:'ring-flip',label:'翻带 / 重放',restart:'mix',next:'ring-mix'},close]}
    }
  };
  function author(b){
    let groups;
    const part=(...a)=>b.part(...a),rod=(...a)=>b.beam(...a);
    function group(id,x,z,y,draw){
      const start=b.objects.length;
      draw();
      groups.push({id:b.current.id+'/'+id,kind:'street-prop',x,z,y,groundY:GRADE,
        render:'native-webgl2-instanced',instanceRefs:b.objects.slice(start).map(o=>o.id)});
    }
    function site(id,name,x,z,area,draw){
      groups=[];
      const s=b.site(id,name,0,0,'北环桥下收音所 · 东站西便道至旧车架',draw,
        {kind:area?'micro-lot':'walk',...(area?{bounds:area}:{})});
      Object.assign(s,{x,z,streetObjects:groups});
    }
    function bench(id,x,z){
      group(id,x,z,.52,()=>{
        for(const a of [-1,1]){
          part(id+'-leg'+a,x+a*1.06,.21,z,.15,.5,.62,IRON,metal);
          part(id+'-brace'+a,x+a*1.06,.72,z+.29,.09,.76,.095,IRON,metal);
        }
        for(let j=0;j<3;j++)part(id+'-slat'+j,x,.49,z-.2+j*.197,2.76,.085,.176,WOOD,{material:13});
        for(let j=0;j<2;j++)part(id+'-rest'+j,x,.79+j*.18,z+.27,2.74,.15,.085,j?WOOD:RUST,{material:13,pitch:.08});
      });
    }
    function planter(id,x,z){
      group(id,x,z,.65,()=>{
        part(id+'-pot',x,.27,z,1.63,.62,.76,TILE,stain);
        part(id+'-soil',x,.596,z,1.49,.05,.62,INK);
        for(let j=-1;j<=1;j++)b.ball(id+'-sage'+j,x+j*.47,.79+.08*Math.sin(17*x+j),z,
          .43,.36,.375,j<0?MINT:LEAF,{material:4,solid:false});
      });
    }
    site(SPUR,'东站西便道 · 借一片海',1620,-2227,null,()=>{
      const left=1692.24,right=1697.067,rise=.45,roll=Math.atan2(rise,right-left);
      part('sidewalk-lip',(left+right)/2,.185-.06/Math.cos(roll),-2159,
        Math.hypot(right-left,rise)+.045,.12,3.22,TAR,{...stain,roll});
      // A continuous strip below the two overhead crossings; no geometry
      // is attached to the railway, elevated decks, footings or moving cars.
      for(let i=2;i<7;i++){
        const [x,z]=WALK[i],[u,v]=WALK[i+1];
        const dx=u-x,dz=v-z,length=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
        const end=i===6?9.65:0;
        const cx=(x+u)/2-dx*end/(2*length),cz=(z+v)/2-dz*end/(2*length);
        part('path-'+i,cx,GRADE-.037,cz,3.18,.074,length-end+.11,TAR,{...stain,yaw});
        part('trail-'+i,cx+Math.cos(yaw)*1.31,GRADE+.006,cz-Math.sin(yaw)*1.31,
          .084,.01,length-end-.26,MINT,{...lamp(.21),yaw});
        b.cylinder('path-bend-'+i,x,GRADE-.039,z,1.592,.074,1.592,TILE,stain);
      }
      for(const s of STOPS){
        const [wx,wz]=WALK[s.at],x=wx+s.side*2.19,z=wz+(s.side?0:2.19);
        const yaw=s.side?-s.side*Math.PI/2:Math.PI,id=s.key;
        group('trail-'+id,x,z,1.37,()=>{
          part(id+'-foot',x,.02,z,1.18,.24,.61,TILE,{...stain,yaw});
          part(id+'-stand',x,.98,z,.098,1.76,.096,ORANGE,metal);
          part(id+'-panel',x,1.56,z,1.15,.84,.16,SEA,{...metal,yaw});
          part(id+'-lip',x,2.01,z,1.19,.075,.34,MINT,{...metal,yaw});
          b.text(id+'-letters',s.code,x-s.side*.111,1.58,z-(s.side?0:.111),PAPER,.22,{yaw});
          if(id==='hole'){
            for(let j=0;j<3;j++)b.cylinder('listen-tube-'+j,x-.12,.72+j*.14,z-.6,.118,.71,.118,
              j===2?GOLD:IRON,{...metal,roll:Math.PI/2});
          }else if(id==='repair'){
            b.cylinder('service-pump',x-.26,.49,z-.91,.077,1.12,.077,ORANGE,metal);
            part('service-grip',x-.26,1.09,z-.91,.095,.08,.54,RUBBER);
          }
        });
        if(id==='bench'){
          part('trail-seat-pad',x-1.01,GRADE-.041,z+2.22,3.42,.082,1.21,TAR,stain);
          bench('trail-rest',x-1.01,z+2.22);
        }
      }
    });
    function cycle(id,x,z,tint,angle){
      const mark=(u,y,v=0)=>[x+u*Math.cos(angle)+v*Math.sin(angle),y,z-u*Math.sin(angle)+v*Math.cos(angle)];
      group(id,x,z,.87,()=>{
        for(const side of [-1,1]){
          const wheel=side*.59,loop=[];
          for(let j=0;j<10;j++){
            const a=j*Math.PI/5;
            loop.push(mark(wheel+.335*Math.sin(a),.294+.335*Math.cos(a)));
          }
          b.ring(id+'-tyre'+side,loop,.049,RUBBER,{material:21,solid:false});
          for(let j=0;j<2;j++)rod(id+'-spoke'+side+'-'+j,loop[j*2],loop[j*2+5],.013,IRON,{solid:false});
          b.ball(id+'-hub'+side,...mark(wheel,.294),.06,.06,.073,ORANGE,{solid:false});
        }
        const points=[[-.59,.294],[-.178,.774],[0,.282],[.435,.852],[.59,.294],[.425,1.108]];
        for(const [i,j] of [[0,1],[0,2],[1,2],[1,3],[2,3],[3,4],[3,5]])
          rod(id+'-frame'+i+'-'+j,mark(...points[i]),mark(...points[j]),.058,tint,metal);
        rod(id+'-bar',mark(.425,1.108,-.24),mark(.425,1.108,.24),.053,IRON,metal);
        part(id+'-seat',...mark(-.178,.824),.32,.09,.19,RUBBER,{yaw:angle});
        part(id+'-crate',...mark(-.564,.788),.45,.268,.407,tint,{yaw:angle,material:13});
        part(id+'-basket',...mark(-.564,.93),.38,.047,.35,INK,{yaw:angle,solid:false});
        rod(id+'-kick',mark(0,.282),mark(.06,GRADE,.19),.034,IRON,metal);
      });
    }
    function fish(id,x,y,sign,tint,scale){
      const p=(u,v)=>[x+sign*u*scale,y+v*scale,-2402.405];
      // Arrow tails, flat faces and a raised dark eye make direction legible
      // without relying on colour or on hearing the reward sound.
      const pts=[p(-1,0),p(-.12,.5),p(1,0),p(-.12,-.5)];
      for(const [k,a] of [[0,[pts[0],pts[1],pts[2]]],[1,[pts[2],pts[3],pts[0]]],
          [2,[p(-.88,0),p(-1.61,.43),p(-1.61,-.43)]]])
        b.triangle(id+'-fin'+k,a,tint,{...paint,emission:.27});
      b.ball(id+'-eye',x+sign*scale*.45,y+.079*scale,-2402.372,.094*scale,.094*scale,.036,INK,{solid:false});
    }
    site(SITE,'北环 03 · 借一片海',MID,-2400,BOUNDS,()=>{
      // Leave the old north-west pier and its entire footing untouched.
      part('rest-apron',1531.97,GRADE-.039,-2400,55.56,.078,19.36,TAR,stain);
      part('west-opening',1502.18,GRADE-.039,-2395.49,4.02,.078,10.32,TAR,stain);
      part('drain',1532,GRADE+.005,-2407.61,54,.009,.14,INK,paint);
      for(const [x,w] of [[1511,7.4],[1523,8.8],[1544,8.2],[1554,7.82]]){
        part('paint-bay-'+x,x,GRADE+.009,-2405.35,w,.016,4.2,TILE,{...paint,emission:.04});
        for(const sign of [-1,1])part('bay-corner-'+x+'-'+sign,x+sign*(w/2-.18),GRADE+.023,-2404.61,.067,.01,2.81,PAPER,paint);
      }
      for(let j=0;j<12;j++){
        const x=1512.46+j*3.47;
        b.cylinder('footfall-'+j,x,GRADE+.01,-2400,.146,.015,.146,j%3?PAPER:MINT,paint);
      }
      group('punch-clock',EAST,-2402.58,1.36,()=>{
        part('ticket-body',EAST,1.064,-2402.65,1.32,2.208,.89,ORANGE,{material:13});
        part('ticket-crown',EAST,2.201,-2402.65,1.51,.156,1.08,SEA,metal);
        part('ticket-face',EAST,1.461,-2402.185,1.14,.72,.07,INK,metal);
        b.text('ticket-code','03',EAST,1.5,-2402.078,GOLD,.288);
        part('ticket-slot',EAST,1.015,-2402.141,.68,.146,.125,INK,metal);
        part('ticket-stub',EAST,.94,-2402.035,.48,.039,.28,PAPER,{pitch:.32,solid:false});
        b.cylinder('ticket-button',EAST+.497,1.02,-2402.154,.092,.079,.092,MINT,{...lamp(1),pitch:Math.PI/2});
        part('old-speaker',EAST,.406,-2402.195,.68,.52,.077,TAR,metal);
        for(let j=0;j<4;j++)part('vent-'+j,EAST,.23+j*.112,-2402.144,.54,.037,.026,INK,paint);
      });
      group('mural',MID,-2402.6,1.73,()=>{
        part('chart-wall',MID,1.735,-2402.61,12.42,3.55,.34,SEA,stain);
        part('chart-edge',MID,3.567,-2402.61,12.69,.175,.52,ORANGE,metal);
        for(const side of [-1,1]){
          part('panel-heel'+side,MID+side*5.97,.144,-2402.61,.65,.368,1.02,IRON,metal);
          part('panel-edge'+side,MID+side*6.10,1.737,-2402.41,.18,3.56,.18,IRON,metal);
          b.light('wall-fixture'+side,MID+side*3,3.23,-2402.02,GOLD,6);
        }
        const ripple=[[-5.77,.58],[-4.24,.79],[-3.14,.46],[-1.31,.7],[.32,.43],[2.22,.78],[3.94,.47],[5.85,.78]];
        for(let i=1;i<ripple.length;i++)rod('ripple-'+i,[MID+ripple[i-1][0],ripple[i-1][1],-2402.37],
          [MID+ripple[i][0],ripple[i][1],-2402.37],.083,CYAN,lamp(.27));
        fish('west-fish',MID-.42,1.93,-1,ORANGE,1.47);
        fish('blue-fish',MID-3.58,2.56,1,CYAN,.76);
        fish('low-fish',MID-3.94,1.39,1,MINT,.58);
        fish('tail-fish',MID+3.45,1.44,1,PAPER,.72);
        fish('twin-fish',MID+4.11,2.48,1,MINT,.94);
      });
      group('radio',WEST,-2402.56,1.21,()=>{
        part('speaker-base',WEST,.324,-2402.66,2.52,.728,.887,INK,metal);
        part('radio-box',WEST,1.206,-2402.66,2.25,1.077,.791,WOOD,{material:13});
        part('radio-window',WEST,1.40,-2402.25,1.112,.389,.043,INK,metal);
        for(const s of [-1,1]){
          b.cylinder('speaker-cone'+s,WEST+s*.811,1.274,-2402.226,.245,.113,.245,TAR,{...metal,pitch:Math.PI/2});
          b.cylinder('speaker-rim'+s,WEST+s*.811,1.274,-2402.157,.074,.037,.074,GOLD,{...lamp(.34),pitch:Math.PI/2});
          b.cylinder('dial'+s,WEST+s*.32,.985,-2402.181,.094,.06,.094,ORANGE,{...metal,pitch:Math.PI/2});
          rod('tuner'+s,[WEST+s*.45,1.73,-2402.75],[WEST+s*.98,2.423,-2402.75],.025,IRON,metal);
        }
        part('cassette',WEST,.992,-2402.242,.31,.18,.072,PAPER,paint);
        for(const s of [-1,1])b.ball('spool'+s,WEST+s*.072,.99,-2402.189,.033,.033,.02,INK,{solid:false});
      });
      cycle('coral-bike',1506.9,-2402.99,ORANGE,.45);
      cycle('teal-bike',1507.58,-2404.41,MINT,-.17);
      group('bike-stand',1507,-2405.47,.71,()=>{
        for(const sign of [-1,1])part('rack-foot'+sign,1507+sign*1.45,.486,-2405.47,.087,1.06,.095,IRON,metal);
        part('rack-beam',1507,1.015,-2405.47,3.01,.09,.098,GOLD,metal);
        part('cycle-nameboard',1507,1.30,-2405.47,1.36,.48,.071,INK,metal);
        b.text('bike-lock','BIKE',1507,1.336,-2405.37,PAPER,.194);
      });
      group('thermos-cart',1524.25,-2397.5,1.16,()=>{
        part('water-bin',1524.25,.55,-2397.5,1.21,1.18,.66,CYAN,metal);
        part('water-lid',1524.25,1.164,-2397.5,1.27,.102,.717,PAPER,metal);
        b.cylinder('water-urn',1524.25,1.534,-2397.5,.244,.646,.244,IRON,metal);
        part('urn-grip',1524.25,1.88,-2397.5,.26,.065,.115,WOOD);
        part('water-faucet',1524.25,1.302,-2397.82,.092,.104,.29,GOLD,metal);
      });
      group('windbreak',1539.4,-2397.5,1.14,()=>{
        for(const s of [-1,1])part('shade-leg'+s,1539.4+s*1.24,1.301,-2397.49,.1,2.682,.1,IRON,metal);
        part('shade-map',1539.4,1.42,-2397.5,2.47,1.75,.12,TILE,metal);
        b.text('pressing','FM 03',1539.4,1.596,-2397.63,PAPER,.319,{yaw:Math.PI});
        for(let i=0;i<8;i++)part('sunshade-'+i,1538.07+i*.38,2.67,-2396.77,.38,.108,2.21,
          (i%2)?ORANGE:GOLD,{...metal,pitch:.113});
      });
      group('pump',1546.28,-2402.61,.83,()=>{
        part('patch-board',1546.28,.87,-2402.61,2.98,1.82,.19,SEA,metal);
        part('pump-box',1546.02,.427,-2402.17,1.7,.934,.635,INK,metal);
        b.cylinder('tyre-pump',1547.28,.519,-2402.103,.11,1.118,.11,ORANGE,metal);
        part('pump-handle',1547.28,1.161,-2402.103,.57,.092,.11,RUBBER);
        const hose=[[0,.29],[.38,.18],[.64,.45],[.55,.705],[.35,.93]];
        for(let i=1;i<hose.length;i++)rod('hose-'+i,[1547.28+hose[i-1][0],hose[i-1][1],-2402.04],
          [1547.28+hose[i][0],hose[i][1],-2402.04],.046,RUBBER,metal);
        b.text('repairs','AIR',1546.13,1.367,-2402.44,PAPER,.28);
      });
      for(const [i,x,z] of [[0,1510.9,-2397.86],[1,1518.4,-2397.86],[2,1539.4,-2396.25],[3,1547.2,-2397.86]])
        bench('seat-'+i,x,z);
      for(const [i,x,z] of [[0,1514.7,-2403.15],[1,1516,-2397.62],[2,1534,-2396.4],[3,1549.9,-2397.67],[4,1556.56,-2402.83]])
        planter('sage-'+i,x,z);
      group('garland',1530,-2405.81,3.94,()=>{
        const pillars=[1505,1520.9,1538.8,1558.6];
        for(const x of pillars){
          part('lamp-mast-'+x,x,2.085,-2406.63,.158,4.25,.158,IRON,metal);
          part('lamp-hoop-'+x,x,4.16,-2406.03,.15,.15,1.36,ORANGE,metal);
        }
        for(let j=0;j<pillars.length-1;j++){
          const point=t=>[pillars[j]*(1-t)+pillars[j+1]*t,4.16-2.04*t*(1-t),-2405.46];
          for(let i=1;i<=8;i++){
            const p=point(i/8);
            rod('flex-'+j+'-'+i,point((i-1)/8),p,.026,INK,{solid:false});
            b.ball('bulb-'+j+'-'+i,p[0],p[1]-.109,p[2],.081,.122,.081,i%3?GOLD:MINT,lamp(1.36));
          }
        }
      });
    });
  }
  function listen(session,eye,now,reduced){
    if(!eye||Math.hypot(eye[0]-WEST,eye[1]-1.26,eye[2]+2402.2)>26)return null;
    const phase=session.step(ID),elapsed=session.seconds(ID,now),s=session.outcome(ID);
    const live=phase==='done'&&elapsed<14&&!!s,mode=s?.selection;
    return function(b,audio){
      b.site('record-03','北环 03',WEST,-2402.2,'收音机音量条',()=>{
        for(let i=-3;i<=3;i++){
          const size=live ? .069+.228*(.5+.5*Math.sin((reduced?0:elapsed*7)+i*1.46)):.034;
          b.part('bar-'+i,i*.131,1.258+size/2,-.009,.08,size,.023,live?(mode==='birds'?MINT:GOLD):IRON,lamp(live ? .94 : .2));
        }
      });
      if(!live)return;
      const at={x:WEST,y:1.27,z:-2402.14,radius:16};
      audio.push({...at,id:'ring-playback-'+s.run,kind:mode,gain:.52*Math.min(1,14-elapsed),pitch:mode==='birds' ? .92 : 1.07});
      if(elapsed<.36)audio.push({...at,id:'ring-chime',kind:'browse-bell',oneShot:true,event:s.run,gain:.41,pitch:1.31});
    };
  }
  return Object.freeze({ID,WALK,BOUNDS,MISSION,author,listen});
});
