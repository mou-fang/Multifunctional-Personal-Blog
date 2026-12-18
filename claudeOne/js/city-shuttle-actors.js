/* Articulated first-party people and hollow vehicles. All parts are real 3D geometry. */
(function(root,factory){var node=typeof module==="object"&&module.exports,api=factory(node?require("./city-shuttle-geometry.js"):root.CityShuttleGeometry,node?require("./city-shuttle-wardrobe.js"):root.CityShuttleWardrobe,node?require("./city-shuttle-barber-lot.js"):root.CityShuttleBarberLot);if(node)module.exports=api;if(root)root.CityShuttleActors=api;})(typeof window!=="undefined"?window:globalThis,function(G,Wardrobe,BarberLot){
  "use strict";
  var PROFILES=Object.freeze([
    {id:"linen-coat",skin:[.72,.51,.36],hair:[.10,.07,.06],top:[.65,.54,.38],bottom:[.19,.24,.29],height:1.77,bag:true},
    {id:"blue-runner",skin:[.64,.43,.29],hair:[.09,.06,.04],top:[.24,.48,.66],bottom:[.13,.19,.25],height:1.81},
    {id:"red-cardigan",skin:[.81,.61,.43],hair:[.16,.09,.05],top:[.62,.24,.20],bottom:[.26,.29,.32],height:1.66,longHair:true},
    {id:"student-green",skin:[.76,.54,.37],hair:[.08,.055,.04],top:[.28,.48,.39],bottom:[.22,.26,.35],height:1.70,bag:true},
    {id:"white-shirt",skin:[.68,.47,.32],hair:[.10,.07,.055],top:[.75,.77,.71],bottom:[.18,.24,.30],height:1.74},
    {id:"rose-skirt",skin:[.82,.63,.46],hair:[.11,.08,.06],top:[.60,.36,.43],bottom:[.44,.33,.42],height:1.63,longHair:true,skirt:true},
    {id:"orange-worker",skin:[.65,.43,.27],hair:[.09,.06,.035],top:[.80,.48,.15],bottom:[.21,.24,.29],height:1.79,hat:"white",reflective:true},
    {id:"grandparent",skin:[.68,.48,.35],hair:[.60,.61,.57],top:[.38,.40,.31],bottom:[.24,.26,.27],height:1.64,elder:true},
    {id:"school-child",skin:[.80,.60,.42],hair:[.11,.07,.05],top:[.31,.50,.61],bottom:[.23,.28,.39],height:1.20,bag:true,child:true},
    {id:"yellow-child",skin:[.76,.54,.37],hair:[.15,.09,.045],top:[.77,.62,.25],bottom:[.34,.38,.33],height:1.10,child:true},
    {id:"violet-jacket",skin:[.77,.55,.38],hair:[.10,.07,.05],top:[.41,.35,.59],bottom:[.19,.24,.31],height:1.73,bag:true},
    {id:"cafe-apron",skin:[.73,.51,.34],hair:[.16,.095,.05],top:[.69,.67,.56],bottom:[.31,.37,.29],height:1.69,apron:true},
    {id:"navy-driver",skin:[.67,.45,.29],hair:[.085,.055,.035],top:[.21,.31,.43],bottom:[.15,.21,.28],height:1.76},
    {id:"grey-suit",skin:[.74,.52,.37],hair:[.085,.058,.044],top:[.35,.39,.42],bottom:[.27,.30,.33],height:1.82},
    {id:"teal-cyclist",skin:[.72,.48,.32],hair:[.10,.065,.04],top:[.23,.53,.50],bottom:[.17,.25,.29],height:1.71,hat:"silver"},
    {id:"hospital-coat",skin:[.81,.60,.43],hair:[.13,.09,.06],top:[.75,.83,.81],bottom:[.24,.35,.40],height:1.68},
    {id:"burgundy-bag",skin:[.74,.52,.37],hair:[.22,.12,.065],top:[.49,.21,.29],bottom:[.26,.29,.34],height:1.72,longHair:true,bag:true},
    {id:"park-tai-chi",skin:[.73,.53,.39],hair:[.55,.56,.53],top:[.64,.67,.60],bottom:[.48,.51,.46],height:1.66,elder:true},
    {id:"cream-cap",skin:[.64,.43,.30],hair:[.08,.06,.04],top:[.60,.59,.48],bottom:[.25,.31,.36],height:1.80,hat:"ivory"},
    {id:"pink-phone",skin:[.80,.61,.44],hair:[.14,.08,.04],top:[.68,.40,.52],bottom:[.30,.32,.40],height:1.65,longHair:true},
    {id:"delivery-green",skin:[.66,.44,.28],hair:[.09,.065,.04],top:[.24,.59,.37],bottom:[.22,.28,.31],height:1.75,hat:"green",bag:true},
    {id:"market-blue",skin:[.76,.55,.39],hair:[.20,.125,.065],top:[.28,.44,.58],bottom:[.30,.30,.28],height:1.70,apron:true},
    {id:"black-hood",skin:[.72,.49,.33],hair:[.10,.065,.04],top:[.23,.27,.32],bottom:[.29,.33,.38],height:1.78},
    {id:"gold-knit",skin:[.81,.63,.46],hair:[.18,.10,.055],top:[.67,.56,.33],bottom:[.31,.36,.34],height:1.64,longHair:true}
  ]);
  function Emitter(b,pose,prefix){this.b=b;this.pose=pose;this.prefix=prefix||"";}
  Emitter.prototype.point=function(p){var s=Math.sin(this.pose.yaw||0),c=Math.cos(this.pose.yaw||0),sx=Math.sin(this.pose.pitch||0),cx=Math.cos(this.pose.pitch||0),x=p[0],y=p[1];
    if(this.pose.roll){var sr=Math.sin(this.pose.roll),cr=Math.cos(this.pose.roll),prior=x;x=x*cr-y*sr;y=prior*sr+y*cr;}
    var z=y*sx+p[2]*cx;return [x*c+z*s,(this.pose.y||0)+y*cx-p[2]*sx,-x*s+z*c];};
  Emitter.prototype.part=function(id,p,size,tint,options){var q=this.point(p);options=Object.assign({solid:false},options||{});options.yaw=(options.yaw||0)+(this.pose.yaw||0);options.pitch=(options.pitch||0)+(this.pose.pitch||0);options.roll=(options.roll||0)+(this.pose.roll||0);this.b.part(this.prefix+id,q[0],q[1],q[2],size[0],size[1],size[2],tint,options);};
  Emitter.prototype.ball=function(id,p,r,tint,options){this.part(id,p,r.map(function(v){return v*2;}),tint,Object.assign({shape:1},options));};
  Emitter.prototype.beam=function(id,a,b,width,tint,options){this.b.beam(this.prefix+id,this.point(a),this.point(b),width,tint,Object.assign({solid:false},options));};
  Emitter.prototype.light=function(id,p,tint,radius,options){this.part(id,p,[.28,.18,.12],tint,Object.assign({material:12,emission:2.2,parameter:radius||54,glyph:"*"},options));};
  var SKIN={material:28},HAIR={material:29},CLOTH={material:13};
  function head(e,id,centre,profile,scale,time,detail,gaze,nod){
    if(gaze||nod){
      var parent=e,sy=Math.sin(gaze||0),cy=Math.cos(gaze||0),sp=Math.sin(nod||0),cp=Math.cos(nod||0);
      e=Object.create(parent);e.pose=Object.assign({},parent.pose,{yaw:(parent.pose.yaw||0)+(gaze||0),pitch:(parent.pose.pitch||0)+(nod||0)});
      e.point=function(p){
        var x=p[0]-centre[0],y=p[1]-centre[1],z=p[2]-centre[2],depth=y*sp+z*cp;
        return parent.point([centre[0]+x*cy+depth*sy,centre[1]+y*cp-z*sp,centre[2]-x*sy+depth*cy]);
      };
    }
    var skin=profile.skin,headSize=profile.child?1.15:1,rx=.093*scale*headSize,ry=.132*scale*headSize,rz=.096*scale*headSize;
    if(!profile.headStyle||!BarberLot?.head(e,id,centre,[rx,ry,rz],profile,time)){
      e.ball(id+"head",centre,[rx,ry,rz],skin,{glyph:"o",material:28,detail:detail?8:0});
      e.ball(id+"hair",[centre[0],centre[1]+ry*.64,centre[2]-rz*.16],[rx*1.04,ry*.49,rz*.99],profile.hair,HAIR);
    }
    if(profile.longHair)e.ball(id+"hair-back",[centre[0],centre[1]-.073*scale,centre[2]-rz*.88],[rx*.94,.170*scale,.055*scale],profile.hair,HAIR);
    if(profile.hat){e.ball(id+"cap",[centre[0],centre[1]+ry*.87,centre[2]],[rx*1.14,.055*scale,rz*1.22],profile.hat);e.part(id+"cap-brim",[centre[0],centre[1]+ry*.73,centre[2]+rz*.81],[rx*2.2,.024*scale,.12*scale],profile.hat);}
    if(profile.hat&&profile.paperTail){
      var anchor=[centre[0]+rx*.97,centre[1]+ry*.75,centre[2]+rz*.81];
      var stitch=function(dx,dy,dz){return e.point([anchor[0]+dx*scale,anchor[1]+dy*scale,anchor[2]+dz*scale]);};
      var flutter=Math.sin(time*3.9)*.010,tip=stitch(.168,-.063+flutter,.048),seam=stitch(.075,-.014,.034);
      e.ball(id+"paper-hat-knot",anchor,[.022*scale,.014*scale,.024*scale],[.86,.29,.19],{material:23});
      e.b.triangle(e.prefix+id+"paper-kept-hat-tip",[stitch(.002,.009,-.011),tip,seam],[.84,.27,.21],{solid:false,material:23});
      e.b.triangle(e.prefix+id+"paper-kept-hat-fold",[stitch(.004,-.009,.001),seam,tip],[.96,.62,.22],{solid:false,material:23});
    }
    if(profile.firefighter){
      e.ball(id+"ppe-helmet-shell",[centre[0],centre[1]+ry*.70,centre[2]-rz*.09],[rx*1.42,ry*.77,rz*1.42],profile.helmet||[.78,.62,.22],{material:21});
      e.part(id+"ppe-helmet-brim",[centre[0],centre[1]+ry*.35,centre[2]+rz*.22],[rx*3.04,.025*scale,rz*3.19],profile.helmet||[.78,.62,.22],{material:21});
      e.part(id+"ppe-helmet-band",[centre[0],centre[1]+ry*.82,centre[2]+rz*1.28],[rx*1.63,.034*scale,.018*scale],[.78,.77,.58],{material:21});
      e.part(id+"ppe-visor",[centre[0],centre[1]-ry*.04,centre[2]+rz*1.07],[rx*2.07,ry*1.55,.018*scale],[.31,.42,.43],{material:16});
    }
    if(profile.cat){
      for(var side of [-1,1]){
        var x=centre[0]+side*rx*.80,y=centre[1]+ry*.87,z=centre[2];
        var left=[x-rx*.56,y,z+rz*.34],right=[x+rx*.56,y,z+rz*.34];
        var backLeft=[left[0],y,z-rz*.41],backRight=[right[0],y,z-rz*.41];
        var tip=[x+side*rx*.22,y+ry*1.13,z+rz*.03];
        function face(name,points,tint){e.b.triangle(e.prefix+id+"cat-ear-"+side+"-"+name,points.map(function(v){return e.point(v);}),tint,{material:29,solid:false});}
        face("front",[left,tip,right],profile.hair);face("back",[backRight,tip,backLeft],profile.hair);
        face("side-0",[backLeft,tip,left],profile.hair);face("side-1",[right,tip,backRight],profile.hair);
        face("lining",[[x-rx*.34,y+ry*.12,z+rz*.36],[tip[0],tip[1]-ry*.21,z+rz*.10],[x+rx*.34,y+ry*.12,z+rz*.36]],[.53,.33,.28]);
      }
    }
    if(detail&&profile.headStyle!=="gold-block"){
      for(var side of [-1,1]){
        var eye=[centre[0]+side*rx*.375,centre[1]+ry*.17,centre[2]+rz*.90];
        e.ball(id+"ear-"+side,[centre[0]+side*rx*.958,centre[1]-ry*.13,centre[2]-rz*.13],[.015*scale,.029*scale,.018*scale],skin,SKIN);
        e.ball(id+"sclera-"+side,eye,[.014*scale,.0058*scale,.006*scale],[.73,.70,.64]);
        e.ball(id+"eye-"+side,[eye[0]+side*.002*scale,eye[1],eye[2]+.004*scale],[.006*scale,.0056*scale,.003*scale],[.20,.155,.115]);
        e.ball(id+"brow-"+side,[eye[0],centre[1]+ry*.34,centre[2]+rz*.883],[.017*scale,.0034*scale,.005*scale],profile.hair,HAIR);
        if(profile.longHair)e.ball(id+"hair-side-"+side,[centre[0]+side*rx*.86,centre[1]-.054*scale,centre[2]-rz*.44],[.022*scale,.135*scale,.044*scale],profile.hair,HAIR);
      }
      var lip=skin.map(function(v,i){return v*[.86,.66,.66][i];});
      e.ball(id+"mouth",[centre[0],centre[1]-ry*.43,centre[2]+rz*.925],[.023*scale,.006*scale,.007*scale],lip,SKIN);
      e.ball(id+"lower-lip",[centre[0],centre[1]-ry*.49,centre[2]+rz*.916],[.019*scale,.004*scale,.005*scale],skin,SKIN);
    }
  }
  function stride(mode,profile,crouch=0){
    var full=mode==="run"?1.83:profile.elder?.92:1.18;
    return (full+(0.76-full)*crouch)*profile.height/1.77;
  }
  function gaitPhase(mode,profile,travel,time,crouch=0,cycles){
    if(Number.isFinite(cycles))return cycles*Math.PI*2+profile.height*7.1;
    var walked=(mode==="walk"||mode==="run")&&Number.isFinite(travel);
    return (walked?travel/stride(mode,profile,crouch)*Math.PI*2:time*(mode==="run"?12:8))+profile.height*7.1;
  }
  function kneeJoint(hip,foot,scale){
    var dy=foot[1]-hip[1],dz=foot[2]-hip[2],length=Math.hypot(dy,dz);
    var thigh=.431*scale,shin=.423*scale;
    var along=Math.min(thigh,(thigh*thigh-shin*shin+length*length)/(2*length));
    var flex=Math.sqrt(thigh*thigh-along*along),cos=dy/length,sin=dz/length;
    return [hip[0],hip[1]+cos*along+sin*flex,hip[2]+sin*along-cos*flex];
  }
  function practiceKnee(hip,foot,scale,side){
    const d=foot.map((n,i)=>n-hip[i]),length=Math.max(.002,Math.hypot(...d));
    const axis=d.map(n=>n/length),upper=.431*scale,lower=.423*scale;
    const along=Math.min(upper,(upper*upper-lower*lower+length*length)/(2*length));
    const out=[side*.135,0,1],dot=out.reduce((sum,n,i)=>sum+n*axis[i],0);
    const bend=out.map((n,i)=>n-axis[i]*dot),radius=Math.sqrt(Math.max(0,upper*upper-along*along))/Math.max(.002,Math.hypot(...bend));
    return hip.map((n,i)=>n+axis[i]*along+bend[i]*radius);
  }
  function bentElbow(shoulder,wrist,side,scale,practice){
    var delta=wrist.map(function(v,i){return v-shoulder[i];}),distance=Math.max(.025,Math.hypot(...delta));
    var dir=delta.map(function(v){return v/distance;}),upper=.303*scale,lower=(practice ? .237 : .283)*scale;
    var along=Math.max(-upper,Math.min(upper,(upper*upper-lower*lower+distance*distance)/(2*distance)));
    var hint=[side*.63,-.40,-.33],dot=dir.reduce(function(sum,v,i){return sum+v*hint[i];},0);
    var bend=hint.map(function(v,i){return v-dir[i]*dot;}),length=Math.max(.001,Math.hypot(...bend));
    var fold=Math.sqrt(Math.max(0,upper*upper-along*along))/length;
    return shoulder.map(function(v,i){return v+dir[i]*along+bend[i]*fold;});
  }
  function easeBetween(t,start,end){
    var u=Math.max(0,Math.min(1,(t-start)/(end-start)));
    return u*u*(3-2*u);
  }
  function traversalPose(pose,mode){
    var action=pose.traversal;
    if(!action||!["vault","climb"].includes(mode)||!Number.isFinite(action.progress))return null;
    var t=action.progress,vault=action.kind===1;
    var load=easeBetween(t,0,.16)*(1-easeBetween(t,.22,.45));
    var tuck=easeBetween(t,.10,.41)*(1-easeBetween(t,.62,.98));
    return {t:t,vault:vault,tuck:tuck,contact:action.contact,
      lower:.35*load+.27*tuck,hipDrop:.28*load+.13*tuck,lean:.43*load+(vault?.28:.38)*tuck};
  }
  function traversalFoot(action,side,p){
    var lead=side>0,t=action.t;
    var lift=easeBetween(t,lead?.055:.14,lead?.36:.46)*(1-easeBetween(t,lead?.61:.68,lead?.93:1));
    var settle=easeBetween(t,.59,.80)*(1-easeBetween(t,.83,1));
    var sweep=action.vault?.095*lift:0;
    return p(side*.105+sweep,.085+(lead?.26:.19)*lift,
      (lead?.39:action.vault?-.19:-.15)*lift+(lead?.19:-.14)*settle);
  }
  function traversalWrist(action,shoulder,side,s,p){
    var base=p(side*(.201+.12*action.tuck),.862-.13*action.tuck,.06+(side<0?.13:.25)*action.tuck);
    var contact=action.contact;
    if(!contact||!Number.isFinite(contact[0])||!Number.isFinite(contact[1])||!Number.isFinite(contact[2]))return base;
    var hand=easeBetween(action.t,.015,.115)*(1-easeBetween(action.t,.22,.36));
    if(action.vault&&side>0)hand*=.18;
    var target=[contact[0]+side*.14*s,contact[1]+.030*s,contact[2]+.035*s];
    var delta=target.map(function(v,i){return base[i]+(v-base[i])*hand-shoulder[i];});
    var scale=Math.min(1,.568*s/Math.max(.001,Math.hypot(...delta)));
    return shoulder.map(function(v,i){return v+delta[i]*scale;});
  }
  function worldPoint(e,point){
    var p=e.point(point);
    return [e.b.current.x+p[0],p[1],e.b.current.z+p[2]];
  }
  function skinPose(e,first,joints,profile,scale,gaze,grounded,clothFold){
    var end=e.b.objects.length,accessories=[];
    for(var i=first;i<end;i++){
      var id=e.b.objects[i].id;
      if(id.includes("wardrobe-")||/(?:cap|cap-brim|phone|cup|shoulder-bag|bag-flap|bag-buckle|strap-front|strap-back|cane|apron-neck-tie|apron-waist-tie|hanging-towel-[0-2]|jacket-lapel-[01]|shirt-inset|watch-(?:band|face)|cloth-patch-(?:knee|chest)(?:-stitch-\d)?|gold-(?:chain-\d+-\d+|pendant-\d+|ring--?1)|cat-ear--?1-(?:front|back|side-[01]|lining)|cat-tail-(?:\d+|tip)|ppe-[a-z-]+[0-9]?|golf-(?:glove|crest)|patrol-(?:badge|stripe))$/.test(id))accessories.push(i);
    }
    var outfit=profile.child?"child":profile.elder?"elder":profile.apron?"apron":
      profile.skirt?"skirt":profile.longHair?"woman":profile.bag||profile.sleeves||profile.tailored||profile.firefighter||profile.id==="white-shirt"?"sleeved":"casual";
    e.b.skinPoses.push({first:first,end:end,accessories:accessories,outfit:outfit,scale:scale,
      yaw:e.pose.yaw||0,pitch:e.pose.pitch||0,gaze:gaze,grounded:grounded,bodyWidth:profile.bodyWidth,cloth:profile.cloth,iceyPatch:profile.iceyPatch,
      crouch:e.pose.crouch||0,clothFold:clothFold,shoeTint:profile.shoeTint,
      palette:[profile.skin,profile.top,profile.bottom,profile.hair],joints:joints.flatMap(function(p){return worldPoint(e,p);})});
  }
  var ICEY_PRINTS=[
    [[[-.86,.62],[-.30,.65],[.52,0]],[[-.85,-.62],[-.30,-.65],[.52,0]],
      [[-.09,.52],[.38,.52],[.94,0]],[[-.09,-.52],[.38,-.52],[.94,0]]],
    [[[-.88,.65],[-.14,.49],[-.34,-.79]],[[.88,.65],[.14,.49],[.34,-.79]],[[-.33,-.11],[.33,-.11],[0,-.62]]],
    [[[-.90,-.67],[-.68,.67],[-.18,.28]],[[-.38,-.71],[.62,.74],[.28,-.47]],[[.37,-.58],[.87,.28],[.77,-.46]]]
  ];
  function iceyPrint(e,id,p,profile,sit,lean,crouch){
    var design=ICEY_PRINTS[profile.iceyPatch-1];
    var pale=profile.top[2]>.85&&profile.top[0]>.54;
    var thread=pale?[[.085,.21,.42],[.24,.49,.74]]:[[.81,.92,1],[.29,.64,.97]];
    var size=Math.max(1,1.37/profile.height);
    for(var side of [-1,1]){
      var centre=side<0?0:-.045,y=1.215+(side<0?.031:0)-sit;
      for(var i=0;i<design.length;i++){
        var plane=design[i].map(function(v){
          var x=centre+v[0]*(side<0?.116:.094)*size,lift=v[1]*.081*size;
          var depth=.128+.003*(i%2)+crouch*.31*(lift+.035);
          return e.point(p(x,y+lift,lean*.68+side*depth));
        });
        e.b.triangle(e.prefix+id+"icey-print-"+side+"-"+i,plane,thread[Math.floor(i/2)%2],{...CLOTH,solid:false});
      }
    }
  }
  function person(e,id,profile,mode,time,speed,detail,seatOffset,simplified,travel){
    profile=profile||PROFILES[0];mode=mode||"walk";
    var s=profile.height/1.77,width=profile.bodyWidth||1,offset=seatOffset||[0,0,0],seatBlend=Number.isFinite(e.pose.seatBlend)?Math.max(0,Math.min(1,e.pose.seatBlend)):null;
    var seated=seatBlend==null?["sit","sit-phone","eat","work","drive","ride","cycle","swing"].includes(mode):seatBlend>.001;
    var walking=mode==="walk"||mode==="run";
    var crouch=(walking||mode==="wait")?Math.max(0,Math.min(1,e.pose.crouch||0)):0;
    var traversal=traversalPose(e.pose,mode);
    var gait=gaitPhase(mode,profile,travel,time,crouch,e.pose.gaitCycles);
    var moving=Math.min(1,Math.abs(speed||0)/(walking?.12:.88)),swing=traversal?0:Math.cos(gait)*moving;
    var bob=walking?Math.pow(Math.sin(gait),2)*moving*(.019-.010*crouch):0;
    var golf=e.pose.golf,inspect=e.pose.inspect||0;
    var lean=golf?golf.lean:crouch*.18+inspect*.59+(traversal?.lean||0)+(mode==="wash"?.265:mode==="hose"?.07:profile.elder?.05:mode==="run"?.073:mode==="cycle"?.12:0);
    if(e.pose.realPracticeHands)lean+=.065;
    var sway=walking?Math.sin(gait)*moving*(.015-.006*crouch):0;
    function p(x,y,z){return [offset[0]+(x*width+sway)*s,offset[1]+(y+bob)*s,offset[2]+z*s];}
    var sit=golf?golf.lower:(seatBlend==null?(seated?.32:0):seatBlend*.32)+inspect*.30+crouch*.55+(traversal?.lower||0)+(e.pose.practiceDip||0),top=profile.top;
    var hipDrop=golf?golf.hipDrop:traversal?traversal.hipDrop:sit-inspect*.165-crouch*.24;
    var hipBack=-.063*crouch-.075*(traversal?.tuck||0);
    var hanging=mode==="hang",towelLift=hanging?Math.sin(time*2.13):0;
    var gaze=e.pose.lookYaw??(golf?-golf.turn*.37:mode==="talk"?Math.sin(time*.8)*.24:mode==="wait"?Math.sin(time*.37)*.32:0);
    var browse=e.pose.browse,kit=profile.wardrobeGear,raisedArm=0,nod=(e.pose.lookPitch||0)+.08*crouch+.54*(traversal?.lean||0);
    if(browse){
      var raised=Math.max(0,Math.min(1,(browse.progress-.12)*6,(.94-browse.progress)*6));
      raisedArm=raised*raised*(3-2*raised);
      nod+=raisedArm*(.236+Math.sin(browse.progress*14)*.106);
    }
    var first=e.b.objects.length,anchors=null;
    if(detail&&e.b.skinPoses&&!profile.headModel&&!profile.headStyle){
      var centre=worldPoint(e,p(0,.865-sit,0)),eye=e.b.skinEye;
      if(Math.hypot(centre[0]-eye[0],centre[1]-eye[1],centre[2]-eye[2])<40){
        // Pelvis, waist, collar and skull precede the paired arm and leg joints.
        anchors=[p(0,.865-hipDrop,hipBack),p(0,1.014-(sit+hipDrop)*.5,lean*.27),p(0,1.415-sit,lean),
          p(0,1.529-sit,lean+.011),p(0,1.529-sit+.231*Math.cos(nod),lean+.013+.231*Math.sin(nod))];
      }
    }
    e.ball(id+"torso",p(0,1.190-sit,lean*.68),[.209*s*width,.285*s,.123*s],top,{material:13,detail:profile.reflective?13:10,pitch:crouch*.31+(traversal?.lean||0)*1.2});
    if(detail&&profile.iceyPatch)iceyPrint(e,id,p,profile,sit,lean,crouch);
    e.ball(id+"pelvis",p(0,.883-hipDrop,hipBack),[.177*s*width,.120*s,.118*s],profile.bottom,CLOTH);
    if(!simplified)e.part(id+"neck",p(0,1.476-sit,lean+.013),[.099*s,.156*s,.104*s],profile.skin,{shape:2,parameter:.87,material:28});
    if(detail){
      var collar=top.map(function(v){return v*.81;});
      for(var side of [-1,1])e.beam(id+"collar-"+side,p(side*.058,1.441-sit,lean+.056),p(0,1.413-sit,lean+.077),.016*s,collar,CLOTH);
      if(!profile.apron&&!profile.reflective)e.part(id+"breast-pocket",p(.089,1.245-sit,lean+.107),[.067*s,.064*s,.009*s],top.map(function(v){return v*.93;}),{material:13,yaw:.16});
      if(profile.clubCrest)e.part(id+"golf-crest",p(-.093,1.312-sit,lean*.73+.122),[.047*s,.040*s,.012*s],profile.clubCrest,{material:21,glyph:"+"});
      if(profile.patrol){
        e.part(id+"patrol-badge",p(-.098,1.307-sit,lean*.68+.118),[.061*s,.073*s,.013*s],[.68,.65,.49],{material:21,glyph:"+"});
        e.part(id+"patrol-stripe",p(0,1.137-sit,lean*.68+.125),[.308*s,.028*s,.015*s],[.66,.72,.72],{material:21,glyph:"="});
      }
      if(profile.tailored){
        e.part(id+"shirt-inset",p(0,1.365-sit,lean+.125),[.105*s,.158*s,.014*s],[.76,.76,.68],CLOTH);
        [-1,1].forEach(function(side,i){e.beam(id+"jacket-lapel-"+i,p(side*.112,1.415-sit,lean+.137),p(side*.018,1.233-sit,lean+.148),.043*s,top.map(function(v){return v*.74;}),CLOTH);});
      }
      if(kit)Wardrobe.trim(e,id,p,profile,s,1.17-sit,lean);
      if(profile.worn){
        e.part(id+"cloth-patch-chest",p(-.105,1.16-sit,lean+.195),[.102*s,.123*s,.017*s],[.42,.36,.27],{material:13,roll:.13});
        for(var stitch=0;stitch<3;stitch++)e.part(id+"cloth-patch-chest-stitch-"+stitch,p(-.14+stitch*.032,1.213-sit,lean+.207),[.012*s,.024*s,.008*s],[.64,.53,.35],{material:13,roll:.22});
      }
      for(var chain=0;chain<(profile.jewelry||0);chain++){
        var last=null,gold=[.76,.54,.15],depth=kit?(profile.longHair?.176:.193)*width+chain*.002:.141;
        for(var bead=0;bead<=10;bead++){
          var angle=-Math.PI/2+bead*Math.PI/10,curve=Math.cos(angle);
          var point=p(Math.sin(angle)*(.118+chain*.009),1.415-sit-curve*(.147+chain*.052),lean+depth-(kit?(1-curve)*.064*width:0));
          if(last)e.beam(id+"gold-chain-"+chain+"-"+bead,last,point,.019*s,gold,{material:21});
          last=point;
        }
        e.part(id+"gold-pendant-"+chain,p(0,1.255-sit-chain*.052,lean+depth+.012),[.048*s,.069*s,.018*s],gold,{material:21,roll:.18});
      }
    }
    if(profile.skirt)e.part(id+"skirt",p(0,.68,.015),[.40*s,.38*s,.30*s],profile.bottom,{shape:2,parameter:1.2,material:13});
    if(profile.apron){
      e.ball(id+"apron",p(0,1.026-sit,lean*.68+.085),[.172*s,.242*s,.056*s],[.30,.34,.29],{material:13,detail:20});
      if(detail){
        e.beam(id+"apron-neck-tie",p(-.066,1.31-sit,.094),p(.003,1.449-sit,.069),.014*s,top,CLOTH);
        e.beam(id+"apron-waist-tie",p(-.15,1.06-sit,.101),p(.15,1.06-sit,.101),.022*s,[.26,.29,.25],CLOTH);
      }
    }
    if(profile.firefighter){
      for(var side of [-1,1]){
        e.part(id+"ppe-air-tank-"+side,p(side*.075,1.13-sit,-.205),[.13*s,.46*s,.14*s],[.57,.61,.56],{shape:2,material:21});
        e.part(id+"ppe-air-valve-"+side,p(side*.075,1.398-sit,-.205),[.059*s,.078*s,.060*s],[.45,.51,.45],{material:21});
        e.beam(id+"ppe-air-strap-"+side,p(side*.14,1.42-sit,.10),p(side*.17,1.04-sit,.124),.032*s,[.13,.16,.15],{material:13});
      }
      for(var band=0;band<2;band++)e.part(id+"ppe-coat-reflect-"+band,p(0,1.07-sit+band*.24,lean*.68+.143),[.342*s,.036*s,.018*s],[.76,.77,.44],{material:21});
    }
    var headCentre=p(0,1.64-sit,lean+.01);
    if(profile.headModel)profile.headModel(e,id,headCentre,s,time,detail,gaze);
    else head(e,id,headCentre,profile,s,time,detail,gaze,nod);
    [-1,1].forEach(function(side){var phase=side*swing,hip=p(side*.105,.86-hipDrop,hipBack),knee=seated?p(side*.105,.64,.33):p(side*.105,.47-Math.abs(phase)*.035,phase*.11),
        foot=seated?p(side*.105,.25,.42):p(side*.105,.085+Math.max(0,phase)*.12,phase*.23);
      if(mode==="cycle"){
        knee=p(side*.105,.64+phase*.08,.30);foot=p(side*.105,.25+phase*.13,.42+Math.cos(gait+(side>0?0:Math.PI))*.13);
        if(e.pose.pedalFeet){
          foot=e.pose.pedalFeet[side<0?0:1];
          knee=kneeJoint(hip,foot,s);
        }
      }
      if(mode==="sit"||mode==="sit-phone"||mode==="eat"||mode==="work"){knee=p(side*.105,.52,.36);foot=p(side*.105,.08,.42);}
      if(mode==="exit"){var blend=seatBlend||0;knee=p(side*.105,.47+.05*blend,.36*blend);foot=p(side*.105,.085,.42*blend);}
      if(mode==="swing"){knee=p(side*.106,.51,.32);foot=p(side*.115,.21,.40+Math.sin(time*1.5)*.11);}
      if(mode==="taichi"){knee=p(side*.17,.46,.05);foot=p(side*.22,.085,.08);}
      // At the old quay bench, hips travel back to the seat but the ankle
      // stays on the measured paving. Use the ordinary two-bone knee solver.
      if(Number.isFinite(e.pose.benchAnkle)){
        var planted=e.pose.benchStep?.[side<0?0:1];
        foot=p(side*.105,.08+((e.pose.benchLift||0)+(planted?.lift||0))/s,(planted?.z??e.pose.benchAnkle)/s);
        knee=kneeJoint(hip,foot,s);
      }
      if(golf){
        foot=golf.feet[side<0?0:1];
        knee=p(side*.166,.469-hipDrop*.29,.102+hipDrop*.24);
      }
      if(inspect>0)knee=kneeJoint(hip,foot,s);
      if(walking){
        var phase=gait/(Math.PI*2)+(side>0?.5:0);phase-=Math.floor(phase);
        var baseStance=mode==="run"?.47:.60,stance=baseStance+(.68-baseStance)*crouch;
        var reach=stride(mode,profile,crouch)/s*stance;
        var swingPhase=Math.max(0,(phase-stance)/(1-stance)),swingStep=swingPhase*swingPhase*(3-2*swingPhase);
        var z=reach*(phase<stance?.5-phase/stance:swingStep-.5)*moving;
        var baseLift=mode==="run"?.25:.105;
        var lift=Math.sin(Math.PI*swingPhase)*(baseLift+(.066-baseLift)*crouch)*moving;
        foot=p(side*.105-sway/width,.085+lift-bob,z);
      }
      if(traversal)foot=traversalFoot(traversal,side,p);
      if(e.pose.footGround&&(walking||mode==="wait")){
        var at=worldPoint(e,[foot[0],foot[1],foot[2]+.049*s]);
        var floor=e.pose.footGround(at[0],at[2],e.pose.y+.46);
        var height=floor-(e.pose.y+.014*s);
        if(Number.isFinite(height)&&Math.abs(height)<.38)foot[1]+=height;
      }
      const practice=e.pose.practiceFoot;
      if(practice?.side===side&&!traversal&&!golf&&!seated){
        foot=foot.map((n,i)=>n+(practice.point[i]-n)*practice.blend);
        foot[1]+=.081*Math.sin(Math.PI*practice.blend);
        knee=practiceKnee(hip,foot,s,side);
      }else if(walking||traversal||(crouch>0||e.pose.footGround)&&mode==="wait"){
        knee=kneeJoint(hip,foot,s);
      }
      if(!profile.skirt||seated)e.beam(id+"thigh-"+side,hip,knee,.165*s,profile.bottom,{parameter:.76,material:13});
      if(!simplified)e.ball(id+"knee-"+side,knee,[.060*s,.070*s,.063*s],profile.bottom,CLOTH);
      e.beam(id+"shin-"+side,knee,foot,.119*s,profile.bottom,{parameter:.75,material:13});
      e.ball(id+"shoe-"+side,[foot[0],foot[1]-.024*s,foot[2]+.049*s],[.065*s,.044*s,.118*s],profile.shoes||[.19,.18,.17]);
      if(detail&&profile.worn&&side<0)e.part(id+"cloth-patch-knee",[knee[0],knee[1],knee[2]+.098*s],[.086*s,.114*s,.021*s],[.45,.39,.29],{material:13,roll:-.10});
      if(detail)e.part(id+"sole-"+side,[foot[0],foot[1]-.061*s,foot[2]+.047*s],[.103*s,.022*s,.194*s],
        profile.shoeTint?[.09,.13,.20]:[.32,.30,.26]);
      if(profile.firefighter)e.ball(id+"ppe-boot-"+side,[foot[0],foot[1]+.028*s,foot[2]+.033*s],[.073*s,.113*s,.124*s],[.13,.16,.15],{material:13});
      var shoulder=p(side*.169,1.379-sit,lean*.85+(walking?phase*.024:0)),elbow,wrist;
      if(golf){
        shoulder=p(side*.169*Math.cos(golf.turn),1.379-sit,lean*.85-side*.169*Math.sin(golf.turn));
        wrist=golf.hands[side<0?0:1];elbow=bentElbow(shoulder,wrist,side,s);
      }
      else if(e.pose.handTargets?.[side<0?0:1]||(e.pose.clubHand&&side===1)){
        wrist=e.pose.handTargets?.[side<0?0:1]||e.pose.clubHand;elbow=bentElbow(shoulder,wrist,side,s,!!e.pose.realPracticeHands);
      }
      else if(traversal){
        wrist=traversalWrist(traversal,shoulder,side,s,p);
        var bend=bentElbow(shoulder,wrist,side,s);
        var armBlend=easeBetween(traversal.t,0,.12)*(1-easeBetween(traversal.t,.82,1));
        elbow=p(side*.215,1.095,.019).map(function(v,i){return v+(bend[i]-v)*armBlend;});
      }
      else if(browse&&side===1){
        var glance=Math.sin(browse.progress*23)*raisedArm*.018;
        wrist=p(.182-raisedArm*.056,.848+raisedArm*.392+glance,.080+raisedArm*.249);
        elbow=bentElbow(shoulder,wrist,side,s);
        if(detail)Wardrobe.browse(e,id,browse.item,wrist,s,browse.progress);
      }
      else if(kit?.carry&&side<0&&!seated){
        elbow=p(-.248,1.10,-phase*.045+.011);
        wrist=p(-.250,.859,-phase*.112+.072);
      }
      else if(mode==="drive"){elbow=p(side*.22,1.00,.20);wrist=p(side*.17,1.02,.58);}
      else if(mode==="swing"){elbow=p(side*.32,.86,.13);wrist=p(side*.429,1.05,0);}
      else if(mode==="cycle"){elbow=p(side*.28,.97,.44);wrist=p(side*.20,.81,.69);}
      else if((mode==="phone"||mode==="sit-phone")&&side===1){elbow=p(.30,1.14-sit,.08);wrist=p(.17,1.49-sit,.15);e.part(id+"phone",p(.17,1.49-sit,.18),[.058*s,.14*s,.022*s],"ink");}
      else if(mode==="photograph"){wrist=p(side*.087,1.389,.34);elbow=bentElbow(shoulder,wrist,side,s);
        if(side>0)e.part(id+"phone",p(0,1.413,.353),[.158*s,.078*s,.022*s],"ink",{material:21});}
      else if(mode==="wash"){
        var scrub=Math.sin(time*4.5+side),reach=.694+scrub*.028;
        elbow=p(side*.216,1.105,.423);wrist=p(side*(.050+scrub*.024),.91+scrub*.030,reach);
      }
      else if(hanging){
        elbow=p(side*.245,1.469,.161);
        wrist=p(side*.215,1.679+towelLift*.043,.419+towelLift*.031);
      }
      else if(mode==="collect"&&side===1){
        var extend=.5+.5*Math.cos(time*2.1);
        elbow=p(.24,1.076,.14+extend*.095);wrist=p(.14,1.07+extend*.12,.28+extend*.18);
      }
      else if(mode==="talk"||mode==="buy"||mode==="vendor"){var gesture=Math.sin(time*2.1+side)*.06;elbow=p(side*.32,1.09,.07);wrist=p(side*.28,1.08+gesture,.29);}
      else if(mode==="taichi"){var flow=Math.sin(time*.65+side*.8);elbow=p(side*.39,1.10+flow*.16,.13);wrist=p(side*.35,1.34+flow*.18,.29+flow*.08);}
      else if(mode==="basketball"){elbow=p(side*.3,1.09,.17);wrist=p(side*.28,side>0?.34+Math.abs(Math.sin(time*5))*.55:.96,.32);}
      else if(mode==="eat"){var sip=side>0?(Math.sin(time*1.2)*.5+.5):0;elbow=p(side*.26,.88,.17);wrist=p(side*.15,.76+sip*.47,.48-sip*.23);if(side>0)e.part(id+"cup",[wrist[0],wrist[1]+.03*s,wrist[2]+.04*s],[.10*s,.12*s,.10*s],"ivory",{shape:2});}
      else if(mode==="work"){var keyStroke=Math.sin(time*9.8+side*1.9)*.007;elbow=p(side*.25,.92,.19);wrist=p(side*.14,.79+keyStroke,.585);}
      else if(mode==="hose"){var aim=e.pose.hosePitch||0;elbow=p(side*.25,1.05,.22);wrist=p(side*.055,1.15+Math.sin(aim)*(side>0?.20:0),side>0?.72:.52);}
      else if(mode==="stretch"){elbow=p(side*.43,1.60,.02);wrist=p(side*.29,1.89,.0);}
      else if(seated){elbow=p(side*.29,.83,.08);wrist=p(side*.19,.74,.25);}
      else if(profile.elder&&walking&&side===1){
        elbow=p(.243,1.102,.020);wrist=p(.252,.881,.143-phase*.082);
        var caneEnd=p(.279,.024-bob,.224-phase*.089);
        e.beam(id+"cane",[wrist[0],wrist[1]-.041*s,wrist[2]+.016*s],caneEnd,.024*s,"brick");
      }else{
        elbow=p(side*.215,1.095,-phase*.118+.019);
        wrist=p(side*(.201+.017*crouch),.862-.181*crouch,-phase*.234*(1-.66*crouch)+.060+.185*crouch);
        if(crouch){
          var bent=bentElbow(shoulder,wrist,side,s);
          elbow=elbow.map(function(v,i){return v+(bent[i]-v)*crouch;});
        }
      }
      if(anchors){
        var armIndex=side<0?5:9,legIndex=side<0?13:17;
        var arm=wrist.map(function(v,i){return v-elbow[i];});
        var handLength=.112*s/Math.max(.015,Math.hypot(...arm));
        var hand=wrist.map(function(v,i){return v+arm[i]*handLength;});
        var toe=[foot[0],foot[1]-.048*s,foot[2]+.148*s];
        // Store the two sides by index because each loop poses one whole side.
        anchors[armIndex]=shoulder;anchors[armIndex+1]=elbow;anchors[armIndex+2]=wrist;anchors[armIndex+3]=hand;
        anchors[legIndex]=hip;anchors[legIndex+1]=knee;anchors[legIndex+2]=foot;anchors[legIndex+3]=toe;
      }
      var longSleeve=profile.bag||profile.sleeves||profile.elder||profile.apron||profile.tailored||profile.firefighter||profile.id==="white-shirt";
      e.beam(id+"upper-arm-"+side,shoulder,elbow,.128*s,top,{parameter:.80,material:13});
      var cuff=longSleeve?elbow.map(function(v,i){return v+(wrist[i]-v)*.83;}):elbow;
      var sleeve=longSleeve?top:profile.skin;
      if(!simplified)e.ball(id+"elbow-"+side,elbow,[.047*s,.048*s,.047*s],sleeve,longSleeve?CLOTH:SKIN);
      if(longSleeve)e.beam(id+"sleeve-"+side,elbow,cuff,.096*s,top,{parameter:.74,material:13});
      e.beam(id+"forearm-"+side,cuff,wrist,(longSleeve?.068:.089)*s,profile.skin,{parameter:.65,material:28});
      if(detail){
        e.ball(id+"hand-"+side,wrist,[.030*s,.048*s,.022*s],profile.skin,SKIN);
        if(kit?.carry&&side<0&&!seated)Wardrobe.carry(e,id,kit.carry,[wrist[0],wrist[1]-.031*s,wrist[2]+.003*s],s);
        if(profile.golfGlove&&side<0)e.ball(id+"golf-glove",wrist,[.032*s,.050*s,.026*s],profile.golfGlove,{material:13});
        e.ball(id+"thumb-"+side,[wrist[0]-side*.021*s,wrist[1]+.004*s,wrist[2]+.013*s],[.012*s,.024*s,.013*s],profile.skin,SKIN);
        if(profile.watch&&side<0){
          e.part(id+"watch-band",[wrist[0],wrist[1]+.016*s,wrist[2]-.05*s],[.079*s,.047*s,.059*s],[.57,.43,.19],{material:21});
          e.part(id+"watch-face",[wrist[0],wrist[1]+.044*s,wrist[2]-.05*s],[.045*s,.012*s,.042*s],[.13,.18,.19],{material:21});
        }
        if(profile.jewelry)e.part(id+"gold-ring-"+side,[wrist[0]-side*.008*s,wrist[1]-.011*s,wrist[2]+.018*s],[.019*s,.028*s,.024*s],[.77,.58,.18],{material:21});
        if(profile.firefighter){
          e.ball(id+"ppe-glove-"+side,wrist,[.038*s,.052*s,.033*s],[.21,.23,.20],{material:13});
          e.part(id+"ppe-cuff-reflect-"+side,[cuff[0],cuff[1],cuff[2]],[.09*s,.037*s,.09*s],[.77,.76,.45],{material:21});
        }
      }
    });
    if(profile.bag&&!seated){
      var bagDrop=.365*crouch+.65*(traversal?.lower||0),bagForward=.095*crouch+.30*(traversal?.lean||0);
      var bagPitch=.09+.22*crouch+.58*(traversal?.lean||0);
      e.part(id+"shoulder-bag",p(-.211,.941-bagDrop,-.104+bagForward),[.155*s,.236*s,.183*s],[.35,.26,.18],{material:13,pitch:bagPitch});
      if(detail){
        e.part(id+"bag-flap",p(-.213,1.049-bagDrop,-.100+bagForward),[.166*s,.077*s,.195*s],[.43,.33,.23],{material:13,pitch:bagPitch});
        e.part(id+"bag-buckle",p(-.225,1.021-bagDrop,-.001+bagForward),[.044*s,.036*s,.011*s],[.56,.50,.39],{material:21});
        var strapY=1.42-.55*crouch-(traversal?.lower||0),strapZ=.18*crouch+(traversal?.lean||0);
        e.beam(id+"strap-front",p(.11,strapY,.105+strapZ),p(-.211,1.056-bagDrop,-.015+bagForward),.025*s,[.31,.22,.15]);
        e.beam(id+"strap-back",p(.11,strapY,-.082+strapZ),p(-.211,1.05-bagDrop,-.166+bagForward),.025*s,[.31,.22,.15]);
      }
    }
    if(hanging){
      for(var i=0;i<3;i++){
        var ripple=Math.sin(time*3.1+i*1.6)*.019;
        e.part(id+"hanging-towel-"+i,p((i-1)*.143,1.495+towelLift*.043,.431+towelLift*.031+ripple),[.153*s,.376*s,.023*s],
          [.63,.56,.43],{material:13,glyph:"~",pitch:.105+ripple,solid:false});
      }
    }
    if(profile.cat){
      var last=p(0,.90-sit,-.13);
      for(var segment=1;segment<=10;segment++){
        var t=segment/10,tip=p(.43*Math.sin(time*.9+t*1.7)*t,.90-sit+.50*Math.sin(Math.PI*t*.70),-.13-.42*t+.18*t*t);
        e.beam(id+"cat-tail-"+segment,last,tip,(.069-.028*t)*s,profile.hair,{material:29});last=tip;
      }
      e.ball(id+"cat-tail-tip",last,[.023*s,.026*s,.023*s],[.67,.63,.51],{material:29});
    }
    if(mode==="hose"){
      var aim=e.pose.hosePitch||0,start=p(0,1.15,.50),tip=p(0,1.15+Math.sin(aim)*.38,.50+Math.cos(aim)*.38);
      e.beam(id+"ppe-nozzle-barrel",start,tip,.077*s,[.47,.49,.43],{material:21});
      e.part(id+"ppe-nozzle-grip",p(0,1.08,.54),[.10*s,.18*s,.075*s],[.18,.22,.20],{material:13});
      e.beam(id+"ppe-nozzle-handle",p(-.10,1.15,.63),p(-.10,1.28,.63),.034*s,[.15,.19,.17],{material:21});
    }
    if(anchors){
      var grounded=!!golf||walking||!!traversal||inspect>0||mode==="wait"||mode==="talk"||mode==="buy"||
        mode==="vendor"||mode==="wash"||mode==="collect"||mode==="photograph"||!!browse||hanging||Number.isFinite(e.pose.benchAnkle);
      var clothFold=traversal?Math.min(1,traversal.lower/.36):crouch;
      skinPose(e,first,anchors,profile,s,gaze,grounded,clothFold);
    }
  }
  function tyre(e,id,x,y,z,r,time,speed,detail,steering,travel){
    var yaw=steering||0,cos=Math.cos(yaw),sin=Math.sin(yaw),sign=x>0?1:-1;
    function rim(width,height,offset){return [x+sign*width*cos+offset*sin,y+height,z-sign*width*sin+offset*cos];}
    e.part(id+"-rubber",[x,y,z],[r*2,.19,r*2],[.075,.085,.10],{shape:2,roll:Math.PI/2,yaw:yaw,parameter:1,glyph:"@"});
    e.part(id+"-hub",rim(.10,0,0),[r*1.25,.035,r*1.25],"silver",{shape:2,roll:Math.PI/2,yaw:yaw,parameter:1});
    if(detail){
      var theta=(travel??time*(speed||0))/r;
      for(var i=0;i<4;i++){
        var a=theta+i*Math.PI/2;
        e.beam(id+"-spoke-"+i,rim(.13,0,0),rim(.13,Math.cos(a)*r*.60,Math.sin(a)*r*.60),.024,"ivory");
      }
    }
  }
  function wheel(e,id,centre,r,tint,steering){
    function rim(a){return [centre[0]+Math.cos(a)*r,centre[1]+Math.sin(a)*r*.83,centre[2]+Math.sin(a)*r*.3];}
    var points=[];
    for(var i=0;i<10;i++)points.push(e.point(rim(i*Math.PI*2/10)));
    e.b.ring(e.prefix+id,points,.035,tint,{solid:false});
    if(Number.isFinite(steering)){
      for(var i=0;i<3;i++)e.beam(id+"-spoke-"+i,centre,rim(steering*2.5+i*Math.PI*2/3),.035,tint);
    }
  }
  function roadInstruments(e,id,speed,braking,centre,maxSpeed){
    var [x,y,z]=centre||[-.44,1.147,.908];
    e.part(id+"instrument-hood",[x,y+.024,z+.055],[.48,.21,.19],[.17,.20,.22],{material:5});
    e.part(id+"instrument-face",[x,y,z-.051],[.404,.179,.024],[.105,.129,.146],{material:5});
    for(var step=0;step<7;step++){
      var angle=Math.PI*(.88-step*.127);
      e.part(id+"speed-mark-"+step,[x+Math.cos(angle)*.113,y-.034+Math.sin(angle)*.091,z-.069],
        [.012,.021,.013],[.67,.76,.74],{roll:angle-Math.PI/2,emission:.23});
    }
    var needle=Math.PI*(.88-Math.min(1,Math.abs(speed||0)/(maxSpeed||22))*.762);
    e.beam(id+"speed-needle",[x,y-.034,z-.088],
      [x+Math.cos(needle)*.087,y-.034+Math.sin(needle)*.075,z-.088],.012,[.89,.38,.18],{material:6,emission:.54});
    for(var side of [-1,1]){
      e.part(id+"console-lamp-"+side,[x+side*.153,y-.020,z-.070],[.021,.015,.016],
        side<0&&braking?[.94,.24,.12]:[.30,.70,.52],{material:6,emission:.57});
    }
  }
  function car(e,id,spec,time,speed,detail){
    var paint=spec.paint||[.64,.65,.57],length=spec.type==="van"?5.2:4.6,width=spec.type==="van"?2.12:1.94,cabinHeight=spec.type==="van"?2.28:1.80,front=length/2,rear=-front;
    var driverSide=spec.rightHandDrive?1:-1;
    e.part(id+"chassis",[0,.18,0],[width,.08,length],"ink");e.part(id+"cabin-floor",[0,.20,-.15],[width*.91,.08,3.1],"stone");
    e.part(id+"front-body",[0,.72,front-.45],[width,.55,.98],paint,{material:5,glyph:"#"});e.part(id+"rear-body",[0,.72,rear+.49],[width,.55,1.08],paint,{material:5,glyph:"#"});
    e.part(id+"hood",[0,.93,front-.63],[width*.96,.25,1.21],paint,{pitch:-.08});
    if(spec.meteorDamage){
      e.part(id+"scorched-paint",[.32,1.063,front-.74],[.65,.025,.78],[.207,.199,.184],
        {material:24,pitch:-.08,wx:.22,wy:.15});
      e.beam(id+"bonnet-crease",[.12,1.071,front-.86],[.63,1.082,front-.44],.023,[.39,.356,.31],{material:21});
    }
    e.part(id+"boot",[0,.97,rear+.55],[width*.96,.31,1.1],paint,{pitch:.05});
    e.part(id+"cabin-roof",[0,cabinHeight,-.14],[width*.93,.12,spec.type==="van"?3.35:2.35],paint);
    [-1,1].forEach(function(side){
      var opening=side===driverSide?Math.min(1.05,spec.doorAngle||0):0;
      function doorPart(name,p,size,tint,options){
        if(opening){
          var yaw=-side*opening,c=Math.cos(yaw),s=Math.sin(yaw),x=side*width*.48,z=.955;
          p=[x+(p[0]-x)*c+(p[2]-z)*s,p[1],z-(p[0]-x)*s+(p[2]-z)*c];
          options={...options,yaw:yaw};
        }
        e.part(id+name+side,p,size,tint,options);
      }
      e.part(id+"lower-sill-"+side,[side*width*.47,.52,-.15],[.10,.43,length-.2],paint);
      doorPart("door-",[side*width*.48,.91,-.17],[.095,.61,2.25],paint);
      doorPart("side-glass-",[side*width*.468,1.40+(spec.type==="van"?.2:0),-.18],[.025,spec.type==="van"?.94:.59,2.03],"glass",{material:16});
      e.beam(id+"front-pillar-"+side,[side*width*.47,1.07,.87],[side*width*.43,cabinHeight,.66],.06,paint);
      e.beam(id+"rear-pillar-"+side,[side*width*.47,1.05,-1.17],[side*width*.43,cabinHeight,-1.27],.065,paint);
      doorPart("door-handle-",[side*width*.506,1.06,-.20],[.026,.045,.17],"silver");
      doorPart("mirror-",[side*(width*.53),1.25,.82],[.18,.11,.23],paint);
      tyre(e,id+"front-wheel-"+side,side*width*.49,.36,1.46,.35,time,speed,detail,spec.steering,spec.wheelTravel);
      tyre(e,id+"rear-wheel-"+side,side*width*.49,.36,-1.45,.35,time,speed,detail,0,spec.wheelTravel);
      e.light(id+"headlight-"+side,[side*width*.36,.91,front+.03],"white",56,{material:spec.parked?0:12,emission:spec.parked?0:2.2});
      e.part(id+"tail-lamp-"+side,[side*width*.35,.92,rear-.035],[.31,.16,.11],"red",{material:6,emission:spec.braking?1.5:.65});
      var indicating=spec.turning&&(!spec.indicatorSide||spec.indicatorSide===side)&&Math.floor(time*3)%2;
      e.part(id+"indicator-"+side,[side*width*.43,.92,front+.035],[.11,.10,.10],"gold",{material:6,emission:indicating?1.0:.0});
      if(spec.indicatorSide)e.part(id+"rear-indicator-"+side,[side*width*.442,.934,rear-.039],[.103,.108,.111],"gold",
        {material:6,emission:indicating?1.12:.05});
    });
    e.part(id+"windscreen",[0,1.40,.78],[width*.85,.61,.025],"glass",{material:16,pitch:.18});
    e.part(id+"rear-window",[0,1.38,-1.25],[width*.84,.54,.025],"glass",{material:16,pitch:-.12});
    e.part(id+"dashboard",[0,.99,.92],[width*.86,.14,.38],"ink");
    if(detail){
      [[-.44,.1],[.44,.1],[-.42,-.83],[.42,-.83]].forEach(function(p,i){e.part(id+"seat-base-"+i,[p[0],.48,p[1]],[.57,.13,.56],[.29,.30,.31]);e.part(id+"seat-back-"+i,[p[0],.81,p[1]-.27],[.56,.72,.13],[.27,.29,.31]);});
      if(spec.driver!==false&&!spec.hideDriver)person(e,id+"driver-",spec.driverProfile||PROFILES[spec.driver==null?12:spec.driver],"drive",time,0,true,[driverSide*.44,.06,.10]);
      wheel(e,id+"steering-wheel",[driverSide*.44,1.08,.68],.18,spec.driverProfile?[.24,.27,.29]:"ink",spec.steering);
      if(spec.driverProfile)roadInstruments(e,id,speed,spec.braking,[driverSide*.44,1.147,.908]);
      (spec.passengers||[]).forEach(function(profile,i){var seats=[[-driverSide*.44,.10],[-.42,-.83],[.42,-.83]],p=seats[i%3],child=PROFILES[profile].child;if(child)e.part(id+"booster-"+i,[p[0],.62,p[1]],[.42,.22,.43],"silver");person(e,id+"passenger-"+i+"-",PROFILES[profile],"ride",time,0,true,[p[0],child?.47:.06,p[1]]);});
    }
    else{if(spec.driver!==false&&!(spec.rightHandDrive&&spec.hideDriver))head(e,id+"driver-",[driverSide*.44,1.33,.12],PROFILES[spec.driver==null?12:spec.driver],1,time,false);if(spec.passengers&&spec.passengers.length)head(e,id+"passenger-",[-driverSide*.44,1.31,.12],PROFILES[spec.passengers[0]],1,time,false);}
    if(spec.taxi){e.part(id+"taxi-roof-light",[0,cabinHeight+.13,-.06],[.62,.21,.25],"warm",{material:6,emission:.38});}
    if(spec.emergency){[-1,1].forEach(function(s){e.part(id+"medical-cross-v-"+s,[s*width*.51,.91,-.35],[.03,.46,.12],"red");e.part(id+"medical-cross-h-"+s,[s*width*.51,.91,-.35],[.03,.12,.47],"red");e.part(id+"emergency-light-"+s,[s*.33,cabinHeight+.2,-.11],[.52,.20,.22],s<0?"red":"blue",{material:6,emission:spec.alert&&!spec.parked&&Math.floor(time*4)%2===(s<0?0:1)?1.6:.06});});}
    e.part(id+"front-number",[0,.55,front+.05],[.59,.18,.05],"blue",{material:6,emission:.15,glyph:"="});
    if(detail){
      e.part(id+"radiator-intake",[0,.76,front+.047],[width*.46,.23,.065],[.12,.145,.15],{material:22,wy:.036,glyph:"="});
      e.part(id+"rear-bumper-seam",[0,.52,rear-.035],[width*.79,.11,.082],paint,{material:21,glyph:"-"});
      e.beam(id+"driver-wiper",[-width*.32,1.16,.842],[-width*.12,1.26,.846],.026,"ink");
      e.beam(id+"passenger-wiper",[width*.10,1.17,.844],[width*.35,1.27,.848],.023,"ink");
    }
  }
  var BOARDABLE=Object.freeze({door:4.44,doorMin:3.92,doorMax:4.96,step:.182,floor:.39,edge:1.326,
    wheelRadius:.45,track:1.27,frontAxle:3.32,rearAxle:-3.38,
    seats:[[-.80,.48],[.80,.48],[-.80,2.15]],playerSeat:Object.freeze([.80,-1.08])});
  function lowEntry(e,id,paint,opening,threshold){
    var door=BOARDABLE.door,width=BOARDABLE.doorMax-BOARDABLE.doorMin;
    var green=[.18,.421,.364],black=[.158,.197,.183],rubber=[.185,.23,.218];
    e.part(id+"entry-step",[.942,BOARDABLE.step-.046,door],[.767,.092,width],rubber,{material:21,wx:.065,wy:.11});
    e.part(id+"upper-noseline",[.543,BOARDABLE.floor-.009,door],[.052,.016,width],[.88,.684,.27],{material:21});
    e.part(id+"lower-noseline",[BOARDABLE.edge-.025,BOARDABLE.step-.008,door],[.033,.016,width],
      [.88,.684,.27],{material:21});
    if(threshold){
      var run=threshold.run,rise=threshold.rise,overlap=.066,plate=.036;
      var slant=Math.atan2(rise,run);
      var centre=BOARDABLE.edge+(run-overlap)/2,top=BOARDABLE.step+Math.tan(slant)*(run-overlap)/2;
      e.part(id+"threshold-plate",[centre,top-plate/2,door],[Math.hypot(run+overlap,rise),plate,width-.056],
        [.325,.372,.332],{material:21,wx:.075,wy:.065,roll:slant});
      for(var side of [-1,1]){
        e.part(id+"threshold-edge-"+side,[centre,top+.008,door+side*(width/2-.059)],[run+overlap,.016,.041],
          [.91,.681,.289],{material:21,roll:slant});
      }
    }
    for(var side of [-1,1]){
      var end=door+side*(width/2+.023);
      e.part(id+"doorpost-"+side,[1.274,1.423,end],[.123,2.39,.064],black,{material:21});
      e.part(id+"side-band-"+side,[1.331,1.438,side*2.17],[.018,.183,side<0?5.8:3.1],green,{material:21});
    }
    e.part(id+"door-guide-top",[1.315,2.71,door-.18],[.089,.082,1.64],black,{material:21});
    e.part(id+"door-guide-underside",[1.306,2.64,door-.18],[.069,.048,1.64],paint,{material:21});
    // The leaf on the outer track overlaps the inner leaf when retracted.
    for(var i=0;i<2;i++){
      var x=1.322+i*.037,z=door+(i-.5)*.523-opening*(i+1)*.54,w=.515;
      e.part(id+"door-leaf-panel-"+i,[x,.48,z],[.039,.575,w],green,{material:21});
      e.part(id+"door-leaf-window-"+i,[x,1.66,z],[.027,1.83,w-.067],[.23,.40,.41],{material:16});
      e.part(id+"door-leaf-header-"+i,[x,2.59,z],[.048,.077,w],black,{material:21});
      for(var side of [-1,1])e.part(id+"door-leaf-stile-"+i+"-"+side,[x,1.66,z+side*(w/2-.017)],
        [.049,1.922,.033],black,{material:21});
    }
    e.beam(id+"entry-handrail",[1.103,.31,3.79],[1.103,2.51,3.79],.032,[.85,.56,.21],{material:21});
    e.beam(id+"entry-grab-rail",[1.103,1.38,3.79],[.61,1.38,3.61],.035,[.85,.56,.21],{material:21});
    e.part(id+"validator",[.86,1.53,3.62],[.171,.27,.12],black,{material:21});
    e.part(id+"validator-display",[.86,1.583,3.688],[.11,.093,.012],[.36,.709,.53],{material:6,emission:.38});
  }
  function bus(e,id,spec,time,speed,detail){
    var paint=spec.paint||[.21,.48,.43],half=5.4,entry=spec.boardable;
    if(entry){
      e.part(id+"chassis",[0,.236,-.74],[2.55,.14,9.32],"ink");
      e.part(id+"front-chassis",[0,.236,5.15],[2.55,.14,.38],"ink");
      e.part(id+"floor",[0,.32,-.668],[2.45,.14,9.18],"stone");
      e.part(id+"vestibule-floor",[-.33,.32,4.44],[1.743,.14,1.055],"stone");
      e.part(id+"front-floor",[0,.32,5.109],[2.45,.14,.303],"stone");
    }else{
      e.part(id+"chassis",[0,.24,0],[2.55,.14,10.7],"ink");
      e.part(id+"floor",[0,.32,0],[2.45,.14,10.5],"stone");
    }
    e.part(id+"front-body",[0,.94,5.25],[2.60,.67,.30],paint);e.part(id+"rear-body",[0,.94,-5.25],[2.60,.67,.30],paint);
    e.part(id+"roof",[0,3.08,0],[2.59,.17,10.7],paint);
    [-1,1].forEach(function(side){
      if(entry&&side===1){
        var sections=[[-5.25,BOARDABLE.doorMin],[BOARDABLE.doorMax,5.25]];
        sections.forEach(function(span,j){
          var centre=(span[0]+span[1])/2,depth=span[1]-span[0];
          e.part(id+"window-side-entry-"+j,[1.28,2.15,centre],[.035,1.66,depth],"glass",{material:16});
          e.part(id+"lower-side-entry-"+j,[1.28,.94,centre],[.09,.67,depth],paint);
          e.part(id+"window-sill-entry-"+j,[1.281,1.33,centre],[.090,.14,depth],[.20,.36,.317],{material:21});
        });
      }else{
        e.part(id+"window-side-"+side,[side*1.28,2.15,0],[.035,1.66,10.05],"glass",{material:16});
        e.part(id+"lower-side-"+side,[side*1.28,.94,0],[.09,.67,10.5],paint);
      }
      for(var i=-4;i<=4;i++)if(!entry||side<0||i*1.15<BOARDABLE.doorMin)e.part(id+"window-mullion-"+side+"-"+i,[side*1.30,2.12,i*1.15],[.09,1.91,.075],paint);
      var wheelBase=BOARDABLE,sideIndex=side>0?1:0,wheels=entry&&e.pose.wheelY;
      tyre(e,id+"wheel-front-"+side,side*wheelBase.track,wheels?wheels[sideIndex]:wheelBase.wheelRadius,
        wheelBase.frontAxle,wheelBase.wheelRadius,time,speed,detail,spec.steering,spec.wheelTravel);
      tyre(e,id+"wheel-rear-"+side,side*wheelBase.track,wheels?wheels[2+sideIndex]:wheelBase.wheelRadius,
        wheelBase.rearAxle,wheelBase.wheelRadius,time,speed,detail,0,spec.wheelTravel);
      e.light(id+"headlight-"+side,[side*.89,1.0,half+.03],"white",65);e.part(id+"tail-light-"+side,[side*.91,1.13,-half-.02],[.27,.53,.08],"red",{material:6,emission:spec.braking?1.4:.55});
    });
    e.part(id+"front-glass",[0,2.14,half-.09],[2.45,1.64,.035],"glass",{material:16});e.part(id+"rear-glass",[0,2.18,-half+.08],[2.43,1.56,.035],"glass",{material:16});
    e.part(id+"route-display",[0,2.85,half+.035],[1.69,.23,.025],entry?"ink":"gold",{material:6,emission:entry?.04:.6,glyph:"8"});
    if(entry){
      for(var [i,glyph] of Array.from(spec.routeNumber||"17").entries()){
        e.part(id+"route-digit-"+i,[-.165+i*.26,2.855,half+.060],[.178,.187,.032],[.93,.75,.33],{material:8,emission:.39,glyph:glyph});
      }
      e.part(id+"belt-rubrail",[-1.329,1.46,0],[.026,.155,10.16],[.18,.421,.364],{material:21});
      lowEntry(e,id,paint,spec.doorOpen||0,spec.threshold);
    }
    e.part(id+"driver-dashboard",[entry?-.565:0,1.40,4.70],[entry?1.06:2.14,.19,.45],"ink");
    if(detail){
      e.part(id+"driver-seat",[-.61,.99,4.05],[.67,.23,.65],"blue");
      e.part(id+"driver-platform",[entry?-.605:0,.63,4.10],[entry?1.16:2.35,.27,1.6],"stone");
      var handwheel=[-.61,1.61,4.67],driver=spec.driverProfile||PROFILES[12];
      var handTargets=spec.reliefDriver?[-1,1].map(function(side){
        var turn=(spec.steering||0)*2.5+(side<0?2.65:.49);
        return [handwheel[0]+Math.cos(turn)*.205,handwheel[1]+Math.sin(turn)*.170,handwheel[2]+Math.sin(turn)*.064];
      }):null;
      if(!spec.hideDriver){
        var driverRig=handTargets?new Emitter(e.b,{...e.pose,handTargets:handTargets},e.prefix):e;
        person(driverRig,id+"driver-",driver,"drive",time,0,true,[-.61,.59,4.05]);
      }else if(handTargets&&spec.firstPersonDriver){
        handTargets.forEach(function(hand,i){
          var side=i===0?-1:1;
          e.beam(id+"driver-sleeve-"+i,[-.61+side*.28,1.54,4.235],[-.61+side*.24,1.48,4.44],.113,driver.top,{material:13});
          e.beam(id+"driver-forearm-"+i,[-.61+side*.24,1.48,4.44],hand,.081,driver.skin,{material:28});
          e.ball(id+"driver-grip-"+i,hand,[.059,.045,.048],driver.skin,{material:28});
        });
      }
      wheel(e,id+"steering-wheel",handwheel,.22,"ink",spec.steering);
      if(spec.reliefDriver){
        roadInstruments(e,id,speed,spec.braking,[-.639,1.605,4.907],15);
        e.part(id+"entry-indicator-housing",[-.217,1.518,4.739],[.272,.085,.128],"ink",{material:21});
        e.part(id+"door-interlock-lamp",[-.249,1.549,4.669],[.064,.040,.016],
          spec.doorOpen>.001?[.89,.266,.095]:[.249,.684,.46],{material:6,emission:.75});
        e.part(id+"door-toggle",[-.121,1.564,4.718],[.068,.052,.058],[.37,.44,.39],{material:21});
        person(e,id+"relief-driver-",PROFILES[12],"sit",time,0,true,[-.80,.39,-1.08]);
      }
      if(entry){
        var seats=BOARDABLE.seats.concat([BOARDABLE.playerSeat,[-.80,-1.08],[.80,-2.57],[-.80,-2.57],[.80,-4.08],[-.80,-4.08]]);
        seats.forEach(function(p,i){
          var [x,z]=p,tint=i<3?[.237,.42,.40]:[.289,.421,.394];
          e.part(id+"service-seat-base-"+i,[x,.60,z],[.065,.37,.33],[.24,.27,.26],{material:21});
          e.part(id+"service-seat-"+i,[x,.793,z],[.575,.118,.47],tint,{material:13,glyph:"="});
          e.part(id+"service-seat-back-"+i,[x,1.157,z-.27],[.566,.67,.108],tint,{material:13,glyph:"|",pitch:-.08});
          e.part(id+"service-head-rest-"+i,[x,1.483,z-.286],[.438,.15,.129],[.388,.505,.459],{material:13});
        });
        for(var z of [1.12,-1.26,-3.64]){
          e.beam(id+"handrail-post-"+z,[-.48,.41,z],[-.48,2.990,z],.047,[.83,.542,.196],{material:21});
          e.beam(id+"overhead-crossrail-"+z,[-.90,2.844,z],[.86,2.844,z],.043,"silver",{material:21});
        }
        e.beam(id+"continuous-handrail",[.40,2.78,2.73],[.40,2.78,-4.52],.043,[.81,.56,.22],{material:21});
      }else for(var row=0;row<6;row++)[-1,1].forEach(function(side){var z=2.3-row*1.14,x=side*.73;e.part(id+"seat-"+row+"-"+side,[x,.97,z],[.62,.25,.57],"blue");e.part(id+"seat-back-"+row+"-"+side,[x,1.42,z-.26],[.61,.73,.11],"blue");
        e.part(id+"foot-platform-"+row+"-"+side,[x,.60,z+.28],[.68,.2,.64],"stone");
        var personId=row*2+(side>0?1:0);if(personId<(spec.passengers||[]).length){var profile=PROFILES[spec.passengers[personId]];if(profile.child)e.part(id+"child-cushion-"+personId,[x,1.15,z],[.43,.18,.44],"silver");person(e,id+"passenger-"+personId+"-",profile,"ride",time,0,true,[x,profile.child?.82:.52,z]);}
      });
      if(!entry)e.beam(id+"aisle-rail",[-.05,.98,-4.3],[-.05,2.91,-4.3],.042,"silver");
    }else{head(e,id+"driver-",[-.61,1.84,4.06],PROFILES[12],1,time,false);(spec.passengers||[]).slice(0,5).forEach(function(p,i){head(e,id+"passenger-"+i+"-",[i%2?.73:-.73,1.85,2.2-Math.floor(i/2)*1.2],PROFILES[p],1,time,false);});}
    if(!entry){
      var opening=spec.atStop?.66:0;e.part(id+"door-front",[1.31,1.73,3.68+opening],[.032,1.81,.74],"glass",{material:16});e.part(id+"door-rear",[1.31,1.73,-.40-opening],[.032,1.81,.84],"glass",{material:16});
    }
  }
  function truck(e,id,spec,time,speed,detail){
    var paint=spec.paint||[.53,.36,.24];e.part(id+"frame",[0,.52,0],[2.50,.25,8.3],"ink");
    e.part(id+"cab-floor",[0,.72,2.67],[2.43,.14,2.88],"stone");e.part(id+"cab-front",[0,1.18,4.02],[2.43,1.00,.18],paint);e.part(id+"cab-rear",[0,1.18,1.28],[2.43,1.00,.18],paint);e.part(id+"cab-roof",[0,2.94,2.62],[2.44,.13,2.73],paint);
    e.part(id+"windscreen",[0,2.24,4.05],[2.23,1.24,.038],"glass",{material:16});
    [-1,1].forEach(function(side){e.part(id+"cab-side-window-"+side,[side*1.2,2.28,2.6],[.035,1.14,2.35],"glass",{material:16});
      e.part(id+"cab-side-panel-"+side,[side*1.2,1.18,2.67],[.09,1,2.8],paint);
      tyre(e,id+"front-wheel-"+side,side*1.26,.47,2.55,.47,time,speed,detail,spec.steering,spec.wheelTravel);
      tyre(e,id+"back-wheel-a-"+side,side*1.27,.47,-2.57,.47,time,speed,detail,0,spec.wheelTravel);
      tyre(e,id+"back-wheel-b-"+side,side*1.27,.47,-3.68,.47,time,speed,detail,0,spec.wheelTravel);
      e.light(id+"headlight-"+side,[side*.88,1.21,4.12],"white",62);
    });
    e.part(id+"cargo-box",[0,2.30,-1.38],[2.47,2.98,5.95],spec.emergency==="fire"?"red":spec.cargo||"silver",{material:5,glyph:"H"});
    if(spec.emergency==="fire"){e.beam(id+"ladder-left",[-.65,3.86,-4.1],[-.65,3.86,1.2],.07,"silver");e.beam(id+"ladder-right",[.65,3.86,-4.1],[.65,3.86,1.2],.07,"silver");for(var rung=0;rung<8;rung++)e.beam(id+"ladder-rung-"+rung,[-.65,3.86,-3.7+rung*.63],[.65,3.86,-3.7+rung*.63],.06,"ivory");}
    e.part(id+"cargo-rear-doors",[0,2.27,-4.37],[2.35,2.83,.12],"stone",{material:5,glyph:"|"});
    if(detail){e.part(id+"driver-seat",[-.65,1.19,2.65],[.65,.27,.69],"ink");if(!spec.hideDriver)person(e,id+"driver-",spec.driverProfile||PROFILES[spec.driver==null?6:spec.driver],"drive",time,0,true,[-.62,.65,2.85]);wheel(e,id+"steering-wheel",[-.61,1.74,3.50],.24,"ink",spec.steering);}
    else head(e,id+"driver-",[-.62,1.99,2.88],PROFILES[spec.driver==null?6:spec.driver],1,time,false);
    e.part(id+"rear-markers",[0,.99,-4.40],[2.24,.24,.05],"red",{material:6,emission:spec.braking?1.5:.55});
  }
  function bicycle(e,id,profile,time,speed,detail){
    var spin=(e.pose.cycleTravel??time*(speed||1))/.34;
    var paint=profile?.bikePaint||"red";
    [-.69,.69].forEach(function(z,i){
      if(profile?.patrol&&detail){
        var points=Array.from({length:20},function(_,j){var a=j*Math.PI/10;return [0,.35+Math.cos(a)*.305,z+Math.sin(a)*.305];});
        points.forEach(function(p,j){e.beam(id+"tyre-"+i+"-"+j,p,points[(j+1)%points.length],.068,"ink");
          e.beam(id+"rim-"+i+"-"+j,[.013,p[1],p[2]],[.013,points[(j+1)%points.length][1],points[(j+1)%points.length][2]],.016,"silver");});
        e.part(id+"hub-"+i,[0,.35,z],[.080,.088,.080],"silver",{shape:2,roll:Math.PI/2,material:21});
      }else e.part(id+"wheel-"+i,[0,.35,z],[.68,.06,.68],"ink",{shape:2,parameter:1,roll:Math.PI/2});
      if(detail)for(var j=0;j<6;j++){var a=spin+j*Math.PI/3;e.beam(id+"spoke-"+i+"-"+j,[0,.35,z],[0,.35+Math.cos(a)*.29,z+Math.sin(a)*.29],.015,"silver");}
    });
    e.beam(id+"frame-diagonal",[0,.35,-.69],[0,.79,.10],.043,paint);e.beam(id+"frame-top",[0,.79,.10],[0,.88,-.33],.043,paint);e.beam(id+"frame-bottom",[0,.35,-.69],[0,.44,.05],.043,paint);
    e.beam(id+"front-fork",[0,.79,.10],[0,.35,.69],.042,"silver");e.part(id+"seat",[0,.93,-.31],[.25,.08,.34],"ink");e.part(id+"handlebar",[0,1.13,.46],[.53,.045,.055],"silver");
    if(profile?.patrol){
      e.part(id+"utility-box",[0,.81,-.67],[.382,.29,.388],paint,{material:21});
      e.part(id+"utility-lid",[0,.966,-.67],[.409,.078,.416],[.63,.69,.70],{material:21});
      e.part(id+"front-lens",[0,.943,.515],[.149,.122,.114],"ivory",{material:6,glyph:"*"});
      e.part(id+"rear-reflector",[0,.765,-.883],[.103,.057,.022],"red",{material:21,glyph:"-"});
      var crank=(e.pose.cycleTravel||0)/.45,park=1-Math.min(1,speed/.47);
      var pedalFeet=[-1,1].map(function(side){
        var a=crank+(side>0?0:Math.PI),pedal=[side*.162,.473+Math.sin(a)*.118,.128+Math.cos(a)*.118];
        e.beam(id+"pedal-arm-"+side,[side*.043,.473,.128],pedal,.023,"silver",{material:21});
        e.part(id+"pedal-"+side,pedal,[.119,.037,.099],"ink",{material:21});
        var pl=side<0?park:0;
        return [pedal[0]*(1-pl)-.407*pl,(pedal[1]+.082)*(1-pl)+.085*pl,(pedal[2]-.047)*(1-pl)+.05*pl];
      });
      e=new Emitter(e.b,Object.assign({},e.pose,{pedalFeet:pedalFeet,handTargets:[[-.235,1.133,.46],[.235,1.133,.46]]}),e.prefix);
    }
    person(e,id+"rider-",profile||PROFILES[14],"cycle",time,speed,detail,[0,.32,-.23]);
  }
  function coarseVehicle(e,id,spec){var busType=spec.type==="bus",truckType=spec.type==="truck",w=busType?2.6:truckType?2.5:1.94,h=busType?3.1:truckType?3.0:1.8,l=busType?10.8:truckType?8.6:4.6;
    e.part(id+"distant-body",[0,h*.47,0],[w,h*.77,l],spec.paint||"silver");
    [-1,1].forEach(function(s){e.part(id+"distant-headlight-"+s,[s*w*.34,h*.48,l/2],[.25,.15,.12],"white",{material:6,emission:1.4});e.part(id+"distant-tail-"+s,[s*w*.34,h*.45,-l/2],[.22,.16,.12],"red",{material:6,emission:.75});});
  }
  function drawVehicle(b,id,pose,spec,time,distance){b.site("vehicle-"+id,"车辆 "+id,pose.x,pose.z,"有车灯、司机和真实车内空间的城市交通",function(b){var e=new Emitter(b,pose,"");if(distance>650){coarseVehicle(e,id,spec);return;}
    var detail=distance<85;if(spec.type==="bus")bus(e,id,spec,time,spec.speed,detail);else if(spec.type==="truck")truck(e,id,spec,time,spec.speed,detail);else car(e,id,spec,time,spec.speed,detail);
  });}
  function drawPerson(b,id,pose,profile,mode,time,speed,distance,travel){
    b.observeResident?.(id,pose,profile,mode);
    b.site("person-"+id,"行人 "+id,pose.x,pose.z,"有三维头部、四肢、服装和动作的城市居民",function(b){var e=new Emitter(b,pose,"");if(distance>165&&!Number.isFinite(pose.benchAnkle)){var s=profile.height/1.77;e.ball("distant-torso",[0,1.10*s,0],[.22*s,.39*s,.16*s],profile.top);e.ball("distant-head",[0,1.64*s,0],[.13*s,.15*s,.12*s],profile.skin);e.part("distant-legs",[0,.46*s,0],[.27*s,.76*s,.18*s],profile.bottom);return;}
    if(distance<90&&mode!=="cycle"&&mode!=="rest"&&!pose.traversal)e.ball("ground-contact",[0,.021,0],[.41,.004,.32],[.08,.09,.08],{material:25,glyph:"."});
    if(mode==="cycle")bicycle(e,id,profile,time,speed,distance<50);else person(e,id,profile,mode,time,speed,distance<45,null,distance>80,travel);
  });}
  function hosePoint(pose,profile,along){var scale=profile.height/1.77,aim=pose.hosePitch||0,sin=Math.sin(pose.yaw),cos=Math.cos(pose.yaw),z=(.50+Math.cos(aim)*along)*scale;
    return [pose.x+sin*z,pose.y+(1.15+Math.sin(aim)*along)*scale,pose.z+cos*z];
  }
  return Object.freeze({Emitter:Emitter,PROFILES:PROFILES,ICEY_PRINTS:ICEY_PRINTS,BOARDABLE:BOARDABLE,person:person,drawPerson:drawPerson,drawVehicle:drawVehicle,stride:stride,gaitPhase:gaitPhase,
    hoseOutlet:function(pose,profile){return hosePoint(pose,profile,.38);},hoseInlet:function(pose,profile){return hosePoint(pose,profile,0);}});
});
