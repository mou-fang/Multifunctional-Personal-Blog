/* The narrow northern apron pocket east of the former frame. The table and
 * the public walk share the old concrete; no pier, shoreline, or crossing is
 * rebuilt. All fixture positions are ordinary world metres. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleDriftTableLot=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const PREFIX="port-shift-table",ID="drift-board",Y=.36;
  const BOUNDS=Object.freeze([2798.6,-1441,2807.2,-1407]),PASSAGE=Object.freeze([2801.4,-1441,2804.4,-1407]),MAX_Y=3.8;
  const WITNESS=Object.freeze([2768.1571156,-1444.7571804,2809.6889999,-1403.2252961]);
  const TABLE=Object.freeze({x:2805.795,startZ:-1417.40,length:10.66,top:Y+.952,trayTop:Y+.826,half:.657,
    throat:.45,edgePad:.073,sink:.215,ring:.103});
  const BANDS=Object.freeze([4.86,6.62,8.47]);
  const P=(id,name,x,z)=>Object.freeze({id,name,x,y:Y,z});
  const DESK=P("drift-seat","岸边滑签桌",2804.075,-1417.41);
  const TEA=P("seal-tea","下班落款摊",2801.016,-1425.84);
  const SPECTATE=P("stand","岸灯看签位",2803.32,-1426.67);
  const QUEUE=Object.freeze([P("lead-watch","两签看位",2801.02,-1420.44),P("tea-side","等茶凳边",2800.73,-1431.0),P("late-water","晚班记分簿",2800.9,-1413.8)]);
  const WALK=Object.freeze([[2765,-1367],[2765,-1358],[2789,-1358],[2798,-1358],[2802.9,-1358],
    [2802.9,-1407],[2802.9,DESK.z],[DESK.x,DESK.z]].map(Object.freeze));
  const black=[.107,.183,.201],iron=[.32,.43,.45],jade=[.23,.52,.44],pine=[.45,.30,.19],bone=[.80,.749,.606],
    red=[.66,.32,.27],tea=[.82,.506,.31],blue=[.31,.55,.63],saffron=[.96,.72,.27],ice=[.44,.79,.88];
  const steel={material:21},metal={material:21,solid:false},wood={material:26,wx:.26,wy:.35},
    grain={...wood,solid:false},tile={material:2,solid:false},tin={material:5,wx:.38,wy:.79,glyph:"|"},
    canvas={material:13,solid:true,wx:.38,wy:.56},lit={material:6,solid:false,emission:.50};
  const at=(u,v,y=TABLE.top)=>({x:TABLE.x+u,y,z:TABLE.startZ-v});
  function author(b){
    const registry=[];
    const reg=(id,x,h,z,fixture,draw)=>{
      const start=b.objects.length;draw();
      registry.push({id:b.current.id+"/"+id,kind:"street-prop",fixture,x,y:Y+h,z,groundY:Y,
        render:"native-webgl2-instanced",instanceRefs:b.objects.slice(start).map(o=>o.id)});
    };
    const p=(i,x,h,z,w,d,a,t,m=steel)=>b.part(i,x,Y+h,z,w,d,a,t,m);
    const c=(i,x,h,z,r,d,t,m=steel)=>b.cylinder(i,x,Y+h,z,r,d,r,t,m);
    const line=(i,a,d,k,t,m=steel)=>b.beam(i,[a[0],Y+a[1],a[2]],[d[0],Y+d[1],d[2]],k,t,m);
    const text=(i,word,x,h,z,t,s=.18,y=0)=>b.text(i,word,x,Y+h,z,t,s,{...lit,yaw:y});
    function lamp(id,x,z,t,h=2.51){
      reg(id,x,.083,z,"shift-lamp",()=>{
        c(id+"-foot",x,.083,z,.19,.166,bone);
        c(id+"-post",x,h*.5,z,.056,h,jade);
        line(id+"-arm",[x,h-.30,z],[x+.27,h,z],.061,iron);
        p(id+"-bulb",x+.24,h-.047,z,.30,.066,.25,t,lit);
        p(id+"-shade",x+.230,h+.021,z,.36,.083,.33,black);
      });
    }
    function seat(id,x,z,color){
      reg(id,x,.433,z,"work-break-seat",()=>{
        for(const k of [-1,1])p(id+"-shoe"+k,x+k*.23,.173,z,.117,.346,.386,iron);
        p(id+"-rest",x,.399,z,.71,.107,.45,color,wood);
        p(id+"-round-lip",x,.450,z-.209,.68,.047,.065,bone,grain);
      });
    }
    function bins(id,x,z,w,label){
      reg(id,x,.37,z,"shift-box",()=>{
        p(id+"-body",x,.391,z,w,.782,1.17,jade,tin);
        p(id+"-rim",x,.779,z,w+.075,.091,1.225,black);
        p(id+"-paper-lip",x,.632,z+.588,w*.74,.192,.056,bone,grain);
        if(label)text(id+"-type",label,x,.647,z+.622,black,.105);
      });
    }
    function gameTable(){
      const {x,startZ,length,top}=TABLE;
      const middle=startZ-length*.5,deck=.952;
      for(const [i,off] of [.49,3.1,6.05,9.74].entries()){
        for(const s of [-1,1]){
          const j=x+s*.463,z=startZ-off;
          p("table-foot-"+i+s,j,.071,z,.28,.142,.31,bone);
          p("table-leg-"+i+s,j,.46,z,.097,.682,.115,jade);
        }
        p("table-lock-"+i,x,.493,startZ-off,1.125,.074,.117,iron);
      }
      p("drift-trough",x,.832,middle,1.60,.216,length+.145,black,tin);
      p("drift-maple-lane",x,deck-.040,middle,1.367,.080,length,pine,wood);
      // Amber score areas live on the actual running surface, not on the
      // original apron. The end well catches high-speed unsigned slips.
      for(const [i,d] of BANDS.entries()){
        p("score-cut-"+i,x,deck+.002,startZ-d,1.295,.004,.048,[bone,tea,saffron][i],grain);
        text("slat-count-"+i,String(i+1),x-.70,.884,startZ-d+.46,bone,.14,-Math.PI/2);
      }
      for(const side of [-1,1]){
        p("drift-side-"+side,x+side*.737,.980,middle,.133,.134,length+.144,jade);
        p("drift-rib-"+side,x+side*.738,1.060,middle,.075,.043,length,blue);
        p("drift-grip-"+side,x+side*.68,.788,startZ-.33,.24,.10,.78,bone,wood);
      }
      const z=startZ-length-.298;
      p("catch-pan",x,.774,z,1.49,.104,.62,iron,steel);
      p("catch-lip",x,.920,z-.289,1.63,.194,.083,black,steel);
      for(const s of [-1,1]){
        p("catch-side-"+s,x+s*.703,.891,z,.064,.20,.62,jade,steel);
        p("catch-joint-"+s,x+s*.696,.812,z+.277,.107,.176,.228,iron,steel);
      }
      p("hand-aim-apron",x,.954,startZ-.435,1.263,.008,.86,[.36,.54,.44],grain);
      for(const off of [-.41,-.20,0,.20,.41])
        p("aim-notch-"+off,x+off,.963,startZ-.114,.049,.019,.177,ice,grain);
      p("table-head-banner",x,.750,startZ+.11,1.104,.241,.046,black,steel);
      text("table-head-letter","DRIFT / 07",x,.759,startZ+.139,bone,.113);
    }
    function shelter(){
      const x=2805.856,z=-1423.121,w=2.436,d=13.31,l=x-w*.5,r=x+w*.5,s=z+d*.5,n=z-d*.5;
      for(const [i,q] of [[l+.23,n+.39],[r-.25,n+.36],[l+.23,s-.35],[r-.25,s-.33]].entries()){
        p("shed-shoe-"+i,q[0],.095,q[1],.316,.19,.36,bone);
        p("shed-leg-"+i,q[0],1.620,q[1],.112,2.866,.115,iron);
        line("shed-strut-"+i,[q[0],2.58,q[1]],[x+(q[0]-x)*.53,3.054,q[1]],.074,iron);
      }
      for(const [i,k] of [[l+.49,n],[r-.11,n],[r,s-.25],[r-.42,s],[l,s-.13]].entries()){
        const a=[[l+.49,n],[r-.11,n],[r,s-.25],[r-.42,s],[l,s-.13]][(i+1)%5];
        b.triangle("skewed-rain-plate-"+i,[[x,Y+3.14,z],[k[0],Y+3.09+(k[0]-x)*.049,k[1]],
          [a[0],Y+3.09+(a[0]-x)*.049,a[1]]],i%2?jade:blue,canvas);
        line("shed-hem-"+i,[k[0],3.09+(k[0]-x)*.049,k[1]],[a[0],3.09+(a[0]-x)*.049,a[1]],.068,iron);
      }
      for(const sgn of [-1,1]){
        const z1=z+sgn*3.28;
        line("shelter-led-suspension-"+sgn,[x,2.723,z1],[x,3.155,z1],.055,iron);
        p("shelter-led-"+sgn,x,2.710,z1,.191,.104,3.25,bone,steel);
      }
      p("table-lettering",x,2.854,s-.086,1.45,.319,.072,black);
      text("table-lettering-mark","SHIFT 07",x,2.873,s-.047,bone,.207);
      p("table-awning-edge",l+.04,2.97,z,.054,.18,11.23,tea,tin);
      p("side-board",x+.75,1.536,s+.010,.078,.74,1.27,black);
      text("side-board-1","ROLL",x+.708,1.721,s+.03,bone,.128,-Math.PI/2);
      text("side-board-2","THREE",x+.708,1.471,s+.03,ice,.116,-Math.PI/2);
      line("side-board-hold",[x+.75,-.008,s+.01],[x+.75,1.56,s+.01],.105,iron);
    }
    function teaBooth(){
      const x=2799.85,z=-1425.82,side=x+.62;
      p("tea-window-back",x-.97,1.12,z,.148,2.24,3.35,jade,tin);
      for(const [i,k] of [-1,1].entries()){
        p("tea-post-shoe-"+i,x+.58,.078,z+k*1.58,.29,.156,.35,bone);
        p("tea-front-post-"+i,x+.58,1.285,z+k*1.58,.102,2.416,.102,iron);
      }
      p("tea-eave",x-.10,2.563,z,2.10,.159,3.77,tea,{...canvas,roll:.073});
      p("tea-cabinet",x,.407,z,1.15,.814,2.205,black,tin);
      p("tea-counter",x,.853,z,1.25,.111,2.34,pine,wood);
      p("tea-display-bar",side,2.463,z,.071,.203,2.461,jade);
      text("tea-door-name","SHIFT TEA",side+.045,2.481,z,bone,.151,Math.PI/2);
      for(const [i,k] of [-.66,0,.66].entries()){
        c("tea-mug-"+i,x+.27,1.011,z+k,.11,.206,i%2?bone:jade,wood);
        c("tea-lid-"+i,x+.27,1.135,z+k,.119,.044,iron);
      }
    }
    return b.site(ID,"东港北岸 · 收工滑签桌",0,0,"贴岸修旧的滑签托盘、工人下班茶窗和看签凳。中廊走通，老吊机、海面与晒帆场不动。",()=>{
      gameTable();shelter();teaBooth();
      for(const [i,x,z] of [[0,2800.13,-1410.2],[1,2799.36,-1420.64],[2,2800.30,-1438.16],[3,2806.62,-1432.4]])
        lamp("shift-lamp-"+i,x,z,i===3?ice:saffron);
      for(const [i,x,z] of [[0,2800.17,-1413.81],[1,2799.55,-1419.18],[2,2800.05,-1431.14],[3,2799.62,-1433.54]])
        seat("bench-"+i,x,z,i%2?jade:pine);
      for(const [i,x,z,w,t] of [[0,2799.82,-1416.76,1.467,"SLIP"],[1,2799.85,-1435.82,1.71,"CUP"],
        [2,2805.77,-1433.78,1.69,"SPARE"],[3,2805.77,-1410.47,1.89,"MARKS"]])bins("restock-"+i,x,z,w,t);
      for(let j=0;j<10;j++)for(const x of [2801.318,2804.482])p("lane-mark-"+j+"-"+x,x,.009,-1408.43-j*3.22,.068,.014,1.34,bone,tile);
      for(const [i,z] of [-1439.32,-1436.2,-1431.67,-1427.21,-1422.40,-1418.13,-1414.0,-1409.65].entries()){
        const x=2807.077,cx=x-.015;
        c("shore-kick-foot-"+i,cx,.064,z,.089,.128,bone);
        p("shore-kick-upright-"+i,cx,.347,z,.079,.59,.083,iron);
        p("shore-yellow-tag-"+i,cx-.051,.49,z,.043,.141,.094,saffron,lit);
      }
      for(const z of [-1436.18,-1423.22,-1413.36])
        line("shore-low-rail-"+z,[2807.061,.54,z+2.55],[2807.061,.54,z-2.55],.084,iron);
    },{kind:"minigame",bounds:BOUNDS,streetObjects:registry});
  }
  return Object.freeze({PREFIX,ID,Y,BOUNDS,PASSAGE,MAX_Y,WITNESS,TABLE,BANDS,DESK,TEA,SPECTATE,QUEUE,WALK,at,author});
});
