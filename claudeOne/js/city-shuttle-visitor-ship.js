/* First-contact craft. The meadow gauge deck remains usable before and after landing. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleVisitorShip=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var TAU=Math.PI*2,DECK=1.22,THRESHOLD=12.10,TOE=21;
  var METAL={material:21,solid:false,wx:1.20,wy:.62},CERAMIC={material:22,solid:false,wx:1.24,wy:.84};
  var LIGHT={material:6,solid:false,emission:1.18},GLASS={material:16,solid:true},CLOTH={material:13,solid:false};
  var STATIC_STONE={material:24,solid:true,wx:1.4,wy:1.2};
  var FRAME=[.136,.197,.224],SILVER=[.388,.487,.500],PLATE=[.322,.390,.411];
  var PANEL=[.169,.251,.274],DARK=[.077,.113,.124],WIRE=[.316,.489,.490];
  var AQUA=[.239,.805,.759],SOFTAQUA=[.379,.667,.615],AMBER=[.865,.544,.261],WARM=[.853,.744,.540];
  var GREY=[.357,.395,.381],CHALK=[.559,.569,.521];

  function clamp(t){return Math.max(0,Math.min(1,t));}
  function point(anchor,local){
    var [x,y,z]=local,c=Math.cos(anchor.yaw||0),s=Math.sin(anchor.yaw||0);
    return {x:anchor.x+x*c+z*s,y:anchor.y+y,z:anchor.z-x*s+z*c};
  }
  function localTo(anchor,world){
    var dx=world.x-anchor.x,dz=world.z-anchor.z,c=Math.cos(anchor.yaw||0),s=Math.sin(anchor.yaw||0);
    return [dx*c-dz*s,world.y-anchor.y,dx*s+dz*c];
  }
  function targets(site){
    var anchor=site.ship;
    return {
      ramp:{...point(anchor,[0,0,TOE]),yaw:anchor.yaw,pitch:0},
      entry:{...point(anchor,[0,DECK,9.4]),yaw:anchor.yaw,pitch:0},
      console:point(anchor,[1.68,DECK+1.52,-7.02]),
      specimen:point(anchor,[-2.1,DECK+1.51,.60])
    };
  }
  function contains(site,p){
    if(!p||!site?.ship)return false;
    var [x,y,z]=localTo(site.ship,p);
    return Math.abs(x)<7.05&&y>=DECK-.15&&y<=4.99&&z>=-11.25&&z<=12.05;
  }

  // Builder sites own the positional origin; every part below is described in ship coordinates.
  function insert(b,anchor,offset){
    var yaw=anchor.yaw||0,origin={x:0,y:anchor.y+offset,z:0,yaw:yaw};
    function p(v){var q=point(origin,v);return [q.x,q.y,q.z];}
    return {
      part:function(id,at,w,h,d,tint,opts){b.part(id,...p(at),w,h,d,tint,{...opts,yaw:yaw+(opts?.yaw||0)});},
      ball:function(id,at,rx,ry,rz,tint,opts){b.ball(id,...p(at),rx,ry,rz,tint,{...opts,yaw:yaw+(opts?.yaw||0)});},
      disc:function(id,at,rx,h,rz,tint,opts){b.cylinder(id,...p(at),rx,h,rz,tint,{...opts,yaw:yaw+(opts?.yaw||0)});},
      beam:function(id,a,c,w,tint,opts){b.beam(id,p(a),p(c),w,tint,opts);},
      quad:function(id,a,c,d,e,tint,opts){
        var [pa,pc,pd,pe]=[p(a),p(c),p(d),p(e)];
        b.triangle(id+"-a",[pa,pc,pd],tint,opts);
        b.triangle(id+"-b",[pa,pd,pe],tint,opts);
      },
      text:function(id,word,at,tint,size,turn){b.text(id,word,...p(at),tint,size,{yaw:yaw+(turn||0)});}
    };
  }
  function rampTop(z){return DECK*clamp((TOE-z)/(TOE-THRESHOLD));}
  function rampFace(e,id,left,right,back,front,lift,tint,opts){
    e.quad(id,[left,rampTop(back)+lift,back],[left,rampTop(front)+lift,front],
      [right,rampTop(front)+lift,front],[right,rampTop(back)+lift,back],tint,opts);
  }
  function author(b,site){
    var anchor=site.ship;
    b.site("visitor-survey-platform","湿地水尺台",anchor.x,anchor.z,"雨量站旁的低水尺台和检修坡。",function(){
      var e=insert(b,anchor,0);
      e.part("concrete-measuring-deck",[0,DECK-.46,.57],14.10,.92,23.09,GREY,STATIC_STONE);
      for(var i=0;i<9;i++){
        var a=THRESHOLD+(TOE-THRESHOLD)*i/9,c=THRESHOLD+(TOE-THRESHOLD)*(i+1)/9;
        rampFace(e,"incline-"+i,-1.91,1.91,a,c,0,i%2?GREY:[.392,.424,.404],STATIC_STONE);
        if(i>0)rampFace(e,"ramp-wear-line-"+i,-1.82,1.82,a,a+.032,.008,[.463,.477,.448],{...STATIC_STONE,solid:false});
        for(var sign of [-1,1]){
          var x=sign*1.91;
          e.quad("incline-edge-"+sign+"-"+i,[x,-.04,a],[x,-.04,c],[x,rampTop(c)+.018,c],
            [x,rampTop(a)+.018,a],GREY,{...STATIC_STONE,solid:false});
        }
      }
      for(var sign of [-1,1]){
        e.part("tapered-drainage-edge-"+sign,[sign*6.98,DECK-.135,.55],.08,.18,22.85,CHALK,{...STATIC_STONE,solid:false});
        for(var k=0;k<16;k++){
          var z=-10.62+k*1.46;
          e.part("expansion-joint-"+sign+"-"+k,[sign*3.63,DECK+.004,z],6.57,.009,.027,DARK,{...STATIC_STONE,solid:false});
        }
      }
      for(var z of [-10.78,11.98])for(var x of [-5.88,5.88])
        e.part("survey-bolt-"+x+"-"+z,[x,DECK+.015,z],.14,.03,.14,SILVER,METAL);
    });
  }
  function circle(level,a){
    var rib=1+.018*Math.cos(a*8+.20);
    return [Math.sin(a)*level[0]*rib,level[2],Math.cos(a)*level[1]*rib];
  }
  var SHAPE=[
    [9.44,8.85,.42],[13.82,12.19,.92],[15.17,13.71,1.67],[15.48,14.10,2.38],
    [14.84,13.37,3.19],[12.34,11.58,4.48],[8.89,8.62,5.78],[5.38,5.08,6.66],[2.10,2.15,7.16]
  ];
  function hull(e,time,open,near,signal){
    var sectors=32;
    for(var j=0;j<sectors;j++){
      var a=(j-.5)*TAU/sectors,c=(j+.5)*TAU/sectors;
      var portal=j===0||j===1||j===sectors-1;
      for(var l=0;l<SHAPE.length-1;l++){
        // Cut the nose around the rectangular hatch rather than placing a black decal over it.
        if(portal&&l<5)continue;
        var a0=circle(SHAPE[l],a),a1=circle(SHAPE[l],c),b0=circle(SHAPE[l+1],a),b1=circle(SHAPE[l+1],c);
        var tint=l===2?DARK:l===4?SILVER:PLATE;
        var shade=(j%4===0?.83:1)+.035*((j+l)%4);
        e.quad("hull-shell-"+l+"-"+j,a0,a1,b1,b0,tint.map(function(color){return color*shade;}),l===2?METAL:CERAMIC);
        if(!near||j%2!==0||(l!==1&&l!==4&&l!==6))continue;
        e.beam("rib-etched-seam-"+l+"-"+j,a0,b0,.039,FRAME,METAL);
      }
      var base=circle(SHAPE[SHAPE.length-1],a),next=circle(SHAPE[SHAPE.length-1],c);
      e.quad("apex-tile-"+j,[base[0]*.53,7.30,base[2]*.53],base,next,[next[0]*.53,7.30,next[2]*.53],SILVER,METAL);
      if(portal)continue;
      var vent=circle([14.71,13.35,2.40],j*TAU/sectors);
      e.part("rim-band-housing-"+j,vent,.92,.24,.17,DARK,{...METAL,yaw:j*TAU/sectors});
      var progress=(j*.101-time*.61)%1,bright=.6+.32*Math.cos(progress*TAU);
      e.part("rim-band-ice-"+j,[vent[0]*1.006,vent[1]+.004,vent[2]*1.006],
        .68,.086,.12,j%8===0?AMBER:AQUA,{...LIGHT,emission:bright,yaw:j*TAU/sectors});
    }
    e.disc("central-cap",[0,7.27,0],1.11,.17,1.12,PANEL,METAL);
    e.disc("aperture-crest",[0,7.39,0],.72,.13,.72,AQUA,LIGHT);
    if(!near)return;
    for(var k=0;k<4;k++){
      var a=(k+.5)*Math.PI/2;
      var [x,y,z]=circle([10.8,9.96,.32],a);
      e.disc("hydraulic-foot-"+k,[x,.15,z],.86,.28,.76,FRAME,METAL);
      e.beam("landing-strut-"+k,[x,.31,z],[x*.83,1.46,z*.83],.32,SILVER,METAL);
      e.disc("landing-bell-"+k,[x*.81,1.11,z*.81],.43,.29,.40,WIRE,METAL);
    }
    e.part("portal-lintel",[0,4.42,11.78],7.80,.69,1.84,FRAME,CERAMIC);
    e.part("portal-forehead-glow",[0,4.13,12.77],3.20,.085,.064,AQUA,LIGHT);
    for(var sign of [-1,1]){
      e.part("airlock-bevel-"+sign,[sign*2.84,2.64,12.49],1.95,2.84,1.42,PLATE,{...METAL,yaw:sign*.28});
      e.part("airlock-column-"+sign,[sign*1.89,2.66,11.82],.39,2.91,.69,FRAME,{...METAL,solid:open});
      e.part("airlock-edge-light-"+sign,[sign*1.77,2.76,12.17],.078,2.62,.114,signal?AMBER:AQUA,LIGHT);
      e.part("door-rail-"+sign,[sign*2.79,2.58,11.45],1.43,2.52,.89,DARK,METAL);
    }
    e.text("enamel-airlock-lettering","INTAKE 07",[0,4.47,12.735],WARM,.153,0);
  }
  function gangway(e,doors,active){
    for(var i=0;i<12;i++){
      var a=THRESHOLD+(TOE-THRESHOLD)*i/12,c=THRESHOLD+(TOE-THRESHOLD)*(i+1)/12;
      rampFace(e,"gangway-tread-"+i,-1.84,1.84,a,c,.022,i%2?PANEL:FRAME,METAL);
      for(var side of [-1,1]){
        var x=side*1.70;
        var width=.11;
        rampFace(e,"gangway-amber-edge-"+i+"-"+side,x-width,x+width,a+.045,c-.048,.031,AMBER,{...LIGHT,emission:.81});
      }
    }
    for(var side of [-1,1]){
      var toe=[side*1.92,.74,20.31],inner=[side*1.92,DECK+.74,12.05];
      e.beam("boarding-handrail-"+side,toe,inner,.092,WIRE,METAL);
      for(var i=0;i<5;i++){
        var z=12.25+i*1.88;
        e.beam("handrail-stem-"+side+"-"+i,[side*1.92,rampTop(z)+.03,z],
          [side*1.92,rampTop(z)+.74,z],.065,SILVER,METAL);
      }
      var width=1.71,slot=side*(.85+1.69*doors);
      e.part("airlock-shutter-"+side,[slot,2.638,11.87],width,2.78,.34,DARK,{...CERAMIC,solid:active});
      e.part("airlock-shutter-rib-"+side,[slot,2.70,12.062],width*.73,.047,.033,AMBER,LIGHT);
      e.part("airlock-shutter-trim-"+side,[slot-side*.73,2.64,12.071],.075,2.56,.048,SILVER,METAL);
    }
  }
  function floor(e,solid){
    e.part("ion-floor-surface",[0,DECK+.028,.63],13.91,.044,22.75,PANEL,CERAMIC);
    e.part("walkway-blue-bay",[0,DECK+.054,1.59],3.37,.013,20.75,[.162,.253,.279],CERAMIC);
    e.part("aft-bulkhead",[0,3.10,-10.89],13.84,3.78,.36,FRAME,{...METAL,solid:solid});
    e.part("cabin-lid",[0,4.80,.42],13.94,.57,22.67,DARK,{...CERAMIC,solid:solid});
    for(var side of [-1,1]){
      var x=side*6.90;
      e.part("cabin-long-wall-"+side,[x,3.08,.68],.29,3.79,22.44,FRAME,{...METAL,solid:solid});
      e.part("cabin-front-shoulder-"+side,[side*4.48,2.87,11.79],4.72,3.32,.34,FRAME,{...METAL,solid:solid});
      e.part("low-wall-baffle-"+side,[x-side*.144,1.72,.68],.10,.46,22.28,PLATE,CERAMIC);
      e.part("cabin-ceiling-guide-"+side,[side*1.82,4.52,.56],.088,.086,21.98,AQUA,LIGHT);
      for(var i=0;i<9;i++){
        var z=-9.6+i*2.56;
        e.part("ceiling-sparse-rib-"+side+"-"+i,[side*4.56,4.51,z],4.82,.172,.37,PLATE,METAL);
        e.part("runway-track-"+side+"-"+i,[side*1.84,DECK+.054,z],.058,.028,1.66,AQUA,{...LIGHT,emission:.73});
        e.part("runway-notch-"+side+"-"+i,[side*1.15,DECK+.052,z+.62],.13,.012,.28,WIRE,METAL);
        e.part("wall-frieze-"+side+"-"+i,[x-side*.19,3.30,z],.09,1.74,2.21,PANEL,CERAMIC);
        if(i%2===0)e.part("lounge-lamp-"+side+"-"+i,[side*5.22,4.36,z],.17,.15,.49,SOFTAQUA,
          {...LIGHT,emission:2.12,parameter:9.8});
      }
    }
    e.part("main-aisle-light-near",[0,4.38,6.50],.24,.16,.86,[.56,.79,.78],{...LIGHT,emission:2.18,parameter:13.5});
    e.part("main-aisle-light-far",[0,4.38,-3.30],.24,.16,.86,[.56,.79,.78],{...LIGHT,emission:2.16,parameter:13.5});
  }
  function cow(e,time,quiet){
    var x=-4.69,z=-.19,base=DECK+.10;
    var breathing=quiet?0:Math.sin(time*2.45)*.014;
    var nod=quiet?0:Math.sin(time*1.62)*.042;
    var cream=[.774,.744,.663],dark=[.144,.131,.118],hide=[.613,.488,.387],muzzle=[.541,.349,.308];
    var fur={material:38,solid:false,wx:.18,wy:.24},skin={material:28,solid:false};
    e.ball("animal-barrel",[x,base+.94,z],.508,.54+breathing,.97,cream,fur);
    e.ball("animal-shoulders",[x,base+1.00,z+.62],.403,.46,.58,dark,fur);
    e.ball("animal-haunch",[x,base+.93,z-.71],.421,.473,.51,cream,fur);
    e.ball("animal-flank-ink-left",[x-.355,base+1.027,z-.39],.173,.342,.52,dark,fur);
    e.ball("animal-flank-ink-right",[x+.382,base+.98,z-.51],.134,.252,.46,dark,fur);
    e.ball("animal-spine",[x+.10,base+1.32,z+.11],.243,.161,.54,dark,fur);
    for(var side of [-1,1]){
      for(var front of [-1,1]){
        var at=x+.275*side,d=z+front*.63;
        var key=side+"-"+front;
        e.ball("animal-leg-upper-"+key,[at,base+.59,d],.163,.36,.161,front>0?dark:cream,fur);
        e.beam("animal-shank-"+key,[at,base+.55,d],[at+side*.025,base+.12,d-.037],.185,cream,fur);
        e.ball("animal-hoof-"+key,[at+side*.024,base+.069,d-.022],.107,.067,.133,dark,CLOTH);
      }
      e.ball("animal-udder-teat-"+side,[x+.12*side,base+.49,z-.73],.043,.075,.062,muzzle,skin);
    }
    e.ball("animal-udder",[x,base+.57,z-.70],.225,.125,.244,muzzle,skin);
    e.ball("animal-neck",[x,base+1.105,z+.93],.287,.405,.43,hide,{...fur,pitch:-.24});
    e.ball("animal-head",[x,base+1.21+nod,z+1.26],.307,.313,.36,dark,fur);
    e.ball("animal-face-blaze",[x+.015,base+1.33+nod,z+1.49],.139,.231,.132,cream,fur);
    e.ball("animal-muzzle",[x,base+1.066+nod,z+1.545],.279,.141,.161,muzzle,skin);
    for(var s of [-1,1]){
      e.ball("animal-ear-"+s,[x+s*.342,base+1.376+nod,z+1.20],.19,.093,.115,dark,{...fur,roll:s*.29});
      e.ball("animal-ear-inner-"+s,[x+s*.36,base+1.384+nod,z+1.275],.12,.059,.051,muzzle,{...skin,roll:s*.24});
      e.beam("animal-horn-"+s,[x+s*.19,base+1.45+nod,z+1.27],[x+s*.28,base+1.59+nod,z+1.242],.076,WARM,METAL);
      e.ball("animal-eye-"+s,[x+s*.236,base+1.293+nod,z+1.491],.042,.039,.036,[.035,.032,.030],METAL);
      e.ball("animal-pupil-reflection-"+s,[x+s*.229,base+1.305+nod,z+1.518],.013,.012,.010,CHALK,METAL);
      e.ball("animal-nostril-"+s,[x+s*.118,base+1.087+nod,z+1.679],.053,.033,.015,dark,skin);
    }
    var tail=quiet?0:.16*Math.sin(time*2.21);
    e.beam("animal-tail-base",[x,base+1.14,z-1.11],[x+tail*.3,base+.87,z-1.31],.084,hide,fur);
    e.beam("animal-tail-tip",[x+tail*.3,base+.87,z-1.31],[x+tail,base+.58,z-1.45],.066,dark,fur);
    e.ball("animal-tail-tuft",[x+tail,base+.545,z-1.46],.094,.111,.07,dark,fur);
    e.part("animal-ear-tag",[x+.402,base+1.274+nod,z+1.319],.061,.103,.030,AMBER,METAL);
  }
  function specimen(e,time,quiet,solid){
    e.part("specimen-habitat-rubber",[ -4.44,DECK+.095,.28],4.24,.12,5.95,[.216,.273,.179],{material:40,solid:false});
    for(var end of [-1,1]){
      e.part("specimen-end-"+end,[-4.37,2.73,.29+end*3.04],4.73,2.93,.16,[.288,.507,.480],{...GLASS,solid:solid});
      e.part("tank-end-jamb-"+end,[-2.035,2.73,.29+end*3.04],.15,3.05,.15,PLATE,{...METAL,solid:solid});
      e.part("tank-ledge-"+end,[-4.36,2.12,.29+end*2.99],4.04,.12,.11,WIRE,METAL);
    }
    e.part("observation-glass",[-2.04,2.76,.28],.063,2.86,6.06,[.233,.475,.463],{...GLASS,solid:solid});
    e.part("specimen-front-sill",[-2.04,DECK+.18,.28],.22,.31,6.16,DARK,{...METAL,solid:solid});
    e.part("specimen-ceiling-joint",[-2.04,4.22,.28],.26,.21,6.24,SILVER,METAL);
    e.part("specimen-ceiling-glow",[-2.03,4.126,.28],.085,.041,5.52,SOFTAQUA,LIGHT);
    e.part("specimen-aft-light",[-4.67,4.26,-1.41],.29,.13,.79,[.59,.84,.73],{...LIGHT,emission:2.16,parameter:8.5});
    e.part("specimen-feeder-base",[-5.65,DECK+.34,2.27],1.32,.52,.57,DARK,METAL);
    e.part("specimen-feeder-tub",[-5.65,DECK+.65,2.27],1.40,.14,.64,WIRE,METAL);
    for(var i=0;i<8;i++){
      var x=-5.65+(i-3.5)*.14,z=2.26+Math.sin(i*14.31)*.145;
      e.beam("specimen-forage-"+i,[x,DECK+.731,z-.09],[x+.055,DECK+.746,z+.16],.023,WARM,METAL);
    }
    e.part("specimen-plate",[-1.995,3.86,.45],.08,.36,1.84,PANEL,METAL);
    e.text("specimen-label","BOV-01",[-1.933,3.85,.45],WARM,.17,Math.PI/2);
    e.text("specimen-sample-legend","GRASS IN / PING OUT",[-1.932,3.58,.44],SOFTAQUA,.084,Math.PI/2);
    cow(e,time,quiet);
  }
  function equipment(e,pulse,solid){
    var racks=[[3.0,7.9],[4.53,7.9],[5.88,7.9],[5.88,5.98],[5.88,-4.91],[5.88,-7.31]];
    for(var i=0;i<racks.length;i++){
      var [x,z]=racks[i];
      e.part("avionics-frame-"+i,[x,2.62,z],1.13,2.69,1.13,PLATE,{...CERAMIC,solid:solid});
      e.part("avionics-well-"+i,[x,2.64,z+.572],.91,2.42,.051,DARK,METAL);
      for(var k=0;k<5;k++){
        var y=1.76+k*.36;
        e.part("avionics-louver-"+i+"-"+k,[x,y,z+.618],.80,.14,.11,WIRE,METAL);
        e.part("avionics-status-"+i+"-"+k,[x-.327,y,z+.693],.061,.058,.022,k%3===0?AMBER:AQUA,
          {...LIGHT,emission:.70+.4*pulse});
      }
    }
    for(var j=0;j<3;j++){
      var z=5.17-j*2.07;
      e.beam("right-bulkhead-umbilical-"+j,[6.64,1.37,z],[6.64,4.12,z-.29],.115,WIRE,METAL);
      e.beam("right-bulkhead-harness-"+j,[6.49,1.42,z+.07],[6.49,4.37,z-.19],.065,AMBER,METAL);
    }
    e.part("quarantine-table",[4.73,1.76,1.23],2.94,1.04,3.07,PANEL,{...METAL,solid:solid});
    e.part("lab-table-cover",[4.73,2.329,1.23],3.13,.13,3.27,SILVER,CERAMIC);
    for(var b=0;b<4;b++){
      var x=3.63+b*.67,z=1.41+Math.cos(b*1.7)*.43;
      e.disc("lab-sample-seat-"+b,[x,2.412,z],.196,.047,.196,FRAME,METAL);
      e.disc("lab-sample-chamber-"+b,[x,2.59,z],.130,.294,.130,[.287,.430,.416],{...GLASS,solid:false});
      e.ball("lab-sample-"+b,[x,2.55,z],.062,.091,.061,b%2?WARM:AQUA,LIGHT);
    }
    e.text("lab-caption","SOIL / HAY / STATIC",[4.80,2.20,2.89],WARM,.141,0);
  }
  function orbitalLine(e,id,center,scale,width,tilt,time,tint){
    var prior=null;
    for(var j=0;j<=32;j++){
      var a=j*TAU/32+time,z=Math.sin(a)*scale;
      var p=[center[0]+Math.cos(a)*scale,center[1]+z*Math.sin(tilt),center[2]+z*Math.cos(tilt)];
      if(prior)e.beam(id+"-"+j,prior,p,width,tint,{...LIGHT,emission:.76});
      prior=p;
    }
  }
  function communication(e,time,reply,quiet,solid){
    var x=1.68,z=-8.20;
    e.part("comms-console-body",[x,1.708,z],2.32,.97,.99,PANEL,{...METAL,solid:solid});
    e.part("comms-console-top",[x,2.207,z],2.40,.13,1.041,SILVER,{...METAL,pitch:.16,solid:solid});
    e.part("comms-console-glass-front",[x,2.459,z-.298],2.18,.50,.101,[.144,.389,.409],{...METAL,pitch:.19});
    e.text("comms-console-cap",reply?"UPLINK  ACK":"HOME ARRAY",[x,2.507,z-.218],reply?AMBER:AQUA,.162,0);
    e.text("comms-console-caption","CLOCK  +200Y",[x,2.299,z+.256],SOFTAQUA,.091,0);
    for(var i=0;i<9;i++){
      var p=x-.89+i*.187;
      e.part("weighted-selector-"+i,[p,2.31,z+.36],.097,.065,.107,i===6?WARM:PLATE,METAL);
      e.part("weighted-selector-light-"+i,[p,2.348,z+.41],.068,.016,.049,i===6?AMBER:AQUA,LIGHT);
    }
    var centre=[x,3.50,-9.62],rot=quiet?0:time*.27;
    e.disc("hologram-recess",[x,DECK+.144,-9.62],1.35,.226,1.05,DARK,METAL);
    e.disc("hologram-lumen",[x,DECK+.270,-9.62],1.21,.065,.95,AQUA,LIGHT);
    e.ball("hologram-atmosphere",centre,.66,.66,.66,[.302,.622,.524],{...GLASS,solid:false});
    orbitalLine(e,"planet-orbit-low",centre,1.03,.022,.22,rot,AQUA);
    orbitalLine(e,"planet-orbit-high",centre,.91,.014,-.72,rot*.84,reply?AMBER:SOFTAQUA);
    orbitalLine(e,"planet-orbit-axis",centre,.60,.016,1.42,-rot*.62,AQUA);
    for(var k=0;k<5;k++){
      var a=rot*1.4+k*TAU/5,offset=.72+k*.056;
      var p=[centre[0]+Math.cos(a)*offset,centre[1]+Math.sin(a)*.25,centre[2]+Math.sin(a)*offset];
      e.ball("star-chart-contact-"+k,p,.051,.051,.051,k===4?AMBER:AQUA,LIGHT);
    }
    e.part("aft-indirect-emitter",[-3.50,4.42,-8.93],.21,.13,.67,[.703,.746,.634],
      {...LIGHT,emission:2.13,parameter:10.4});
    e.part("aft-caption-panel",[-2.46,3.26,-10.656],4.51,.85,.063,PANEL,METAL);
    e.text("aft-caption","LINGUISTIC RECORD",[-2.46,3.39,-10.490],WARM,.213,0);
    e.text("aft-caption-sub","CULTURE / WEATHER / MILK",[-2.47,2.99,-10.491],AQUA,.129,0);
  }

  function draw(b,site,state,eye){
    if(!site?.ship||!state?.active)return;
    var anchor=site.ship,d=Math.hypot(eye[0]-anchor.x,eye[2]-anchor.z);
    if(d>1200)return;
    var time=Number.isFinite(state.time)?state.time:0;
    var quiet=state.reducedMotion===true,near=d<165,landed=clamp(state.settle??1);
    var height=(1-landed)*29+clamp(state.departure??0)*49;
    // Register collision with the actual render pose after touchdown and remove it for departure.
    var resting=height<.018,open=resting&&state.boardable===true;
    var doors=open?clamp(state.doors??1):0,reply=Boolean(state.reply);
    b.site("visitor-physical-craft","来客的飞船",anchor.x,anchor.z,"",function(){
      var e=insert(b,anchor,height);
      hull(e,quiet?0:time,resting,near,reply);
      if(!near)return;
      if(resting)gangway(e,doors,true);
      floor(e,resting);
      if(d>88||!resting)return;
      specimen(e,time,quiet,resting);
      equipment(e,quiet?.5:.5+.5*Math.sin(time*1.28),resting);
      communication(e,time,reply,quiet,resting);
    });
  }
  return Object.freeze({author:author,draw:draw,targets:targets,contains:contains});
});
