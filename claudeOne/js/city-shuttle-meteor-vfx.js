/* Original geometry for the incoming meteor, ejecta and exposed mineral seams. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleMeteorVfx=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var FALL_SECONDS=5.4,BURST_SECONDS=4.2,TAU=Math.PI*2;
  var MIN_HEIGHT=5.31,MAX_HEIGHT=17.7;
  var CHIP_RADIUS=.26;
  var STRIKE_LIFE=1.30;
  var POST_IMPACT=new Set(["impact","secured","mining","repair","cleanup","restoring","handover"]);
  var SPARK={material:6,emission:2.55,solid:false},DUST={material:32,solid:false};
  var STONE={material:27,wx:.26,wy:.19,solid:false},PAVING={material:24,wx:.36,wy:.31,solid:false};
  var CRUST=[.112,.128,.137],CUT=[.234,.318,.357],SEAM=[.311,.638,.818];
  var GOLD=[1,.62,.23],EMBER=[.96,.26,.065],HOT=[1,.94,.77];

  function saturate(value){return Math.min(1,Math.max(0,value));}
  function lerp(a,b,t){return a+(b-a)*t;}
  function tint(rgb,amount){return rgb.map(function(n){return n*amount;});}
  function hash(seed,index){
    var n=Math.imul(seed^Math.imul(index+11,0x9e3779b9),0x85ebca6b);
    n=Math.imul(n^(n>>>13),0xc2b2ae35);
    return ((n^(n>>>16))>>>0)/4294967296;
  }
  function seedFor(site){return Math.round(site.x*31+site.z*17);}
  function polar(r,angle,aspect,y){return [r*Math.cos(angle),y,r*aspect*Math.sin(angle)];}
  function height(base,p){return [p[0],base+p[1],p[2]];}
  function pointBetween(a,b,t){return a.map(function(v,i){return lerp(v,b[i],t);});}
  function meteorHeight(size){return Math.min(MAX_HEIGHT,Math.max(MIN_HEIGHT,Number(size)||MIN_HEIGHT));}
  function sizeWeight(size){return (meteorHeight(size)-MIN_HEIGHT)/(MAX_HEIGHT-MIN_HEIGHT);}
  function sound(id,kind,site,point,gain,radius,pitch,sequence){
    return {id:id,kind:kind,x:site.x+point[0],y:site.y+point[1],z:site.z+point[2],
      gain:gain,radius:radius,pitch:pitch,...(sequence==null?{}:{oneShot:true,event:sequence})};
  }
  function impactAudio(audio,site,impactAge,range,event,weight){
    var groundBeat=impactAge-range/740,airBeat=impactAge-range/343;
    var groundRadius=lerp(320,940,weight),airRadius=lerp(790,1870,weight);
    if(range<groundRadius&&groundBeat>=0&&groundBeat<.24){
      var groundPitch=lerp(1.12,.80,weight);
      audio.push({...sound("meteor-ground-wave-"+site.id,"meteor-ground",site,[0,.25,0],
        lerp(.67,1.12,weight),groundRadius,groundPitch,event??0),offset:Math.min(groundBeat,.035)*groundPitch});
    }
    if(range<airRadius&&airBeat>=0&&airBeat<.25){
      var airPitch=lerp(1.18,.79,weight);
      audio.push({...sound("meteor-first-impact-"+site.id,"meteor-impact",site,[0,2.1,0],
        lerp(1.04,1.90,weight),airRadius,airPitch,event??0),offset:Math.min(airBeat,.028)*airPitch});
    }
    var debrisRadius=lerp(95,205,weight),settling=lerp(4.8,10.6,weight);
    if(range<debrisRadius&&airBeat>.33&&airBeat<settling){
      var gain=lerp(.27,.59,weight)*saturate((airBeat-.33)*4)*(1-saturate(airBeat/settling))**1.6;
      audio.push(sound("meteor-settling-debris","meteor-debris",site,[0,.76,0],gain,debrisRadius,lerp(1.19,.82,weight)));
    }
  }

  function approach(site){
    if(site.entry)return [Math.sin(site.entry.yaw)*2210,-Math.cos(site.entry.yaw)*2210];
    var dx=site.x-(site.spawn?.x??site.x+1),dz=site.z-(site.spawn?.z??site.z);
    var distance=Math.hypot(dx,dz)||1;
    return [(dx*2210+dz*460)/distance,(dz*2210-dx*460)/distance];
  }
  function flight(vector,age,weight,entry){
    var [dx,dz]=vector,t=Math.max(0,1-age/FALL_SECONDS);
    var easing=Math.pow(t,1.45);
    var bend=lerp(38,62,weight)*Math.sin(t*2.1)*t;
    return [dx*easing+bend,lerp(2.55,7.6,weight)+(entry?.altitude??790)*Math.pow(t,entry?.descent??1.55),dz*easing];
  }
  function positionAt(site,age,size){
    var [x,y,z]=flight(approach(site),age,sizeWeight(size),site.entry);
    return [site.x+x,site.y+y,site.z+z];
  }
  function falling(b,site,age,range,audio,size,reducedMotion){
    if(range>4300)return;
    var weight=sizeWeight(size),vector=approach(site),entry=site.entry,head=flight(vector,age,weight,entry),t=saturate(age/FALL_SECONDS);
    var nucleus=lerp(3.25,2.49,t)*lerp(1,1.90,weight),seed=seedFor(site);
    var angle=Math.atan2(vector[0],vector[1]);
    audio.push(sound("falling-meteor","meteor-entry",site,head,(.18+t*t*.89)*lerp(1,1.45,weight),2450+weight*700,.92+t*.32-weight*.18));
    b.site("meteor-track-"+site.id,"正在坠落的陨石",site.x,site.z,"烧蚀的石质核心拖着热尾，碎块在飞行中剥落。",function(){
      var p=height(site.y,head);
      b.ball("incandescent-head",p[0],p[1],p[2],nucleus*.91,nucleus*(1.18+weight*.46),nucleus*1.56,[.53,.225,.094],
        {...STONE,yaw:angle,pitch:-.51,roll:.28,emission:.36});
      var wake=height(site.y,flight(vector,age-.025,weight,entry));
      b.ball("hot-gas-envelope",wake[0],wake[1],wake[2],nucleus*1.38,nucleus*1.53,nucleus*1.85,GOLD,
        {material:33,solid:false,yaw:angle,pitch:-.68});
      var scorch=height(site.y,flight(vector,age+.022,weight,entry));
      b.ball("forward-heated-face",scorch[0],scorch[1],scorch[2],nucleus*(.63+weight*.09),nucleus*.81,nucleus*.56,[1,.51,.14],
        {material:33,solid:false,yaw:angle,pitch:-.66});
      var streaks=range<1800?17:12;
      for(var i=0;i<streaks;i++){
        var a=flight(vector,age-i*.074,weight,entry),c=flight(vector,age-(i+1)*.074,weight,entry),fade=1-i/streaks;
        if(Math.hypot(a[0]-c[0],a[1]-c[1],a[2]-c[2])>.01)
          b.beam("heat-streak-"+i,height(site.y,a),height(site.y,c),nucleus*(.74*fade+.055),
            i<3?HOT:i<8?GOLD:EMBER,{...SPARK,emission:fade*(reducedMotion?.86:1.68)+.24});
      }
      var smoke=range<1000?16:8;
      for(var i=0;i<smoke;i++){
        var old=age-.33-i*.16,tail=flight(vector,old,weight,entry),span=nucleus*(1.2+i*.59),spread=span*.86;
        b.ball("long-smoke-"+i,tail[0]+spread*(hash(seed,i*2)-.5),site.y+tail[1],
          tail[2]+spread*(hash(seed,i*2+1)-.5),span,span*.71,span*.77,
          tint([.25,.205,.179],lerp(1.17,.77,i/smoke)),
          {...DUST,detail:lerp(.52,.12,i/smoke),phase:i*.79});
      }
      if(range<650){
        var fragments=Math.round(lerp(10,17,weight));
        for(var i=0;i<fragments;i++){
          var behind=.05+i*.063,centre=flight(vector,age-behind,weight,entry),scale=(.28+behind*.56)*(1+weight*.65);
          var a=hash(seed,i+70)*TAU,sway=(3.5+16.5*behind)*(1+weight*.8);
          var flake=[centre[0]+Math.sin(a)*sway,site.y+centre[1]+Math.cos(a*1.3)*sway*.36,centre[2]+Math.cos(a)*sway];
          var rear=height(site.y,flight(vector,age-behind-.025,weight,entry));
          rear=[rear[0]+Math.sin(a)*sway,rear[1]+Math.cos(a*1.3)*sway*.36,rear[2]+Math.cos(a)*sway];
          glowBeam(b,"hot-flake-"+i,flake,rear,scale, i%3?GOLD:EMBER,1.35+hash(seed,i+44)*.51);
        }
      }
      if(age>FALL_SECONDS-.64){
        var glare=saturate((age-FALL_SECONDS+.64)/.64),source=height(site.y,head);
        b.part("fall-light",source[0],source[1],source[2],.036,.036,.036,HOT,
          {...SPARK,parameter:58+weight*89,emission:glare*glare*(reducedMotion?.72:1.9+weight*.9)});
      }
    });
  }

  function crack(b,id,path,width,paint){
    for(var i=1;i<path.length;i++){
      var a=path[i-1],c=path[i],dx=c[0]-a[0],dz=c[2]-a[2],length=Math.hypot(dx,dz);
      if(length<.025)continue;
      var start=1-(i-1)/(path.length-1),end=1-i/(path.length-1);
      var ax=dz/length*width,az=-dx/length*width;
      var left=[a[0]+ax*start,a[1],a[2]+az*start],right=[a[0]-ax*start,a[1],a[2]-az*start];
      var tip=[c[0]+ax*end,c[1],c[2]+az*end],heel=[c[0]-ax*end,c[1],c[2]-az*end];
      b.triangle(id+i+"-a",[left,right,tip],paint,PAVING);
      if(end>0)b.triangle(id+i+"-b",[right,heel,tip],paint,PAVING);
    }
  }
  function crater(b,site,range,weight){
    var seed=seedFor(site),wild=site.kind==="wild"||site.kind==="woods",road=site.kind==="road",n=range>125?12:23;
    var radius=(site.damageRadius||site.radius||4.8)*lerp(1.04,1.92,weight);
    var rim=radius*(wild?.66:road?.53:.47),aspect=wild?.86:road?.73:.69;
    var [dx,dz]=approach(site),bearing=Math.atan2(-dz,-dx),cos=Math.cos(bearing),sin=Math.sin(bearing);
    var ash=wild?[.070,.052,.041]:[.042,.049,.053],soil=wild?[.307,.226,.132]:road?[.185,.171,.144]:[.302,.277,.223];
    var breakup=wild?[.413,.313,.192]:road?[.320,.292,.244]:[.473,.438,.366];
    var bed=[],crest=[],toe=[];
    function ground(at,angle,y){
      var along=Math.cos(angle)*at,across=Math.sin(angle)*at*aspect;
      return [along*cos-across*sin,site.y+y,along*sin+across*cos];
    }
    for(var i=0;i<n;i++){
      var angle=i*TAU/n+.15*(hash(seed,i+4)-.5),downstream=.5+.5*Math.cos(angle),depth=hash(seed,i+139);
      var extent=rim*(.73+.32*hash(seed,i+18)+downstream*(.16+.20*weight));
      var lip=.080+depth*(.18+weight*.27)+downstream*weight*.27;
      bed.push(ground(extent*(.69+.09*depth),angle,.032+depth*.019));
      crest.push(ground(extent,angle,lip));
      toe.push(ground(extent*(1.28+.13*depth),angle+.043,.029+depth*.017));
    }
    for(var i=0;i<n;i++){
      var j=(i+1)%n,tone=.74+hash(seed,i+240)*.45;
      var inner=[0,site.y+.054,0],a=bed[i],c=bed[j],top=crest[i],edge=crest[j];
      b.triangle("scorched-bed-"+i,[inner,c,a],tint(ash,tone),PAVING);
      b.triangle("crater-cut-a-"+i,[a,c,top],tint(soil,tone*.74),PAVING);
      b.triangle("crater-cut-b-"+i,[c,edge,top],tint(soil,tone*.95),PAVING);
      b.triangle("ejecta-rim-a-"+i,[top,edge,toe[i]],tint(i%4===1?ash:breakup,tone),PAVING);
      b.triangle("ejecta-rim-b-"+i,[edge,toe[j],toe[i]],tint(i%3===1?ash:soil,tone),PAVING);
      if(range<90&&i%3!==0){
        var exposed=pointBetween(a,top,.38),raw=pointBetween(c,top,.43);
        var stripe=[(exposed[0]+raw[0])*.5,Math.max(exposed[1],raw[1])+.045,(exposed[2]+raw[2])*.5];
        b.triangle("exposed-strata-"+i,[exposed,raw,stripe],tint(breakup,.66+tone*.18),PAVING);
      }
    }
    if(range>180)return;
    var faults=range<80?11+Math.round(weight*7):8;
    for(var i=0;i<faults;i++){
      var angle=(i+.26*hash(seed,i+277))*TAU/faults;
      var edge=radius*(.71+hash(seed,i+288)*.35+.17*Math.cos(angle)*weight);
      var points=Array.from({length:6},function(_,j){
        var f=j/5,at=lerp(rim*.96,edge,f),sway=(hash(seed,i*7+j+400)-.5)*.31;
        return ground(at,angle+sway*f,.056-.026*f);
      });
      crack(b,"radial-fissure-"+i+"-",points,(wild?.045:.066)*(1+hash(seed,i+313)+weight*.51),ash);
      if(i%2===0){
        var branch=ground(edge*.98,angle-.19,.035);
        var elbow=ground(edge*.83,angle-.12,.045);
        crack(b,"fissure-branch-"+i+"-",[points[2],elbow,branch],.034+weight*.023,ash);
      }
    }
    var debris=range<54?Math.round(25+weight*21):12;
    for(var i=0;i<debris;i++){
      var angle=i*2.399963+hash(seed,i+551)*.37,density=hash(seed,i+610);
      var r=lerp(rim*.81,radius*(1.15+.21*Math.cos(angle)*weight),density);
      var p=ground(r,angle,.084),size=lerp(.07,.69+.48*weight,Math.pow(hash(seed,i+662),1.7))*(1-density*.43);
      var color=i%7===0?CRUST:i%3===0?breakup:soil,spin=hash(seed,i+719)*TAU;
      chip(b,"ejected-piece-"+i,p,size,spin,tint(color,.72+hash(seed,i+775)*.52),seed+i);
      if(wild&&i%5===0){
        var stem=[p[0],p[1]+size*.11,p[2]],tip=[p[0]+Math.cos(spin)*size*2.4,p[1]+size*.22,p[2]+Math.sin(spin)*size*2.4];
        b.beam("snapped-twig-"+i,stem,tip,.036,[.217,.143,.081],{...STONE,material:26});
      }
      if(!wild&&i%8===0&&weight>.31&&range<70){
        var hooked=[p[0]+Math.cos(spin)*size,p[1]+size*.42,p[2]+Math.sin(spin)*size];
        var buried=[p[0]-Math.sin(spin)*size*.64,p[1],p[2]+Math.cos(spin)*size*.64];
        b.beam("ejecta-wire-root-"+i,p,hooked,.029,[.295,.176,.106],{...STONE,material:21});
        b.beam("ejecta-wire-hook-"+i,hooked,buried,.026,[.164,.127,.101],{...STONE,material:21});
      }
    }
  }

  function chip(b,id,at,size,angle,color,seed){
    if(size<.13){
      b.ball(id,at[0],at[1],at[2],size*.68,size*.34,size*.51,color,{...STONE,yaw:angle});
      return;
    }
    var top=[at[0]-.23*size,at[1]+size*(.28+.21*hash(seed,4)),at[2]+.15*size],edge=[];
    for(var i=0;i<5;i++){
      var r=size*(.53+.48*hash(seed,i+37));
      var p=polar(r,angle+i*TAU/5,.80,at[1]-.040+size*.24*hash(seed,i+62));
      edge.push([at[0]+p[0],p[1],at[2]+p[2]]);
    }
    for(var i=0;i<5;i++)b.triangle(id+"-"+i,[top,edge[(i+1)%5],edge[i]],
      tint(color,.68+.55*hash(seed,i+92)),STONE);
  }

  function rindCut(seed,index,progress){
    return saturate((progress-.08-.70*hash(seed,index+1321))*3.3);
  }
  function outline(site,progress,size){
    var fullHeight=meteorHeight(size),weight=sizeWeight(fullHeight),remaining=Math.pow(1-saturate(progress),.54);
    var radius=lerp(1.86,2.24,weight)*remaining,tall=fullHeight*remaining;
    var aim=approach(site),length=Math.hypot(...aim)||1;
    var lean=[-aim[0]/length,-aim[1]/length];
    var impactSeed=seedFor(site)^Math.imul(Math.round(fullHeight*100),0x1b873593);
    var strike=Math.min(tall*.36,1.23,Math.max(.27,tall*.165));
    var shoulder=Math.max(strike+tall*.11,tall*.29);
    var broad=lerp(1.17,2.22,Math.pow(weight,.74));
    var bank=.58+hash(impactSeed,17)*.61;
    return {site:site,seed:impactSeed,progress:progress,radius:radius,height:tall,remaining:remaining,weight:weight,lean:lean,
      rotation:hash(impactSeed,13)*TAU,bank:bank,layers:[
        [-.17*remaining,.72,0], [strike,1,.032], [shoulder,broad,.16],
        [tall*.57,broad*lerp(.86,1.01,hash(impactSeed,14)),.48], [tall*.80,broad*(.57+.19*bank),.74],
        [tall*.93,broad*.38,1.03]
      ]};
  }
  function stoneRing(shape,level,count){
    var [elevation,wide,drift]=shape.layers[level],ring=[],seed=shape.seed,r=shape.radius;
    var offset=drift*r*lerp(.66,1.49,shape.weight)*shape.bank;
    for(var i=0;i<count;i++){
      var azimuth=i*TAU/count;
      var a=shape.rotation+azimuth+.22*(hash(seed,i+609)-.5)+drift*(shape.bank-.76)*.51;
      var notch=rindCut(seed,i,shape.progress)*(level===0?.07:level===1?.22:.36);
      var ridge=level<2?0:.17*Math.sin(azimuth*3+shape.bank*4)+.13*Math.cos(azimuth*2-shape.bank*2.7);
      var roughness=level<2?.155:.45,spread=1+ridge+roughness*(hash(seed,i+level*23+38)-.5);
      var uneven=(hash(seed,i+level*17+99)-.5)*(level<2?r*.115:shape.height*(level===5?.076:.14));
      var p=polar(r*wide*spread*(1-notch),a,level<2?.86:.79+shape.bank*.13,
        shape.site.y+elevation+uneven-notch*r*.13);
      var flank=r*drift*(shape.bank-.91)*.62;
      ring.push([p[0]+shape.lean[0]*offset-shape.lean[1]*flank,p[1],p[2]+shape.lean[1]*offset+shape.lean[0]*flank]);
    }
    return ring;
  }
  function contact(site,progress,attacker,size){
    var shape=outline(site,progress,size),r=shape.radius;
    var dx=(attacker?.x??attacker?.[0]??site.x+1)-site.x;
    var dz=(attacker?.z??attacker?.[2]??site.z)-site.z,length=Math.hypot(dx,dz);
    var nx=length>.0001?dx/length:0,nz=length>.0001?dz/length:1;
    var ellipsoidRadius=r*.81*Math.sqrt(1-Math.pow((.27-.49)/.51,2));
    var result=[nx*ellipsoidRadius,site.y+shape.height*.27,nz*ellipsoidRadius];
    if(r>=CHIP_RADIUS){
      var ring=stoneRing(shape,1,11),nearest=Infinity;
      for(var i=0;i<ring.length;i++){
        var p=ring[i],q=ring[(i+1)%ring.length],ex=q[0]-p[0],ez=q[2]-p[2];
        var det=nx*ez-nz*ex;
        if(Math.abs(det)<.00001)continue;
        var d=(p[0]*ez-p[2]*ex)/det,u=(p[0]*nz-p[2]*nx)/det;
        if(d>=0&&d<nearest&&u>=0&&u<=1){nearest=d;result=pointBetween(p,q,u);}
      }
    }
    return [site.x+result[0]+nx*.037,result[1]+.022,site.z+result[2]+nz*.037];
  }

  function stone(b,id,shape,veined,time){
    var body={...STONE,solid:true};
    var {site,radius:r,height:tall,seed,progress}=shape;
    if(r<CHIP_RADIUS){
      b.ball(id,0,site.y+tall*.49,0,r*.81,tall*.51,r*.81,CRUST,body);
      return;
    }
    var count=11;
    var rings=shape.layers.map(function(_,level){return stoneRing(shape,level,count);});
    for(var h=1;h<rings.length;h++){
      for(var i=0;i<count;i++){
        var j=(i+1)%count,p=rings[h-1][i],q=rings[h-1][j],r1=rings[h][j],s=rings[h][i];
        var shade=.69+.69*hash(seed,i+h*41+111),excavated=rindCut(seed,i,progress);
        var crust=(i+h)%7===2?[.168,.145,.123]:i%7===5?[.091,.110,.126]:CRUST;
        var face=pointBetween(tint(crust,shade),tint(CUT,shade),excavated*.76);
        if(veined&&h>=2&&r>.37){
          var split=pointBetween(p,r1,.33+hash(seed,i+h*43+103)*.32);
          var bulge=r*(.07+.16*hash(seed,i+h*37+521));
          var length=Math.hypot(split[0],split[2])||1;
          split=[split[0]+bulge*split[0]/length,split[1]+bulge*.06,split[2]+bulge*split[2]/length];
          b.triangle(id+"-face-a-"+h+"-"+i,[p,split,q],face,body);
          b.triangle(id+"-face-b-"+h+"-"+i,[p,s,split],tint(face,.80),body);
          b.triangle(id+"-face-c-"+h+"-"+i,[split,s,r1],tint(face,1.20),body);
          b.triangle(id+"-face-d-"+h+"-"+i,[q,split,r1],tint(face,.93),body);
        }else{
          b.triangle(id+"-face-a-"+h+"-"+i,[p,r1,q],face,body);
          b.triangle(id+"-face-b-"+h+"-"+i,[p,s,r1],tint(face,.86),body);
        }
        if(veined&&h<4&&i%3!==1&&r>.28){
          var low=pointBetween(p,q,.24),mid=pointBetween(p,r1,.67),high=pointBetween(s,r1,.68);
          var nx=(low[0]+mid[0]+high[0])*.008,nz=(low[2]+mid[2]+high[2])*.008;
          low=[low[0]+nx,low[1],low[2]+nz];mid=[mid[0]+nx,mid[1],mid[2]+nz];high=[high[0]+nx,high[1],high[2]+nz];
          b.beam(id+"-ore-base-"+h+"-"+i,low,mid,r*.028,CUT,{...STONE,material:21});
          var seam=pointBetween(SEAM,[.82,.88,1],saturate((progress-.48)*1.92));
          b.beam(id+"-ore-mark-"+h+"-"+i,mid,high,r*(.016+excavated*.007),seam,{...SPARK,emission:.54+excavated*.49});
        }
        if(veined&&h>=2&&i%3===1&&r>.42){
          var first=pointBetween(p,s,.57),last=pointBetween(s,r1,.83);
          var apex=pointBetween(s,split,.50),cooling=lerp(.77,.16,saturate(time/19));
          var rust=[.653,.231,.072];
          first=[first[0]*1.015,first[1],first[2]*1.015];
          last=[last[0]*1.015,last[1],last[2]*1.015];
          apex=[apex[0]*1.017,apex[1],apex[2]*1.017];
          var ember={...SPARK,emission:cooling*(.7+hash(seed,i+h*19)*.55)};
          b.beam(id+"-hot-fissure-a-"+h+"-"+i,first,apex,r*.018,rust,ember);
          b.beam(id+"-hot-fissure-b-"+h+"-"+i,apex,last,r*.012,rust,ember);
        }
      }
    }
    var crown=rings.at(-1),top=crown.reduce(function(sum,p){return [sum[0]+p[0]/count,site.y+tall,sum[2]+p[2]/count];},[0,site.y+tall,0]);
    top[0]+=r*(hash(seed,71)-.5)*.75;
    top[2]+=r*(hash(seed,74)-.5)*.75;
    for(var i=0;i<count;i++)
      b.triangle(id+"-crown-"+i,[top,crown[(i+1)%count],crown[i]],
        tint(CRUST,.67+.64*hash(seed,i+366)),body);
  }

  function mineral(b,site,progress,range,time,impactAge,size){
    var shape=outline(site,progress,size),body=shape.remaining,seed=shape.seed;
    if(body<.015)return;
    var r=shape.radius,y=site.y+shape.layers[1][0]*.67;
    stone(b,"chondrite",shape,range<105,impactAge);
    if(range>110)return;
    for(var i=0;i<7;i++){
      var removed=saturate((progress-.09-hash(seed,i+819)*.62)*14);
      if(removed>.97)continue;
      var angle=hash(seed,i+810)*TAU,wing=(.73+.43*hash(seed,i+835))*r;
      var p=polar(wing,angle,.81,site.y+.11*body);
      var piece=body*(.16+.36*hash(seed,i+857))*(1-removed);
      chip(b,"separated-meteorite-"+i,p,piece,angle,tint(CRUST,.83+.42*hash(seed,i+900)),seed+i*11);
    }
    for(var i=0;i<5;i++){
      var a=hash(seed,i+1051)*TAU;
      var p=polar(r*.44,a,.72,y+r*(.54+.15*Math.cos(a)));
      var glint=(.75+.25*Math.sin(time*2.15+i*1.7))*r;
      var tip=[p[0]+r*.093,p[1]+r*.12,p[2]+r*.027],k=glint*.025;
      if(k>.005)b.beam("blue-white-crystal-"+i,p,tip,k,i%2?[.66,.84,.94]:SEAM,
        {...SPARK,emission:.71+.15*Math.sin(i+time)});
    }
    if(range<48&&r>.34)
      b.part("mineral-reflection",0,y+r*.47,0,.039,.039,.039,[.31,.58,.86],
        {...SPARK,parameter:4.4,emission:.31*body});
  }

  function groundFront(age,weight){
    return lerp(18,34,weight)*(Math.sqrt(Math.max(0,age)+.16)-.4);
  }
  function explosion(b,site,age,range,weight,reducedMotion){
    var seed=seedFor(site),power=lerp(.77,1.59,weight);
    if(range>1900||age>=BURST_SECONDS)return;
    var vector=approach(site),azimuth=Math.atan2(-vector[1],-vector[0]);
    var hot=1-saturate(age/lerp(.32,.56,weight)),dust=1-saturate(age/BURST_SECONDS);
    if(hot>.06&&range<1300){
      if(!reducedMotion&&age<.55){
        var lamp=(1-saturate(age/.55))**2;
        b.part("impact-light",0,site.y+2.7,0,.044,.044,.044,[.98,.60,.31],
          {...SPARK,parameter:lerp(73,123,weight),emission:lamp*lerp(2.45,4.25,weight)});
      }
      var flareCount=range<240?8:5;
      if(reducedMotion)flareCount=Math.min(flareCount,5);
      for(var i=0;i<flareCount;i++){
        var turn=azimuth+i*2.399963,burst=hash(seed,i+1903);
        var pace=(1.5+burst*11)*age*power;
        var flare=power*(.84+age*4.9)*(1.24-burst*.53)*Math.sqrt(Math.min(1,hot*2));
        var p=polar(pace,turn,.81,site.y+.55+(1.3+burst*14)*age*power);
        b.ball("hot-impact-core-"+i,p[0],p[1],p[2],flare*.91,flare*(.73+burst*.95),flare*.72,
          tint(i%3?EMBER:GOLD,.64+hot*.28),{material:33,solid:false,yaw:turn});
      }
      if(!reducedMotion&&age<.22&&range<100)
        b.ball("impact-hot-vent",-.2,site.y+1.36*power,.16,hot*1.36*power,hot*.66*power,hot*1.18*power,
          [.89,.39,.15],{material:33,solid:false});
    }
    if(range<1250){
      var near=range<115,mid=range<390;
      var count=near?25:mid?16:10,front=groundFront(age,weight);
      var road=site.kind==="road",wild=site.kind==="wild";
      var fineDust=road?[.410,.388,.358]:wild?[.386,.330,.241]:[.441,.356,.299];
      var coreDust=road?[.224,.229,.228]:wild?[.269,.230,.174]:[.288,.241,.212];
      for(var i=0;i<count;i++){
        var lobe=hash(seed,i+1300),angle=i*TAU/count+.20*(hash(seed,i+1281)-.5);
        var directional=1+Math.cos(angle-azimuth)*.24,run=front*(.83+lobe*.31)*directional;
        var r=(.80+Math.sqrt(age)*(1.2+weight*3.4)+age*.57)*(.64+lobe*.78)*Math.min(1,age*6+.2);
        var p=polar(run,angle,.90,site.y+.19+r*.31);
        var volume=dust*(.48+weight*.26)*saturate(age*7+.25);
        b.ball("street-level-dust-"+i,p[0],p[1],p[2],r*1.40,r*.52,r*.76,
          tint(fineDust,.67+.44*hash(seed,i+1360)),{...DUST,detail:volume,phase:i*.87,yaw:-angle});
        if((near||mid&&weight>.45)&&i%2===0&&age>.12){
          var roof=polar(run*.73,angle+.06,.85,p[1]+r*(.35+lobe*.71));
          b.ball("back-rolling-dust-"+i,roof[0],roof[1],roof[2],r*1.17,r*(.60+lobe*.39),r*.90,
            tint(coreDust,.79+hash(seed,i+1373)*.35),
            {...DUST,detail:volume*.83,phase:i*.39+1.4,yaw:-angle});
        }
      }
      for(var i=0;i<(near?10:5);i++){
        var lift=hash(seed,2215+i),reach=hash(seed,2281+i),a=azimuth+reach*TAU;
        var column=lerp(7,23,weight)*Math.pow(age, .68)*(.15+.86*lift);
        var width=power*(.65+age*(1.1+lift*.95));
        var position=polar(column*.33,a,.84,site.y+column);
        b.ball("rising-impact-column-"+i,position[0],position[1],position[2],width,width*(1.12+lift*.59),width*.93,
          tint(coreDust,.69+.35*lift),{...DUST,detail:dust*(.43+weight*.25),phase:i*1.10});
      }
      var fragments=near?Math.round(19+weight*21):mid?17:8;
      if(reducedMotion)fragments=Math.ceil(fragments*.66);
      for(var i=0;i<fragments;i++){
        var angle=azimuth+i*2.399963,material=hash(seed,i+1426);
        var up=(2.9+18*hash(seed,i+1400))*power,side=(5.4+15.8*hash(seed,i+1482))*power;
        var gravity=8.1+hash(seed,i+1579)*3.9,direction=1+Math.cos(angle-azimuth)*.35;
        var land=(up+Math.sqrt(up*up+4*gravity*.27))/(2*gravity);
        var rebound=Math.max(0,age-land),arc=Math.min(age,land);
        var rise=.31+up*arc-gravity*arc*arc+rebound*(up*.34-gravity*rebound);
        var travel=.64+(arc+rebound*.39)*side*direction;
        if(rise<.045||rebound>.56)continue;
        var p=polar(travel,angle,.87,site.y+rise);
        var life=1-saturate(age/(.91+hash(seed,i+1520)*1.68)),block=(.13+material*.69)*power;
        if(mid&&i%3!==1)chip(b,"airborne-slab-"+i,p,block,angle+age*(.88+i*.16),
          tint(i%4===0?fineDust:coreDust,.81+material*.64),seed+i);
        if(life>.022&&i%3!==2&&rebound===0){
          var earlier=Math.max(0,age-(.03+material*.075));
          var trail=polar(.64+earlier*side*direction,angle,.87,site.y+.31+up*earlier-gravity*earlier*earlier);
          glowBeam(b,"glowing-ejecta-"+i,trail,p,(.041+material*.07)*life*power,
            i%3?EMBER:GOLD,life*(reducedMotion?1.09:2.17)+.21);
        }
        if(mid&&i%7===4&&age>.20){
          var trail=polar(travel*.82,angle,.88,p[1]-.29*rise);
          b.ball("ejecta-dust-"+i,trail[0],trail[1],trail[2],block+age*.58,block+age*.40,block+age*.61,
            [.346,.301,.261],{...DUST,detail:dust*.30,phase:i*.78});
        }
      }
      if(mid&&!reducedMotion&&age<.90){
        for(var i=0;i<13;i++){
          var angle=azimuth+.67*(hash(seed,i+1940)-.5),kick=hash(seed,i+1990),along=age*(18+kick*35)*power;
          var p=polar(along,angle,.88,site.y+.09+(1.8+kick)*age*(1-age)*power);
          var edge=polar(Math.max(0,along-(.48+kick*1.73)*power),angle,.88,p[1]-.055);
          glowBeam(b,"ground-skimming-ember-"+i,edge,p,.036*(1-age)*power,
            i%2?EMBER:GOLD,(1-age)*1.81+.17);
        }
      }
    }
  }
  function plume(b,site,range,time,impactAge,weight){
    if(range>1250)return;
    var fade=1-saturate((impactAge-lerp(9,19,weight))/lerp(10,22,weight));
    if(fade<=0)return;
    var strength=fade*saturate(impactAge/1.75),power=lerp(.82,1.65,weight);
    var count=range<200?14:8,seed=seedFor(site);
    for(var i=0;i<count;i++){
      var phase=((time*.125+i/count)%1+1)%1,diameter=(.72+phase*5.1)*power*(range<420?1:1.16);
      var curl=Math.sin(i*1.79+time*.16)*phase;
      var x=.3+phase*7.2*power+curl*4.13;
      var z=-.41+phase*2.8*power+(hash(seed,i+1604)-.5)*diameter;
      var y=site.y+.65+phase*(6.8+14.3*strength)*power;
      b.ball("rising-ash-"+i,x,y,z,diameter,diameter*1.23,diameter*.82,
        tint([.262,.248,.234],.85+phase*.39),{...DUST,detail:strength*(1-phase)*.64,phase:i*.71});
    }
  }
  function dustAt(site,age,size,eye){
    if(age<.06||age>BURST_SECONDS+1.4)return 0;
    var weight=sizeWeight(size),dx=eye[0]-site.x,dz=eye[2]-site.z;
    var range=Math.hypot(dx,dz/.90);
    var vector=approach(site),run=Math.hypot(...vector)||1;
    var direction=range>1?-(vector[0]*dx+vector[1]*dz)/(run*range):0;
    var radius=groundFront(age,weight)*(1+direction*.24),height=eye[1]-site.y;
    if(height>12+weight*8||range>radius+14)return 0;
    var band=lerp(5,12,weight)+age,trail=(range-radius)/band;
    var depth=Math.exp(-trail*trail*(trail>0?3.4:.40));
    return depth*lerp(.26,.68,weight)*Math.exp(-Math.max(0,height-2)/lerp(2.4,5.7,weight))*
      saturate(age*3.3)*(1-saturate((age-lerp(1.3,2.2,weight))/lerp(2.4,3.4,weight)));
  }
  function miningBurst(b,site,hit,tool,progress){
    var power=Math.min(4,Math.max(0,Number(tool)||0)),seed=seedFor(site);
    var glow=1-saturate(hit/.36),width=.022+glow*.026;
    var center=[0,site.y+.16+.88*Math.pow(1-saturate(progress),.54),-.26];
    for(var i=0;i<5+2*power;i++){
      var a=i*2.399963,spread=.28+hit*(3.7+power*1.3)*hash(seed,i+1689);
      var p=polar(spread,a,.81,center[1]+hit*(.7+2*hash(seed,i+1700)));
      b.beam("mining-spark-"+i,pointBetween(center,p,.78),p,width,i%2?SEAM:HOT,
        {...SPARK,emission:.67+glow*2.85});
    }
  }
  function offsetPoint(point,across,up,depth,axes){
    return [point[0]+axes.tx*across+axes.nx*depth,point[1]+up,point[2]+axes.tz*across+axes.nz*depth];
  }
  function glowBeam(b,id,a,c,width,color,amount){
    if(width<.002||Math.hypot(a[0]-c[0],a[1]-c[1],a[2]-c[2])<.008)return;
    b.beam(id,a,c,width,color,{...SPARK,emission:amount});
  }
  function isPoint(p){return p?.length===3&&Number.isFinite(p[0]+p[1]+p[2]);}
  function drawStrike(b,site,strike,range,audio){
    var age=Number(strike.age),tier=Math.max(0,Math.min(4,Math.trunc(strike.tier)||0));
    if(!(age>=0&&age<STRIKE_LIFE)||!isPoint(strike.point))return;
    var id="cut-"+strike.id,point=[strike.point[0]-site.x,strike.point[1],strike.point[2]-site.z];
    var source=isPoint(strike.origin)?[strike.origin[0]-site.x,strike.origin[1],strike.origin[2]-site.z]:null;
    var nx=point[0],nz=point[2],horizontal=Math.hypot(nx,nz);
    if(horizontal<.025&&source){nx=source[0]-point[0];nz=source[2]-point[2];horizontal=Math.hypot(nx,nz);}
    if(horizontal<.025){nx=0;nz=1;horizontal=1;}
    nx/=horizontal;nz/=horizontal;
    var axes={nx:nx,nz:nz,tx:nz,tz:-nx};
    var strength=(.80+saturate(strike.power??.5)*.44)*(strike.big?1.21:1);
    var first=1-saturate(age/.24),seed=seedFor(site)^Math.imul(Number(strike.id)||1,0x45d9f3b);
    if(age<.18){
      var kind=["duel-clash","opening-sizzle","apiary-crank","paper-rustle","vote-tap"][tier];
      var pitch=[1.48,1.22,.86,.53,.66][tier],radius=27+tier*5;
      audio.push(sound("meteor-tool-"+site.id+"-"+strike.id,kind,site,point,.58*(.82+tier*.09)*strength,radius,pitch,strike.id));
    }
    if(range>85)return;
    var palette=[GOLD,[.39,.90,1],GOLD,[.37,.90,.77],[.75,.74,1]];
    var color=palette[tier];
    if(tier===1&&source)laserCut(b,id,point,source,age,strength,axes,color);
    else if(tier===3&&source)vacuumCut(b,id,point,source,age,strength,axes,color,seed);
    else if(tier===4)foldedCut(b,id,point,age,strength,axes,color,seed);
    if(first>0){
      var lamp=2.35+tier*1.24;
      b.part(id+"-light",point[0],point[1]+.13,point[2],.028,.028,.028,color,
        {...SPARK,parameter:lamp,emission:first*(.70+tier*.26)});
    }
    if(tier<3)cutParticles(b,id,site,point,axes,age,tier,strength,color,seed,range);
  }

  function cutParticles(b,id,site,point,axes,age,tier,strength,color,seed,range){
    var compact=range>42,n=[8,12,21][tier],chips=[5,4,8][tier],life=[.38,.44,.52][tier];
    if(compact){n=Math.ceil(n*.59);chips=Math.ceil(chips*.5);}
    if(age<life)for(var i=0;i<n;i++){
      var angle=hash(seed,10+i)*TAU,gain=.42+.64*hash(seed,44+i),sign=tier===2&&i%2===0?-1:1;
      var spread=tier===2?sign*(2.4+gain*3.5):Math.cos(angle)*2.8;
      var outward=(.8+gain*(tier===2?2.47:3.41))*strength,vertical=.81+Math.abs(Math.sin(angle))*4.2;
      var now=offsetPoint(point,spread*age,vertical*age-5.8*age*age,outward*age,axes);
      if(now[1]<site.y+.025)continue;
      var mood=(1-age/life)*gain,tail=Math.max(0,age-(tier===2?.088:.063)*mood);
      var previous=offsetPoint(point,spread*tail,vertical*tail-5.8*tail*tail,outward*tail,axes);
      glowBeam(b,id+"-spark-"+i,previous,now,.026*mood,i%4?color:HOT,.38+2.17*mood);
    }
    if(age<.93)for(var i=0;i<chips;i++){
      var rest=.42+hash(seed,505+i)*.47;
      if(age>=rest+.12)continue;
      var speed=(1+hash(seed,81+i)*2.45)*strength,lateral=(hash(seed,91+i)-.5)*5.15;
      var toss=Math.min(age,rest),fade=(1-saturate((age-rest)/.12));
      var lift=(2.2+hash(seed,221+i)*2.13)*toss-5.25*toss*toss;
      var at=offsetPoint(point,lateral*toss,Math.max(site.y+.049-point[1],lift),speed*toss,axes);
      var piece=(.095+hash(seed,i+665)*.12)*(1+tier*.30)*strength*fade;
      if(piece>.01)chip(b,id+"-chip-"+i,at,piece,toss*4.9+rindCut(seed,i,1),i%4===0?CUT:CRUST,seed+i);
    }
    var dust=1-saturate(age/(tier===2?.71:.52));
    if(dust>.01)for(var i=0;i<(tier===2?4:2);i++){
      var at=offsetPoint(point,(hash(seed,i+335)-.5)*age*4.96,age*(.45+i*.19),.10+age*(1.2+i*.55),axes);
      var radius=(.09+age*(tier===2?.69:.42))*strength;
      b.ball(id+"-dust-"+i,at[0],at[1],at[2],radius,radius*.73,radius*.87,[.262,.283,.262],
        {...DUST,detail:dust*.44,phase:i*.92});
    }
  }
  function laserCut(b,id,point,source,age,strength,axes,color){
    var pulse=1-saturate(age/.24),heat=1-saturate(age/.66);
    if(pulse>0){
      var aim=offsetPoint(point,(age-.09)*.86,age*.52,0,axes);
      glowBeam(b,id+"-laser-beam",source,aim,.026*strength*(.27+.73*pulse),[.66,.97,1],1.6+3.1*pulse);
      if(Math.hypot(source[0]-aim[0],source[1]-aim[1],source[2]-aim[2])>.025)
        b.beam(id+"-laser-halo",source,aim,.073*strength*pulse,color,{material:34,detail:.40,solid:false});
    }
    if(heat>.035){
      var a=offsetPoint(point,-.33*strength,-.035,.037,axes);
      var middle=offsetPoint(point,-.068,.092,.062,axes);
      var edge=offsetPoint(point,.34*strength,.145,.030,axes);
      glowBeam(b,id+"-hot-kerf-a",a,middle,.031*heat,color,.44+heat*1.74);
      glowBeam(b,id+"-hot-kerf-b",middle,edge,.028*heat,[.70,.96,1],.29+heat*2.12);
    }
  }
  function vacuumCut(b,id,point,source,age,strength,axes,color,seed){
    var drawn=1-saturate(age/1.12);
    if(drawn<.015)return;
    for(var i=0;i<15;i++){
      var flow=saturate((age+.05-i*.028)/(.52+.36*hash(seed,i+747)));
      if(flow<=0||flow>=.996)continue;
      var angle=i*2.399963+flow*5.1,halo=(.28+.50*hash(seed,i+607))*strength*(1-flow);
      var centre=pointBetween(point,source,flow*flow);
      var bead=offsetPoint(centre,Math.cos(angle)*halo,Math.sin(angle)*halo,.20*(1-flow),axes);
      var smaller=pointBetween(bead,source,.12+flow*.21),piece=(.11+.12*hash(seed,i+680))*drawn*(.55+.45*(1-flow));
      if(i%3)chip(b,id+"-ore-in-air-"+i,bead,piece,angle,i%4?CRUST:CUT,seed+i);
      glowBeam(b,id+"-inward-trail-"+i,bead,smaller,.026*drawn,color,.45+drawn*.72);
    }
    for(var ring=0;ring<3;ring++){
      var flow=(age*1.89+ring/3)%1,centre=pointBetween(point,source,flow);
      var radius=(.56-.40*flow)*drawn*strength,before=null;
      for(var j=0;j<=10;j++){
        var a=(j/10)*TAU*.77+flow*6;
        var p=offsetPoint(centre,Math.cos(a)*radius,Math.sin(a)*radius,.022*Math.sin(a*2),axes);
        if(before)glowBeam(b,id+"-swirl-"+ring+"-"+j,before,p,.015*drawn,color,.33+drawn*.66);
        before=p;
      }
    }
  }
  function foldedCut(b,id,point,age,strength,axes,color,seed){
    var border=1-saturate(age/.42),after=saturate((age-.10)/.84);
    if(border>.025){
      var span=(.51+age*.65)*strength,segment=.22*strength;
      for(var x of [-1,1])for(var y of [-1,1]){
        var corner=offsetPoint(point,x*span,y*span,.066,axes);
        glowBeam(b,id+"-corner-h-"+x+"-"+y,corner,offsetPoint(point,x*(span-segment),y*span,.066,axes),
          .043*border,color,1.2+border*1.7);
        glowBeam(b,id+"-corner-v-"+x+"-"+y,corner,offsetPoint(point,x*span,y*(span-segment),.066,axes),
          .043*border,color,1.2+border*1.7);
      }
    }
    if(after>=1)return;
    for(var row=-1;row<=2;row++)for(var col=-2;col<=2;col++){
      var i=(row+1)*5+col+2;
      var split=Math.max(0,after-hash(seed,i+889)*.25),fade=(1-saturate(after+split*.46));
      var block=(.13+hash(seed,i+916)*.13)*strength*(.22+.78*fade);
      if(block<.028)continue;
      var x=(col*.225+col*split*.22)*strength;
      var y=(row*.215+split*(.79+hash(seed,i+919)*.39)-split*split*3.82)*strength;
      var at=offsetPoint(point,x,y,.09+split*(.51+hash(seed,i+984)*2.06),axes);
      if(at[1]<point[1]-.55)continue;
      var glow=Math.max(0,.8-split*2.7);
      b.part(id+"-fold-block-"+i,at[0],at[1],at[2],block,block*.91,block, i%3?CUT:color,
        {...STONE,material:glow>.12?6:27,emission:glow*1.55,yaw:Math.atan2(axes.nx,axes.nz)+split*(i%2?1.8:-2.1),
          pitch:split*2.2,roll:split*1.9});
    }
  }
  function draw(b,state,camera,time){
    var audio=[],site=state?.site;
    if(!site||!camera)return {audio:audio};
    var age=Number(state.age)||0,range=Math.hypot(camera[0]-site.x,camera[2]-site.z);
    var size=meteorHeight(state.size),weight=sizeWeight(size),reducedMotion=state.reducedMotion===true;
    if(!Number.isFinite(time))time=age;
    if(state.phase==="fall"||state.phase==="falling"){
      falling(b,site,age,range,audio,size,reducedMotion);
      return {audio:audio};
    }
    if(!POST_IMPACT.has(state.phase))return {audio:audio};
    var impactAge=Number.isFinite(state.impactAge)?state.impactAge:
      state.phase==="impact"?age:state.phase==="secured"?BURST_SECONDS+age:16;
    impactAudio(audio,site,impactAge,range,state.cycle??state.serial??state.event,weight);
    if(range>1900)return {audio:audio};
    b.site("meteor-ground-"+site.id,"陨石撞击现场",site.x,site.z,"冲击波扬起尘土，熔壳下露出可开采的矿脉。",function(){
      if(range<480){
        crater(b,site,range,weight);
        var progress=Number(state.progress)||0,hit=state.strikeAge;
        mineral(b,site,progress,range,time,impactAge,size);
        if(state.strikes?.length)state.strikes.slice(-4).forEach(function(strike){drawStrike(b,site,strike,range,audio);});
        else if(Number.isFinite(hit)&&hit>=0&&hit<.34&&range<65)miningBurst(b,site,hit,state.tool,progress);
      }
      if(state.phase==="impact")explosion(b,site,age,range,weight,reducedMotion);
      plume(b,site,range,time,impactAge,weight);
    });
    return {audio:audio};
  }
  return Object.freeze({FALL_SECONDS:FALL_SECONDS,BURST_SECONDS:BURST_SECONDS,STRIKE_LIFE:STRIKE_LIFE,contact:contact,positionAt:positionAt,dustAt:dustAt,draw:draw});
});
