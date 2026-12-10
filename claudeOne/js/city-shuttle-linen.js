/* The same reusable linen parcel moves from counter to cart to the old pressing table. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-streets.js"):root.CityShuttleStreets,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-linen-sites.js"):root.CityShuttleLinenSites);
  if(node)module.exports=api;
  if(root)root.CityShuttleLinen=api;
})(typeof window!=="undefined"?window:globalThis,function(Streets,Actors,Sites){
  "use strict";
  var ID=Sites.ID,OLD=Sites.OLD,NEW=Sites.NEW,COT=Sites.OLD_COT;
  var OUT=6.3,DOCK=27.9,LOAD=30.7,BACK=34.1,HOME=56.4,LIFT=59.45,CARRY=61.3,BENCH=67.1,DOWN=69.4,DONE=77.3;
  var SUPPLY=[Sites.DONATION[0],Sites.DONATION[1],Sites.DONATION[2]+.077];
  var TABLE=[-14.02,Sites.STORE_AT[1],-1.303];
  var GUEST_UP=23.0,GUEST_OUT=25.3,GUEST_HOME=42.8;
  var IRON=[.292,.337,.317],BRASS=[.695,.522,.276],CLOTH={material:13,glyph:"~",solid:false};
  var METAL={material:21,glyph:"|",solid:false},RUBBER=[.171,.202,.181],CART_PLATE=.727,WHEEL=.187;
  var SHEET=[.479,.453,.620],SEAM=[.507,.620,.612],MARK=[.755,.688,.458];
  var people=Actors.PROFILES;
  var RESIDENT=Object.assign({},people[22],{worn:true,bag:false,top:[.428,.446,.326],bottom:[.352,.293,.234],
    shoes:[.264,.220,.180],height:1.701,hat:[.494,.430,.301]});
  var RESTING=Object.assign({},people[7],{worn:true,top:[.360,.445,.476],bottom:[.290,.287,.248]});
  var PORTER=Object.assign({},people[21],{top:[.326,.453,.483],bottom:[.287,.333,.291],height:1.75,hat:[.488,.471,.397]});
  var CLERK=Object.assign({},people[13],{tailored:true,top:[.42,.51,.48],bottom:[.22,.292,.273],watch:true});
  var VALET=Object.assign({},people[11],{top:[.435,.520,.452],bottom:[.293,.383,.328],watch:true});
  var GUEST=Object.assign({},people[16],{tailored:true,jewelry:4,watch:true,bag:false,top:[.562,.306,.366],
    bottom:[.289,.242,.306],shoes:[.568,.404,.263],height:1.714});
  var PEOPLE_COUNT=6;
  function clamp(n,lo,hi){return Math.max(lo,Math.min(hi,n));}
  function lerp(a,b,t){return a+(b-a)*t;}
  function blend(a,b,t){return a.map(function(v,i){return lerp(v,b[i],t);});}
  function smooth(t,a,b){var u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);}
  function progress(t,a,b){return clamp((t-a)/(b-a),0,1);}
  function shift(p,x,y,z){return [p[0]+x,p[1]+y,p[2]+z];}
  function heading(a,b){return Math.atan2(b[0]-a[0],b[2]-a[2]);}
  function pivot(a,b,u){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u;}
  function turnAt(a,xyz){return heading([a.x,a.y,a.z],xyz);}
  function route(points){var r={points:points};r._path=Streets.segments(r);return r;}
  function reverse(r){return route(r.points.slice().reverse());}
  function at(r,d){return Streets.sample(r,clamp(d,0,r._path.length-.00001));}
  function floor(ground,x,z,y){
    var supported=ground?.(Sites.X+x,Sites.Z+z,y+.43);
    return Number.isFinite(supported)&&Math.abs(y-supported)<.3?supported:y;
  }
  function position(a,x,y,z){
    var s=Math.sin(a.yaw),c=Math.cos(a.yaw);
    return [a.x+x*c+z*s,a.y+y,a.z-x*s+z*c];
  }
  function local(a,xyz){
    var s=Math.sin(a.yaw),c=Math.cos(a.yaw),dx=xyz[0]-a.x,dz=xyz[2]-a.z;
    return [dx*c-dz*s,xyz[1]-a.y,dx*s+dz*c];
  }
  function walkAt(r,t,first,last,ground){
    var length=r._path.length,f=progress(t,first,last),p=at(r,f*length);
    var a=at(r,f*length-.31),c=at(r,f*length+.31);
    p.y=floor(ground,p.x,p.z,p.y);p.yaw=Math.atan2(c.x-a.x,c.z-a.z);p.pitch=0;
    p.speed=f>0&&f<1?length/(last-first):0;p.travel=f*length;
    return p;
  }
  function actor(p,yaw){return {x:p[0],y:p[1],z:p[2],yaw:yaw,speed:0,travel:0,inspect:0};}
  var CARROUTE=route(Sites.CARGO_PATH),RETURN=reverse(CARROUTE),ARMS=route(Sites.CARRY_PATH);
  var DOCK_YAW=at(CARROUTE,CARROUTE._path.length).yaw;
  var VALET_IN=route([[17.33,NEW,.54],[18.64,NEW,.63],[20.16,NEW,.461]]);
  var SET_OUT=route([[COT[0]+.858,OLD,COT[2]+.117],[-15.22,OLD,11.61],[-14.94,OLD,10.35],[-14.30,OLD,9.4],
    [-13.05,OLD,8.21],[-11.88,OLD,7.52]]);
  var ACCEPT=route([SET_OUT.points.at(-1),[-11.94,OLD,6.94],Sites.CARRY_PATH[0]]);
  var GUEST_IN=route(Sites.GUEST_PATH),GUEST_RETURN=reverse(GUEST_IN);
  var GUEST_HAND=[.238,.942,.092];
  function cart(t,ground){
    var p=t<BACK?walkAt(CARROUTE,t,OUT,DOCK,ground):walkAt(RETURN,t,BACK,HOME,ground);
    if(t>=DOCK&&t<BACK){
      var turn=smooth(t,31.3,BACK);
      p.yaw=pivot(p.yaw,at(RETURN,0).yaw,turn);
      // Turn on the outside edge of the service bay before rejoining the same pavement.
      p.z+=.44*Math.sin(turn*Math.PI);p.x+=.31*Math.sin(turn*Math.PI);p.y=floor(ground,p.x,p.z,p.y);
    }
    if(t>=BACK)p.travel+=CARROUTE._path.length;
    return p;
  }
  function porter(t,p,ground){
    var q=position(p,0,0,-1.101),near=actor(q,p.yaw);
    near.y=floor(ground,near.x,near.z,p.y);
    near.speed=p.speed||(t>31.4&&t<BACK?.91:0);near.travel=p.travel+Math.PI*.92*smooth(t,31.3,BACK);
    near.handTargets=[local(near,position(p,-.252,.965,-.678)),local(near,position(p,.252,.965,-.678))];
    near.lookYaw=.14*Math.sin(t*.72)*(1-Math.min(1,near.speed));
    return near;
  }
  function resident(t,ground){
    var sit=actor([COT[0]+.32,OLD,COT[2]+.117],1.571),move=SET_OUT.points[0];
    if(t<8.04){
      var stand=smooth(t,5.50,8.04);
      sit.x=lerp(sit.x,move[0],stand);sit.seatBlend=1-stand;sit.inspect=.12*Math.sin(Math.PI*stand);
      sit.lookYaw=.31*Math.sin(t*.52);return sit;
    }
    if(t<54.55){
      var p=walkAt(SET_OUT,t,8.04,14.6,ground);p.travel+=.55;
      p.yaw=pivot(p.yaw,turnAt(p,Sites.CARRY_PATH[0]),smooth(t,14.24,15.04));
      return p;
    }
    if(t<CARRY){
      var p=walkAt(ACCEPT,t,54.55,57.1,ground);p.travel+=SET_OUT._path.length;
      p.yaw=pivot(p.yaw,Math.PI,smooth(t,56.42,57.93));
      p.inspect=.42*smooth(t,57.12,LIFT)*(1-smooth(t,60.17,CARRY));
      return p;
    }
    var p=walkAt(ARMS,t,CARRY,BENCH,ground);
    p.travel+=SET_OUT._path.length+ACCEPT._path.length;
    p.yaw=pivot(p.yaw,turnAt(p,TABLE),smooth(t,BENCH-.67,BENCH+.79));
    p.inspect=.37*smooth(t,BENCH,DOWN)*(1-smooth(t,DONE-1.1,DONE+.67));
    return p;
  }
  function valet(t,ground){
    var p=walkAt(VALET_IN,t,22.22,26.78,ground),tray=Sites.LOAD_AT;
    var depositing=smooth(t,28.24,LOAD),returning=smooth(t,31.10,33.76);
    p.x+=.769*depositing-.754*returning;
    p.z+=.153*depositing-.108*returning;
    p.travel+=.789*depositing+.767*returning;
    if(t>28.24&&t<LOAD)p.speed=.50*Math.sin(Math.PI*progress(t,28.24,LOAD));
    if(t>31.10&&t<33.76)p.speed=.46*Math.sin(Math.PI*progress(t,31.10,33.76));
    p.yaw=pivot(p.yaw,Math.PI,smooth(t,26.25,27.46));
    p.yaw=pivot(p.yaw,turnAt(p,tray),depositing);
    p.yaw=pivot(p.yaw,1.48,returning);
    p.inspect=(.29*smooth(t,26.72,28.18)+.18*depositing)*(1-returning);
    return p;
  }
  function guest(t,ground){
    var p=t<GUEST_OUT?walkAt(GUEST_IN,t,3.85,20.44,ground):walkAt(GUEST_RETURN,t,GUEST_OUT,GUEST_HOME,ground);
    if(t<GUEST_OUT)p.yaw=pivot(p.yaw,turnAt(p,Sites.BAG),smooth(t,19.96,20.89));
    if(t>=GUEST_OUT-.85&&t<GUEST_OUT)p.yaw=pivot(p.yaw,at(GUEST_RETURN,0).yaw,smooth(t,GUEST_OUT-.85,GUEST_OUT));
    if(t>=GUEST_OUT)p.travel+=GUEST_IN._path.length;
    p.inspect=.20*smooth(t,21.25,GUEST_UP)*(1-smooth(t,GUEST_UP+.3,GUEST_OUT));
    return p;
  }
  function bedPose(t){
    var cot=Sites.SECOND_COT;
    return Object.assign(actor([cot[0],cot[1]+.197+Math.sin(t*1.53)*.008,cot[2]+.705],0),{pitch:-Math.PI/2,mode:"rest",lookYaw:.19});
  }
  function parcel(p,yaw){return {x:p[0],y:p[1],z:p[2],yaw:yaw,spread:0};}
  function supportedParcel(t,p,old){
    var settled=position(p,0,CART_PLATE+.004,.051),seat=p.yaw-DOCK_YAW;
    if(t<28.17)return parcel(SUPPLY,0);
    if(t<LOAD){
      var u=smooth(t,28.17,LOAD),offset=.316*Math.sin(u*Math.PI);
      return parcel(shift(blend(SUPPLY,settled,u),0,offset,0),pivot(0,seat,u));
    }
    if(t<LIFT)return parcel(settled,seat);
    var inHand=position(old,0,.929,.406);
    if(t<CARRY){
      var u=smooth(t,LIFT,CARRY),a=blend(settled,inHand,u);
      return parcel(shift(a,0,.105*Math.sin(u*Math.PI),0),pivot(seat,old.yaw,u));
    }
    if(t<BENCH)return parcel(inHand,old.yaw);
    var drop=smooth(t,BENCH,DOWN),travel=parcel(blend(inHand,TABLE,drop),pivot(old.yaw,Math.PI,drop));
    travel.spread=smooth(t,70.36,DONE);
    return travel;
  }
  function handPositions(a,object,width,y,depth,reach){
    // Pair the nearer fabric edge to each wrist in the person's coordinate frame.
    var side=(a.x-object.x)*Math.sin(object.yaw)+(a.z-object.z)*Math.cos(object.yaw);
    var z=depth*clamp(side/.27,-1,1);
    var pa=local(a,position(object,-width,y,z)),pb=local(a,position(object,width,y,z));
    if(pa[0]>pb[0]){var tmp=pa;pa=pb;pb=tmp;}
    a.handTargets=[blend([-.22,.961,.17],pa,reach),blend([.22,.961,.17],pb,reach)];
  }
  function laundryBag(a,t){
    var bag=Sites.BAG,grip=shift(bag,0,.251,0);
    var u=smooth(t,GUEST_UP,GUEST_OUT);
    if(t>=GUEST_UP)grip=blend(grip,position(a,...GUEST_HAND),u);
    var reach=smooth(t,21.20,GUEST_UP);
    if(reach>0)a.handTargets=[null,blend(GUEST_HAND,local(a,grip),reach)];
    return parcel(shift(grip,0,-.251,0),pivot(0,a.yaw,u));
  }

  function rotated(b,p,id,x,y,z,w,h,d,ink,style){
    var q=position(p,x,y,z);
    b.part(id,q[0],q[1],q[2],w,h,d,ink,Object.assign({yaw:p.yaw,solid:false},style));
  }
  function drawCart(b,p){
    var w=.825;
    rotated(b,p,"cart-plywood-deck",0,.687,0,w,.078,1.19,[.475,.467,.375],METAL);
    for(var side of [-1,1]){
      rotated(b,p,"cart-angle-rail-"+side,side*.403,.682,0,.052,.136,1.23,IRON,METAL);
      rotated(b,p,"cart-corner-bumper-"+side,side*.41,.735,.584,.039,.123,.083,RUBBER,METAL);
      b.beam("cart-handle-upright-"+side,position(p,side*.266,.63,-.56),position(p,side*.254,.965,-.678),.043,IRON,METAL);
      var wheel=p.travel/WHEEL;
      for(var [i,z] of [-.411,.439].entries()){
        var center=position(p,side*.393,.205,z);
        b.cylinder("cart-tyre-"+i+"-"+side,center[0],center[1],center[2],WHEEL,.075,WHEEL,RUBBER,
          {material:21,yaw:p.yaw,roll:Math.PI/2,solid:false,glyph:"o"});
        var hub=position(p,side*.438,.205,z);
        b.ball("cart-hub-"+i+"-"+side,hub[0],hub[1],hub[2],.050,.056,.045,[.53,.50,.369],METAL);
        for(var [j,phase] of [0,Math.PI*.5].entries()){
          var a=wheel+phase,y=Math.sin(a)*.145,k=Math.cos(a)*.145;
          b.beam("cart-spoke-"+i+"-"+side+"-"+j,position(p,side*.434,.205-y,z-k),
            position(p,side*.434,.205+y,z+k),.015,[.481,.466,.356],METAL);
        }
        b.beam("cart-fork-"+i+"-"+side,position(p,side*.345,.228,z),position(p,side*.405,.641,z-.083),.047,IRON,METAL);
      }
    }
    b.beam("cart-grip",position(p,-.306,.965,-.678),position(p,.306,.965,-.678),.063,[.300,.353,.321],METAL);
  }
  function remnant(p,u,v){
    var w=lerp(.618,1.638,p.spread),l=lerp(.454,.964,p.spread),z=p.z+(v-.5)*l;
    var spill=Math.max(0,z+1.104)*p.spread;
    return [p.x+(u-.5)*w,p.y+lerp(.163,.012,p.spread)-spill*.97+.009*Math.sin(u*12.1+v*9.8),z-spill*.28];
  }
  function drawCloth(b,p){
    if(p.spread<.001){
      for(var [i,y] of [.028,.076,.124].entries())
        rotated(b,p,"linen-fold-"+i,0,y,0,.632-i*.014,.054,.479-i*.008,i===1?SEAM:SHEET,CLOTH);
      rotated(b,p,"linen-edge-stitch",0,.055,.241,.602,.014,.018,[.658,.628,.526],CLOTH);
      rotated(b,p,"linen-gold-label",.153,.117,.248,.166,.081,.024,MARK,CLOTH);
      for(var i=0;i<3;i++)rotated(b,p,"linen-label-"+i,.153+(i-1)*.047,.117,.264,.038,.066,.018,[.288,.239,.183],
        {material:8,glyph:"VIP"[i]});
      return;
    }
    for(var i=0;i<9;i++)for(var j=0;j<5;j++){
      var u=i/9,h=(i+1)/9,v=j/5,r=(j+1)/5;
      var a=remnant(p,u,v),c=remnant(p,h,v),d=remnant(p,h,r),e=remnant(p,u,r);
      var tint=i===0||i===8||j===4?SEAM:SHEET.map(function(col){return col*(1+.034*Math.sin(i+j));});
      b.triangle("linen-spread-"+i+"-"+j+"a",[a,e,d],tint,CLOTH);
      b.triangle("linen-spread-"+i+"-"+j+"b",[a,d,c],tint,CLOTH);
    }
    var label=remnant(p,.72,.91);
    b.part("linen-gold-label",label[0],label[1]+.013,label[2]-.019,.173,.028,.082,MARK,
      {material:13,pitch:-.53*p.spread,glyph:"=",solid:false});
  }
  function drawBag(b,p){
    rotated(b,p,"valet-bag-satin-body",0,0,0,.415,.245,.310,[.263,.415,.368],CLOTH);
    rotated(b,p,"valet-bag-zipped-top",0,.115,0,.376,.024,.289,BRASS,METAL);
    rotated(b,p,"valet-bag-brand",0,-.055,.163,.176,.034,.019,MARK,METAL);
    for(var side of [-1,1])b.beam("valet-loop-"+side,position(p,side*.122,.105,.022),position(p,side*.077,.250,.009),.022,BRASS,METAL);
    b.beam("valet-loop-grip",position(p,-.077,.251,0),position(p,.077,.251,0),.029,RUBBER,METAL);
  }
  function drums(b,t){
    for(var [i,x] of [10.34,12.23,14.06].entries())for(var j=0;j<3;j++){
      var angle=t*(2.61+i*.16)+j*2.09;
      b.ball("spinning-fabric-"+i+"-"+j,x+Math.sin(angle)*.203,1.288+Math.cos(angle)*.203,-6.427,.132,.150,.055,
        j===1?SEAM:[.610,.657,.572],CLOTH);
    }
  }
  function drawCover(b,t){
    var [x,y,z]=Sites.SECOND_COT;
    b.part("cot-cover",x,y+.293+Math.sin(t*1.53)*.007,z+.272,.722,.091,1.19,[.439,.444,.384],
      {material:13,pitch:.025,solid:false,glyph:"="});
    b.part("cot-cover-hem",x,y+.250,z+.852,.726,.136,.035,[.528,.480,.351],CLOTH);
    b.part("cot-cover-patch",x+.122,y+.342,z+.121,.195,.015,.232,[.328,.421,.394],CLOTH);
  }

  function Controller(){this.elapsed=0;this.near=0;}
  Controller.prototype.update=function(dt,observer){
    if(!(dt>0))return;
    if(this.elapsed===0){
      var seen=observer&&observer[1]<13&&Math.hypot(observer[0]-Sites.X,observer[2]-Sites.Z)<37;
      this.near=seen?this.near+dt:0;
      if(this.near<2.35)return;
    }
    this.elapsed=Math.min(83.8,this.elapsed+dt);
  };
  Controller.prototype.glance=function(p){
    var east=this.elapsed>19.35&&this.elapsed<34.65,west=this.elapsed>69.75&&this.elapsed<79.64;
    if(!east&&!west||p.y>1.25)return null;
    var x=Sites.X+(east?17:-11.88),z=Sites.Z+(east?1.48:1.75);
    if(Math.hypot(x-p.x,z-p.z)>12.8)return null;
    var target=Math.atan2(x-p.x,z-p.z),yaw=pivot(p.yaw,target,1)-p.yaw;
    return Math.abs(yaw)<1.83?clamp(yaw,-.69,.69):null;
  };
  function phase(t){
    if(t<OUT)return "waiting";
    if(t<DOCK)return "outbound";
    if(t<BACK)return "loading";
    if(t<HOME)return "returning";
    if(t<CARRY)return "unloading";
    if(t<BENCH)return "carrying";
    if(t<DONE)return "unfolding";
    return "complete";
  }
  var PHASES={waiting:"补衣后巷 · 檐下有人歇脚",outbound:"推车穿过后巷 · 去洗衣铺取退用布草",loading:"铜门洗衣铺 · 员工把布草搬进车里",
    returning:"布草坐推车回后巷",unloading:"街坊到门口接布草",carrying:"补衣铺 · 收进同一块布草",unfolding:"洗衣铺的金标还缝在旧布草上",complete:"补衣铺 · 布草已经摊开"};
  Controller.prototype.draw=function(b,camera,inView,ground,time){
    if(!inView({x:Sites.X,y:2.0,z:Sites.Z},40,180))return {events:[],audio:[],visiblePeople:0};
    var t=this.elapsed,state=phase(t),p=cart(t,ground),old=resident(t,ground),small=valet(t,ground),client=guest(t,ground);
    var packageAt=supportedParcel(t,p,old),pickup=laundryBag(client,t),audio=[],visiblePeople=0;
    var carrying=t>=LIFT&&t<DOWN;
    var drawer=smooth(t,26.81,28.17)*(1-smooth(t,LOAD+.15,31.31));
    if(drawer>0)handPositions(small,packageAt,.231,.091,.190,drawer);
    var take=smooth(t,57.24,LIFT),settle=1-smooth(t,DOWN-.13,DOWN+.66),pull=smooth(t,DOWN+.55,71.83)*(1-smooth(t,75.54,DONE));
    if((t<CARRY&&take>0)||carrying)handPositions(old,packageAt,.236,.081,.183,take*settle);
    if(pull>0){
      var a=local(old,remnant(packageAt,.29,.711)),c=local(old,remnant(packageAt,.74,.711));
      old.handTargets=[blend([-.21,.91,.119],c,pull),blend([.213,.91,.119],a,pull)];
    }
    var cashier=actor([13.2,NEW,-4.645],.052);cashier.lookYaw=.23*Math.sin(t*.84);
    var transfer="counter";
    if(t>=DOWN)transfer="pressing-table";
    else if(t>=LIFT)transfer="resident";
    else if(t>=LOAD)transfer="cart";
    else if(t>=28.17)transfer="valet";
    function emit(id,person,profile){
      var xyz=Sites.world([person.x,person.y,person.z]),pose=Object.assign({},person,{x:xyz[0],y:xyz[1],z:xyz[2]});
      if(!inView(pose,1.3,120))return;
      if(!pose.pitch)pose.footGround=ground;
      var distance=Math.hypot(camera[0]-pose.x,camera[1]-pose.y,camera[2]-pose.z),mode=person.mode||(person.speed>.06?"walk":"wait");
      Actors.drawPerson(b,ID+"-"+id,pose,profile,mode,time,person.speed,distance,person.travel);visiblePeople++;
      if(person.speed>.25&&distance<17)audio.push({id:ID+"-"+id,kind:"footsteps",x:pose.x,y:pose.y+.05,z:pose.z,gain:.24,radius:18,
        oneShot:true,event:Math.floor(Actors.gaitPhase(mode,profile,person.travel,time)/Math.PI)});
    }
    emit("porter",porter(t,p,ground),PORTER);
    emit("neighbour",old,RESIDENT);
    emit("resting",bedPose(time),RESTING);
    emit("valet",small,VALET);
    emit("client",client,GUEST);
    cashier.mode="vendor";emit("cashier",cashier,CLERK);
    b.site(ID+"-props","布草、推车和洗衣铺取件包",Sites.X,Sites.Z,"布草从托盘经双手到车上，再沿坡道运回补衣铺。",function(){
      drawCart(b,p);drawCloth(b,packageAt);drawBag(b,pickup);drums(b,time);drawCover(b,time);
    });
    if(p.speed>.28){
      var [x,y,z]=Sites.world([p.x,p.y,p.z]);
      audio.push({id:ID+"-carts",kind:"cart-rattle",x:x,y:y+.29,z:z,gain:.48,radius:26,pitch:.73+p.speed*.1});
    }
    if((t>LOAD-.08&&t<LOAD+.61)||(t>DOWN-.06&&t<DOWN+.56)||(t>70.8&&t<71.39)){
      var [x,y,z]=Sites.world([packageAt.x,packageAt.y,packageAt.z]);
      audio.push({id:ID+"-cloth",kind:"paper-rustle",x:x,y:y+.12,z:z,gain:.33,radius:13,oneShot:true,event:t<40?1:t<70?2:3});
    }
    return {audio:audio,visiblePeople:visiblePeople,events:[
      {id:ID,kind:"street-life",phase:state,label:PHASES[state],x:Sites.X-6,z:Sites.Z+4,range:28,localTime:t,transfer:transfer,
        parcel:Sites.world([packageAt.x,packageAt.y,packageAt.z]),spread:packageAt.spread},
      {id:ID+"-valet",kind:"street-life",phase:t<GUEST_UP?"valet-counter":"valet-collected",range:19,x:Sites.X+17,z:Sites.Z+.91,
        label:t<GUEST_UP?"铜门洗衣铺 · 金饰客人来取件":"铜门洗衣铺 · 客人提走缎面取件包"}
    ]};
  };
  return Object.freeze({Controller:Controller,PEOPLE_COUNT:PEOPLE_COUNT});
});
