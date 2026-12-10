/* A city-scale Liberty parody assembled around the producer's real event portrait. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-geometry"):root.CityShuttleGeometry);
  if(node)module.exports=api;
  if(root)root.CityShuttleIceyMonument=api;
})(typeof window!=="undefined"?window:globalThis,function(G){
  "use strict";

  var BLACK=[.026,.041,.07], INK=[.06,.10,.18], DEEP=[.10,.22,.46];
  var COBALT=[.19,.43,.78], ICE=[.44,.73,.99], PALE=[.72,.83,.97], WHITE=[.88,.94,1];
  var STONE={material:24,wx:.72,wy:.52}, METAL={material:21}, PAINT={material:0,solid:false};
  var GLOW={material:6,emission:.8,solid:false};
  var PHOTO={material:44,solid:false};
  var FIGURE_BASE=4.48, FIGURE_WIDTH=3.42, FIGURE_HEIGHT=5.72;
  var HEAD_Y=6.83, TORCH_TIP=9.32;
  function elevation(y){return FIGURE_BASE+(y-2.18)*FIGURE_HEIGHT;}
  var HEAD_LEVEL=elevation(HEAD_Y), TORCH_HEIGHT=elevation(TORCH_TIP);

  function plate(b,id,points,z,color,material){
    var center=points.reduce(function(sum,p){return [sum[0]+p[0]/points.length,sum[1]+p[1]/points.length,z];},[0,0,z]);
    for(var i=0;i<points.length;i++){
      b.triangle(id+"-"+i,[center,[...points[i],z],[...points[(i+1)%points.length],z]],color,material||PAINT);
    }
  }
  function line(b,id,coordinates,z,width,tint){
    for(var i=1;i<coordinates.length;i++){
      b.beam(id+"-"+i,[...coordinates[i-1],z],[...coordinates[i],z],width,tint,GLOW);
    }
  }
  function clothes(b){
    var levels=[[2.18,1.04,.75,.12,0],[2.83,1.21,.74,-.06,0],[3.65,1.05,.66,.08,-.06],
      [4.56,.84,.56,.20,-.08],[5.18,.87,.57,.17,-.02],[5.72,1.06,.60,.08,.03],[6.22,.59,.45,-.06,.02]];
    b.loft("pleated-mantle",levels.map(function(level){
      var [y,rx,rz,x,z]=level;
      var pleat=function(a){return 1+.071*Math.sin(a*8+y*.53)+.034*Math.cos(a*5-y*.43);};
      return {y:y,points:G.polygon(rx,rz,32,.05,pleat).map(function(p){return [p[0]+x,p[1]+z];})};
    }),PALE,{...METAL,solid:false});
    for(var i=0;i<5;i++){
      var x=(i-2)*.335;
      var hem=[x,2.29,-.765+Math.abs(x)*.26],knee=[x*.97+.08,3.43,-.725+Math.abs(x)*.25];
      var waist=[x*.75+.19,4.54,-.667+Math.abs(x)*.20];
      b.beam("hem-seam-"+i,hem,knee,.029,i%2?ICE:COBALT,PAINT);
      b.beam("waist-seam-"+i,knee,waist,.026,i%2?ICE:COBALT,PAINT);
    }
    var sash=[[-.81,5.80,-.38,.115],[-.47,5.45,-.60,.155],[.05,5.02,-.70,.165],
      [.47,4.73,-.63,.151],[.81,4.60,-.39,.126]];
    for(var cut=1;cut<sash.length;cut++){
      var [ax,ay,az,aw]=sash[cut-1], [bx,by,bz,bw]=sash[cut];
      var a=[ax,ay+aw,az], c=[bx,by+bw,bz], d=[bx,by-bw,bz], e=[ax,ay-aw,az];
      b.triangle("sash-upper-"+cut,[a,c,d],WHITE,PAINT);
      b.triangle("sash-lower-"+cut,[a,d,e],PALE,PAINT);
      b.beam("sash-edging-"+cut,a,c,.028,ICE,PAINT);
    }
    b.beam("raised-sleeve",[.64,5.64,.27],[1.57,6.58,1.03],.69,PALE,PAINT);
    b.ball("raised-elbow",1.55,6.58,1.02,.302,.23,.303,PALE,PAINT);
    b.beam("raised-forearm",[1.56,6.58,1.04],[1.94,7.63,1.09],.44,WHITE,PAINT);
    b.ball("torch-hand",1.95,7.66,1.09,.28,.305,.238,PALE,PAINT);
    b.beam("tablet-sleeve",[-.60,5.78,.03],[-.87,4.76,-.40],.72,PALE,PAINT);
    b.beam("tablet-forearm",[-.88,4.77,-.40],[-.64,5.01,-.73],.43,WHITE,PAINT);
    b.part("patch-tablet",-.90,5.16,-.79,.68,1.09,.21,DEEP,{...METAL,roll:-.14,solid:false});
    b.text("tablet-copy","PATCH",-.89,5.26,-.915,WHITE,.115,{yaw:Math.PI});
  }
  function giantFigure(b){
    var width=FIGURE_WIDTH, height=FIGURE_HEIGHT;
    function point(p){return [p[0]*width,elevation(p[1]),p[2]*width];}
    return {
      part:function(id,x,y,z,w,h,d,tint,options){
        b.part(id,x*width,elevation(y),z*width,w*width,h*height,d*width,tint,options);
      },
      ball:function(id,x,y,z,rx,ry,rz,tint,options){
        b.ball(id,x*width,elevation(y),z*width,rx*width,ry*height,rz*width,tint,options);
      },
      beam:function(id,a,c,size,tint,options){
        b.beam(id,point(a),point(c),size*width,tint,options);
      },
      cylinder:function(id,x,y,z,rx,h,rz,tint,options){
        b.cylinder(id,x*width,elevation(y),z*width,rx*width,h*height,rz*width,tint,options);
      },
      triangle:function(id,points,tint,options){
        b.triangle(id,points.map(point),tint,options);
      },
      loft:function(id,sections,tint,options){
        b.loft(id,sections.map(function(level){return {y:elevation(level.y),points:level.points.map(function(p){
          return [p[0]*width,p[1]*width];
        })};}),tint,options);
      },
      text:function(id,label,x,y,z,tint,size,options){
        b.text(id,label,x*width,elevation(y),z*width,tint,size*width,options);
      }
    };
  }
  function crown(b){
    b.cylinder("neck",0,6.19,0,.37,.40,.32,COBALT,PAINT);
    b.part("mark-real-photo",0,HEAD_Y,0,2.06,1.40,.075,WHITE,{...PHOTO,parameter:2});
    b.cylinder("crown-band",0,7.56,0,.90,.115,.65,COBALT,PAINT);
    b.cylinder("crown-rim",0,7.637,0,.90,.048,.65,ICE,PAINT);
    for(var i=0;i<7;i++){
      var a=(i-3)*.61,s=Math.sin(a),c=Math.cos(a);
      var left=[s*.77-c*.107,7.59,-c*.56-s*.092], right=[s*.77+c*.107,7.59,-c*.56+s*.092];
      var tip=[s*1.48,7.91+.49*Math.max(0,c),-c*1.05];
      var bead=[s*.80,7.63,-c*.61];
      b.triangle("crown-ray-outer-"+i,[left,tip,bead],ICE,PAINT);
      b.triangle("crown-ray-inner-"+i,[bead,tip,right],PALE,PAINT);
    }
  }
  function torch(b){
    var x=1.96,z=1.09;
    b.cylinder("torch-grip",x,7.98,z,.13,.82,.13,COBALT,PAINT);
    b.cylinder("torch-socket",x,8.27,z,.15,.13,.15,DEEP,PAINT);
    b.cylinder("torch-cup",x,8.39,z,.15,.24,.15,PALE,{...PAINT,parameter:1.96});
    b.cylinder("torch-necklace",x,8.515,z,.30,.057,.30,ICE,GLOW);
    b.loft("torch-light",[
      {y:8.54,points:G.polygon(.247,.247,7,.2).map(function(p){return [x+p[0],z+p[1]];})},
      {y:8.88,points:G.polygon(.192,.184,7,.52).map(function(p){return [x+p[0]-.06,z+p[1]+.017];})},
      {y:TORCH_TIP,points:G.polygon(.017,.014,7,.8).map(function(p){return [x+p[0]+.09,z+p[1]+.03];})}
    ],ICE,GLOW);
  }
  function statue(b,x,z){
    b.site("icey-liberty-patch","自由补丁像",x,z,"约四十五米高的自由女神像戏仿，冠冕下直接拼接老马克肖的真人照片。",function(b){
      b.part("plinth-foot",0,.67,0,6.48,.486,5.64,INK,STONE);
      b.part("plinth-skirt",0,1.10,0,6.01,.398,5.34,PALE,STONE);
      b.part("plinth-body",0,2.63,0,5.61,2.66,5.03,DEEP,STONE);
      b.part("plinth-cornice",0,4.08,0,6.03,.28,5.36,PALE,STONE);
      b.part("plinth-crown",0,4.34,0,5.78,.28,5.22,INK,METAL);
      b.part("plinth-inscription",0,2.19,-2.531,4.67,1.19,.071,INK,METAL);
      b.part("plinth-inlay",0,2.806,-2.576,4.71,.052,.052,ICE,GLOW);
      b.text("plinth-copy","LIBERTY PATCH",0,2.265,-2.586,WHITE,.294,{yaw:Math.PI});
      b.text("plinth-subtitle","PLEASE RESTART THE TORCH",0,1.937,-2.587,PALE,.113,{yaw:Math.PI});
      for(var side of [-1,1]){
        b.part("pedestal-pilaster-"+side,side*2.64,2.64,-2.50,.27,2.62,.25,PALE,METAL);
        b.part("pedestal-seam-"+side,side*2.64,2.65,-2.642,.046,2.35,.036,COBALT,PAINT);
      }
      var giant=giantFigure(b);
      clothes(giant);
      crown(giant);
      torch(giant);
      b.light("torch-wash",1.96*FIGURE_WIDTH,TORCH_HEIGHT-2.2,1.09*FIGURE_WIDTH,ICE,27,{emission:.69});
    },{kind:"exhibit"});
  }
  function board(b,x,y,z){
    b.atElevation(y-.427,function(){
      b.site("icey-mark-billboard","老马克肖巨幅广告牌",x,z,"面谱美术馆屋顶的巨幅真人广告牌。",function(b){
        for(var side of [-1,1]){
          b.part("support-foot-"+side,side*6.28,.58,0,1.22,.306,.82,PALE,STONE);
          b.part("screen-column-"+side,side*6.28,3.71,0,.55,6.58,.56,INK,METAL);
          b.beam("screen-gusset-"+side,[side*6.25,5.98,.12],[side*3.90,7.19,.12],.24,COBALT,METAL);
        }
        b.part("housing",0,10.84,0,16.48,7.73,.55,BLACK,METAL);
        b.part("screen",0,10.84,-.315,15.98,7.23,.115,DEEP,METAL);
        for(var i=0;i<8;i++){
          var seamY=7.36+i*.95;
          b.part("screen-seam-"+i,0,seamY,-.393,15.8,.025,.026,INK,PAINT);
        }
        plate(b,"blue-cut-left",[[-7.85,7.43],[-7.85,14.19],[-.18,14.19],[-3.98,7.43]],-.416,COBALT);
        plate(b,"blue-cut-right",[[2.15,7.43],[6.63,14.18],[7.84,14.18],[7.84,7.43]],-.418,INK);
        for(var stripe=0;stripe<4;stripe++){
          var o=stripe*.57;
          line(b,"chevrons-"+stripe,[[o-2.15,7.66],[o-.79,9.17],[o-.50,9.17]],-.435,.046,stripe%2?ICE:PALE);
        }
        b.part("portrait-rim",4.34,10.82,-.459,5.94,6.87,.064,PALE,PAINT);
        b.part("billboard-portrait",4.34,10.82,-.529,5.74,6.65,.022,WHITE,{...PHOTO,parameter:1});
        b.text("label-mark","MARK XIAO",-4.30,11.75,-.545,WHITE,.63,{yaw:Math.PI});
        b.text("label-director","GAME DIRECTOR",-4.26,10.56,-.545,PALE,.29,{yaw:Math.PI});
        b.text("label-quote","STILL TUNING",-4.10,9.64,-.546,ICE,.32,{yaw:Math.PI});
        for(var side of [-1,1]){
          b.part("screen-bar-"+side,0,10.84+side*3.65,-.414,16.06,.068,.08,ICE,GLOW);
        }
      },{kind:"exhibit"});
    });
  }
  function streetWall(b,west,east){
    var center=(west+east)/2, span=east-west, intervals=12, panel=span/intervals;
    b.site("icey-loop-wall","艾希城反复出现的路标",center,-1013.68,
      "在原科创大楼的街面刷上蓝黑底与层叠方向线，图样从维修铺延续到两馆。",function(b){
        b.part("paint-ground",0,10.89,0,span,20.86,.065,BLACK,PAINT);
        b.part("upper-glass-back",0,32.55,.012,span,22.6,.092,BLACK,PAINT);
        for(var i=0;i<intervals;i++){
          var l=-span/2+i*panel, r=l+panel, high=17.5+(i%4)*.57, step=i%2===0?1:-1;
          b.part("bay-"+i,(l+r)/2,10.79,-.046,panel-.15,20.02,.014,i%2?INK:DEEP,PAINT);
          b.part("upper-glass-"+i,(l+r)/2,32.42,-.057,panel-.32,21.93,.055,i%3?DEEP:INK,
            {material:1,trim:COBALT,wx:2.8,wy:3.55,emission:.2,solid:false});
          line(b,"upper-glass-seam-"+i,[[l+.14,21.26],[l+.14,35.44],[l+panel*.84,41.96]],-.115,.058,COBALT);
          plate(b,"ink-stripe-"+i,[[l+.16,4.62],[l+.16,high],[l+panel*.61,high-2.76],
            [r-.16,10.20],[r-.16,4.62]],-.056,i%3===0?DEEP:BLACK);
          plate(b,"blue-stripe-"+i,[[l+.19,high],[l+.19,high+1.34],[r-.20,12.18],[r-.20,10.21]],-.065,COBALT);
          for(var echo=0;echo<3;echo++){
            var offset=echo*.37, x1=(l+r)/2, y=8.73+offset;
            line(b,"route-print-"+i+"-"+echo,[[x1-step*3.15,y],[x1+step*1.38,y],
              [x1+step*2.05,y+.86],[x1+step*3.19,y+.86]],-.079,.032,echo===0?PALE:ICE);
          }
          b.part("applied-seam-"+i,r-.062,10.89,-.091,.068,20.84,.022,COBALT,PAINT);
        }
        b.part("top-coping",0,21.24,-.076,span,.099,.026,PALE,PAINT);
        b.part("low-light-rail",0,3.52,-.093,span,.074,.032,ICE,GLOW);
        b.text("district-mark","ICEY",span*-.30,17.42,-.165,WHITE,1.65,{yaw:Math.PI});
        b.text("archive-mark","AFTER ICEY",span*.24,17.42,-.165,WHITE,1.13,{yaw:Math.PI});
      },{kind:"exhibit"});
  }
  function author(b,plaza){
    statue(b,plaza.monument[0],plaza.monument[2]);
    board(b,...plaza.billboard);
  }
  function entranceView(x,z,plaza){
    var dx=plaza.monument[0]-x,dz=z-plaza.monument[2],distance=Math.hypot(dx,dz);
    var focus=distance<24?HEAD_LEVEL-5.2:HEAD_LEVEL-1.8;
    return {yaw:Math.atan2(dx,dz),pitch:Math.min(1.025,Math.atan2(focus-2.07,distance))};
  }
  return Object.freeze({author:author,streetWall:streetWall,entranceView:entranceView,HEAD_LEVEL:HEAD_LEVEL,TORCH_HEIGHT:TORCH_HEIGHT});
});
