/* Seeded stepped leaders and their short-lived echoes in world space. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleLightningBolts=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var CHANNEL={material:6,solid:false,glyph:"/"};
  var VAPOR={material:32,wx:128,solid:false,glyph:"~"};
  var CORE=[.82,.87,1],FORK=[.53,.58,.92],HALO=[.46,.52,.84];
  var STEAM=[.45,.48,.54],SPARK=[1,.58,.26],TIP=[.78,.85,1];
  var TAU=Math.PI*2,BOLT_TIME=.47,RESIDUAL_TIME=1.62,DRAW_RANGE=5600;

  function clamp(value){return Math.max(0,Math.min(1,value));}
  function mix(a,b,fraction){return a+(b-a)*fraction;}
  function smooth(from,to,t){
    var f=clamp((t-from)/(to-from));
    return f*f*(3-2*f);
  }
  function seedOf(strike){
    if(Number.isFinite(strike.seed))return strike.seed|0;
    var word=String(strike.seed??strike.id),seed=2166136261;
    for(var i=0;i<word.length;i++)seed=Math.imul(seed^word.charCodeAt(i),16777619);
    return seed;
  }
  function random(seed,index){
    var key=seed^Math.imul(index+1,0x9e3779b9);
    key=Math.imul(key^(key>>>16),0x7feb352d);
    key=Math.imul(key^(key>>>15),0x846ca68b);
    return ((key^(key>>>16))>>>0)/4294967296;
  }
  function color(tint,gain){
    return tint.map(function(value){return value*gain;});
  }
  function point(a,b,fraction){
    return a.map(function(value,i){return mix(value,b[i],fraction);});
  }
  function sizeOf(strike){
    return .32+.68*clamp(strike.power??1);
  }
  function cloudOnly(strike){
    return strike.kind==="cloud"||strike.kind==="sheet"||strike.kind==="intra-cloud";
  }

  function leader(strike,seed){
    var y=strike.y;
    var start=[
      (strike.cloudX??strike.x+64*(random(seed,0)-.5))-strike.x,
      strike.cloudY??(y+170+75*random(seed,1)),
      (strike.cloudZ??strike.z+64*(random(seed,2)-.5))-strike.z
    ];
    var finish=[0,y+(cloudOnly(strike)?0:.045),0];
    var length=Math.hypot(start[0],start[1]-y,start[2]),span=Math.max(11,Math.min(47,length*.145));
    var count=Math.max(14,Math.min(30,Math.ceil(length/12)));
    var angle=TAU*random(seed,3),x=Math.cos(angle),z=Math.sin(angle),phase=TAU*random(seed,4);
    var steps=[start];
    for(var i=1;i<count;i++){
      var t=(i+.28*(random(seed,10+i)-.5))/count;
      var node=point(start,finish,t),envelope=Math.sin(t*Math.PI);
      // A broad irregular kink holds together underneath the much shorter steps.
      var turn=span*envelope*(.76*Math.sin(t*8.7+phase)+.38*Math.sin(t*22.7+phase*.6));
      var step=span*.30*(2*random(seed,54+i)-1)*Math.sqrt(envelope);
      var cross=span*envelope*.46*Math.sin(t*13.3-phase)+span*.24*(2*random(seed,94+i)-1)*Math.sqrt(envelope);
      steps.push([node[0]+x*(turn+step)-z*cross,node[1],node[2]+z*(turn+step)+x*cross]);
    }
    steps.push(finish);
    return {steps:steps,length:length,angle:angle};
  }

  function drawChannel(b,id,points,width,tint,gain,count,taper){
    if(gain<.018)return;
    var options={...CHANNEL,emission:.13+gain*1.48};
    var paint=color(tint,.46+.54*gain);
    for(var i=1;i<points.length&&i-1<count;i++){
      var a=points[i-1],end=points[i],last=point(a,end,clamp(count-i+1));
      if(Math.hypot(last[0]-a[0],last[1]-a[1],last[2]-a[2])<.003)continue;
      var narrow=1-(taper||0)*i/(points.length-1);
      b.beam(id+"-"+i,a,last,Math.max(.018,width*narrow),paint,options);
    }
  }
  function fork(b,path,index,seed,gain,width,fraction,reduced,far){
    var count=path.steps.length-1;
    var t=.10+index*.122+.06*random(seed,133+index);
    var node=Math.min(count-2,Math.max(1,Math.floor(t*count)));
    if(node>=count*fraction)return;
    var source=path.steps[node],ground=path.steps[count][1];
    var angle=path.angle+index*2.392+.74*(random(seed,144+index)-.5);
    var sx=Math.cos(angle),sz=Math.sin(angle),drift=Math.min(path.length*.30,13+47*random(seed,155+index));
    var drop=Math.max(1.3,Math.min(source[1]-ground-1.8,drift*(.81+.73*random(seed,165+index))));
    if(source[1]<ground)drop=drift*.37;
    var steps=far?4:5+(index%3);
    var nodes=[source];
    for(var j=1;j<=steps;j++){
      var f=j/steps,scatter=(random(seed,221+index*12+j)-.5)*drift*.33*f;
      nodes.push([source[0]+sx*drift*f-sz*scatter,source[1]-drop*f,source[2]+sz*drift*f+sx*scatter]);
    }
    var drawn=smooth(node/count-.045,node/count+.21,fraction)*steps;
    var intensity=gain*(.42+random(seed,191+index)*.24);
    drawChannel(b,"side-"+index,nodes,width*.60,FORK,intensity,drawn,.68);
    if(reduced||far||drawn<4||index%2===1)return;
    var child=nodes[3],turn=angle+(index%4===0?.84:-.72),lean=drift*.32;
    var split=[
      child,
      [child[0]+Math.cos(turn)*lean*.62,child[1]-drop*.18,child[2]+Math.sin(turn)*lean*.62],
      [child[0]+Math.cos(turn+.39)*lean,child[1]-drop*.30,child[2]+Math.sin(turn+.39)*lean]
    ];
    drawChannel(b,"secondary-"+index,split,width*.24,FORK,intensity*.68,2,.5);
  }
  function glow(b,channel,width,gain,progress,far){
    var steps=channel.steps,interval=far?6:4;
    for(var i=interval;i<steps.length*progress&&i<steps.length-1;i+=interval){
      var p=steps[i],size=width*(4.9+gain*1.9);
      b.ball("airglow-"+i,p[0],p[1],p[2],size,
        Math.max(size*2.7,Math.hypot(p[0]-steps[i-1][0],p[1]-steps[i-1][1],p[2]-steps[i-1][2])*1.43),
        size,HALO,{...VAPOR,detail:.07*gain});
    }
  }
  function sparks(b,strike,seed,age,power){
    if(age>.63)return 0;
    var count=7+Math.ceil(power*9),shown=0;
    for(var i=0;i<count;i++){
      var time=age-.032*random(seed,360+i),life=.20+.44*random(seed,390+i);
      if(time<0||time>=life)continue;
      var heading=TAU*random(seed,412+i),speed=2.5+.66*power+8.8*random(seed,446+i);
      var rise=1.8+7.1*random(seed,472+i),x=Math.cos(heading)*speed,z=Math.sin(heading)*speed;
      var y=strike.y+.105+time*rise-6.3*time*time;
      if(y<strike.y+.072)continue;
      var start=Math.max(0,time-.028),fade=(1-time/life)**1.3;
      var a=[x*start,Math.max(strike.y+.078,strike.y+.105+start*rise-6.3*start*start),z*start],p=[x*time,y,z*time];
      if(Math.hypot(a[0]-p[0],a[1]-p[1],a[2]-p[2])<.009)continue;
      b.beam("impact-spark-"+i,a,p,.016+fade*.073,color(i%4===0?TIP:SPARK,.62+fade*.38),
        {...CHANNEL,emission:.12+1.55*fade});
      shown++;
    }
    return shown;
  }
  function residue(b,strike,seed,age,power,reduced){
    var amount=smooth(.02,.23,age)*(1-smooth(.47,RESIDUAL_TIME,age))*power;
    if(amount<.017)return;
    for(var i=0;i<(reduced?2:4);i++){
      var t=TAU*random(seed,490+i),spread=(.63+2.05*age)*(.28+.72*random(seed,510+i));
      var lift=(.37+.46*random(seed,522+i))*(.34+age*.85);
      var width=(.37+random(seed,532+i)*.74)*(1+age*.79);
      b.ball("strike-vapor-"+i,Math.cos(t)*spread,strike.y+.16+lift,Math.sin(t)*spread,
        width,lift*.69,width*.77,STEAM,{...VAPOR,yaw:t,detail:amount*(reduced?.14:.25)});
    }
  }

  function draw(b,strikes,eye,time,reduced){
    var stats={bolts:0,sparks:0};
    var x=eye?.[0]??eye?.x??0,z=eye?.[2]??eye?.z??0;
    for(var strike of strikes||[]){
      var age=time-strike.at,power=sizeOf(strike);
      if(!(age>=0&&age<RESIDUAL_TIME))continue;
      var d=Math.hypot(x-strike.x,z-strike.z);
      if(d>DRAW_RANGE||age>=BOLT_TIME&&(d>120||cloudOnly(strike)))continue;
      var seed=seedOf(strike),far=d>1150,lightAge=(age-.024);
      b.site("lightning-bolt-"+strike.id,"雷暴落点",strike.x,strike.z,"",function(){
        if(age<BOLT_TIME){
          var path=leader(strike,seed);
          var progress=reduced?1:mix(.14,1,smooth(0,.034,age));
          var gain=power*(reduced?.42*smooth(0,.085,age)*(1-smooth(.28,BOLT_TIME,age)):
            mix(.30,1,smooth(-.022,.014,lightAge))*(1-smooth(.105,BOLT_TIME,age)));
          var width=(.12+power*.24+Math.min(.88,d*.00056))*(.34+.66*gain);
          drawChannel(b,"main-channel",path.steps,width,CORE,gain,(path.steps.length-1)*progress,.16);
          for(var j=0;j<(reduced?3:far?5:7);j++)fork(b,path,j,seed,gain,width,progress,reduced,far);
          if(!reduced&&gain>.22)glow(b,path,width,gain,progress,far);
          if(gain>.03)stats.bolts++;
        }
        if(!cloudOnly(strike)&&d<120){
          if(!reduced)stats.sparks+=sparks(b,strike,seed,age,power);
          residue(b,strike,seed,age,power,reduced);
        }
      });
    }
    return stats;
  }
  return Object.freeze({draw:draw});
});
