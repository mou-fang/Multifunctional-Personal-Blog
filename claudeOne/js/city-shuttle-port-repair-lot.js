/* Two small work rows around the original east crane apron. Everything on
 * the original solid quay is authored in metres; neither its floor, route,
 * cargo space, high ring road, sea, nor fishing access is replaced. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttlePortRepairLot=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const PREFIX="port-repair",ID="crane-seven",Y=.36;
  const WITNESS=Object.freeze([2695.01455,-1333.71272,2809.68999,-1219.03728]);
  const BOUNDS=Object.freeze([2711,-1319,2794,-1235]);
  const CROSS=Object.freeze([2711,-1260,2794,-1252]);
  const protectedRows=Object.freeze([
    Object.freeze([2695.01455,-1333.71272,2711,-1219.03728]),
    Object.freeze([2794,-1333.71272,2809.68999,-1219.03728]),CROSS,
    Object.freeze([2751.75,-1252,2756.25,-1199.2]),
    Object.freeze([2783.75,-1252,2788.25,-1226])
  ]);
  const P=(id,name,x,z)=>Object.freeze({id,name,x,y:Y,z});
  const SPAWN=Object.freeze({...P("crane-seven-repair","东港 · 七号修件市集",2754,-1237.2),pitch:-.037,yaw:Math.atan2(-12.1,25.9),siteId:PREFIX+"/"+ID});
  const CONSOLE=P("desk","发车台",2741.9,-1263.1);
  const SWITCHES=Object.freeze([
    P("fork-one","一号岔杆",2741.9,-1275),
    P("fork-two","二号岔杆",2741.9,-1292)
  ]);
  const SHOPS=Object.freeze([
    Object.freeze({...P("glass","灯片作坊",2718.05,-1275.1),tag:"A",color:Object.freeze([.38,.82,.89]),pos:Object.freeze([2720.6,-1277.1]),stamp:"圆灯片"}),
    Object.freeze({...P("canvas","补帆棚",2718.05,-1293.94),tag:"B",color:Object.freeze([.93,.71,.32]),pos:Object.freeze([2720.6,-1295.94]),stamp:"三角补帆布"}),
    Object.freeze({...P("enamel","搪瓷铺",2738.15,-1314.86),tag:"C",color:Object.freeze([.96,.48,.32]),pos:Object.freeze([2738.15,-1311.55]),stamp:"方瓷把手"})
  ]);
  // The moving trolley and the two rendered slots use these same measured
  // paths. Switch A's outer road leaves first; switch B's road is deeper.
  const route=points=>Object.freeze(points.map(Object.freeze));
  const INIT=Object.freeze([2738.15,-1262.82]),R1=Object.freeze([2738.15,-1275]),R2=Object.freeze([2738.15,-1292]);
  const RAIL=Object.freeze({
    stem:route([INIT,R1]),joint:route([R1,R2]),end:route([R2,SHOPS[2].pos]),
    arm1:route([R1,[2737.15,-1276.05],[2735.47,-1276.70],[2733.59,-1277.02],SHOPS[0].pos]),
    arm2:route([R2,[2737.31,-1293.39],[2735.90,-1294.70],[2733.80,-1295.59],[2731.14,-1295.94],SHOPS[1].pos])
  });
  const PATHS=Object.freeze([
    RAIL.stem.concat(RAIL.arm1.slice(1)),
    RAIL.stem.concat(RAIL.joint.slice(1),RAIL.arm2.slice(1)),
    RAIL.stem.concat(RAIL.joint.slice(1),RAIL.end.slice(1))
  ].map(Object.freeze));
  const RECEIVERS=Object.freeze(SHOPS.map((s,i)=>Object.freeze({x:s.pos[0]+(i<2?-2.25:0),
    z:s.pos[1]+(i<2?-1.79:-1.77),surface:Y+1.0095})));
  const STALLS=Object.freeze([
    Object.freeze({...P("tea","换班茶摊",2769.5,-1244.7),tag:"SHIFT TEA",tint:Object.freeze([.40,.64,.50]),w:14.6,d:8.15,pitch:.14}),
    Object.freeze({...P("ropes","旧缆与零件铺",2783.1,-1271.2),tag:"CORD / PARTS",tint:Object.freeze([.25,.52,.62]),w:14,d:13.2,pitch:-.08}),
    Object.freeze({...P("rice","来碗热汤",2778.7,-1293.1),tag:"NIGHT BOWL",tint:Object.freeze([.71,.43,.31]),w:16.6,d:12.4,pitch:.10}),
    Object.freeze({...P("shed","干棚回收台",2784.2,-1310.8),tag:"DRY RETURN",tint:Object.freeze([.59,.52,.39]),w:15.7,d:12.4,pitch:-.08})
  ]);
  const PUBLIC=Object.freeze([
    P("tea-queue","茶摊前",2767.75,-1239),
    P("parts-stand","旧件架前",2784.1,-1263.2),
    P("rice-bench","汤摊候位",2773.3,-1285.8),
    P("dry-rack","收件架前",2785.8,-1303.02)
  ]);
  const INK=[.108,.171,.184],STEEL=[.301,.382,.401],MINT=[.314,.552,.521],PALE=[.812,.835,.725],
    SAND=[.72,.615,.42],ZINC=[.47,.52,.52],EMBER=[.87,.40,.23],GOLD=[.93,.694,.26],GLASS=[.225,.55,.51],
    WOOD=[.452,.297,.205],WARM=[1,.747,.452],COAL=[.157,.21,.208],SIDING=[.217,.357,.372];
  const solid={material:21},metal={material:21,solid:false},chalk={material:2,solid:false},
    rib={material:5,wx:.68,wy:1.27,glyph:"|"},canvas={material:13,wx:.38,wy:.8},
    grab={material:26,wx:.45,wy:.21},soft={...grab,solid:false},porcelain={material:26,wx:.24,wy:.19},
    window={material:16,solid:false,emission:.12},glow={material:6,solid:false,emission:.66};
  function author(b){
    const objects=[];
    const part=(id,x,h,z,w,d,n,c,o=solid)=>b.part(id,x,Y+h,z,w,d,n,c,o);
    const cyl=(id,x,h,z,r,d,c,o=solid)=>b.cylinder(id,x,Y+h,z,r,d,r,c,o);
    const line=(id,a,c,d,t,o=solid)=>b.beam(id,[a[0],Y+a[1],a[2]],[c[0],Y+c[1],c[2]],d,t,o);
    const text=(id,word,x,h,z,c,size,yaw=0,o=glow)=>b.text(id,word,x,Y+h,z,c,size,{...o,yaw});
    const reg=(id,x,h,z,k,draw)=>{
      const start=b.objects.length;draw();
      objects.push(Object.freeze({id:b.current.id+"/"+id,kind:"street-prop",fixture:k,render:"native-webgl2-instanced",
        x,y:Y+h,z,groundY:Y,instanceRefs:Object.freeze(b.objects.slice(start).map(o=>o.id))}));
    };
    function lantern(id,x,z,c,h=3.15){
      reg(id,x,.065,z,"dry-lamp",()=>{
        cyl(id+"-base",x,.065,z,.18,.13,COAL);
        cyl(id+"-upright",x,(h+.13)*.5,z,.063,h-.13,SIDING);
        line(id+"-brace",[x,h-.34,z],[x+.32,h,z],.083,STEEL);
        part(id+"-lip",x+.30,h,z,.59,.09,.305,INK);
        part(id+"-lens",x+.31,h-.065,z,.51,.068,.255,c,glow);
      });
    }
    function lowCache(id,x,z,w,screen,c,type="box"){
      reg(id,x,.7,z,"cargo-"+type,()=>{
        for(const xx of [-.33,.33])part(id+"-heel"+xx,x+w*xx,.09,z,w*.18,.18,1.28,WOOD);
        part(id+"-body",x,.66,z,w,.97,1.36,c,{...rib,wx:.44,wy:.32});
        part(id+"-lid",x,1.16,z,w+.10,.11,1.44,INK);
        for(const a of [-.30,.30])part(id+"-belt"+a,x+w*a,.69,z+.693,.094,.84,.035,STEEL,metal);
        if(screen)text(id+"-word",screen,x,.71,z+.705,PALE,.155,0,metal);
      });
    }
    function booth(s,i){
      const {x,z,w,d,tint,pitch}=s,tag="shop-"+s.id;
      const f=z+d*.5,right=x+w*.5,left=x-w*.5;
      for(const xx of [left+.19,right-.19]){
        part(tag+"-base"+xx,xx,.104,z,.69,.208,d,SAND);
        part(tag+"-wing"+xx,xx,1.77,z,.26,3.3,d,tint,rib);
      }
      part(tag+"-back",x,1.71,z-d*.5,w,3.42,.23,tint,rib);
      part(tag+"-hood",x,3.67,z-.26,w+.49,.20,d+.83,SIDING,{...solid,pitch});
      part(tag+"-flashing",x,3.57,f+.16,w+.49,.13,.15,STEEL,metal);
      for(const a of [-1,1]){
        part(tag+"-beam"+a,x+w*.37*a,3.41,z,.16,.21,d+.12,INK);
        line(tag+"-strut"+a,[x+a*(w*.45),2.87,f-.15],[x+a*(w*.34),3.48,f+.08],.095,STEEL);
      }
      // Landing and opening, not a facade texture. The door gap remains
      // physically traversable and the shop counter is in a true shell.
      const tableX=x-w*.253;
      part(tag+"-counter-plinth",tableX,.41,f-.57,w*.43,.82,.97,WOOD,grab);
      part(tag+"-counter-top",tableX,.88,f-.57,w*.47,.13,1.11,SAND,grab);
      part(tag+"-threshold",x+w*.23,.021,f-.31,w*.39,.042,1.32,STEEL);
      part(tag+"-high-inset",x+w*.31,2.46,f-.24,w*.29,.79,.045,GLASS,window);
      part(tag+"-board",x,3.23,f+.16,w*.73,.45,.15,INK);
      text(tag+"-word",s.tag,x,3.25,f+.253,PALE,.272);
      const awning=i===0?1.86:i===3?1.72:1.78;
      for(let j=0;j<11;j++){
        part(tag+"-strip-"+j,x+w*.84*((j+.5)/11-.5),2.76,f+awning*.46,w*.84/11+.026,.084,awning,
          j%3===0?SAND:tint,{...canvas,pitch:.126});
      }
      part(tag+"-cloth-edge",x,2.635,f+awning*.91,w*.84,.23,.045,tint,{...canvas,solid:false});
      line(tag+"-pipe",[left+.17,3.15,f],[left+.17,.16,f],.065,STEEL);
      part(tag+"-spout",left+.17,.18,f+.10,.13,.12,.28,ZINC);
      for(let a=0;a<3;a++){
        const off=(a-1)*1.07;
        if(i===0||i===2){
          cyl(tag+"-pot"+a,tableX+off,1.045,f-.60,.255,.21,a%2?COAL:SAND,porcelain);
          cyl(tag+"-pot-lid"+a,tableX+off,1.185,f-.60,.262,.056,ZINC,metal);
          cyl(tag+"-knob"+a,tableX+off,1.243,f-.60,.055,.082,INK,solid);
        }else{
          part(tag+"-tray"+a,tableX+off,1.09,f-.61,1.01,.34,.62,a%2?tint:SAND,grab);
          part(tag+"-tray-slot"+a,tableX+off,1.14,f-.286,.39,.059,.028,PALE,metal);
        }
      }
      for(let a=0;a<3;a++) {
        const dx=x+w*.25+a*.44,z2=z-d*.35;
        cyl(tag+"-can"+a,dx,.34,z2,.202,.68,i%2?MINT:EMBER,solid);
        cyl(tag+"-can-rib"+a,dx,.62,z2,.216,.072,STEEL,metal);
      }
      if(i!==0){
        const px=x+w*.39,pz=f+.95;
        lowCache(tag+"-yardbox",px,pz,1.28,"",i%2?SAND:MINT,"stores");
      }
    }
    function spool(id,x,z,r,tint){
      reg(id,x,.56,z,"rope-spool",()=>{
        cyl(id+"-foot",x,.092,z,r,.184,WOOD,grab);
        cyl(id+"-hub",x,.60,z,r*.864,.89,tint,rib);
        cyl(id+"-rim",x,1.095,z,r,.174,WOOD,grab);
        cyl(id+"-bolt",x,1.204,z,r*.178,.091,STEEL);
        part(id+"-offcut",x+r*.65,.31,z-r*.68,.82,.61,.64,tint,grab);
      });
    }
    function receiving(s,i){
      const l="receiver-"+s.id,{x,z}=RECEIVERS[i];
      part(l+"-bench",x,.48,z,3.22,.89,1.40,STEEL,solid);
      part(l+"-bench-edge",x,.957,z,3.35,.105,1.52,s.color,solid);
      part(l+"-label",x,1.015,z+.776,2.12,.102,.05,INK,metal);
      text(l+"-mark",s.tag,x,1.048,z+.81,PALE,.207);
      if(i===2)text(l+"-mark-rear","C  CERAMIC",x,1.041,z-.79,s.color,.18,Math.PI);
      for(let j=0;j<3;j++){
        const px=x+(j-1)*1.00;
        part(l+"-jig"+j,px,1.198,z-.15,.52,.38,.65,j%2?WOOD:STEEL,grab);
        part(l+"-runner"+j,px,1.304,z-.12,.57,.088,.73,s.color,metal);
      }
      // Four true columns make local dry pockets without obstructing rail
      // approaches. West receivers use separate sight lines into the deck.
      const tz=i<2?z-2.78:z-.65,tx=i<2?x-2.8:x+2.6,ww=i<2?8.05:10.5,dd=i<2?7.5:6.5;
      for(const a of [-1,1])for(const d of [-1,1]){
        const sx=tx+a*(ww*.5-.43),sz=tz+d*(dd*.5-.32);
        part(l+"-pad-"+a+"-"+d,sx,.10,sz,.56,.20,.6,SAND);
        part(l+"-post-"+a+"-"+d,sx,1.65,sz,.145,3.11,.145,STEEL);
      }
      part(l+"-cap",tx,3.29,tz,ww,.166,dd,SIDING,{...solid,pitch:i===1?-.085:.073});
      part(l+"-fascia",tx,3.21,tz+dd*.5-.10,ww,.25,.135,s.color);
      text(l+"-banner",["A  LENS","B  SAIL","C  CERAMIC"][i],tx,3.225,tz+dd*.5-.012,INK,.216,0,metal);
    }
    function paintedPath(){
      // A visually legible service lane centred on an unchanged walkable
      // quay. Flush thin colour bands are not counted as occupied ground.
      for(const d of [-1,1]){
        const x=2754+d*1.83;
        for(let i=0;i<10;i++)part("walk-dash-"+d+"-"+i,x,.005,-1262.4-i*5.65,.078,.012,2.93,PALE,chalk);
        for(let i=0;i<3;i++)part("entry-dash-"+d+"-"+i,x,.005,-1236.70-i*5.35,.078,.012,2.83,PALE,chalk);
      }
      for(const z of [-1259.75,-1252.25])for(let j=0;j<19;j++){
        part("freight-dash-"+z+"-"+j,2712.46+j*4.44,.004,z,2.45,.009,.090,GOLD,chalk);
      }
      for(const [k,pts] of Object.entries(RAIL)){
        for(let i=1;i<pts.length;i++){
          const a=pts[i-1],c=pts[i],d=Math.hypot(c[0]-a[0],c[1]-a[1]);
          const nx=-(c[1]-a[1])/d,nz=(c[0]-a[0])/d,yaw=Math.atan2(c[0]-a[0],c[1]-a[1]);
          for(const o of [-.31,.31]){
            part("track-"+k+"-"+i+"-"+o,(a[0]+c[0])*.5+o*nx,.014,(a[1]+c[1])*.5+o*nz,.072,.025,d+.07,ZINC,{...metal,yaw});
          }
          const n=Math.ceil(d/1.58);
          for(let j=0;j<n;j++){
            const t=(j+.27)/n;
            part("track-shoe-"+k+"-"+i+"-"+j,a[0]+t*(c[0]-a[0]),.005,a[1]+t*(c[1]-a[1]),.935,.012,.172,COAL,{...chalk,yaw});
          }
        }
      }
    }
    return b.site(ID,"东港岸吊 · 七号修件市集",0,0,
      "码头旧铺面和三间真工棚夹着检修小车，两条货运边带、横向货道和原垂钓步道不停业。",()=>{
        paintedPath();
        // Southern apron, north-facing workers' gate, no gate across route.
        const z=-1236.65;
        for(const [i,x] of [2749.46,2758.66].entries()){
          part("gate-foot-"+i,x,.128,z,.72,.256,.72,SAND);
          part("gate-column-"+i,x,1.78,z,.18,3.40,.21,SIDING);
          part("gate-reflector-"+i,x,1.17,z+.12,.187,.35,.025,GOLD,glow);
        }
        part("gate-face",2754.05,3.22,z,7.94,.46,.16,INK);
        text("gate-title","EAST PORT 07",2754.05,3.245,z+.104,PALE,.274);
        text("gate-title-rear","REPAIR MARKET",2754.05,3.245,z-.108,GLASS,.236,Math.PI);
        STALLS.forEach(booth);
        // Shift staff check, leave a real shelf between the protected
        // cross-lane and A's turning rail, never a floor decal as coverage.
        const packet={id:"tally",tag:"SHIFT CHECK",x:2724.1,z:-1265.15,w:7.4,d:4.2,tint:SIDING,pitch:.075};
        booth(packet,1);
        lowCache("tally-slip-case",2730.57,-1265.6,2.36,"SLIPS",MINT,"manifest");
        SHOPS.forEach(receiving);
        for(const [i,x,z,c] of [
          [0,2718.45,-1245.5,WARM],[1,2740.10,-1245.97,WARM],[2,2790.45,-1245.3,WARM],
          [3,2746.54,-1263.9,WARM],[4,2760.30,-1263.1,WARM],[5,2760.40,-1280.7,PALE],
          [6,2760.6,-1298.2,WARM],[7,2761.5,-1315.6,PALE],
          [8,2733.3,-1284.9,PALE],[9,2733.1,-1303.1,WARM],[10,2791.0,-1300.1,WARM]
        ])lantern("lamp-"+i,x,z,c);
        for(const [i,x,z,w,lab,tint] of [
          [0,2719.6,-1241.6,3.57,"HOOKS",MINT],[1,2725.4,-1246.7,5.15,"TO SORT",SIDING],
          [2,2714.1,-1266.65,3.42,"A 07",MINT],[3,2714.3,-1285.9,3.87,"B 07",SAND],
          [4,2723.61,-1309.8,5.38,"RETURNS",SIDING],[5,2726.25,-1315.53,5.06,"REUSE",MINT],
          [6,2750.3,-1315.06,2.98,"C 07",SIDING],
          [7,2764.05,-1307.1,4.81,"LIDS",SAND],[8,2770.30,-1316.15,4.32,"APRONS",MINT],
          [9,2788.75,-1280.8,3.12,"KNOTS",SIDING]
        ])lowCache("sorting-"+i,x,z,w,lab,tint);
        for(const [i,x,z,r,c] of [
          [0,2722.09,-1248.73,.91,SAND],[1,2732.25,-1243.4,1.09,MINT],
          [2,2717.9,-1284.19,.89,MINT],[3,2725.1,-1284.77,1.24,SAND],[4,2717.9,-1307.25,1.08,SAND],
          [5,2764.7,-1274.25,1.06,SAND],[6,2767.6,-1280.1,.89,MINT],[7,2763.1,-1291.9,.86,EMBER],
          [8,2791.1,-1250.55,.85,MINT],[9,2732.1,-1314.8,1.06,EMBER]
        ])spool("spool-"+i,x,z,r,c);
        for(const [i,x,z] of [[0,2760.7,-1240.95],[1,2775.84,-1238.6],[2,2764.4,-1285.3],[3,2768.0,-1283.25]]) {
          reg("low-seat-"+i,x,.42,z,"canteen-bench",()=>{
            for(const a of [-1,1])part("bench-skid-"+i+"-"+a,x+.69*a,.155,z,.135,.31,.455,STEEL);
            part("bench-seat-"+i,x,.365,z,1.78,.104,.46,WOOD,grab);
            part("bench-lip-"+i,x,.443,z+.21,1.78,.053,.080,MINT,solid);
          });
        }
        for(const [i,q] of [CONSOLE,...SWITCHES].entries()){
          const x=q.x+1.035,z=q.z,tag="cabinet-"+i;
          reg(tag,x,1.12,z,"switch-stand",()=>{
            part(tag+"-heel",x,.092,z,.7,.184,.62,CONCRETE());
            part(tag+"-body",x,.544,z,.743,.83,.712,STEEL,rib);
            part(tag+"-top",x,1.010,z,.88,.16,.81,INK,solid);
            part(tag+"-insulator",x,.715,z+.369,.63,.234,.032,SAND,metal);
            text(tag+"-word",i===0?"SEND":"0"+i,x,.735,z+.394,INK,.157,0,metal);
          });
        }
      },{kind:"minigame",bounds:BOUNDS,streetObjects:objects});
  }
  function CONCRETE(){return [.38,.43,.42];}
  return Object.freeze({PREFIX,ID,Y,WITNESS,BOUNDS,CROSS,protectedRows,SPAWN,CONSOLE,SWITCHES,SHOPS,RECEIVERS,STALLS,PUBLIC,RAIL,PATHS,author});
});
