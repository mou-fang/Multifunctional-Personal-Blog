/* Articulated first-party animals shared by the ASCII and original renderers. */
(function(root,factory) {
  var api=factory();
  if (typeof module==="object"&&module.exports) module.exports=api;
  if (root) root.CityShuttleAnimalModels=api;
})(typeof window!=="undefined"?window:globalThis,function() {
  "use strict";

  var INK=[.061,.058,.045], IVORY=[.84,.80,.65];
  var HIDE={material:36,glyph:"o"}, SCALES={material:37,glyph:"="}, COAT={material:38,glyph:":"};
  function mix(a,b,t) { return a+(b-a)*t; }
  function Form(builder,animal,ground) {
    this.b=builder; this.animal=animal; this.ground=ground;
    this.scale=animal.scale; this.yaw=animal.yaw; this.sin=Math.sin(this.yaw); this.cos=Math.cos(this.yaw);
    this.pitch=animal.walkPitch||0;this.dp=Math.sin(this.pitch);this.cp=Math.cos(this.pitch);
  }
  Form.prototype.point=function(p) {
    var s=this.scale,y=p[1]*this.cp-p[2]*this.dp,z=p[2]*this.cp+p[1]*this.dp;
    return [(p[0]*this.cos+z*this.sin)*s,this.animal.y+y*s,(z*this.cos-p[0]*this.sin)*s];
  };
  Form.prototype.contact=function(x,z) {
    var p=this.point([x,0,z]);
    return ((this.ground(this.animal.x+p[0],this.animal.z+p[2])-this.animal.y)/this.scale+z*this.dp)/this.cp;
  };
  Form.prototype.ball=function(id,p,r,tint,options) {
    var q=this.point(p), s=this.scale, style=Object.assign({solid:false},options);
    style.yaw=this.yaw+(style.yaw||0);
    style.pitch=this.pitch+(style.pitch||0);
    this.b.ball(id,q[0],q[1],q[2],r[0]*s,r[1]*s,r[2]*s,tint,style);
  };
  Form.prototype.rod=function(id,a,c,width,tint,options,taper) {
    this.b.beam(id,this.point(a),this.point(c),width*this.scale,tint,Object.assign({solid:false,parameter:taper||1},options));
  };
  Form.prototype.chain=function(id,points,start,end,tint,options) {
    for (var i=1; i<points.length; i++) {
      var a=mix(start,end,(i-1)/(points.length-1)), c=mix(start,end,i/(points.length-1));
      this.rod(id+"-"+i,points[i-1],points[i],a*2,tint,options,c/a);
      this.ball(id+"-joint-"+i,points[i],[c,c,c],tint,options);
    }
  };
  function gait(animal,stride,offset,lift) {
    var phase=((animal.travel/(stride*animal.scale)+offset)%1+1)%1;
    if (phase<.64) return {shift:stride*(.32-phase),rise:0};
    var t=(phase-.64)/.36;
    return {shift:stride*(t*t*(3-2*t)-.5)*.64,rise:Math.sin(t*Math.PI)*lift*Math.min(1,animal.speed*2)};
  }

  function elephant(e,a,time,near) {
    var skin=a.tint, dark=skin.map(function(v) { return v*.78; });
    var flap=Math.sin(time*2.35+a.phase)*.13, bob=Math.sin(a.travel*3.6)*.045*Math.min(1,a.speed);
    var drink=a.behavior==="drink", sniff=a.behavior==="inspect", call=a.behavior==="call";
    var head=drink?-.34:sniff?-.16:call?.14:0;
    e.ball("barrel",[0,2.02+bob,-.30],[1.02,1.08,1.73],skin,Object.assign({solid:true},HIDE));
    e.ball("shoulders",[0,2.11+bob,.77],[.97,1.10,.98],skin,HIDE);
    e.ball("rump",[0,1.99+bob,-1.37],[.91,.94,.86],dark,HIDE);
    e.ball("throat",[0,1.87+bob,1.27],[.63,.63,.68],dark,HIDE);
    e.ball("head",[0,2.54+head+bob,1.60],[.67,.76,.77],skin,HIDE);
    e.ball("forehead",[0,2.87+head+bob,1.73],[.58,.45,.56],skin,HIDE);
    for (var side of [-1,1]) {
      var ear=[side*(.70+flap*.16),2.43+head,1.28+flap*.28];
      e.ball("ear-"+side,ear,[.60,.68,.15],dark,Object.assign({yaw:side*(.34+flap),roll:side*.28},HIDE));
      e.ball("ear-fold-"+side,[ear[0]+side*.14,ear[1]-.078,ear[2]+.092],[.40,.52,.065],skin,
        Object.assign({yaw:side*(.34+flap),roll:side*.29},HIDE));
      if (near) {
        e.ball("eyelid-"+side,[side*.528,2.59+head,1.94],[.093,.082,.100],dark,HIDE);
        e.ball("eye-"+side,[side*.580,2.593+head,1.985],[.044,.043,.045],INK,{glyph:"o"});
        e.ball("eye-glint-"+side,[side*.607,2.613+head,2.002],[.012,.012,.011],IVORY);
      }
      if (a.tusks) {
        e.chain("tusk-"+side,[[side*.37,2.01+head,2.00],[side*.46,1.84+head,2.38],
          [side*.49,1.76+head,2.75],[side*.52,1.84+head,3.02],[side*.51,1.98+head,3.23]],.102,.012,IVORY,{glyph:"/"});
      }
      for (var front of [-1,1]) {
        var lateral=side*(front>0?.67:.62), z=front>0?.98:-1.26;
        var phase=a.lateralWalk?-(side>0?.5:0)-(front>0?.25:0):side===front?.08:.58;
        var step=gait(a,1.56,phase,.235), footZ=z+step.shift;
        var contact=e.contact(lateral,footZ), heel=contact+.13+step.rise;
        var thigh=[lateral,1.79+bob,z], knee=[lateral,Math.max(heel+.32,.86)+step.rise*.25,z+step.shift*.55+(front>0?.04:-.14)];
        var sole=[lateral,heel,footZ];
        e.rod("upper-leg-"+side+"-"+front,thigh,knee,.52,skin,HIDE,.70);
        e.ball("knee-"+side+"-"+front,knee,[.188,.239,.198],skin,HIDE);
        e.rod("lower-leg-"+side+"-"+front,knee,sole,.36,skin,HIDE,.86);
        e.ball("pad-"+side+"-"+front,sole,[.220,.130,.242],dark,HIDE);
        if (near) for (var toe of [-1,0,1]) e.ball("toe-"+side+"-"+front+"-"+toe,
          [lateral+toe*.10,heel-.028,footZ+.201-Math.abs(toe)*.026],[.047,.068,.042],[.52,.49,.43],HIDE);
      }
    }
    var sway=Math.sin(time*2.1+a.phase)*.14, lift=call?1.45:drink?-.18:sniff?-.08:Math.sin(time*1.2+a.phase)*.25;
    var reach=sniff?.98:drink?.45:call?.63:.18;
    var tipZ=2.60+reach, tipX=sway*.86;
    var tipY=Math.max(e.contact(tipX,tipZ)+.11,.43+lift);
    if (a.target) {
      var dx=a.target.x-a.x, dz=a.target.z-a.z;
      var targetX=(dx*e.cos-dz*e.sin)/a.scale, targetZ=(dx*e.sin+dz*e.cos-(a.target.lead??.342))/a.scale;
      tipX=mix(tipX,targetX,a.reaching);
      tipZ=mix(tipZ,targetZ,a.reaching);
      tipY=mix(tipY,(a.target.y-a.y)/a.scale,a.reaching);
      reach=tipZ-2.60;
    }
    var trunk=[[0,2.49+head,2.14],[sway*.14,2.25+head,2.41],[sway*.33,1.88+head,2.48],
      [sway*.56,1.48+lift*.24,2.52+reach*.22],[sway*.87,1.07+lift*.44,2.49+reach*.47],
      [sway,Math.max(tipY+.04,.62+lift*.71),2.47+reach*.77],[tipX,tipY,tipZ]];
    e.chain("trunk",trunk,.288,.082,skin,HIDE);
    if (near) {
      e.ball("trunk-tip-fold",[tipX,tipY+.035,tipZ+.025],[.103,.071,.081],dark,HIDE);
      e.ball("nostril-left",[tipX-.043,tipY+.028,tipZ+.087],[.023,.022,.009],INK);
      e.ball("nostril-right",[tipX+.043,tipY+.028,tipZ+.087],[.023,.022,.009],INK);
    }
    var tail=Math.sin(time*2.0+a.phase)*.31;
    e.chain("tail",[[0,1.99,-2.10],[tail*.20,1.55,-2.28],[tail*.60,1.08,-2.42],[tail,.68,-2.44]],.093,.034,dark,HIDE);
    e.ball("tail-tuft",[tail,.63,-2.45],[.09,.18,.074],INK,COAT);
    if(a.walkPermit){
      var ribbon=[.59,.32,.18];
      e.chain("permit-sash",[[-.96,2.18,-.36],[-.85,2.68,-.36],[-.53,2.98,-.34],[0,3.12,-.33],
        [.53,2.98,-.34],[.85,2.68,-.36],[.96,2.18,-.36]],.198,.198,ribbon,{material:13,glyph:"/"});
      for(var side of [-1,1]){
        e.ball("permit-tab-"+side,[side*.976,2.44,-.34],[.029,.235,.282],[.72,.67,.38],{material:21,glyph:"+"});
        e.ball("permit-rim-"+side,[side*1.002,2.455,-.234],[.012,.102,.084],IVORY,{material:21,glyph:"o"});
      }
    }
  }

  function crocodile(e,a,time,near) {
    var hide=a.tint, dark=[.24,.29,.16], cream=[.50,.46,.30];
    var immersion=a.immersion??(a.behavior==="swim"?1:0), spread=mix(1,.74,immersion);
    e.ball("torso",[0,.36,-.42],[.52,.32,1.15],hide,Object.assign({solid:true},SCALES));
    e.ball("belly",[0,.22,-.40],[.43,.19,1.05],cream,SCALES);
    e.ball("neck",[0,.43,.43],[.43,.24,.59],dark,SCALES);
    for (var side of [-1,1]) for (var front of [-1,1]) {
      var z=front>0?.28:-.98, x=side*.66*spread, step=gait(a,.80,side===front?.18:.68,.082);
      var toeY=immersion===1?.05:mix(e.contact(x,z+step.shift)+.04+step.rise,.05,immersion);
      var joint=[side*.62*spread,.155,z-.14+step.shift*.5], toe=[x,toeY,z+step.shift+.20];
      e.rod("thigh-"+side+"-"+front,[side*.36,.29,z],joint,.23,dark,SCALES,.74);
      e.rod("shin-"+side+"-"+front,joint,toe,.145,hide,SCALES,.65);
      e.ball("foot-"+side+"-"+front,toe,[.124,.042,.158],hide,SCALES);
      if (near&&immersion<.86) for (var claw of [-1,0,1]) e.rod("claw-"+side+"-"+front+"-"+claw,
        [x+claw*.071,toeY,z+step.shift+.30],[x+claw*.082,toeY-.014,z+step.shift+.405],.031,cream,{glyph:"/"},.25);
    }
    e.ball("upper-jaw",[0,.42,1.08],[.335,.155,.73],hide,SCALES);
    var gape=a.behavior==="bask"?(.035+Math.sin(time*.75+a.phase)**2*.105):.025;
    e.ball("lower-jaw",[0,.251-gape,1.12],[.307,.086,.65],cream,Object.assign({pitch:-gape*.92},SCALES));
    if (near) e.ball("mouth-gap",[0,.33-gape*.58,1.21],[.268,.018+gape*.33,.51],INK);
    for (var side of [-1,1]) {
      e.ball("brow-"+side,[side*.242,.558,.66],[.138,.115,.24],hide,SCALES);
      e.ball("eye-"+side,[side*.316,.598,.733],[.034,.036,.055],[.66,.58,.24],{glyph:"o"});
      if (near) {
        e.ball("pupil-"+side,[side*.342,.599,.757],[.012,.033,.022],INK,{glyph:"|"});
        e.ball("nostril-"+side,[side*.092,.534,1.667],[.046,.020,.044],INK);
        for (var i=0; i<6; i++) e.rod("tooth-"+side+"-"+i,[side*(.239-i*.012),.338,1+i*.102],
          [side*(.246-i*.012),.274-gape*.22,1.018+i*.103],.048-i*.004,IVORY,{glyph:"v"},.14);
      }
    }
    var tail=[];
    for (var i=0; i<=7; i++) {
      var t=i/7;
      tail.push([Math.sin((a.tailPhase??time*mix(1.1,3.1,immersion))-t*3.9+a.phase)*t*t*mix(.27,.57,immersion),.29-t*.17,-1.36-t*1.93]);
    }
    e.chain("tail",tail,.27,.039,dark,SCALES);
    for (var i=0; i<10; i++) {
      var rear=i>5, t=(i-5)/5, tailSample=tail[Math.max(0,i-5)], ridge=rear?.12*(1-t*.64):.14;
      for (var row of [-1,1]) {
        var x=rear?tailSample[0]+row*.09*(1-t):row*.18, y=rear?tailSample[1]+.19*(1-t*.6):.65;
        var z=rear?tailSample[2]:.28-i*.27;
        e.ball("scute-"+row+"-"+i,[x,y,z],[ridge*.59,ridge*.55,ridge],dark,SCALES);
      }
    }
    if(a.walkPermit){
      var strap=[.64,.37,.16],mount=crocMount();
      e.chain("walk-band",[[-.45,.32,.19],[-.42,.52,.19],[-.23,.654,.20],mount,
        [.23,.654,.20],[.42,.52,.19],[.45,.32,.19]],.085,.085,strap,{material:13,glyph:"-"});
      e.ball("walk-clip",mount,[.052,.033,.044],IVORY,{material:21,glyph:"o"});
    }
  }

  function deer(e,a,time,near) {
    var fur=a.tint, cream=[.65,.55,.39], dark=[.23,.16,.106];
    var crouch=a.behavior==="graze", nod=crouch?-.39:a.stampDepth!=null?-a.stampDepth:.065*Math.sin(time*2.0+a.phase);
    e.ball("body",[0,.87,-.11],[.27,.32,.70],fur,Object.assign({solid:true},COAT));
    e.ball("haunches",[0,.84,-.54],[.251,.29,.32],fur,COAT);
    e.ball("rump-mark",[0,.86,-.711],[.196,.162,.147],cream,COAT);
    e.rod("neck",[0,.89,.335],[0,1.27+nod,.70],.33,fur,COAT,.66);
    e.ball("throat",[0,1.09+nod*.6,.596],[.118,.26,.159],cream,Object.assign({pitch:.53},COAT));
    e.ball("head",[0,1.35+nod,.79],[.14,.183,.256],fur,COAT);
    e.ball("muzzle",[0,1.26+nod,1.00],[.107,.098,.154],cream,COAT);
    e.ball("nose",[0,1.29+nod,1.121],[.084,.047,.056],INK);
    for (var side of [-1,1]) {
      if (a.spotted&&near) {
        for (var i=0;i<7;i++) {
          var z=(i%4-2)*.23-.05,y=1.003+Math.floor(i/4)*.078;
          var x=.27*Math.sqrt(Math.max(.03,1-((z+.11)/.70)**2-((y-.87)/.32)**2));
          e.ball("coat-spot-"+side+"-"+i,[side*(x+.007),y,z],[.018,.036,.049],cream,COAT);
        }
        if(a.tag)e.ball("ear-tag-"+side,[side*.167,1.423+nod,.775],[.032,.056,.016],[.72,.47,.18],{material:21,glyph:"."});
      }
      var earYaw=side*(.52+Math.sin(time*2.8+a.phase)*.12);
      e.ball("ear-"+side,[side*.157,1.50+nod,.714],[.075,.151,.062],fur,Object.assign({yaw:earYaw,roll:side*-.47},COAT));
      if (near) {
        e.ball("eye-"+side,[side*.129,1.398+nod,.888],[.036,.035,.043],INK,{glyph:"o"});
        e.ball("ear-inner-"+side,[side*.164,1.51+nod,.749],[.038,.115,.026],cream,Object.assign({yaw:earYaw,roll:side*-.47},COAT));
      }
      if (a.antlers) {
        var point=[side*.114,1.52+nod,.716], fork=[side*.22,1.81+nod,.59], tip=[side*.36,2.06+nod,.48];
        e.chain("antler-"+side,[point,[side*.16,1.70+nod,.64],fork,tip],.041,.013,cream,{glyph:"/"});
        e.rod("tine-a-"+side,fork,[side*.20,2.018+nod,.72],.045,cream,{glyph:"/"},.22);
        e.rod("tine-b-"+side,[side*.30,1.963+nod,.522],[side*.41,2.108+nod,.56],.040,cream,{glyph:"/"},.21);
      }
      for (var front of [-1,1]) {
        var x=side*.178, z=front>0?.34:-.53, step=a.speed>.025?gait(a,1.06,side===front?.04:.55,.21):{shift:0,rise:0};
        var sole=[x,e.contact(x,z+step.shift)+.054+step.rise,z+step.shift];
        var knee=[x,Math.max(.36,sole[1]+.13),z+step.shift*.48+(front>0?.04:-.17)];
        e.rod("upper-"+side+"-"+front,[x,.83,z],knee,front>0?.120:.164,fur,COAT,.58);
        e.rod("cannon-"+side+"-"+front,knee,sole,.062,fur,COAT,.59);
        e.ball("hoof-"+side+"-"+front,sole,[.058,.054,.088],dark);
      }
    }
    e.ball("tail",[Math.sin(time*4.3+a.phase)*.063,.91,-.785],[.092,.076,.18],cream,COAT);
  }
  function boar(e,a,time,near) {
    var fur=a.tint,light=fur.map(function(c){return c*1.24;}),dark=fur.map(function(c){return c*.61;});
    var skin=a.juvenile?[.38,.258,.197]:[.232,.185,.155],sniff=a.sniff||0;
    var bob=Math.cos(a.travel*8.4)*.014*Math.min(1,a.speed),root=.637+bob;
    e.ball("barrel",[0,root,-.083],[.304,.292,.642],fur,COAT);
    e.ball("withers",[0,root+.087,.313],[.277,.316,.378],fur,COAT);
    e.ball("haunch",[0,root-.022,-.495],[.243,.229,.276],fur,COAT);
    e.ball("chest",[0,root-.17,.32],[.229,.189,.319],dark,COAT);
    var yaw=(a.headTurn||0),neckY=root+.007-sniff*.024;
    function head(p){var x=p[0],z=p[2]-.473,sin=Math.sin(yaw),cos=Math.cos(yaw);
      return [cos*x+sin*z,p[1]+neckY,cos*z-sin*x+.473];}
    var crown=head([0,.043-sniff*.101,.596]),muzzle=head([0,-.143-sniff*.245,.927]);
    var headStyle=Object.assign({yaw:yaw},COAT),noseStyle=Object.assign({yaw:yaw},HIDE);
    e.ball("cheeks",crown,[.214,.221,.252],fur,headStyle);
    e.ball("sloping-nose",head([0,-.056-sniff*.178,.789]),[.134,.132,.251],fur,
      Object.assign({yaw:yaw,pitch:.23+sniff*.23},COAT));
    e.ball("lower-jaw",head([0,-.188-sniff*.22,.812]),[.117,.068,.200],dark,headStyle);
    e.ball("snout-disc",muzzle,[.107,.072,.044],skin,noseStyle);
    for(var side of [-1,1]){
      var twitch=Math.sin(time*3.2+a.phase+side)*.12;
      var base=head([side*.137,.193-sniff*.108,.543]),lip=head([side*.192,.346-sniff*.112,.504+twitch*.05]);
      e.rod("ear-rim-"+side,base,lip,.119,fur,COAT,.28);
      e.ball("ear-outer-"+side,head([side*.166,.246-sniff*.109,.544]),[.060,.111,.038],fur,
        Object.assign({yaw:yaw,roll:side*-.29-twitch},COAT));
      if(near){
        e.ball("ear-lining-"+side,head([side*.167,.245-sniff*.109,.565]),[.038,.071,.025],skin,
          Object.assign({yaw:yaw,roll:side*-.29-twitch},HIDE));
        e.ball("eye-"+side,head([side*.155,.081-sniff*.13,.731]),[.032,.026,.036],INK,noseStyle);
        e.ball("eye-catch-"+side,head([side*.171,.090-sniff*.13,.752]),[.008,.008,.010],IVORY,noseStyle);
        e.ball("nostril-"+side,head([side*.043,-.134-sniff*.245,.967]),[.023,.017,.012],INK,noseStyle);
        if(a.tusk)e.chain("tusk-"+side,[head([side*.093,-.184-sniff*.219,.813]),
          head([side*.128,-.186-sniff*.219,.862]),head([side*.143,-.140-sniff*.219,.894])],.019,.004,IVORY,
          {material:36,glyph:"/"});
      }
      for(var front of [-1,1]){
        var wide=side*(front===1?.156:.149),z=front===1?.395:-.557;
        var step=a.speed>.025?gait(a,.69,side===front?.084:.584,.117):{shift:0,rise:0};
        var at=z+step.shift,sole=e.contact(wide,at)+.044+step.rise;
        var knee=[wide,Math.max(sole+.125,front>0?.322:.293),z+step.shift*.43+(front>0?-.069:.083)];
        e.rod("haunch-"+side+"-"+front,[wide,root-.073,z],knee,front>0?.128:.166,fur,COAT,.64);
        e.rod("cannon-"+side+"-"+front,knee,[wide,sole,at],.064,dark,COAT,.78);
        for(var toe of [-1,1])e.ball("hoof-"+side+"-"+front+"-"+toe,[wide+toe*.019,sole,at+.018],
          [.018,.043,.054],dark,{glyph:"."});
      }
      if(a.juvenile){
        for(var row=0;row<4;row++){
          var dy=.041+row*.059,points=[];
          for(var i=0;i<=9;i++){
            var z=-.602+i*.120,y=dy+.011*Math.sin(z*7.0+row*1.32);
            var x=.304*Math.sqrt(Math.max(.01,1-((z+.083)/.642)**2-(y/.292)**2));
            points.push([side*(x+.008),root+y,z]);
          }
          for(var i=1;i<points.length;i++)e.rod("juvenile-band-"+side+"-"+row+"-"+i,points[i-1],points[i],
            row%2?.037:.041,dark,{material:38,glyph:"-"},.96);
        }
      }
    }
    if(near&&!a.juvenile)for(var i=0;i<12;i++){
      var z=-.42+i*.080,y=root+.273+.042*Math.sin(i*Math.PI/20);
      e.rod("ridge-bristle-"+i,[.026*Math.sin(i),y,z],[.026*Math.sin(i+.5),y+.059,z-.058],.019,light,COAT,.27);
    }
    var swing=Math.sin(time*5.1+a.phase)*.041;
    e.chain("tail",[[0,root+.081,-.734],[swing*.4,root+.035,-.828],[swing,root-.049,-.889],
      [swing*.9,root-.098,-.897]],.028,.014,dark,COAT);
  }

  function macaque(e,a,time,near){
    var fur=a.tint,inner=[.549,.381,.305],skin=[.605,.418,.355],dark=fur.map(function(c){return c*.65;});
    var seated=a.groom||0,bob=.015*Math.min(1,a.speed)*Math.sin(a.travel*17+a.phase);
    var root=.417+bob,shoulder=root+.036+seated*.145,faceY=shoulder+.108+seated*.043,faceZ=.268-seated*.103;
    var yaw=a.headTurn||0;
    function look(x,y,z){return [x*Math.cos(yaw)+z*Math.sin(yaw),faceY+y,faceZ-x*Math.sin(yaw)+z*Math.cos(yaw)];}
    e.ball("torso",[0,root+.053*seated,-.096],[.151,.163,.291],fur,Object.assign({pitch:-seated*.49},COAT));
    e.ball("rump",[0,root-.035-seated*.057,-.287],[.149,.13,.15],fur,COAT);
    e.ball("chest-bib",[0,shoulder-.069,.096],[.134,.155,.128],a.tint.map(function(c){return c*1.24;}),COAT);
    e.ball("skull",look(0,.029,-.009),[.113,.112,.127],fur,Object.assign({yaw:yaw},COAT));
    e.ball("face-mask",look(0,.005,.073),[.088,.087,.071],skin,Object.assign({yaw:yaw},HIDE));
    e.ball("muzzle",look(0,-.051,.124),[.064,.042,.055],inner,Object.assign({yaw:yaw},HIDE));
    for(var side of [-1,1]){
      e.ball("ear-"+side,look(side*.108,.011,-.021),[.036,.047,.026],fur,COAT);
      if(near){
        e.ball("ear-cup-"+side,look(side*.119,.013,-.004),[.022,.028,.013],inner,HIDE);
        e.ball("brow-"+side,look(side*.044,.039,.128),[.044,.016,.020],dark,COAT);
        e.ball("eye-"+side,look(side*.041,.025,.141),[.017,.014,.010],INK);
        e.ball("eye-spark-"+side,look(side*.045,.029,.149),[.005,.005,.004],IVORY);
        e.ball("nostril-"+side,look(side*.019,-.028,.170),[.011,.008,.006],INK);
      }
      for(var front of [-1,1]){
        var x=side*(front>0?.097:.115),z=front>0?.171:-.243;
        var step=a.speed>.024?gait(a,.51,side===front?.041:.559,.082):{shift:0,rise:0};
        var footZ=z+step.shift+(seated*(front>0?-.018:.143));
        var ground=[x,e.contact(x,footZ)+.025+step.rise,footZ];
        var joint=[x+side*.025,front>0?.271:.245,z+step.shift*.25+(front===1?-.064:.085)];
        if(front>0&&seated>.001){
          var paw=look(side*.076,-.105+.080*Math.sin(time*4.2+side),.085);
          ground=ground.map(function(v,j){return mix(v,paw[j],seated*.97);});
          joint=[side*(.122+seated*.039),mix(.271,.389,seated),mix(joint[2],.064,seated)];
        }
        var hip=[x,front===1?shoulder:root-.036,z];
        if(near)e.ball("joint-"+side+"-"+front,joint,[.052,.059,.053],fur,COAT);
        e.rod("upper-"+side+"-"+front,hip,joint,front>0?.094:.124,fur,COAT,.62);
        e.rod("lower-"+side+"-"+front,joint,ground,.060,fur,COAT,.68);
        e.ball("palm-"+side+"-"+front,ground,[.045,.026,.066],inner,HIDE);
        if(near){
          for(var i=0;i<4;i++){
            var spread=(i-1.5)*.019,length=.052-Math.abs(i-1.5)*.007;
            e.rod("digit-"+side+"-"+front+"-"+i,[ground[0]+spread,ground[1]-.010,ground[2]+.021],
              [ground[0]+spread*1.17,ground[1]-.017,ground[2]+.021+length],.013,inner,HIDE,.48);
          }
          e.rod("opposable-digit-"+side+"-"+front,[ground[0]-side*.021,ground[1]-.009,ground[2]-.017],
            [ground[0]-side*.058,ground[1]-.016,ground[2]+.027],.019,inner,HIDE,.60);
        }
      }
    }
    if(near)e.rod("mouth-line",look(-.032,-.067,.164),look(.033,-.067,.164),.009,INK,HIDE,.92);
    var sway=Math.sin(time*2.7+a.phase)*.046;
    e.chain("tail",[[0,root+.008,-.346],[sway*.28,root+.048,-.431],
      [sway*.73,root+.020,-.517],[sway,root-.023,-.597],[sway*1.16,root-.070,-.646]],.044,.014,fur,COAT);
  }
  function capybara(e,a,time,near){
    var coat=a.tint, nose=[.257,.217,.174], dark=coat.map(function(c){return c*.72;});
    var ash=coat.map(function(c){return c*.88;});
    var float=a.float||0,rest=a.rest||0,graze=a.graze||0;
    var breathe=.006*Math.sin(time*3.67+a.phase),bob=.018*Math.sin(a.travel*13)*(1-float)*Math.min(1,a.speed);
    var body=.341-rest*.125+bob+breathe,headDrop=.200*graze+.108*rest;
    e.ball("barrel",[0,body,-.124],[.248,.233,.429],coat,COAT);
    e.ball("raised-rump",[0,body+.031,-.353],[.231,.246,.209],ash,COAT);
    e.ball("chest",[0,body-.021,.233],[.195,.208,.207],coat,COAT);
    e.ball("cheek-bib",[0,body+.017,.357],[.159,.147,.155],ash,COAT);
    var neckY=body+.123-headDrop+.034*float,neckZ=.398+.085*graze;
    var turn=rest*.045+Math.sin(time*1.70+a.phase)*.075*(1-float)*(1-graze);
    var cos=Math.cos(turn),sin=Math.sin(turn);
    function face(x,y,z){return [x*cos+z*sin,neckY+y,neckZ-x*sin+z*cos];}
    e.ball("head",face(0,.01,.064),[.139,.158,.205],coat,Object.assign({pitch:graze*.24,yaw:turn},COAT));
    e.ball("broad-muzzle",face(0,-.028,.195),[.105,.109,.105],dark,HIDE);
    e.ball("upper-nose",face(0,.005,.256),[.072,.066,.037],nose,HIDE);
    e.ball("split-lip",face(0,-.087+.006*graze*Math.sin(time*11),.213),[.080,.040,.071],ash,HIDE);
    for(var side of [-1,1]){
      var ear=.013*Math.sin(time*5.5+a.phase+side*.94);
      e.ball("round-ear-"+side,face(side*.105,.148+ear,-.064),[.032,.050,.020],dark,COAT);
      if(near){
        var blink=Math.max(.19,1-(Math.cos(time*1.25+a.phase)**16)*.75-rest*.74);
        e.ball("ear-fold-"+side,face(side*.108,.154+ear,-.045),[.021,.029,.011],nose,HIDE);
        e.ball("brow-"+side,face(side*.113,.081,.127),[.028,.022,.029],ash,COAT);
        e.ball("eye-"+side,face(side*.125,.069,.139),[.015,.014*blink,.017],INK);
        if(rest<.82)e.ball("eye-shine-"+side,face(side*.137,.074,.140),[.004,.003,.004],IVORY);
        e.ball("high-nostril-"+side,face(side*.050,.027,.290),[.013,.008,.007],INK,HIDE);
        e.rod("mouth-line-"+side,face(side*.079,-.069,.211),face(side*.033,-.079,.278),.009,nose,HIDE,.64);
      }
      for(var front of [-1,1]){
        var x=side*(front===1?.123:.153),z=front===1?.279:-.338;
        var stride=gait(a,.445,side===front?.08:.58,.058);
        var mobile=Math.min(1,a.speed*4.7);
        var paddle=Math.sin(time*9.7+a.phase+side*1.7+front*.81);
        var footZ=z+stride.shift*mobile*(1-float)+paddle*.115*float+rest*.059;
        var footX=x+side*(float*.043+rest*.072);
        var planted=e.contact(footX,footZ)+.029+stride.rise*mobile;
        var foot=[footX,mix(planted,.11+.079*paddle,float),footZ];
        var knee=[x+side*.010,body-.164,footZ+(front===1?-.052:.083)];
        var hip=[x,body-.058,z];
        e.ball("leg-haunch-"+side+"-"+front,hip,[.085,.120,.093],coat,COAT);
        e.rod("leg-upper-"+side+"-"+front,hip,knee,front===1?.102:.130,coat,COAT,.67);
        e.rod("leg-lower-"+side+"-"+front,knee,foot,.066,dark,COAT,.72);
        e.ball("webbed-paw-"+side+"-"+front,[foot[0],foot[1]-.004,foot[2]+.020],[.050,.026,.067],nose,HIDE);
        if(near){
          var toes=front===1?4:3;
          for(var toe=0;toe<toes;toe++){
            var t=toe-(toes-1)*.5,along=.017*t;
            e.ball("toe-"+side+"-"+front+"-"+toe,[foot[0]+along,foot[1]-.014,foot[2]+.071-Math.abs(t)*.007],
              [.013,.012,.022],dark,HIDE);
          }
        }
      }
    }
  }
  var models={elephant:elephant,crocodile:crocodile,deer:deer,boar:boar,macaque:macaque,capybara:capybara};
  function draw(b,animal,time,distance,ground) {
    b.site(animal.id,animal.name,animal.x,animal.z,"由栖地高程、实际行进距离和姿态共同驱动的动物",function(b) {
      models[animal.species](new Form(b,animal,ground),animal,time,distance<135);
    },{kind:"animal"});
  }
  function crocMount(){return [0,.716,.20];}
  function crocClip(animal){
    var q=new Form(null,animal,null).point(crocMount());return [animal.x+q[0],q[1],animal.z+q[2]];
  }
  return Object.freeze({draw:draw,crocClip:crocClip});
});
