/* North-up cartography for the shared city, independent of the 3D renderer. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-city.js"):root.CityShuttleCity,
    node?require("./city-shuttle-fabric.js"):root.CityShuttleFabric,
    node?require("./city-shuttle-zoo.js"):root.CityShuttleZoo,
    node?require("./city-shuttle-westland.js"):root.CityShuttleWestland,
    node?require("./city-shuttle-low-passage.js"):root.CityShuttleLowPassage,
    node?require("./city-shuttle-traversal-sites.js"):root.CityShuttleTraversalSites,
    node?require("./city-shuttle-ferry-sites.js"):root.CityShuttleFerrySites,
    node?require("./city-shuttle-icey-exhibit.js"):root.CityShuttleIceyExhibit);
  if(node)module.exports=api;
  if(root)root.CityShuttleMap=api;
})(typeof window!=="undefined"?window:globalThis,function(City,Fabric,Zoo,Westland,LowPassage,Traversal,FerrySites,IceyExhibit){
  "use strict";

  var THEMES={
    neumorphism:{water:"#d7e6f2",land:"#f2f6f7",green:"#dcebe3",sand:"#e5dfcd",mud:"#d2ddd2",rock:"#d4d9d9",terrain:["#dcebe3","#d0e3d9","#c5dbd0","#b8d3c6"],
      lane:"#cad7de",walk:"#8aada6",street:"#adbfcd",arterial:"#8babc0",express:"#6487a3",bridge:"#6794ab",ferry:"#397b94",canal:"#458398",
      ink:"#2b4c62",fine:"#556e80",halo:"#f5f9fa",player:"#087a92",waypoint:"#a84257",spawn:"#617b93"},
    "liquid-glass":{water:"#d8e8f7",land:"#f5fafc",green:"#dcedea",sand:"#e9e2d2",mud:"#d4e0db",rock:"#d4dee4",terrain:["#dcedea","#d0e5e1","#c4dbd9","#b8d1cf"],
      lane:"#ccdbe5",walk:"#85ada9",street:"#abc3d8",arterial:"#85aaca",express:"#607fa1",bridge:"#658fb0",ferry:"#32748e",canal:"#49879e",
      ink:"#294963",fine:"#516b85",halo:"#f8fbfd",player:"#007286",waypoint:"#a53d56",spawn:"#606f91"}
  };
  var ATLAS={water:"#c9d8d5",land:"#f5edda",green:"#e0e4c9",sand:"#e5d6b3",mud:"#c5ceaf",rock:"#c9c7b6",terrain:["#e0e4c9","#d2dbbc","#c3cfac","#b1c19d"],
    lane:"#d4c9b4",walk:"#929d7e",street:"#b5a98f",arterial:"#918972",express:"#716955",bridge:"#6e9691",ferry:"#467e84",canal:"#518288",
    ink:"#343c34",fine:"#595b45",halo:"#fbf3e1",player:"#086c7c",waypoint:"#a2404f",spawn:"#645947"};
  var GLASS_ATLAS=Object.assign({},ATLAS,{water:"#cddcdb",land:"#f6f0e2",halo:"#fdf6e9"});
  var STROKES={lane:.26,walk:.56,canal:.61,street:.68,arterial:1,bridge:1.05,express:1.45,ramp:.8,ferry:1.08};
  var ORDER=["lane","walk","canal","street","arterial","bridge","ramp","express","ferry"];
  var DISTRICT_LABELS=[IceyExhibit.DISTRICT.id,"qing-cape-valley","park","airport","pudong","oldtown","huacheng","civic","harbor","raffles","wetland","tide-cape","volcano-north-cape"];
  var layers;

  function bounds(){
    var result=Westland.BOUNDS.slice();
    for(var surface of City.MAP.surfaces){
      if(surface.water)continue;
      result[0]=Math.min(result[0],surface.x-surface.width*.5);
      result[1]=Math.max(result[1],surface.x+surface.width*.5);
      result[2]=Math.min(result[2],surface.z-surface.depth*.5);
      result[3]=Math.max(result[3],surface.z+surface.depth*.5);
    }
    for(var coast of City.MAP.coast){
      for(var point of coast.vertices){
        result[0]=Math.min(result[0],point[0]);result[1]=Math.max(result[1],point[0]);
        result[2]=Math.min(result[2],point[1]);result[3]=Math.max(result[3],point[1]);
      }
    }
    for(var road of City.ROADS){
      for(var point of road.points){
        result[0]=Math.min(result[0],point[0]);
        result[1]=Math.max(result[1],point[0]);
        result[2]=Math.min(result[2],point[2]);
        result[3]=Math.max(result[3],point[2]);
      }
    }
    return result;
  }

  function buildLayers(){
    var routes=new Map(),survey=[];
    function path(type,width){
      var key=type+":"+width;
      if(!routes.has(key))routes.set(key,{type:type,width:width,path:new Path2D()});
      return routes.get(key).path;
    }
    function line(points,type,width,closed,source){
      survey.push({points:points,type:type,width:width,closed:closed,id:source?.id||type+":"+survey.length,name:source?.name});
      var trace=path(type,width),first=points[0];
      trace.moveTo(first[0],first[2]);
      for(var i=1;i<points.length;i++)trace.lineTo(points[i][0],points[i][2]);
      if(closed)trace.closePath();
    }
    for(var road of City.ROADS)line(road.points,road.type,road.width,road.closed,road);
    var shoreWalk=City.MAP.coastalWalk;
    line(shoreWalk.points,shoreWalk.type,shoreWalk.width);
    var fishingWalk=City.MAP.fishingWalk;
    if(fishingWalk)line(fishingWalk.points,fishingWalk.type,fishingWalk.width,false,fishingWalk);
    for(var refuge of City.MAP.evacuationWalks)line(refuge.points,"walk",3);
    for(var trail of City.MAP.volcanoWalks)line(trail.points,"walk",trail.width||3);
    for(var approach of City.MAP.windShelterWalks.concat(City.MAP.lightningShelterWalks))line(approach.points,"walk",2.2);
    for(var walk of City.MAP.helipadWalks)line(walk.points,walk.type,walk.width);
    for(var walk of City.MAP.golfWalks)line(walk.points,"walk",walk.width);
    var lowWalk=LowPassage.MAP_ROUTE;
    line(lowWalk.points,lowWalk.type,lowWalk.width);
    for(var shortcut of Traversal.MAP_ROUTES)line(shortcut.points,shortcut.type,shortcut.width);
    for(var footpath of [Fabric.MENDING_HALL.route,Fabric.MENDING_HALL.upperRoute]){
      line(footpath.points,footpath.type,footpath.width);
    }
    for(var port of FerrySites.PASSENGER_PORTS){
      line(port.walk.points,port.walk.type,port.walk.width);
    }
    var crossing=FerrySites.PASSENGER_LINK;
    line(crossing.points,crossing.type,crossing.width);
    for(var canal of City.MAP.irrigationCanals)line(canal.points,canal.type,canal.width);
    for(var walk of City.MAP.gooseWalks)line(walk.points,walk.type,walk.width);
    for(var walk of City.MAP.waterBusWalks)line(walk.points,walk.type,walk.width);
    var waterBus=City.MAP.waterBusRoute;
    line(waterBus.points,waterBus.type,waterBus.width);
    var martWalk=City.MAP.martWalk;
    if(martWalk)line(martWalk.points,martWalk.type,martWalk.width,false,martWalk);
    for(var cartWalk of City.MAP.cartWalks||[])line(cartWalk.points,cartWalk.type,cartWalk.width,false,cartWalk);
    for(var branch of IceyExhibit.MAP_ROUTES)line(branch.points,branch.type,branch.width);
    for(var quay of City.MAP.quayWalks)line(quay.points,"walk",quay.width,false,quay);
    for(var spring of City.MAP.springWalks)line(spring.points,"walk",spring.width,false,spring);
    for(var reed of City.MAP.reedWalks)line(reed.points,"walk",reed.width,false,reed);
    var tide=City.MAP.tidePath;
    line(tide.points,"walk",tide.width,false,tide);
    for(var marsh of City.MAP.marshWalks)line(marsh.points,"walk",marsh.width,marsh.closed,marsh);
    for(var approach of City.MAP.southWalks)line(approach.points,"walk",approach.width,false,approach);
    for(var trail of Zoo.PATHS)line(trail.points,"walk",trail.width);
    for(var lane of Fabric.LANES){
      var lanePoints=lane.points||(lane.axis==="x"?[[lane.start,.25,lane.cross],[lane.end,.25,lane.cross]]:[[lane.cross,.25,lane.start],[lane.cross,.25,lane.end]]);
      survey.push({id:lane.id,name:lane.name,points:lanePoints,type:"lane",width:lane.width});
      var trace=path("lane",Math.max(2,Math.round(lane.width/2)*2));
      trace.moveTo(lanePoints[0][0],lanePoints[0][2]);
      for(var p of lanePoints.slice(1))trace.lineTo(p[0],p[2]);
    }
    // A surveyed lot can supply its true first-floor polygon, rather than
    // projecting a smaller rectangular upper floor onto the alley below.
    var groundOutlines=(Fabric.GROUND_OUTLINES||[]).concat(Fabric.VILLAGE_OUTLINES||[]).map(function(lot){
      var path=new Path2D(),minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
      lot.points.forEach(function(p,i){
        if(i)path.lineTo(p[0],p[1]);else path.moveTo(p[0],p[1]);
        minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0]);
        minZ=Math.min(minZ,p[1]);maxZ=Math.max(maxZ,p[1]);
      });
      path.closePath();
      return {path:path,minX:minX,maxX:maxX,minZ:minZ,maxZ:maxZ};
    });
    var terrain=Array.from({length:4},function(){return new Path2D();});
    var [west,east,north,south]=Westland.BOUNDS,step=24;
    for(var z=north;z<south;z+=step){
      for(var x=west;x<east;x+=step){
        var right=Math.min(east,x+step),bottom=Math.min(south,z+step);
        var y=Westland.heightAt((x+right)*.5,(z+bottom)*.5);
        if(y>=-.55)terrain[y<15?0:y<48?1:y<100?2:3].rect(x,z,right-x,bottom-z);
      }
    }
    var pools=new Path2D();
    for(var pool of Object.values(Westland.POOLS)){
      pools.moveTo(pool.x+pool.rx,pool.z);
      pools.ellipse(pool.x,pool.z,pool.rx,pool.rz,0,0,Math.PI*2);
    }
    var creek=new Path2D(),continuing=false;
    for(var z=north;z<=south;z+=12){
      var point=Westland.streamAt(z);
      if(!point){continuing=false;continue;}
      if(continuing)creek.lineTo(point.x,z);else creek.moveTo(point.x,z);
      continuing=true;
    }
    var coast=City.MAP.coast.map(function(surface){
      var outline=new Path2D();
      surface.vertices.forEach(function(p,i){if(i===0)outline.moveTo(p[0],p[1]);else outline.lineTo(p[0],p[1]);});
      outline.closePath();
      return {type:surface.type,level:surface.level,path:outline};
    });
    return {survey:survey,bounds:bounds(),routes:Array.from(routes.values()).sort(function(a,b){return ORDER.indexOf(a.type)-ORDER.indexOf(b.type);}),
      coast:coast,groundOutlines:groundOutlines,
      terrain:terrain,pools:pools,creek:creek,
      districts:City.DISTRICTS.filter(function(district){return DISTRICT_LABELS.includes(district.id);})};
  }

  function position(value){return value&&Number.isFinite(value.x)&&Number.isFinite(value.z)?value:null;}

  function projection(mode,width,height,player,range){
    var [west,east,north,south]=layers.bounds;
    var x=(west+east)/2,z=(north+south)/2,scale;
    if(mode==="overview"){
      scale=Math.min((width-24)/(east-west),(height-24)/(south-north));
    }else{
      if(player){x=player.x;z=player.z;}
      scale=Math.min(width,height)/range;
    }
    return {width:width,height:height,scale:Math.max(.001,scale),x:x,z:z};
  }

  function screen(view,point){
    return [(point.x-view.x)*view.scale+view.width/2,(point.z-view.z)*view.scale+view.height/2];
  }

  function baseMap(ctx,view,palette,dpr,atlas,mode){
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle=palette.water;
    ctx.fillRect(0,0,view.width,view.height);
    var scale=view.scale;
    ctx.setTransform(scale*dpr,0,0,scale*dpr,dpr*(view.width*.5-view.x*scale),dpr*(view.height*.5-view.z*scale));
    for(var surface of City.MAP.surfaces){
      ctx.fillStyle=surface.water?palette.water:surface.green?palette.green:palette.land;
      ctx.fillRect(surface.x-surface.width*.5,surface.z-surface.depth*.5,surface.width,surface.depth);
    }
    for(var coast of layers.coast){
      ctx.fillStyle=palette.terrain[coast.level]||palette[coast.type];
      ctx.fill(coast.path);
    }
    for(var i=0;i<layers.terrain.length;i++){
      ctx.fillStyle=palette.terrain[i];ctx.fill(layers.terrain[i]);
    }
    ctx.fillStyle=palette.water;
    ctx.fill(layers.pools);
    ctx.strokeStyle=palette.water;
    ctx.lineWidth=15;
    ctx.lineCap="round";
    ctx.lineJoin="round";
    ctx.stroke(layers.creek);
    if(atlas)atlas.underlay(ctx,view,mode);
    if(scale>.10){
      var rx=view.width/(2*scale),rz=view.height/(2*scale);
      ctx.save();ctx.fillStyle=palette.ink;ctx.globalAlpha=.18;
      for(var lot of layers.groundOutlines){
        if(lot.minX<=view.x+rx&&lot.maxX>=view.x-rx&&lot.minZ<=view.z+rz&&lot.maxZ>=view.z-rz)ctx.fill(lot.path);
      }
      ctx.restore();
    }
    for(var road of layers.routes){
      ctx.strokeStyle=road.type==="ramp"?palette.express:palette[road.type];
      ctx.lineWidth=Math.max(road.width,STROKES[road.type]/scale);
      if(road.type==="ferry")ctx.setLineDash([4.2/scale,3.0/scale]);
      ctx.stroke(road.path);
      if(road.type==="ferry")ctx.setLineDash([]);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }

  function inside(view,x,y,margin){
    return x>=margin&&y>=margin&&x<=view.width-margin&&y<=view.height-margin;
  }

  function label(ctx,labels,view,palette,text,x,y,tint){
    var metrics=ctx.measureText(text);
    var box=[x-3,y-(metrics.actualBoundingBoxAscent||10)-3,x+metrics.width+3,y+(metrics.actualBoundingBoxDescent||2)+2];
    if(box[0]<8||box[1]<8||box[2]>view.width-8||box[3]>view.height-18)return false;
    if(labels.some(function(other){return box[0]<other[2]&&box[2]>other[0]&&box[1]<other[3]&&box[3]>other[1];}))return false;
    labels.push(box);
    ctx.strokeStyle=palette.halo;
    ctx.lineWidth=3.4;
    ctx.strokeText(text,x,y);
    ctx.fillStyle=tint||palette.ink;
    ctx.fillText(text,x,y);
    return true;
  }

  function gridLabels(ctx,view,palette,mode,spawns){
    var labels=[[0,0,36,34],[0,view.height-28,view.width,view.height]];
    var overview=mode==="overview";
    var size=overview?(view.width>=620?14:12):11;
    ctx.font='600 '+size+'px ZineDisplay,"Microsoft YaHei",sans-serif';
    ctx.textAlign="left";
    ctx.textBaseline="alphabetic";
    for(var landmark of City.MAP.landmarks){
      var [x,y]=screen(view,landmark);
      if(!inside(view,x,y,7))continue;
      ctx.fillStyle=palette.ink;
      ctx.beginPath();ctx.arc(x,y,overview?3:2.6,0,Math.PI*2);ctx.fill();
      var name=landmark.name.split(" · ")[0];
      if(!label(ctx,labels,view,palette,name,x+7,y+4)&&overview){
        var left=x-7-ctx.measureText(name).width;
        if(!label(ctx,labels,view,palette,name,left,y+4))label(ctx,labels,view,palette,name,x+7,y-7);
      }
    }
    if(!overview)return;
    ctx.font='600 '+(size-1)+'px ZineDisplay,"Microsoft YaHei",sans-serif';
    for(var district of layers.districts){
      var [west,east,north,south]=district.bounds;
      var [x,y]=screen(view,{x:(west+east)*.5,z:(north+south)*.5});
      label(ctx,labels,view,palette,district.name,x-ctx.measureText(district.name).width*.5,y,palette.fine);
    }
    if(!spawns.length)return;
    var placed=[];
    for(var spawn of spawns){
      if(!position(spawn))continue;
      var [x,y]=screen(view,spawn);
      if(!inside(view,x,y,7)||placed.some(function(point){return Math.hypot(x-point[0],y-point[1])<13;}))continue;
      placed.push([x,y]);
      ctx.strokeStyle=palette.spawn;
      ctx.lineWidth=1.15;
      ctx.beginPath();ctx.moveTo(x,y-3);ctx.lineTo(x+3,y);ctx.lineTo(x,y+3);ctx.lineTo(x-3,y);ctx.closePath();ctx.stroke();
    }
  }

  function adornments(ctx,view,palette,mode,hasSpawns){
    ctx.fillStyle=palette.ink;
    ctx.font='600 '+(mode==="overview"?12:10)+'px ZineDisplay,"Microsoft YaHei",sans-serif';
    ctx.textBaseline="alphabetic";
    ctx.textAlign="center";
    ctx.fillText("北",17,14);
    ctx.beginPath();ctx.moveTo(17,18);ctx.lineTo(21,29);ctx.lineTo(17,27);ctx.lineTo(13,29);ctx.closePath();ctx.fill();

    var ideal=Math.min(view.width*.29,112)/view.scale;
    var unit=10**Math.floor(Math.log10(ideal));
    var factor=ideal/unit;
    var metres=unit*(factor>=5?5:factor>=2?2:1);
    var width=metres*view.scale,y=view.height-9;
    ctx.strokeStyle=palette.ink;
    ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(12,y-4);ctx.lineTo(12,y);ctx.lineTo(12+width,y);ctx.lineTo(12+width,y-4);ctx.stroke();
    ctx.textAlign="left";
    ctx.fillText(metres>=1000?metres/1000+" 公里":metres+" 米",12,y-6);
    if(mode==="overview"&&hasSpawns){
      ctx.fillStyle=palette.fine;
      ctx.textAlign="right";
      ctx.fillText("◇ 出发点",view.width-10,y-1);
    }
  }

  function markers(ctx,view,palette,player,waypoint,atlas){
    var origin=player?screen(view,player):null;
    if(waypoint){
      var [x,y]=screen(view,waypoint);
      if(origin&&!atlas){
        ctx.strokeStyle=palette.waypoint;
        ctx.lineWidth=1.25;
        ctx.setLineDash([4,5]);
        ctx.beginPath();ctx.moveTo(origin[0],origin[1]);ctx.lineTo(x,y);ctx.stroke();
        ctx.setLineDash([]);
      }
      if(inside(view,x,y,0)){
        ctx.fillStyle=palette.waypoint;
        ctx.strokeStyle=palette.halo;
        ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(x,y-7);ctx.lineTo(x+6.5,y);ctx.lineTo(x,y+7);ctx.lineTo(x-6.5,y);ctx.closePath();ctx.fill();ctx.stroke();
      }
    }
    if(!origin)return;
    ctx.save();
    ctx.translate(Math.max(8,Math.min(view.width-8,origin[0])),Math.max(8,Math.min(view.height-8,origin[1])));
    ctx.rotate(Number.isFinite(player.yaw)?player.yaw:0);
    ctx.fillStyle=palette.player;
    ctx.strokeStyle=palette.halo;
    ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(6.5,7);ctx.lineTo(0,4.2);ctx.lineTo(-6.5,7);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.restore();
  }

  function create(canvas,options){
    options=options||{};
    var ctx=canvas.getContext("2d");
    if(!ctx)return null;
    if(!layers)layers=buildLayers();
    var mode=options.mode==="overview"?"overview":"minimap",spawns=options.spawnPoints||[];
    var player=null,waypoint=null,view=null,previous="",disposed=false;
    var atlas=options.atlas;
    if(atlas)atlas.attachWorld({roads:layers.survey,bounds:layers.bounds,landmarks:City.MAP.landmarks,districts:City.DISTRICTS,westland:Westland,surfaces:City.MAP.surfaces,coast:layers.coast});

    function redraw(){
      if(disposed)return false;
      var width=canvas.clientWidth,height=canvas.clientHeight;
      if(width<2||height<2){view=null;previous="";return false;}
      var dpr=Math.max(1,Math.min(2,canvas.ownerDocument.defaultView.devicePixelRatio||1));
      var theme=atlas?"street-zine":canvas.ownerDocument.body.dataset.theme;
      var inAircraft=["plane","plane-ride","helicopter"].includes(player?.transport);
      var airborne=player&&(player.mode==="flight"||player.mode==="fly"||inAircraft&&player.y>4);
      var onRail=player?.transport==="train"||player?.transport==="train-ride";
      var transportRange=airborne?530:onRail?420:player?.transport==="cycle"?255:player?.transport?300:230;
      var range=Number.isFinite(options.range)&&options.range>0?options.range:transportRange;
      if(atlas&&mode==="minimap"&&!options.range)range=atlas.range(player,range);
      var key=[width,height,dpr,theme,mode,range,player?.x,player?.z,player?.yaw,player?.transport,waypoint?.x,waypoint?.z,waypoint?.key,waypoint?.id,waypoint?.name,atlas?.revision].join("/");
      if(key===previous)return true;
      previous=key;
      var pixelsWide=Math.round(width*dpr),pixelsTall=Math.round(height*dpr);
      if(canvas.width!==pixelsWide)canvas.width=pixelsWide;
      if(canvas.height!==pixelsTall)canvas.height=pixelsTall;
      view=projection(mode,width,height,player,range);
      var palette=mode==="overview"?(theme==="liquid-glass"?GLASS_ATLAS:ATLAS):(THEMES[theme]||THEMES.neumorphism);
      if(atlas){view=atlas.view(view,mode);palette=atlas.palette(palette,mode);}
      baseMap(ctx,view,palette,dpr,atlas,mode);
      if(atlas)atlas.draw(ctx,view,palette,mode,player,waypoint);
      else gridLabels(ctx,view,palette,mode,spawns);
      adornments(ctx,view,palette,mode,!atlas&&spawns.length>0);
      markers(ctx,view,palette,player,atlas?.waypoint?.(player,waypoint)||waypoint,atlas);
      return true;
    }

    return Object.freeze({
      draw:function(p,target){player=position(p);waypoint=position(target);return redraw();},
      resize:redraw,
      setMode:function(value){mode=value==="overview"?"overview":"minimap";return redraw();},
      pick:function(offsetX,offsetY){
        if(disposed||!view||!Number.isFinite(offsetX)||!Number.isFinite(offsetY)||!inside(view,offsetX,offsetY,0))return null;
        if(atlas&&mode==="overview")return atlas.pick(view,offsetX,offsetY);
        return {x:view.x+(offsetX-view.width*.5)/view.scale,z:view.z+(offsetY-view.height*.5)/view.scale};
      },
      dispose:function(){disposed=true;view=null;previous="";}
    });
  }

  return Object.freeze({create:create});
});
