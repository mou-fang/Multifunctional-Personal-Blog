/* Open field divider with separately raised sluice boards. Local +Z runs downhill. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleIrrigationGate=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var WOOD=[.34,.237,.146],HEART=[.25,.163,.096],EDGE=[.44,.348,.244];
  var STONE=[.385,.389,.303],MOSS=[.28,.33,.22],IRON=[.215,.225,.197];
  var RUST=[.323,.205,.126],PIN=[.456,.437,.346],WATER=[.164,.310,.279];
  var TIMBER={material:21,wx:.47,wy:.31},BLOCK={material:2,wx:.41,wy:.23};
  var STEEL={material:21,wx:.26,wy:.21};
  var RICE_X=-.65,VEG_X=.65,WATER_LINE=.07,PORT_DEPTH=1.4;

  function local(site){
    var yaw=site.yaw||0,sin=Math.sin(yaw),cos=Math.cos(yaw);
    return function(p){return [p[0]*cos+p[2]*sin,site.y+p[1],-p[0]*sin+p[2]*cos];};
  }
  function ports(site){
    var transform=local(site);
    function port(x,z,width){
      var p=transform([x,WATER_LINE,z]);
      return {x:site.x+p[0],y:p[1],z:site.z+p[2],width:width};
    }
    return {inlet:port(0,-PORT_DEPTH,.69),rice:port(RICE_X,PORT_DEPTH,.60),
      vegetables:port(VEG_X,PORT_DEPTH,.60)};
  }
  function place(b,site){
    var transform=local(site),yaw=site.yaw||0;
    return {
      part:function(id,p,w,h,d,tint,options){
        b.part(id,...transform(p),w,h,d,tint,{...options,yaw:yaw+(options?.yaw||0)});
      },
      beam:function(id,a,c,width,tint,options){
        b.beam(id,transform(a),transform(c),width,tint,options);
      },
      ball:function(id,p,radius,tint,options){
        b.ball(id,...transform(p),radius,radius,radius,tint,options);
      },
      face:function(id,vertices,tint,options){
        b.triangle(id,vertices.map(transform),tint,options);
      }
    };
  }

  function bed(g){
    g.part("stone-footing",[0,-.192,0],2.93,.23,2.78,STONE,BLOCK);
    for(var i=0;i<7;i++){
      var x=(i-3)*.354;
      g.part("plank-"+i,[x,-.043,.012],.348,.086,2.77,i%3===1?EDGE:WOOD,TIMBER);
    }
    for(var side of [-1,1]){
      var x=side*1.36;
      for(var row=0;row<2;row++){
        g.part("long-wall-"+side+"-"+row,[x,.138+row*.229,0],.207,.237,2.778,
          row===0?HEART:WOOD,TIMBER);
      }
      for(var z of [-1.09,-.36,.44,1.09]){
        g.part("footing-pier-"+side+"-"+z,[side*1.358,-.10,z],.278,.31,.302,STONE,BLOCK);
        g.part("wall-cleat-"+side+"-"+z,[side*1.401,.228,z],.135,.558,.134,HEART,TIMBER);
        g.ball("wall-pin-"+side+"-"+z,[side*1.474,.298,z],.018,PIN,{...STEEL,solid:false});
      }
      g.part("rear-shoulder-"+side,[side*.836,.232,-1.281],.91,.465,.211,WOOD,TIMBER);
      g.part("inlet-cuff-"+side,[side*.422,.156,-1.266],.105,.328,.242,IRON,STEEL);
      g.part("exit-shoulder-"+side,[side*1.126,.228,1.275],.322,.452,.220,WOOD,TIMBER);
      g.part("stone-saddle-"+side,[side*1.225,.452,1.13],.215,.086,.244,MOSS,BLOCK);
    }
  }

  function divider(g){
    g.part("splitter",[0,.213,.777],.483,.426,1.23,HEART,TIMBER);
    g.part("splitter-cap",[0,.444,.781],.527,.061,1.22,EDGE,TIMBER);
    var prow=[0,.382,-.330],port=[-.242,.426,.169],starboard=[.242,.426,.169];
    g.face("splitter-nose-top",[prow,port,starboard],EDGE,TIMBER);
    for(var [side,corner] of [[-1,port],[1,starboard]]){
      var front=[0,0,-.330],heel=[corner[0],0,corner[2]];
      g.face("prow-gusset-a-"+side,[front,corner,prow],WOOD,TIMBER);
      g.face("prow-gusset-b-"+side,[front,heel,corner],WOOD,TIMBER);
      g.beam("prow-seam-"+side,[0,.05,-.335],corner,.028,IRON,STEEL);
    }
  }

  function guides(g,x,key){
    for(var side of [-1,1]){
      var edge=x+side*.387;
      g.part(key+"-post-"+side,[edge,.591,.568],.109,1.182,.161,HEART,TIMBER);
      g.part(key+"-riser-"+side,[edge-side*.068,.553,.608],.043,.940,.078,IRON,STEEL);
      g.part(key+"-jamb-"+side,[edge-side*.086,.192,1.038],.105,.384,.647,WOOD,TIMBER);
      for(var y of [.236,.505,.789])
        g.ball(key+"-rivet-"+side+"-"+y,[edge-side*.067,y,.656],.019,RUST,{...STEEL,solid:false});
    }
    g.part(key+"-bridge",[x,1.127,.537],.91,.122,.176,EDGE,TIMBER);
    g.part(key+"-arm-chair",[x,.857,.352],.154,.176,.160,IRON,STEEL);
    g.beam(key+"-pivot",[x-.155,.914,.351],[x+.155,.914,.351],.077,PIN,STEEL);
    g.part(key+"-sill-guard",[x,.036,1.301],.617,.072,.155,IRON,STEEL);
  }

  function author(b,site){
    b.site(site.id,site.name||"木槽分水闸",site.x,site.z,"溪水进入开放的木槽，由两个可独立升起的闸板分向下一级田埂。",function(){
      var g=place(b,site);
      bed(g);divider(g);
      guides(g,RICE_X,"rice");guides(g,VEG_X,"vegetables");
    },{kind:"irrigation",yaw:site.yaw||0});
  }

  function moving(g,x,key,amount){
    var steel={...STEEL,solid:false},timber={...TIMBER,solid:false},lift=amount*.366;
    for(var row=0;row<3;row++){
      g.part(key+"-gate-plank-"+row,[x,.100+row*.151+lift,.605],.629,.149,.072,
        row===1?WOOD:EDGE,timber);
    }
    g.part(key+"-gate-top-cap",[x,.487+lift,.606],.653,.055,.102,HEART,timber);
    g.part(key+"-gate-blade",[x,.041+lift,.648],.631,.058,.032,IRON,steel);
    for(var side of [-1,1]){
      var bx=x+side*.178;
      g.part(key+"-gate-strap-"+side,[bx,.248+lift,.657],.051,.392,.029,RUST,steel);
      for(var y of [.105,.352])g.ball(key+"-gate-stud-"+side+"-"+y,[bx,y+lift,.679],.018,PIN,steel);
    }
    var angle=-.264+amount*1.329,sin=Math.sin(angle),cos=Math.cos(angle);
    function arm(length){return [x,.914+length*sin,.351+length*cos];}
    var pivot=arm(0),short=arm(.34),long=arm(-.74),grip=arm(-.855);
    g.beam(key+"-lever-arm",long,short,.058,IRON,steel);
    g.beam(key+"-lever-wood",long,grip,.090,HEART,timber);
    g.beam(key+"-lever-handle",[grip[0]-.105,grip[1],grip[2]],[grip[0]+.105,grip[1],grip[2]],.060,EDGE,timber);
    g.beam(key+"-gate-tie",short,[x,.505+lift,.605],.042,PIN,steel);
    g.ball(key+"-pin",pivot,.041,RUST,steel);
  }

  function draw(b,site,state,time){
    var opening=Math.min(1,Math.max(0,Number(state?.opening)||0));
    b.site(site.id+"-mechanism","开合中的木闸板",site.x,site.z,"每边的杠杆、连杆和木板作为一套构件移动。",function(){
      var g=place(b,site),wet={material:3,solid:false,phase:Number(time)||0};
      moving(g,RICE_X,"rice",state?.branch==="rice"?opening:0);
      moving(g,VEG_X,"vegetables",state?.branch==="vegetables"?opening:0);
      if(opening>.025&&(state.branch==="rice"||state.branch==="vegetables")){
        var x=state.branch==="rice"?RICE_X:VEG_X;
        g.part("wet-intake",[0,.038,-.845],.704,.063,1.109,WATER,wet);
        g.part("wet-basin",[0,.037,-.191],2.35,.062,.515,WATER,wet);
        g.part("wet-arm",[x,.036,.339],.599,.061,.482,WATER,wet);
        g.part("wet-outlet",[x,.035,.980],.597,.060,.839,WATER,wet);
      }
    });
  }

  return Object.freeze({author:author,draw:draw,ports:ports});
});
