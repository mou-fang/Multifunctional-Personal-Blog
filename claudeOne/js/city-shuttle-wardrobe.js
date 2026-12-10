/* Clothes and carried objects for ordinary pedestrians on existing district routes. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleWardrobe=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  // These fabric indices correspond to the actor shader's twill, checks, stripes and satin.
  var TWILL=1,CHECKS=2,STRIPES=3,SATIN=4;
  var OFFICE=[
    {top:[.245,.294,.345],bottom:[.215,.256,.304],weave:[STRIPES,STRIPES],tailored:true,tag:"office",carry:"case"},
    {top:[.665,.622,.522],bottom:[.260,.285,.288],weave:[TWILL,TWILL],tailored:true,tag:"office",watch:true},
    {top:[.535,.652,.624],bottom:[.224,.297,.317],weave:[SATIN,TWILL],tag:"office",carry:"case",sleeves:true},
    {top:[.445,.248,.313],bottom:[.299,.252,.278],weave:[SATIN,0],tailored:true,scarf:true,carry:"case"},
    {top:[.228,.376,.366],bottom:[.251,.306,.318],weave:[STRIPES,TWILL],tailored:true,tag:"office",carry:"case",jewelry:2,watch:true},
    {top:[.427,.462,.486],bottom:[.240,.285,.315],weave:[CHECKS,TWILL],carry:"case",sleeves:true}
  ];
  var MARKET=[
    {top:[.517,.418,.305],bottom:[.293,.359,.414],weave:[CHECKS,TWILL],carry:"tote",worn:true},
    {top:[.379,.525,.431],bottom:[.343,.396,.381],weave:[CHECKS,TWILL],carry:"tote",sleeves:true},
    {top:[.677,.455,.334],bottom:[.350,.370,.335],weave:[TWILL,0],carry:"tin"},
    {top:[.557,.423,.497],bottom:[.319,.328,.379],weave:[CHECKS,TWILL],sleeves:true,worn:true},
    {top:[.394,.528,.604],bottom:[.287,.359,.423],weave:[TWILL,TWILL],carry:"tote",worn:true},
    {top:[.701,.659,.562],bottom:[.392,.447,.389],weave:[CHECKS,TWILL],bag:true,sleeves:true}
  ];
  var PORT=[
    {top:[.823,.531,.238],bottom:[.294,.343,.353],weave:[TWILL,TWILL],hat:[.638,.547,.344],reflective:true,vest:true,carry:"tin",sleeves:true},
    {top:[.319,.488,.460],bottom:[.310,.378,.401],weave:[TWILL,TWILL],hat:[.256,.388,.420],patch:true,carry:"tin"},
    {top:[.689,.530,.323],bottom:[.288,.343,.348],weave:[TWILL,TWILL],hat:[.568,.539,.423],reflective:true,vest:true,bag:true,sleeves:true},
    {top:[.462,.529,.594],bottom:[.290,.335,.371],weave:[CHECKS,TWILL],worn:true,bag:true,sleeves:true},
    {top:[.575,.439,.347],bottom:[.329,.365,.360],weave:[TWILL,TWILL],hat:[.537,.438,.340],patch:true,carry:"tin"}
  ];
  var CIVIC=[
    {top:[.548,.674,.603],bottom:[.300,.442,.462],weave:[TWILL,TWILL],tag:"clinic",carry:"folio",sleeves:true},
    {top:[.679,.737,.684],bottom:[.323,.428,.434],weave:[TWILL,0],tag:"clinic",carry:"folio",sleeves:true},
    {top:[.440,.532,.581],bottom:[.307,.365,.411],weave:[CHECKS,TWILL],bag:true,sleeves:true},
    {top:[.675,.561,.448],bottom:[.397,.430,.355],weave:[CHECKS,TWILL],carry:"folio"}
  ];
  var RIVER=[
    {top:[.681,.679,.554],bottom:[.379,.463,.438],weave:[SATIN,TWILL],scarf:true,carry:"folio",tailored:true},
    {top:[.486,.575,.582],bottom:[.310,.415,.449],weave:[TWILL,TWILL],bag:true,sleeves:true},
    {top:[.579,.370,.312],bottom:[.379,.333,.333],weave:[SATIN,TWILL],scarf:true,jewelry:2,watch:true},
    {top:[.649,.581,.510],bottom:[.347,.396,.417],weave:[STRIPES,TWILL],carry:"folio",tailored:true},
    {top:[.449,.605,.530],bottom:[.288,.395,.381],weave:[TWILL,TWILL],bag:true}
  ];
  var OUTFITS=Object.freeze({office:OFFICE,market:MARKET,port:PORT,civic:CIVIC,river:RIVER});
  var ROUTES=[
    ["office",/^(?:financial-south-blocks|east-river-blocks|financial-river|financial-sidewalk|financial-west|financial-east)-/],
    ["port",/^(?:port-mixed|dock-village|port-riverfront|port-workyard|port-slip)-/],
    ["civic",/^(?:north-courts|civic-north|hospital-west|hospital-east)-/],
    ["river",/^(?:west-river-blocks|silver-terraces|waterfront-garden|river-balcony)-/],
    ["market",/^(?:oldtown-courts|oldtown-east-courts|oldtown-midrise|banyan-market-quarter|banyan-market|banyan-tree|rongqiao|tangxi|ferry-village|loom-court|loom-market|nancang|litchi-lanes|shijing|shidong|shiqu-quarter|dieyan-lanes)-/]
  ];
  function role(path){
    if(path.wardrobe)return path.wardrobe.role;
    if(path.profiles||path.appearance||path.team||path.visit||path.mode&&path.mode!=="walk")return null;
    var match=ROUTES.find(function(row){return row[1].test(path.id);});
    return match?match[0]:null;
  }
  function dress(profile,role,id,choice){
    // The stable person's ID keeps the version of their outfit independent of simulation time and camera.
    var seed=2166136261;
    for(var i=0;i<id.length;i++)seed=Math.imul(seed^id.charCodeAt(i),16777619)>>>0;
    var selection=OUTFITS[role];
    if(!selection||profile.child)return profile;
    var kit=selection[choice?.kit??seed%selection.length];
    if(profile.elder&&!choice){
      // Older residents keep their age-specific mesh and walking aid, with different everyday fabrics.
      if(seed%3===0)return profile;
      return Object.assign({},profile,{top:kit.top,bottom:kit.bottom,bodyWidth:.93+(seed%19)*.009,cloth:kit.weave,wardrobe:role});
    }
    var clothing={
      wardrobe:role,bodyWidth:.90+((seed>>>9)%27)*.0090,cloth:kit.weave,
      top:kit.top,bottom:kit.bottom,sleeves:!!kit.sleeves,tailored:!!kit.tailored,
      watch:!!kit.watch,jewelry:choice?.chains??kit.jewelry??0,cat:!!choice?.cat,
      worn:!!kit.worn,hat:kit.hat||null,bag:!!kit.bag,apron:false,reflective:!!kit.reflective,
      wardrobeGear:choice?.chains?Object.assign({},kit,{tag:null}):kit
    };
    // Subtle shirt dye variation gives neighbours in the same job individual clothing.
    var shade=.915+((seed>>>20)%19)*.010;
    clothing.top=kit.top.map(function(value){return Math.min(.93,value*shade);});
    return Object.assign({},profile,clothing);
  }

  var CLOTH={material:13},METAL={material:21},PAPER={material:23,wx:.052,wy:.048};
  function trim(e,id,p,profile,scale,height,lean){
    var kit=profile.wardrobeGear,width=profile.bodyWidth||1,name=id+"wardrobe-",y=height;
    var lightShirt=profile.longHair||profile.skirt;
    var z=lean+(lightShirt?.151:.173)*width;
    if(kit.tag){
      var ink=kit.tag==="office"?[.227,.443,.462]:[.373,.583,.496];
      e.beam(name+"lanyard-left",p(-.063,y+.262,z-.06),p(-.009,y+.025,z+.022),.011*scale,ink,CLOTH);
      e.beam(name+"lanyard-right",p(.068,y+.272,z-.06),p(-.009,y+.025,z+.022),.011*scale,ink,CLOTH);
      e.part(name+"card",p(-.01,y-.016,z+.024),[.067*scale,.074*scale,.008*scale],[.744,.744,.647],Object.assign({roll:.08},PAPER));
      e.part(name+"card-mark",p(-.026,y+.005,z+.029),[.023*scale,.021*scale,.004*scale],ink,METAL);
    }
    if(kit.scarf){
      var silk=[.702,.483,.345],shadow=[.479,.314,.238];
      e.beam(name+"silk-left",p(-.086,y+.28,z-.08),p(-.038,y+.175,z+.008),.045*scale,silk,CLOTH);
      e.beam(name+"silk-right",p(.088,y+.28,z-.08),p(-.038,y+.175,z+.008),.038*scale,silk,CLOTH);
      e.part(name+"silk-end",p(-.046,y+.083,z+.019),[.079*scale,.191*scale,.016*scale],silk,{material:13,roll:-.12});
      e.part(name+"silk-hem",p(-.052,y+.013,z+.024),[.077*scale,.028*scale,.016*scale],shadow,{material:13,roll:-.12});
    }
    if(kit.vest||kit.patch){
      e.part(name+"work-badge",p(-.107,y+.112,z+.016),[.076*scale,.040*scale,.018*scale],[.288,.35,.319],CLOTH);
    }
    if(kit.vest){
      var back=(lightShirt?.073:.143)*width;
      for(var side of [-1,1]){
        e.beam(name+"shoulder-tape-"+side,p(side*.123,y+.235,z-.029),p(side*.127,y-.105,z+.018),.034*scale,
          [.716,.731,.624],METAL);
        e.beam(name+"back-tape-"+side,p(side*.122,y+.235,lean-back+.015),p(side*.126,y-.124,lean-back-.009),.032*scale,
          [.717,.738,.678],METAL);
      }
      e.part(name+"waist-tape",p(0,y-.126,z+.019),[.334*scale,.027*scale,.019*scale],[.704,.752,.655],METAL);
    }
  }
  function carry(e,id,kind,grip,scale){
    var name=id+"wardrobe-"+kind;
    function point(x,y,z){return [grip[0]+x*scale,grip[1]+y*scale,grip[2]+z*scale];}
    function part(suffix,x,y,z,w,h,d,tint,material){e.part(name+suffix,point(x,y,z),[w*scale,h*scale,d*scale],tint,material);}
    var leather=kind==="case"?[.251,.299,.297]:[.489,.412,.307];
    if(kind==="case"||kind==="folio"){
      var wide=kind==="case",w=wide?.110:.070,h=wide?.276:.205,d=wide?.372:.286;
      part("-body",-.012,-.085-h/2,.005,w,h,d,leather,CLOTH);
      part("-edge",-.013,-.095-h/2,.005,w+.007,h-.014,d+.008,[.313,.347,.305],CLOTH);
      part("-inset",-.012-w*.51,-.085-h/2,.005,.012,h-.059,d-.053,leather,CLOTH);
      for(var end of [-1,1]){
        e.beam(name+"-handle-"+end,point(0,0,end*.047),point(-.012,-.094,end*.081),.019*scale,leather,CLOTH);
        part("-clasp-"+end,-.013-w*.56,-.128,end*d*.28,.012,.026,.030,[.616,.531,.358],METAL);
      }
      e.beam(name+"-grip",point(0,0,-.047),point(0,0,.047),.019*scale,leather,CLOTH);
    }else if(kind==="tote"){
      var canvas=[.577,.529,.413],rim=[.435,.474,.381];
      part("-body",-.023,-.246,.010,.185,.245,.294,canvas,{material:13,wx:.057,wy:.072});
      part("-fold",-.119,-.241,.010,.026,.162,.229,[.505,.467,.351],CLOTH);
      part("-binding",-.025,-.123,.01,.194,.039,.304,rim,CLOTH);
      for(var end of [-1,1])e.beam(name+"-strap-"+end,point(0,0,0),point(-.03,-.13,end*.116),.022*scale,rim,CLOTH);
      for(var i=0;i<3;i++)e.ball(name+"-greens-"+i,point(-.019,-.09-i*.008,(i-1)*.064),[.056*scale,.050*scale,.059*scale],
        [.343+i*.035,.480+i*.035,.245],CLOTH);
    }else{
      var steel=[.543,.575,.527];
      part("-body",-.016,-.228,.014,.166,.226,.170,steel,{shape:2,material:21,wy:.053});
      part("-lid",-.016,-.113,.014,.176,.041,.176,[.393,.48,.426],{shape:2,material:21});
      for(var end of [-1,1])e.beam(name+"-bail-"+end,point(0,0,0),point(-.016,-.129,end*.077),.012*scale,[.51,.54,.48],METAL);
    }
  }
  function browse(e,id,prop,wrist,scale,t){
    var name=id+"wardrobe-inspect-",phone=prop==="phone",material=phone?METAL:PAPER;
    var x=wrist[0]+.017*scale,y=wrist[1]+.040*scale,z=wrist[2]+.024*scale;
    var tilt=.30+Math.sin(t*Math.PI)*.15,size=phone?.071:.116,back=(phone?.010:.005)*scale;
    e.part(name+"item",[x,y,z],[size*scale,(phone?.122:.151)*scale,(phone?.013:.004)*scale],
      phone?[.219,.293,.294]:[.778,.730,.588],Object.assign({pitch:tilt},material));
    for(var i=0;i<3;i++){
      var offset=(.025-i*.023)*scale;
      e.part(name+"ink-"+i,[x-.009*scale,y+offset*Math.cos(tilt)+back*Math.sin(tilt),z+offset*Math.sin(tilt)-back*Math.cos(tilt)],
        [size*(.73-i*.12)*scale,.008*scale,.010*scale],phone?[.365,.578,.546]:[.436,.393,.281],
        {material:phone?6:23,emission:phone?.31:0,pitch:tilt});
    }
  }
  return Object.freeze({role:role,dress:dress,trim:trim,carry:carry,browse:browse});
});
