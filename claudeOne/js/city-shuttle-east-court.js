/* The shift market's second entrance. All distances are metres in the
 * existing city; the floor, the shooting circles and the basket are shared
 * by the renderer, the native walking path and the five-ball challenge. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleEastCourt=api;
})(typeof window==="undefined"?globalThis:window,function(){
  "use strict";
  const BOUNDS=Object.freeze([1474,-916,1617,-840]), F=-.04;
  const CX=1568.5,CZ=-867.8,ANGLE=-.2,co=Math.cos(ANGLE),si=Math.sin(ANGLE);
  const toWorld=(u,y,v)=>[CX+co*u-si*v,y,CZ+si*u+co*v];
  const toCourt=(x,z)=>[(x-CX)*co+(z-CZ)*si,-(x-CX)*si+(z-CZ)*co];
  const floorPoint=(u,v)=>{const [x,,z]=toWorld(u,F,v);return [x,z];};
  const HOOP=[7.95,3.02,0],RING=.239,TUBE=.011,BALL=.119,BOARD=8.78;
  const SPOTS=[[-.55,0],[1.15,-1.66],[1.95,1.72]];
  const WELD=Object.freeze({x:8.448,w:.55,h:.047,d:.103});
  const COLORS=["warm","teal","pink"];
  const SPAWN=Object.freeze({id:"east-port-bank-shot",siteId:"east-port/bank-court",name:"东港斜码集 · 转角擦板场",x:1561.5,y:F,z:-866.38,yaw:Math.PI/2+ANGLE,pitch:-.057});
  const WALKS={
    kitchen:[[1533.2,-878.86],[1553,-884.1],[1575.8,-887.3],[1596,-886],[1606,-879.3],[1608,-868],[1602,-857],[1595,-851],[1591.5,-844],[1591.5,-838],[1591.5,-832.2]],
    tins:[[1513,-888.1],[1516,-895],[1528,-901.3],[1546,-904],[1567,-903.4],[1586,-898.4],[1596,-886]],
    court:[[1534.32,-879],[1537,-870],[1543,-866.5],[1549,-865.2],[1552,-866],[1553,-865.8],[1555.8,-864.1],[SPAWN.x,SPAWN.z],floorPoint(...SPOTS[0])],
    supper:[[1534,-851],[1550.6,-849.5],[1569.2,-856],[1582,-855],[1595,-851]],
    repair:[[1516,-895],[1500,-895.4],[1484.2,-894.4],[1483.5,-905.16],[1505.3,-905.42]]
  };
  // Selected, unequal shop bays from the paper plan. The west stalls belong
  // to the existing copper-scale shop, not to this inventory.
  const STOCK=[
    ["metal-fair-0-0","rack",1479.6,-907.3,2.2,1.7,0.86,-0.15486],
    ["metal-fair-0-1","window",1489.9,-908.3,2.9,2.12,0.95,-0.07486],
    ["metal-fair-0-2","stock",1501.2,-908.5,2.45,1.92,1.8,0.00514],
    ["metal-fair-0-3","wall",1510.3,-911.1,2.9,1.77,0.4,-0.15486],
    ["metal-fair-1-0","bench",1480.3,-898.2,2.15,1.1,0.78,-0.34985],
    ["metal-fair-1-1","kiosk",1489.3,-899.3,2.58,2.2,1.85,-0.26985],
    ["metal-fair-1-2","stand",1498.5,-899.7,1.88,1.42,0.87,-0.18985],
    ["metal-fair-1-3","side",1508.4,-900.8,2.7,1.49,0.27,-0.34985],
    ["metal-fair-1-4","rack",1518.1,-903.7,2.2,1.7,0.86,-0.26985],
    ["metal-fair-1-5","bench",1538.8,-896.7,2.15,1.1,0.78,-0.18985],
    ["metal-fair-1-6","kiosk",1548.4,-895.7,2.58,2.2,1.85,-0.34985],
    ["metal-fair-1-7","stand",1558.1,-898,1.88,1.42,0.87,-0.26985],
    ["metal-fair-1-8","side",1567,-895.5,2.7,1.49,0.27,-0.18985],
    ["metal-fair-1-9","rack",1576.5,-906.7,2.2,1.7,0.86,-0.34985],
    ["metal-fair-1-10","bench",1585,-904.9,2.15,1.1,0.78,-0.26985],
    ["metal-fair-2-3","kiosk",1507,-891.3,2.58,2.2,1.85,-0.28132],
    ["metal-fair-2-5","stand",1527,-891.4,1.88,1.42,0.87,-0.12132],
    ["metal-fair-2-7","recess",1546.3,-888.8,2.24,1.85,0.49,-0.20132],
    ["metal-fair-2-8","kiosk",1555.7,-893.4,2.58,2.2,1.85,-0.12132],
    ["metal-fair-2-9","window",1565.4,-891.8,2.9,2.12,0.95,-0.28132],
    ["metal-fair-2-10","stand",1574.7,-894.1,1.88,1.42,0.87,-0.20132],
    ["metal-fair-2-11","table",1584.5,-890.9,2.2,0.89,1.51,-0.12132],
    ["metal-fair-2-12","recess",1594.4,-894.9,2.24,1.85,0.49,-0.28132],
    ["metal-fair-2-13","kiosk",1604.8,-896.1,2.58,2.2,1.85,-0.20132],
    ["tea-lantern-3-6","planter",1539.4,-883.4,1.1,1.05,0.87,0.37023],
    ["tea-lantern-3-7","rack",1556,-879.5,2.2,1.7,0.86,0.45023],
    ["tea-lantern-3-8","bench",1566.5,-882,2.15,1.1,0.78,0.53023],
    ["tea-lantern-3-9","side",1575.7,-882.1,2.7,1.49,0.27,0.37023],
    ["tea-lantern-3-10","table",1585.8,-882.1,2.2,0.89,1.51,0.45023],
    ["tea-lantern-3-11","planter",1594.8,-882.2,1.1,1.05,0.87,0.53023],
    ["tea-lantern-3-12","rack",1605,-889.1,2.2,1.7,0.86,0.37023],
    ["tea-lantern-4-6","table",1541.1,-876,2.2,0.89,1.51,-0.62383],
    ["tea-lantern-4-7","counter",1549.8,-878.6,2.48,1.1,0.9,-0.54383],
    ["tea-lantern-4-11","table",1588.5,-872.5,2.2,0.89,1.51,-0.46383],
    ["tea-lantern-4-13","planter",1613.4,-879.6,1.1,1.05,0.87,-0.54383],
    ["tea-lantern-5-5","counter",1542.6,-861.1,2.48,1.1,0.9,0.85131],
    ["tea-lantern-5-6","shade",1551.7,-861.4,3.3,2.48,1.72,0.69131],
    ["tea-lantern-5-7","bench",1561.6,-859.9,2.15,1.1,0.78,0.77131],
    ["tea-lantern-5-9","planter",1581.1,-863.6,1.1,1.05,0.87,0.69131],
    ["tea-lantern-5-10","counter",1591,-863.5,2.48,1.1,0.9,0.77131],
    ["tea-lantern-5-12","bench",1614,-871.3,2.15,1.1,0.78,0.69131],
    ["night-pot-6-5","table",1547.2,-844.7,2.2,0.89,1.51,0.32352],
    ["night-pot-6-6","window",1557.3,-846.1,2.9,2.12,0.95,0.16352],
    ["night-pot-6-8","stock",1576.8,-849.3,2.45,1.92,1.8,0.32352],
    ["night-pot-6-9","planter",1586.2,-846.9,1.1,1.05,0.87,0.16352],
    ["night-pot-6-11","window",1607.1,-845.6,2.9,2.12,0.95,0.32352],
    ["night-pot-7-11","window",1609,-859.7,2.9,2.12,0.95,0.60162],
    ["night-pot-7-12","stand",1614.5,-861.9,1.88,1.42,0.87,0.44162],
    ["night-pot-8-0","shade",1594.5,-906.7,3.3,2.48,1.72,1.97288],
    ["night-pot-8-1","stand",1600,-903.6,1.88,1.42,0.87,2.05288],
    ["night-pot-8-2","bench",1610.5,-905.3,2.15,1.1,0.78,2.13288],
    ["joint-01-soft-stop","soft-stop",1592.5,-854.5,0.74,1.07,0.68,0],
    ["joint-02-spare-urn","spare-urn",1601.5,-863,0.74,1.07,0.68,0],
    ["joint-03-mailbox","mailbox",1529,-899,0.74,1.07,0.68,0],
    ["joint-04-stall-rail","stall-rail",1544,-906,0.74,1.07,0.68,0],
    ["joint-05-net-post","net-post",1580,-872.5,0.74,1.07,0.68,0],
    ["joint-06-bucket-shelf","bucket-shelf",1548.5,-871.5,0.74,1.07,0.68,0],
    ["joint-08-rack-end","rack-end",1602.5,-878.5,0.74,1.07,0.68,0],
    ["joint-09-ash-bin","ash-bin",1563,-906,0.74,1.07,0.68,0],
    ["joint-10-standpipe","standpipe",1583,-857,0.74,1.07,0.68,0],
    ["joint-11-signpost","signpost",1518.5,-899,0.74,1.07,0.68,0],
    ["joint-13-mailbox","mailbox",1533,-904.5,0.74,1.07,0.68,0],
    ["joint-14-bottle-bin","bottle-bin",1552.5,-906,0.74,1.07,0.68,0],
    ["joint-16-sheet-corner","sheet-corner",1538.5,-866,0.74,1.07,0.68,0],
    ["joint-17-vent-pipe","vent-pipe",1556,-855,0.74,1.07,0.68,0],
    ["joint-18-worklight","worklight",1584,-896.5,0.74,1.07,0.68,0],
    ["joint-19-market-sign","market-sign",1604,-870,0.74,1.07,0.68,0],
    ["joint-20-rack-end","rack-end",1573.5,-904,0.74,1.07,0.68,0],
    ["joint-21-stall-rail","stall-rail",1556.5,-887,0.74,1.07,0.68,0],
    ["joint-24-lamp-base","lamp-base",1560,-871.5,0.74,1.07,0.68,0],
    ["joint-26-produce-box","produce-box",1595,-891,0.74,1.07,0.68,0],
    ["joint-27-table-foot","table-foot",1600.5,-852.5,0.74,1.07,0.68,0],
    ["joint-29-net-post","net-post",1545,-855,0.74,1.07,0.68,0],
    ["joint-31-worklight","worklight",1574,-884,0.74,1.07,0.68,0],
    ["joint-32-mailbox","mailbox",1572.5,-853.5,0.74,1.07,0.68,0],
    ["joint-33-bottle-bin","bottle-bin",1564,-861.5,0.74,1.07,0.68,0],
    ["joint-34-stall-rail","stall-rail",1571,-874,0.74,1.07,0.68,0],
    ["joint-35-clay-pot","clay-pot",1522.5,-903.5,0.74,1.07,0.68,0],
    ["joint-37-shade-foot","shade-foot",1589.5,-898,0.74,1.07,0.68,0],
    ["joint-41-display-foot","display-foot",1590.5,-850,0.74,1.07,0.68,0],
    ["joint-42-repair-box","repair-box",1608,-881,0.74,1.07,0.68,0],
    ["joint-43-worklight","worklight",1566.5,-852.5,0.74,1.07,0.68,0],
    ["joint-44-worklight","worklight",1553.5,-870,0.74,1.07,0.68,0],
    ["joint-45-loose-rack","loose-rack",1567,-873,0.74,1.07,0.68,0],
    ["joint-46-scale-leg","scale-leg",1494.5,-903.5,0.74,1.07,0.68,0],
    ["joint-48-tea-urn","tea-urn",1516,-897.5,0.74,1.07,0.68,0],
    ["joint-49-herb-pot","herb-pot",1533.5,-905.5,0.74,1.07,0.68,0],
    ["joint-50-bench-end","bench-end",1593.5,-872,0.74,1.07,0.68,0],
    ["joint-52-road-arrow","road-arrow",1576.5,-864,0.74,1.07,0.68,0],
    ["joint-57-folding-stool","folding-stool",1569,-862.5,0.74,1.07,0.68,0],
    ["joint-59-tea-crate","tea-crate",1546,-855,0.74,1.07,0.68,0],
    ["joint-79-light-post","light-post",1603,-871,0.74,1.07,0.68,0],
    ["joint-80-water-cabinet","water-cabinet",1601,-885.5,0.74,1.07,0.68,0],
    ["joint-81-balcony-basket","balcony-basket",1604.5,-855.5,0.74,1.07,0.68,0]
  ];
  const sheet={material:21},stone={material:23},floor={material:24},wood={material:26},
    cloth={material:13,solid:false},paint={material:26,solid:false},
    neon={material:6,emission:.61,parameter:3.4,solid:false};
  function paving(b){
    for(const [kind,points] of Object.entries(WALKS)){
      const width={kitchen:3.15,tins:2.75,supper:2.80,court:2.55,repair:2.4}[kind];
      for(let i=1;i<points.length;i++){
        if(kind==="kitchen"&&i>=9||kind==="court"&&i>=7)continue;
        const [x,z]=points[i-1],[u,v]=points[i];
        const dx=u-x,dz=v-z,L=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);
        // Original western slabs already run a little past their survey endpoints.
        const inset=i===1?{kitchen:.9,tins:3.54,court:1.65,supper:.42,repair:0}[kind]:0;
        const px=x+dx*(L+inset)/(2*L),pz=z+dz*(L+inset)/(2*L);
        const key=kind+"-"+i;
        b.part("walk-"+key,px,F-.054,pz,width,.108,L-inset+.018,kind==="tins"?"roof":"asphalt",{...floor,yaw});
        b.part("inlay-"+key,px+dz*.40*width/L,F+.007,pz-dx*.40*width/L,.097,.014,L-inset,
          kind==="court"?"warm":kind==="supper"?"red":"teal",{...paint,yaw});
      }
    }
    b.part("fork-tile",1535.68,F-.061,-878.15,4.34,.104,4.72,"roof",floor);
    const a=[1590.05,.36,-837.967],b1=[1592.95,.36,-837.967],c=[1590.05,F,-844.032],d=[1592.95,F,-844.032];
    b.triangle("dock-ramp-l",[a,d,c],"blue",floor);
    b.triangle("dock-ramp-r",[d,a,b1],"blue",floor);
    for(let j=1;j<11;j++)b.part("step-line-"+j,1591.5,F+j*.4/11+.013,-844+6*j/11,
      j%2?.62:.36,.018,.104,"warm",paint);
  }
  function booth(b,f,i){
    const [key,kind,x,z,w,h,d,yaw]=f,angle=-yaw,c=Math.cos(yaw),s=Math.sin(yaw);
    const p=(u,y,v)=>[x+u*c-v*s,y,z+u*s+v*c];
    const box=(label,u,y,v,dx,dy,dz,color,opts=sheet)=>b.part(key+"-"+label,...p(u,y,v),dx,dy,dz,color,{yaw:angle,...opts});
    const pole=(label,u,y,v,r,L,color,opts=sheet)=>b.cylinder(key+"-"+label,...p(u,y,v),r,L,r,color,opts);
    const shade=i%3===0?"red":i%3===1?"teal":"blue",west=key.startsWith("metal-");
    const sign=west?"silver":"warm";
    if(["rack","stand","window","recess","kiosk","stock","wall","side"].includes(kind)){
      const awning=kind==="window"||kind==="kiosk"||kind==="recess";
      const H=awning?2.57:h;
      box("back",0,(H-.09)/2,-d*.34,w,H+.09,Math.min(.17,d*.27),shade,stone);
      box("shelf",0,.836,.03,w,.145,d,sign,wood);
      if(kind==="side"||kind==="wall"){
        box("border",0,H-.28,0,w*.86,.25,.06,"ink");
        box("lane",0,H-.28,.056,w*.67,.094,.057,"warm",neon);
        return;
      }
      for(const k of [-1,1])box("stile-"+k,k*w*.446,(H-.09)/2,.028,.105,H+.09,d*.9,west?"roof":"brick");
      if(awning){
        for(let j=-2;j<=2;j++)box("cloth-"+j,j*w*.2,H+.01,.57,w*.202,.128,1.87,j%2?"white":shade,{...cloth,pitch:.16});
        box("valance",0,H-.231,1.46,w,.217,.065,shade,cloth);
        box("lamp",-.06,H-.21,.49,w*.57,.075,.096,sign,neon);
      }else box("visor",0,H,d*.08,w+.14,.134,d+.18,"roof");
      for(let j=0;j<3;j++){
        const height=.21+.07*((j+i)%3);
        box("stock-"+j,(j-1)*w*.231,.911+height/2,d*.135,w*.208,height,d*.46,j===1?sign:"ivory",paint);
      }
    }else if(["shade","table","counter"].includes(kind)){
      const shadeRoof=kind==="shade"||kind==="counter";
      box("bench",0,.84,0,w,.138,d,"ivory",wood);
      box("door",0,.35,-.083,w*.82,.89,d*.66,shade,stone);
      for(let j=0;j<3;j++){
        const r=.119+.017*((i+j)%3);
        pole("pot-"+j,(j-1)*w*.239,1.027,.1,r,.236,j===0?"ink":sign,paint);
        pole("tea-"+j,(j-1)*w*.239,1.147,.1,r*.76,.022,"brick",paint);
      }
      if(shadeRoof){
        for(const side of [-1,1])pole("leg-"+side,w*side*.45,1.762,-d*.38,.058,1.84,"roof");
        box("head",0,2.54,.091,w+.25,.126,d+.54,shade,{...cloth,pitch:.116});
        box("ribbon",0,2.38,d*.49+.335,w+.24,.217,.065,sign,cloth);
      }
    }else if(["bench","bench-end","folding-stool","soft-stop","table-foot","scale-leg"].includes(kind)){
      box("seat",0,.563,.016,w,.112,d,"ivory",wood);
      box("back",0,.79,-d*.399,w,.41,.088,shade,wood);
      for(const k of [-1,1])box("leg-"+k,k*w*.31,.229,0,.115,.67,d*.72,"ink");
    }else if(["planter","herb-pot","clay-pot","balcony-basket"].includes(kind)){
      pole("pot",0,.433,0,.333,1.06,"brick",{...stone,parameter:1.133});
      pole("soil",0,.974,0,.355,.089,"ink",stone);
      for(let j=-1;j<=1;j++)b.ball(key+"-leaf-"+j,...p(j*.178,1.202+(j===0?.157:0),j*.069),.20,.31,.191,
        j===0?"green":"leaf",{material:4,solid:false,roll:-j*.53});
    }else if(["lamp-base","light-post","worklight","net-post","market-sign","signpost","road-arrow","shade-foot","vent-pipe"].includes(kind)){
      const signpost=["market-sign","signpost","road-arrow"].includes(kind);
      const high=signpost?2.15:3.46;
      pole("base",0,.202,0,.208,.604,"stone",stone);
      pole("post",0,(high-.09)/2,0,.074,high+.09,"ink");
      box("rail",0,high,.093,signpost?1.47:.77,signpost?.47:.254,.233,shade);
      box("glow",0,high,.222,signpost?1.14:.64,signpost?.09:.164,.033,"warm",neon);
      if(signpost)for(let j of [-1,1])box("arrow-"+j,.41,high+j*.074,.228,.302,.082,.054,"warm",{...neon,roll:-j*.49});
    }else if(["spare-urn","tea-urn","standpipe","ash-bin","bottle-bin"].includes(kind)){
      pole("tank",0,.533,0,.32,1.261,sign);
      pole("band",0,.88,0,.337,.112,shade);
      pole("lid",0,1.201,0,.28,.105,"ink");
      box("handle",.27,1.027,0,.204,.088,.106,"roof");
    }else{
      const mail=kind==="mailbox",end=kind==="stall-rail"||kind==="sheet-corner";
      box("cab",0,.493,0,w,1.192,end?.188:d,mail?"red":shade,stone);
      box("cap",0,1.133,0,w+.055,.103,end?.266:d+.095,"ivory");
      box("label",0,.865,end?.109:d*.5+.015,w*.657,mail?.084:.211,.04,mail?"ink":"warm",paint);
      if(!mail&&!end)for(const k of [-1,1])box("strap-"+k,k*w*.37,.54,d*.5,.05,.99,.058,"roof",paint);
    }
  }

  function court(b){
    const slab=(key,u,y,v,w,h,d,color,opts)=>b.part(key,...toWorld(u,y,v),w,h,d,color,{yaw:-ANGLE,...opts});
    slab("court",0,F-.053,0,22.5,.106,8.6,"teal",floor);
    slab("entry-tile",-12.11,F-.061,.88,3.65,.104,3.67,"roof",floor);
    slab("key",6.61,F+.005,0,7.82,.01,4.17,"brick",paint);
    for(const side of [-1,1]){
      slab("sideline-"+side,0,F+.018,side*3.91,21,.016,.094,"white",paint);
      slab("baseline-"+side,side*10.5,F+.018,0,.094,.016,7.89,"white",paint);
      slab("lane-"+side,6.61,F+.018,side*2.11,7.82,.016,.092,"white",paint);
    }
    slab("throw-line",2.72,F+.018,0,.085,.016,4.22,"white",paint);
    // Paint segments, not an invisible circular trigger on a blank slab.
    for(const [i,[u,v]] of SPOTS.entries()){
      for(const side of [-1,1]){
        slab("line-u-"+i+"-"+side,u+side*.57,F+.017,v,.094,.022,1.24,COLORS[i],paint);
        slab("line-v-"+i+"-"+side,u,F+.017,v+side*.57,1.24,.022,.094,COLORS[i],paint);
      }
      for(let j=0;j<=i;j++)slab("bars-"+i+"-"+j,u,F+.017,v+(j-i/2)*.221,.423,.021,.1,"white",paint);
    }
    slab("basket-foot",10.2,1.69,0,.49,3.46,.64,"ink",sheet);
    slab("basket-arm",9.49,3.25,0,1.42,.23,.194,"silver",sheet);
    slab("bank-board",BOARD,3.30,0,.13,1.15,1.82,"ivory",stone);
    slab("weld",WELD.x,HOOP[1],0,WELD.w,WELD.h,WELD.d,"red",sheet);
    for(const j of [-1,1]){
      slab("bank-edge-"+j,8.694,3.30,j*.369,.039,.581,.047,"red",paint);
      slab("bank-face-"+j,8.694,3.30+j*.277,0,.039,.05,.774,"red",paint);
    }
    const hoop=Array.from({length:16},(_,i)=>toWorld(HOOP[0]+RING*Math.cos(i*Math.PI/8),HOOP[1],RING*Math.sin(i*Math.PI/8)));
    b.ring("rim",hoop,TUBE*2,"red",sheet);
    for(let i=0;i<8;i++)b.beam("net-"+i,hoop[i*2],
      toWorld(HOOP[0]+.144*Math.cos(i*Math.PI/4+.39),2.632,.144*Math.sin(i*Math.PI/4+.39)),.014,"white",paint);
    slab("score",9.365,4.21,0,.147,.59,3.4,"ink",sheet);
    b.beam("score-support",toWorld(10.2,3.37,0),toWorld(9.37,4.11,0),.151,"roof",sheet);
    // Lamp sockets in the adjacent night stall echo the three player marks.
    for(let j=0;j<3;j++)b.cylinder("bowl-"+j,1590.56+j*.46,.984,-863.25,.148,.126,.148,"ivory",{...stone,parameter:1.3,solid:false});
  }
  function street(b){
    // Lean-to awnings over the repair arcade; swinging lights hung between
    // actual uprights rather than treating aerial details as ground solids.
    const piers=[[1479.61,-907.23],[1489.91,-908.36],[1501.19,-908.5],[1510.3,-911.12]];
    for(let i=0;i<piers.length;i++){
      const [x,z]=piers[i]; b.cylinder("lean-post-"+i,x,1.746,z,.09,3.70,.09,"ink",sheet);
      if(!i)continue;
      const [p,q]=piers[i-1],a=[p,3.49,q-1.17],c=[x,3.49,z-1.17],d=[x,3.16,z+2.2],e=[p,3.16,q+2.2];
      b.triangle("tin-"+i+"a",[a,d,c],i===2?"blue":"roof",cloth);
      b.triangle("tin-"+i+"b",[a,e,d],i===2?"teal":"silver",cloth);
      b.beam("tin-edge-"+i,e,d,.138,"brick",sheet);
    }
    for(const [i,[x,z,p,q]] of [[1553.5,-870,1560,-871.5],[1560,-871.5,1580,-872.5],[1580,-872.5,1603,-871]].entries()){
      // These wires are to the north of the ball's flight, not across it.
      const at=f=>[x+(p-x)*f,3.365-1.85*f*(1-f),z+(q-z)*f];
      for(let j=0;j<7;j++){
        b.beam("string-"+i+"-"+j,at(j/7),at((j+1)/7),.039,"ink",cloth);
        if(j%2===1){
          const [u,y,v]=at(j/7);
          b.cylinder("lantern-"+i+"-"+j,u,y-.135,v,.107,.284,.107,i%2?"warm":"red",neon);
        }
      }
    }
  }
  function author(b){
    const stock=[];
    const stage=b.site("bank-court","东港斜码集 · 转角擦板场",0,0,
      "穿过修补棚能遇到港口夜班的半场球局。三块球印对着夜宵摊的三只碗。沿东口蓝坡回机修村。",()=>{
        paving(b);
        for(const [i,f] of STOCK.entries()){
          const start=b.objects.length;
          booth(b,f,i);
          const [id,kind,x,z]=f;
          stock.push(Object.freeze({id:"east-port/bank-court/"+id,kind:"street-prop",fixture:kind,x,z,y:.78,groundY:-.1,
            render:"native-webgl2-instanced",instanceRefs:b.objects.slice(start).map(o=>o.id)}));
        }
        street(b);
        court(b);
      },{kind:"micro-lot",bounds:[1474,-916,1617,-837.96]});
    stage.streetObjects=stock;
  }


  const period=1.75, g=9.81, step=1/360, boardFace=BOARD-.065-BALL, bounce=.78;
  const idealPower=i=>[.71,.54,.43][i];
  const meter=seconds=>1-Math.abs(1-(Math.max(0,seconds)/period)%2);
  // Resolve a metre-scale shot against the physical board face and bent rim.
  // The timing bar controls launch speed, NOT a boolean make/miss switch.
  function shoot(u,v,power,spot){
    const t=1.29,originY=1.7, delta=power-idealPower(spot);
    const velocityOffset=Math.max(-.33,Math.min(.358,delta*(.63+7*delta*delta)+(spot===0?.034:0)));
    let vx=(boardFace-u+(boardFace-HOOP[0])/bounce)/t+velocityOffset;
    let vz=-v/t,vy=(HOOP[1]-originY)/t+.5*g*t, y=originY;
    let bankAt=null,rimAt=null,basketAt=null;
    const arc=[[u,y,v]];
    for(let i=1;i<=5/step;i++){
      const last=[u,y,v];
      u+=vx*step;v+=vz*step;y+=vy*step-g*step*step/2;vy-=g*step;
      // Catch the occasional low throw that travels below the board.
      const post=10.2-.245-BALL;
      if(u>post&&last[0]<=post&&Math.abs(v)<.32+BALL&&y<3.42+BALL){
        u=post-(u-post)*.44;vx=-.44*Math.abs(vx);
      }
      if(vx>0&&last[0]<boardFace&&u>=boardFace&&y>=3.3-.575-BALL&&y<=3.3+.575+BALL&&Math.abs(v)<.91+BALL){
        u=boardFace-(u-boardFace)*bounce;vx*=-bounce;bankAt=i*step;
      }
      // The short connector is solid in the native scene. A low bank can
      // hit its top or side even when it misses the circular rim entirely.
      const ax=u-Math.max(WELD.x-WELD.w/2,Math.min(WELD.x+WELD.w/2,u));
      const ay=y-Math.max(HOOP[1]-WELD.h/2,Math.min(HOOP[1]+WELD.h/2,y));
      const az=v-Math.max(-WELD.d/2,Math.min(WELD.d/2,v));
      const arm2=ax*ax+ay*ay+az*az;
      if(arm2<BALL*BALL&&arm2>1e-12){
        const d=Math.sqrt(arm2),nx=ax/d,ny=ay/d,nz=az/d;
        const dot=nx*vx+ny*vy+nz*vz,push=BALL-d;
        if(dot<0){
          vx-=1.34*dot*nx;vy-=1.34*dot*ny;vz-=1.34*dot*nz;
          // A slight downhill roll along the bracket prevents balancing
          // forever on the horizontal top face under repeated contact.
          if(ny>.98&&Math.abs(dot)<.2)vx-=1.4*step;
          rimAt??=i*step;
        }
        u+=nx*push;v+=nz*push;y+=ny*push;
      }
      const du=u-HOOP[0],dy=y-HOOP[1],dist=Math.hypot(du,v);
      const rimDistance=Math.hypot(dist-RING,dy);
      if(rimDistance<BALL+TUBE&&dist>1e-7&&rimDistance>1e-7){
        const nx=(dist-RING)*du/(dist*rimDistance),ny=dy/rimDistance,nz=(dist-RING)*v/(dist*rimDistance);
        const dot=nx*vx+ny*vy+nz*vz,push=BALL+TUBE-rimDistance;
        if(dot<0){
          // Don't repeatedly damp the tangent of a rolling ball. That
          // creates static friction on the rim and suspends close misses.
          const rolling=Math.abs(dot)<.18;
          vx=(vx-1.52*dot*nx)*(rolling?1:.72);
          vy=(vy-1.52*dot*ny)*(rolling?1:.79);
          vz=(vz-1.52*dot*nz)*(rolling?1:.51);
          rimAt??=i*step;
        }
        u+=nx*push;v+=nz*push;y+=ny*push;
      }
      if(!basketAt&&last[1]>HOOP[1]&&y<=HOOP[1]&&vy<0){
        const k=(last[1]-HOOP[1])/(last[1]-y);
        const xHit=last[0]+(u-last[0])*k,zHit=last[2]+(v-last[2])*k;
        if(Math.hypot(xHit-HOOP[0],zHit)<=RING-TUBE-BALL)basketAt=i*step;
      }
      if(y<F+BALL){
        const k=(last[1]-F-BALL)/(last[1]-y);
        u=last[0]+(u-last[0])*k;v=last[2]+(v-last[2])*k;y=F+BALL;
      }
      arc.push([u,y,v]);
      if(y===F+BALL)break;
    }
    return {arc,bankAt,rimAt,basketAt,land:(arc.length-1)*step,spot,power};
  }
  function sample(shot,time){
    const pts=shot.arc;
    if(time<shot.land){
      const i=Math.max(0,Math.floor(time/step)),a=pts[i],b=pts[i+1]||a;
      return a.map((x,j)=>x+(b[j]-x)*(time/step-i));
    }
    const [x,y,z]=pts.at(-1),[u,,v]=pts[0],f=Math.min(1,(time-shot.land)/.97);
    // Hand it back with two progressively smaller bounces. This is not a
    // second scoring pass; the recorded launch plate never changes midair.
    return [x+(u-x)*f,y+Math.abs(Math.sin(Math.PI*2*f))*(1.35-f*.96),z+(v-z)*f];
  }

  function create(){
    let shots=0,score=0,lit=0,hits=0,turn=0,nonce=0,charging=null,flight=null;
    let result="",lastHit=0,service=0,justServed=-20,contact=0;
    const serviceSpot=[1591.02,1.18,-863.5];
    function spotAt(p,check){
      if(!p||![p.x,p.y,p.z,p.yaw].every(Number.isFinite)||Math.abs(p.y-F)>.095)return -1;
      const [u,v]=toCourt(p.x,p.z);
      // Both shoes must fit within the inner stripe, including on the corners.
      const index=SPOTS.findIndex(([a,b])=>Math.abs(u-a)<.407&&Math.abs(v-b)<.407);
      if(index<0)return -1;
      const [x,y,z]=toWorld(HOOP[0]-.59,HOOP[1]+.14,0);
      const toward=Math.atan2(x-p.x,p.z-z);
      if(Math.cos(toward-p.yaw)<.45||!check({x:p.x,y:p.y+1.59,z:p.z},{x,y,z}))return -1;
      return index;
    }
    function cancel(){
      if(charging){nonce++;charging=null;}
    }
    function tick(time,p,check){
      if(flight){
        const age=time-flight.start;
        if(!flight.recorded&&age>=(flight.basketAt??flight.land)){
          flight.recorded=true;
          shots++;
          if(flight.basketAt){
            score++;hits|=1<<(shots-1);lastHit=turn;
            const before=lit;
            lit|=1<<flight.spot;
            if(lit===7&&before!==lit){service=turn;justServed=time;}
            result=flight.bankAt?"擦板进了":"空心入网";
          }else result=flight.rimAt?"磕到篮圈":flight.power>idealPower(flight.spot)?"力气大了":"差一点力";
        }
        if(age>=flight.land)contact=turn;
        if(age>=flight.land+.97){flight=null;nonce++;}
      }
      const spot=spotAt(p,check);
      if(charging&&(spot!==charging.spot||time-charging.start>10))cancel();
      return spot;
    }
    function view(time,p,check){
      const spot=tick(time,p,check);
      if(!p||Math.hypot(p.x-CX,p.z-CZ)>14||Math.abs(p.y-F)>.4)return null;
      const kind=flight?"flight":charging?"throw":shots===5?"replay":"ready";
      const power=charging?meter(time-charging.start):0;
      const command=spot>=0&&!flight?{id:"bank-"+spot,nonce,kind,
        label:charging?"出手":shots===5?"再来五球":"蓄力 · 第 "+(shots+1)+" 球"}:null;
      const balls=shots+" 投 "+score+" 中",left=3-Number(!!(lit&1))-Number(!!(lit&2))-Number(!!(lit&4));
      let hint;
      if(time-justServed<2.15&&!charging)hint="菜齐了！球别传过来！";
      else if(charging)hint="绿带出手 · "+Math.round(power*100)+" / "+Math.round(idealPower(spot)*100);
      else if(flight&&!flight.recorded)hint="第 "+(shots+1)+" 球 · "+(flight.spot+1)+" 号位";
      else if(shots===5)hint=balls+(lit===7?" · 三桌开饭！":" · 还差 "+left+" 桌");
      else if(spot<0)hint="站进彩框，面向篮板 · 三点各进一球";
      else if(!shots)hint="长按 E 松手投，或点两次互动 · 每点进一球";
      else hint=result+" · "+balls+(left?" · 还差 "+left+" 桌":" · 满桌");
      return {kind,spot,command,hint,power,shots,score,lit,hits,turn};
    }
    function action(input,time,p,check){
      const state=view(time,p,check),button=state?.command;
      if(!button||input.id!==button.id||input.nonce!==nonce||input.kind!==button.kind)return false;
      if(charging){
        const [u,v]=toCourt(p.x,p.z);
        flight={...shoot(u,v,state.power,state.spot),start:time,recorded:false};
        turn++;charging=null;
      }else{
        if(shots===5){shots=score=lit=hits=0;result="";justServed=-20;}
        charging={spot:state.spot,start:time};
      }
      nonce++;
      return true;
    }
    function draw(eye,time,reduced){
      if(!eye||Math.hypot(eye[0]-CX,eye[2]-CZ)>44||Math.abs(eye[1]-F)>12)return null;
      return (b,audio)=>{
        b.site("bank-shot-live","斜码集 · 夜班球局",0,0,"五球一局，三个投点各亮一盏摊灯。",()=>{
          const block=(id,u,y,v,w,h,d,color,mat)=>b.part(id,...toWorld(u,y,v),w,h,d,color,{...mat,yaw:-ANGLE});
          for(let i=0;i<5;i++)block("attempt-"+i,9.242,4.337,(i-2)*.501,.075,.129,.34,
            (hits&(1<<i))?"warm":i<shots?"red":"stone",i<shots?neon:paint);
          for(let i=0;i<3;i++){
            const on=!!(lit&(1<<i));
            block("stall-"+i,9.231,4.076,(i-1)*.642,.068,.108,.219+.102*i,on?COLORS[i]:"stone",on?neon:paint);
            b.ball("rice-"+i,serviceSpot[0]+(i-1)*.46,1.067,serviceSpot[2]+.25,.124,.085,.127,
              on?"white":"ink",on?neon:paint);
          }
          if(charging){
            const ideal=idealPower(charging.spot);
            block("bar",9.224,4.752,0,.055,.141,3.472,"ink",paint);
            // From the player looking down local +U, +V is screen right.
            block("zone",9.164,4.75,3.22*(ideal-.5),.067,.149,.381,[.22,.98,.28],neon);
            block("marker",9.1,4.756,3.22*(meter(time-charging.start)-.5),.054,.289,.075,"white",neon);
          }
          const [u,y,v]=flight?sample(flight,time-flight.start):charging?
            [SPOTS[charging.spot][0]+.548,1.09,SPOTS[charging.spot][1]+.226]:[-2.031,F+BALL,.071];
          b.ball("basketball",...toWorld(u,y,v),BALL,BALL,BALL,[.951,.308,.071],{...paint,emission:.16});
          b.cylinder("seam",...toWorld(u,y,v),BALL+.003,.015,BALL+.003,"ink",{...paint,pitch:reduced?.42:flight?time*7:.42});
          if(!reduced)for(let i=0;i<3;i++){
            const phase=(time*.58+i/3)%1,rad=.068+.094*phase;
            b.ball("steam-"+i,1590.68+.11*phase,1.15+.86*phase,-863.63+.13*Math.sin(i+phase*5),rad,.88*rad,rad,
              "white",{material:16,solid:false,emission:.11});
          }
        });
        const sound=(id,kind,n,point,pitch)=>audio.push({id:"east-port-court-"+id,kind,event:n,oneShot:true,
          x:point[0],y:point[1],z:point[2],pitch,radius:27,gain:.44});
        if(flight){
          const age=time-flight.start;
          if(flight.bankAt&&age>=flight.bankAt&&age<flight.bankAt+.21)sound("board","ball",turn,toWorld(...HOOP),.87);
          if(flight.basketAt&&lastHit===turn&&age<flight.basketAt+.23)sound("make","browse-bell",turn,toWorld(...HOOP),1.36);
          if(contact===turn&&age<flight.land+.24)sound("bounce","ball",turn,toWorld(...flight.arc.at(-1)),.98);
        }
        if(service&&time-justServed<.37)sound("rice","browse-bell",service,serviceSpot,.74);
      };
    }
    return {action,view,draw,cancel};
  }
  return Object.freeze({BOUNDS,SPAWN,WALKS,SPOTS,STOCK,toWorld,toCourt,floorPoint,author,create,shoot,sample,idealPower,period,HOOP,RING,TUBE,BALL,WELD,step});
});
