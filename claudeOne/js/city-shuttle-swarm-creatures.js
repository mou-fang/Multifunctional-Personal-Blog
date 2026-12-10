/* Original articulated subterranean creatures and their surface traces. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleSwarmCreatures=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var TAU=Math.PI*2;
  var SHELL={material:37,solid:false,wx:.58,wy:.72};
  var HIDE={material:36,solid:false,wx:.47,wy:.53};
  var STONE={material:24,solid:false,wx:.36,wy:.56};
  var LIGHT={material:6,solid:false,emission:.85};
  var WING={material:16,solid:false};
  var SHADOW={material:25,solid:false};
  var INK=[.060,.054,.048], BONE=[.572,.499,.352];
  var KINDS=Object.freeze({
    stalker:Object.freeze({name:"赤脊掘虫",height:3.32,halfWidth:1.94,halfLength:2.65,radius:1.55}),
    shield:Object.freeze({name:"穹甲盾虫",height:4.15,halfWidth:3.18,halfLength:4.10,radius:2.55}),
    runner:Object.freeze({name:"煤青跳虫",height:1.52,halfWidth:.81,halfLength:1.51,radius:.69}),
    flyer:Object.freeze({name:"灯纱翅虫",height:.75,halfWidth:1.79,halfLength:1.22,radius:.65})
  });
  var PALETTES={
    stalker:{top:[.548,.366,.220],edge:[.663,.453,.271],side:[.328,.229,.162],joint:[.139,.129,.108],light:[.94,.578,.225],jaw:[.650,.508,.323]},
    shield:{top:[.337,.451,.381],edge:[.475,.543,.397],side:[.249,.315,.265],joint:[.112,.153,.151],light:[.765,.811,.459],jaw:[.590,.565,.364]},
    runner:{top:[.220,.429,.359],edge:[.350,.546,.457],side:[.166,.268,.226],joint:[.076,.136,.125],light:[.96,.594,.299],jaw:[.373,.470,.344]},
    flyer:{top:[.285,.315,.267],edge:[.432,.502,.393],side:[.183,.239,.204],joint:[.094,.141,.132],light:[.619,.897,.696],jaw:[.302,.472,.361]}
  };
  var STALKER_BODY=[
    [-2.26,2.34,.24,.26],[-1.89,2.47,.72,.56],[-1.34,2.54,.94,.65],
    [-.59,2.40,.95,.62],[.18,2.28,.74,.56],[.78,2.40,.68,.49],[1.20,2.39,.49,.32]
  ];
  var SHIELD_BODY=[
    [-3.24,2.06,.64,.38],[-2.91,2.23,1.74,.91],[-2.03,2.48,2.40,1.32],
    [-.72,2.58,2.72,1.47],[.53,2.58,2.69,1.39],[1.68,2.44,2.28,1.14],
    [2.52,2.29,1.48,.77],[3.02,2.21,.71,.47]
  ];
  var RUNNER_BODY=[
    [-1.32,.88,.20,.15],[-1.04,.98,.43,.29],[-.58,.97,.55,.41],
    [.04,.90,.48,.40],[.56,.80,.32,.27],[.82,.82,.26,.20]
  ];

  function clamp(value){return Math.min(1,Math.max(0,value));}
  function smooth(value){var t=clamp(value);return t*t*(3-2*t);}
  function tint(rgb,factor){return rgb.map(function(v){return Math.min(1,v*factor);});}
  function mix(a,b,t){return a.map(function(v,i){return v+(b[i]-v)*t;});}
  function hash(index,seed){
    var q=Math.imul(index+113,0x9e3779b9)^seed;
    q=Math.imul(q^(q>>>16),0x21f0aaad);
    q=Math.imul(q^(q>>>15),0x735a2d97);
    return ((q^(q>>>15))>>>0)/4294967296;
  }

  function Form(builder,pose,drop,ground,pitch=0,scale=1,squeeze=0){
    this.builder=builder;
    this.x=pose.x;this.z=pose.z;this.y=pose.y;
    this.heightScale=scale*(1-.13*clamp(squeeze));
    this.base=pose.y-drop*this.heightScale;this.yaw=pose.yaw||0;this.scale=scale;
    this.sin=Math.sin(this.yaw);this.cos=Math.cos(this.yaw);
    this.pitch=pitch;this.dp=Math.sin(pitch);this.cp=Math.cos(pitch);
    this.ground=ground;
  }
  Form.prototype.point=function(p){
    var y=p[1]*this.cp-p[2]*this.dp,z=p[2]*this.cp+p[1]*this.dp;
    return [(p[0]*this.cos+z*this.sin)*this.scale,this.base+y*this.heightScale,(z*this.cos-p[0]*this.sin)*this.scale];
  };
  Form.prototype.footHeight=function(x,z){
    if(!this.ground)return 0;
    var p=this.point([x,0,z]);
    var floor=this.ground(this.x+p[0],this.z+p[2],this.y+.55);
    return Number.isFinite(floor)?Math.max(-.36,Math.min(.28,(floor-this.y)/this.heightScale)):0;
  };
  Form.prototype.ball=function(id,p,size,color,opts){
    var q=this.point(p),style={...SHELL,...opts,yaw:this.yaw+(opts?.yaw||0),pitch:this.pitch+(opts?.pitch||0)};
    this.builder.ball(id,q[0],q[1],q[2],size[0]*this.scale,size[1]*this.heightScale,size[2]*this.scale,color,style);
  };
  Form.prototype.beam=function(id,a,b,width,color,opts){
    this.builder.beam(id,this.point(a),this.point(b),width*this.scale,color,{...SHELL,...opts});
  };
  Form.prototype.face=function(id,a,b,c,color,opts){
    var points=[this.point(a),this.point(b),this.point(c)];
    var u=points[1].map(function(v,i){return v-points[0][i];}),v=points[2].map(function(n,i){return n-points[0][i];});
    // Folded membranes and small shell lips may collapse below the builder's face area.
    if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])<.00105)return;
    this.builder.triangle(id,points,color,opts||SHELL);
  };

  // Longitudinal cross-sections give each silhouette a closed shell and readable ridge lines.
  function shell(e,label,rings,palette,lift,near){
    var sides=near?12:6;
    if(!near)rings=rings.filter(function(_,i){return i%2===0||i===rings.length-1;});
    var points=rings.map(function(section,index){
      var [z,y,width,depth]=section;
      return Array.from({length:sides},function(_,j){
        var a=TAU*j/sides,s=Math.sin(a),c=Math.cos(a),top=Math.max(0,c);
        var lip=index%2===0?1.008:.965;
        return [width*s*lip,y+lift+depth*(c<0?c*.72:c)+top*top*.043,z+.055*Math.abs(s)];
      });
    });
    for(var i=1;i<rings.length;i++){
      for(var j=0;j<sides;j++){
        var next=(j+1)%sides,a=points[i-1][j],b=points[i][j],c=points[i][next],d=points[i-1][next];
        var light=Math.max(0,Math.cos(TAU*(j+.5)/sides));
        var color=tint(mix(palette.side,palette.top,light),i%2?.94:1.075);
        var key=label+"-"+i+"-"+j;
        e.face(key+"a",a,b,c,color);
        e.face(key+"b",a,c,d,tint(color,.96));
      }
    }
    for(var end of [0,rings.length-1]){
      var [z,y]=rings[end],center=[0,y+lift,z],loop=points[end];
      loop.forEach(function(p,j){
        var q=loop[(j+1)%sides];
        e.face(label+"-cap-"+end+"-"+j,center,end===0?p:q,end===0?q:p,palette.side);
      });
    }
    return points;
  }

  function ridge(e,id,a,b,c,color,thickness){
    var center=mix(a,b,.50);
    var foot=[center[0],center[1]-thickness,center[2]+thickness*.23];
    e.face(id+"-front",a,b,c,color);
    e.face(id+"-left",a,c,foot,tint(color,.82));
    e.face(id+"-right",foot,c,b,tint(color,.90));
  }

  function legStep(distance,period,offset,height,moving){
    if(!moving)return [0,0,0];
    var cycle=((distance/period+offset)%1+1)%1,stance=.62;
    if(cycle<stance)return [(stance*.5-cycle)*period,0,cycle];
    var swing=(cycle-stance)/(1-stance);
    return [(smooth(swing)-.5)*stance*period,Math.sin(swing*Math.PI)**1.32*height,cycle];
  }

  function footedLegs(e,view,palette,design,lift,near){
    var moving=view.speed>.045, distance=Number.isFinite(view.travel)?view.travel:view.time*view.speed;
    for(var side of [-1,1])for(var i=0;i<design.mounts.length;i++){
      var [x,y,z,width]=design.mounts[i], rear=i===0;
      var [reach,forward]=design.feet[i];
      var [stride,raise,phase]=legStep(distance,design.period,(side>0?.50:0)+(i===1?.51:i*.07),
        design.lift*(rear?.88:1),moving);
      var spread=reach+Math.sin(phase*TAU)*(raise*.19);
      var soleY=e.footHeight(side*spread,forward+stride)+raise;
      var hip=[side*x,y+lift,z];
      var knee=[side*(x+(spread-x)*.62),y+lift+design.knee*(rear?1.12:1)+raise*.52,z+stride*.62-design.hock];
      var hock=[side*(x+(spread-x)*.89),soleY+design.ankle,forward+stride*.79+.1];
      var toe=[side*spread,soleY+.062,forward+stride];
      var id="leg-"+i+"-"+side;
      e.beam(id+"-thigh",hip,knee,width,palette.side,{...SHELL,parameter:.73});
      e.beam(id+"-shin",knee,hock,width*.68,palette.top,{...SHELL,parameter:.68});
      e.beam(id+"-metatarsus",hock,toe,width*.51,palette.joint,{...HIDE,parameter:.71});
      if(near){
        e.ball(id+"-socket",hip,[width*.52,width*.58,width*.53],palette.joint,HIDE);
        e.ball(id+"-patella",knee,[width*.45,width*.42,width*.51],palette.edge);
        var plate=mix(hip,knee,.53);
        e.ball(id+"-guard",plate,[width*.49,width*.33,width*.67],palette.edge,{roll:-side*.49,yaw:side*.21});
        for(var digit of [-1,1]){
          var claw=[toe[0]+digit*width*.22,soleY+.032,toe[2]+design.toe];
          e.beam(id+"-tip-"+digit,toe,claw,width*.26,palette.jaw,{...SHELL,parameter:.24});
        }
      }
    }
  }

  var STALKER_LEGS={
    mounts:[[.62,1.99,-1.51,.42],[.79,1.97,-.42,.37],[.55,1.91,.68,.34]],
    feet:[[1.65,-2.13],[1.94,-.04],[1.50,1.27]],
    period:1.74,lift:.37,knee:.18,hock:.27,ankle:.39,toe:.24
  };
  var SHIELD_LEGS={
    mounts:[[1.16,1.59,-1.84,.52],[1.68,1.54,-.31,.52],[1.49,1.57,1.42,.48]],
    feet:[[2.79,-2.26],[3.08,-.18],[2.61,1.91]],
    period:1.60,lift:.32,knee:.03,hock:.27,ankle:.51,toe:.25
  };
  var RUNNER_LEGS={
    mounts:[[.39,.84,-.73,.20],[.40,.68,-.15,.151],[.28,.64,.51,.125]],
    feet:[[.81,-.98],[.75,-.16],[.62,.85]],
    period:1.31,lift:.36,knee:.22,hock:.16,ankle:.22,toe:.15
  };

  function antenna(e,id,a,knee,tip,scale,color,near){
    e.beam(id+"-base",a,knee,scale,color,{...SHELL,parameter:.69});
    e.beam(id+"-feel",knee,tip,scale*.58,color,{...SHELL,parameter:.22});
    if(near)e.ball(id+"-joint",knee,[scale*.5,scale*.5,scale*.5],BONE);
  }

  function faceDetails(e,spec,palette,lift,view,near){
    var [z,y,scale,x]=spec;
    var feeding=view.activity==="feed", alarm=view.activity==="scatter"||view.activity==="emerge";
    var work=(Math.sin(view.time*(feeding?5.7:2.8))*.5+.5)*(alarm?.16:feeding?.44:.20);
    e.ball("jaw-bed",[0,y+lift-.15*scale,z+.16*scale],[x*.72,.16*scale,.34*scale],palette.joint,HIDE);
    for(var side of [-1,1]){
      var pivot=[side*x*.79,y+lift-.07*scale,z+.25*scale];
      var arc=[side*(x*.77+(.21+work)*scale),y+lift-.13*scale,z+.60*scale];
      var tip=[side*(x*.32+work*scale*.42),y+lift-.22*scale,z+.86*scale];
      e.ball("mandible-hinge-"+side,pivot,[.17*scale,.18*scale,.19*scale],palette.side);
      e.beam("mandible-"+side,pivot,arc,.22*scale,palette.jaw,{...SHELL,parameter:.68});
      e.beam("mandible-tip-"+side,arc,tip,.147*scale,palette.jaw,{...SHELL,parameter:.22});
      e.ball("eye-scute-"+side,[side*x*.92,y+lift+.11*scale,z+.21*scale],[.171*scale,.132*scale,.205*scale],INK,{yaw:side*.27});
      e.ball("eye-"+side,[side*x*.999,y+lift+.115*scale,z+.274*scale],[.106*scale,.064*scale,.115*scale],
        palette.light,{...LIGHT,yaw:side*.27,roll:side*-.35});
      if(!near)continue;
      var sweep=Math.sin(view.time*2.42+side*.67)*.08*scale;
      antenna(e,"antenna-"+side,[side*x*.90,y+lift+.25*scale,z+.19*scale],
        [side*(x+.30*scale+sweep),y+lift+.42*scale,z+.55*scale],
        [side*(x+.42*scale+sweep*1.6),y+lift+.68*scale,z+.94*scale],
        .062*scale,palette.edge,near);
      for(var j=0;j<3;j++)
        e.ball("ocellus-"+side+"-"+j,[side*(x*.85-.017*j*scale),y+lift+.18*scale+j*.024*scale,z+.36*scale+j*.025*scale],
          [.026*scale,.021*scale,.032*scale],palette.light,{...LIGHT,emission:.39});
    }
  }

  function stalker(e,view,near){
    var p=PALETTES.stalker;
    var lift=Math.sin(view.time*2.0+view.travel*2.2)*.053*Math.min(1,view.speed+.2);
    shell(e,"segmented-hull",STALKER_BODY,p,lift,near);
    e.ball("soft-thorax",[0,1.93+lift,.05],[.73,.41,1.29],p.joint,HIDE);
    e.ball("crest-head",[0,2.40+lift,1.27],[.55,.44,.54],p.top);
    e.ball("head-plate",[0,2.62+lift,1.49],[.52,.22,.42],p.edge,{pitch:.16});
    faceDetails(e,[1.45,2.35,1.08,.43],p,lift,view,near);
    footedLegs(e,view,p,STALKER_LEGS,lift,near);
    for(var i=0;i<5;i++){
      var section=STALKER_BODY[i+1], [z,y,w,h]=section,k=i%2===0?1:.84;
      for(var side of [-1,1]){
        var a=[side*w*.20,y+lift+h*.93,z+.12],b=[side*w*.63,y+lift+h*.79,z+.13];
        var tip=[side*w*.62,y+lift+h*.85+.18*k,z-.40];
        ridge(e,"dorsal-plate-"+i+"-"+side,a,b,tip,p.edge,.09);
        if(near){
          var flank=[side*w*.98,y+lift+h*.08,z+.12],heel=[side*w*.84,y+lift-h*.33,z+.07];
          e.beam("flank-seam-"+i+"-"+side,flank,heel,.041,p.joint);
          e.ball("flank-pore-"+i+"-"+side,[side*w*.94,y+lift+h*.15,z+.19],[.064,.047,.10],p.light,{...LIGHT,emission:.56});
        }
      }
    }
  }

  function shield(e,view,near){
    var p=PALETTES.shield;
    var lift=Math.sin(view.time*1.41+view.travel*2.18)*.045*Math.min(1,view.speed+.31);
    var plates=shell(e,"armored-dome",SHIELD_BODY,p,lift,near);
    e.ball("ribbed-underbody",[0,1.55+lift,.03],[1.85,.51,2.50],p.joint,HIDE);
    e.ball("buried-head",[0,1.67+lift,2.63],[.91,.43,.64],p.side);
    e.ball("front-collet",[0,2.19+lift,2.67],[1.16,.50,.64],p.edge,{pitch:.19});
    faceDetails(e,[2.87,1.60,1.31,.61],p,lift,view,near);
    footedLegs(e,view,p,SHIELD_LEGS,lift,near);
    for(var i=1;i<SHIELD_BODY.length-1;i++){
      var [z,y,r,h]=SHIELD_BODY[i];
      for(var side of [-1,1]){
        var a=[side*r*.38,y+lift+h*.90,z+.24],b=[side*r*.86,y+lift+h*.62,z+.03];
        var c=[side*r*.83,y+lift+h*.81,z-.53];
        ridge(e,"overlap-"+i+"-"+side,a,b,c,tint(p.edge,i%2?.95:.82),.12);
        if(near){
          var segments=plates[i],limit=segments.length/3;
          for(var j=1;j<=limit;j++){
            var index=side>0?j:segments.length-j,q=segments[index],end=segments[(index+side+segments.length)%segments.length];
            var lip=q.map(function(v,k){return k===0?v*1.010:k===1?v+.025:v+.009;});
            var turn=end.map(function(v,k){return k===0?v*1.010:k===1?v+.025:v+.009;});
            e.beam("lamina-"+i+"-"+side+"-"+j,lip,turn,.048,tint(j<3?p.edge:p.joint,i%2?.82:1.08));
          }
          for(var ring=0;ring<2;ring++){
            e.ball("vent-valve-"+i+"-"+side+"-"+ring,[side*r*(.96+ring*.014),y+lift-.19-ring*.16,z+.12],
              [.080,.073,.16],p.joint,HIDE);
          }
          e.ball("hinge-spot-"+i+"-"+side,[side*r*.995,y+lift-.18,z+.16],
            [.031,.033,.087],p.light,{...LIGHT,emission:.40});
        }
      }
    }
    for(var side of [-1,1]){
      var bar=[side*.89,2.24+lift,2.87],bend=[side*1.27,1.98+lift,3.04],tip=[side*1.66,1.93+lift,3.18];
      e.beam("brow-corner-"+side,bar,bend,.29,p.edge,{...SHELL,parameter:.72});
      e.beam("brow-tine-"+side,bend,tip,.21,p.jaw,{...SHELL,parameter:.19});
    }
  }

  function runner(e,view,near){
    var p=PALETTES.runner;
    var gallop=view.activity==="scatter"?1:.55;
    var lift=Math.max(0,Math.sin(view.travel*4.3))*.11*gallop*Math.min(1,view.speed);
    shell(e,"streamlined-body",RUNNER_BODY,p,lift,near);
    e.ball("wedge-head",[0,.89+lift,.72],[.34,.26,.35],p.top,{pitch:.10});
    e.ball("snout",[0,.77+lift,.97],[.30,.17,.26],p.joint,HIDE);
    faceDetails(e,[.92,.90,.65,.26],p,lift,view,near);
    footedLegs(e,view,p,RUNNER_LEGS,lift,near);
    for(var i=0;i<4;i++){
      var [z,y,w,h]=RUNNER_BODY[i+1];
      for(var side of [-1,1]){
        ridge(e,"razor-scute-"+i+"-"+side,[side*w*.29,y+lift+h*.83,z+.19],
          [side*w*.88,y+lift+h*.64,z+.12],[side*w*1.03,y+lift+h*.81,z-.21],p.edge,.065);
        if(near)e.ball("vent-"+i+"-"+side,[side*w*.98,y+lift+.08,z+.07],[.043,.036,.095],p.light,{...LIGHT,emission:.43});
      }
    }
  }

  function flyer(e,view,near){
    var p=PALETTES.flyer;
    var bob=Math.sin(view.time*5.4)*.12;
    e.ball("thorax",[0,bob,.12],[.32,.28,.50],p.top);
    e.ball("neck",[0,bob,.54],[.216,.20,.28],p.side);
    e.ball("abdomen-root",[0,bob-.07,-.43],[.28,.23,.41],p.side);
    e.ball("abdomen-tip",[0,bob-.15,-.85],[.20,.19,.31],p.top,{pitch:.14});
    e.ball("lantern",[0,bob-.174,-1.063],[.159,.126,.193],p.light,{...LIGHT,emission:.68});
    faceDetails(e,[.60,bob,.56,.18],p,0,view,near);
    for(var side of [-1,1]){
      for(var back of [false,true]){
        var flap=Math.sin(view.time*(near?18:11)+side*.13+(back?-.89:0));
        var span=(back?1.01:1.60)*(.45+.55*view.rise),width=span-.19,z=back?-.35:.32;
        var start=[side*.19,bob+.14,z],knuckle=[side*(.19+width*.45),bob+flap*.24+.13,z+.105];
        var tip=[side*span,bob+flap*.56+.10,z-.236],outer=[side*(.19+width*.71),bob+flap*.44+.09,z-(back?.51:.63)];
        var inner=[side*(.19+width*.14),bob+flap*.11+.03,z-.33],id="wing-"+side+(back?"-hind":"-fore");
        var membrane=back?[.354,.483,.367]:[.545,.668,.472],panel=[start,knuckle,tip,outer,inner];
        var center=panel.reduce(function(sum,p){return sum.map(function(v,i){return v+p[i]/panel.length;});},[0,0,0]);
        for(var index=0;index<panel.length;index++){
          var a=panel[index],b=panel[(index+1)%panel.length];
          e.face(id+"-skin-"+index,side<0?a:b,side<0?b:a,center,membrane,WING);
        }
        e.beam(id+"-rib-a",start,knuckle,.053,p.side);
        e.beam(id+"-rib-b",knuckle,tip,.038,p.side);
        if(near){
          e.beam(id+"-vein-a",knuckle,outer,.028,p.edge);
          e.beam(id+"-vein-b",start,outer,.021,p.edge);
          e.beam(id+"-trailing",tip,outer,.025,p.edge);
        }
      }
      var thigh=[side*.17,bob-.149,.27],knee=[side*.37,bob-.345,.17],toe=[side*.319,bob-.441,.38];
      e.beam("hook-thigh-"+side,thigh,knee,.078,p.side);
      e.beam("hook-foot-"+side,knee,toe,.052,p.jaw,{...SHELL,parameter:.42});
    }
  }

  var DRAW={stalker:stalker,shield:shield,runner:runner,flyer:flyer};
  function draw(b,id,kind,pose,view={}){
    if(!Object.hasOwn(KINDS,kind)||!pose||![pose.x,pose.y,pose.z].every(Number.isFinite))return false;
    var type=KINDS[kind],rise=smooth(view.emergence??1),near=view.quality!=="low"&&view.quality!==false;
    var scale=Math.max(.18,Math.min(1,view.scale??1));
    if(rise<=.002)return false;
    var state={...view,rise:rise,time:Number.isFinite(view.time)?view.time:0,speed:Number.isFinite(view.speed)?Math.max(0,view.speed):0};
    state.travel=Number.isFinite(view.travel)?view.travel:state.time*state.speed;
    b.site(id,type.name,pose.x,pose.z,"地脉中的巨型虚构节肢动物。",function(){
      var flying=kind==="flyer",drop=(flying?.35:type.height)*(1-rise);
      var pitch=(view.activity==="withdraw"?.24:-.21)*(1-rise);
      if(!flying)b.ball("contact-shadow",0,pose.y+.020,0,type.halfWidth*.73*scale,.021,type.halfLength*.77*scale,[.018,.025,.023],SHADOW);
      DRAW[kind](new Form(b,pose,drop,!flying&&rise>.96?view.ground:null,pitch,scale,view.squeeze),state,near);
    },{kind:"animal"});
    return true;
  }

  function drawBurrow(b,id,pose,heat,time,distance=100){
    if(!pose||![pose.x,pose.y,pose.z].every(Number.isFinite)||!(heat>.005)||distance>480)return false;
    var vigor=clamp(heat),seed=(pose.x*79+pose.z*151)|0;
    var count=distance<85?11:7,radius=Number.isFinite(pose.radius)?Math.max(.3,pose.radius):3;
    var orientation=pose.yaw||0;
    b.site(id,"地脉裂口",pose.x,pose.z,"龟裂的铺面被拱开，边缘凝着半透明的虚构分泌物。",function(){
      var e=new Form(b,pose,0),rim=[],inner=[];
      for(var i=0;i<count;i++){
        var angle=i*TAU/count,rough=.68+hash(i,seed)*.38;
        var x=Math.cos(angle),z=Math.sin(angle),r=radius*rough;
        rim.push([x*r,.082+vigor*(.036+.31*hash(i+60,seed)),z*r*.71]);
        inner.push([x*r*.67,.032+vigor*.062,z*r*.55]);
      }
      var oil=[.075,.142,.106],tar=[.091,.097,.066],soil=[.283,.243,.178],gum=[.346,.449,.217];
      for(var i=0;i<count;i++){
        var next=(i+1)%count,a=inner[i],q=inner[next],p=rim[i],z=rim[next];
        e.face("shadow-pit-"+i,[0,.022,0],q,a,tint(tar,.62+hash(i+15,seed)*.32),STONE);
        e.face("rim-dirt-a-"+i,a,q,p,tint(soil,.77+hash(i+33,seed)*.33),STONE);
        e.face("rim-dirt-b-"+i,p,q,z,tint(soil,.62+hash(i+35,seed)*.44),STONE);
        if(distance<160){
          var tip=[p[0]*(1.30+hash(i+36,seed)*.26),.024,p[2]*(1.29+hash(i+50,seed)*.24)];
          var elbow=mix(p,tip,.52);elbow[0]+=Math.sin(i+1)*.26;
          e.beam("surface-crack-"+i,p,elbow,.072+vigor*.027,tar,STONE);
          e.beam("crack-tip-"+i,elbow,tip,.042,tar,STONE);
          var mat=mix(p,z,.46),span=radius*(.10+hash(i+5,seed)*.11);
          e.ball("seep-"+i,mat,[span,.026+vigor*.048,span*.63],i%3?oil:gum,{material:35,detail:.21+vigor*.43,yaw:orientation});
          if(i%2===0&&vigor>.20){
            var bulb=mix(a,p,.69);
            bulb[1]+=.080;
            var height=.065+.16*vigor*hash(i+13,seed);
            e.ball("resin-nodule-"+i,bulb,[span*.39,height,span*.37],gum,HIDE);
            e.ball("nodule-sheen-"+i,[bulb[0],bulb[1]+height*.84,bulb[2]],[span*.18,.028,span*.22],oil,
              {material:35,detail:.53});
          }
        }
      }
      if(vigor>.33&&distance<220)for(var i=0;i<5;i++){
        var phase=(((Number.isFinite(time)?time:0)*.47+i*.309)%1+1)%1;
        var billow=(.24+phase*.72)*Math.max(.2,radius*.43);
        e.ball("suspended-dust-"+i,[Math.sin(i*2.399+phase)*radius*(.18+.12*phase),.24+phase*(.83+vigor*.75),
          Math.cos(i*2.399+phase)*radius*(.18+.09*phase)],[billow,billow*.95,billow*.77],[.274,.264,.203],
          {material:32,detail:(1-phase)*vigor*.41,phase:i*.71});
      }
    },{kind:"effect"});
    return true;
  }
  return Object.freeze({KINDS:KINDS,draw:draw,drawBurrow:drawBurrow});
});
