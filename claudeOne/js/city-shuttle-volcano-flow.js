/* A ground-following basalt channel. Rendering and player contact use the same front. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleVolcanoFlow=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var PATHS=new WeakMap();
  var CROSS=[-1,-.83,-.59,-.31,.03,.36,.66,.84,1];
  var SHELL=[.01,.22,.45,.77,.87,.73,.43,.18,.01];
  var LANE_HEAT=[.065,.34,.77,1,.91,.68,.31,.061];
  var BANK=[.090,.074,.069],ASH=[.151,.130,.112],CRUST=[.062,.052,.050];
  var RED=[.589,.086,.020],ORANGE=[.988,.284,.036],CORE=[1,.525,.099];
  var STONE={material:2,wx:5.1,wy:6.4,solid:false};

  function clamp(value){return Math.max(0,Math.min(1,value));}
  function mix(a,b,t){return a+(b-a)*t;}
  function ease(start,end,value){var t=clamp((value-start)/(end-start));return t*t*(3-2*t);}
  function tint(a,b,t){return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];}
  function grain(index,band){var wave=Math.sin(index*73.273+band*19.173)*4821.761;return wave-Math.floor(wave);}
  function unit(x,z){var length=Math.hypot(x,z);return [x/length,z/length];}
  function ground(site,x,z,fallback){
    var y=site.heightAt?.(x,z);
    return Number.isFinite(y)?y:fallback;
  }
  function pathFor(site){
    if(PATHS.has(site))return PATHS.get(site);
    if(!site.flow||site.flow.length<2)return null;
    var nodes=[],length=0;
    for(var knot of site.flow){
      var previous=nodes.at(-1),span=previous?Math.hypot(knot.x-previous.x,knot.z-previous.z):0;
      if(previous&&span<.03)continue;
      length+=span;
      nodes.push({...knot,width:knot.width>0?knot.width:12,distance:length});
    }
    if(nodes.length<2)return null;
    nodes.forEach(function(node,i){
      var a=nodes[Math.max(0,i-1)],b=nodes[Math.min(nodes.length-1,i+1)];
      var heading=unit(b.x-a.x,b.z-a.z);
      node.nx=-heading[1];node.nz=heading[0];
    });
    function collect(step){
      var stations=[];
      for(var i=1;i<nodes.length;i++){
        var a=nodes[i-1],b=nodes[i],count=Math.ceil((b.distance-a.distance)/step);
        for(var j=0;j<count;j++)stations.push(station(site,a,b,j/count));
      }
      stations.push(station(site,nodes.at(-2),nodes.at(-1),1));
      return stations;
    }
    var path={length:length,stations:collect(Math.max(3.6,length/106)),coarse:collect(12)};
    PATHS.set(site,path);
    return path;
  }
  function station(site,a,b,t){
    var x=mix(a.x,b.x,t),z=mix(a.z,b.z,t),y=mix(a.y,b.y,t),d=mix(a.distance,b.distance,t);
    var [nx,nz]=unit(mix(a.nx,b.nx,t),mix(a.nz,b.nz,t));
    var width=mix(a.width,b.width,t);
    var half=width*.5*(1+.075*Math.sin(d*.18)+.042*Math.cos(d*.38));
    var left=half*(1+.077*Math.cos(d*.12)),right=half*(1+.093*Math.sin(d*.23+.8));
    var row=CROSS.map(function(c,i){
      var offset=c*(c<0?left:right),edge=Math.abs(c);
      offset+=.12*Math.sin(d*.43+i*1.3)*(1-edge);
      var px=x+nx*offset,pz=z+nz*offset;
      var bankTilt=.10*Math.sin(d*.49+i*.84)+.14*Math.sin(d*.18-i*1.61);
      var lift=.055+SHELL[i]*(.69+.018*half+bankTilt);
      return [px,ground(site,px,pz,y)+lift,pz];
    });
    return {x:x,y:y,z:z,nx:nx,nz:nz,distance:d,width:width,left:left,right:right,row:row};
  }
  function ageOf(event){
    var phaseStart=event.phase==="eruption"?0:event.phase==="ashfall"?19:62;
    return event.eruptionAge??phaseStart+(event.phaseAge??0);
  }
  function frontOf(path,event){
    if(!event||!['eruption','ashfall','cool'].includes(event.phase))return 0;
    return path.length*clamp(event.flowProgress??ease(0,52,ageOf(event)));
  }
  function closingWidth(distance,front,length){
    var runout=front-distance;
    var taper=smoothFront(runout);
    return mix(taper,1,ease(length-13,length,front)*ease(3,22,length-distance));
  }
  function smoothFront(runout){return .24+.76*ease(0,7.5,runout);}
  function sample(a,b,t){return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];}
  function drawRow(site,row,front,length){
    var narrow=closingWidth(row.distance,front,length);
    if(narrow>.999)return row.row;
    var y=ground(site,row.x,row.z,row.y),centre=[row.x,y,row.z];
    return row.row.map(function(p,i){
      var narrowed=sample(centre,p,narrow);
      narrowed[1]=ground(site,narrowed[0],narrowed[2],y)+(.06+.78*SHELL[i])*narrow;
      return narrowed;
    });
  }
  function face(b,id,a,c,d,color,material){
    var ax=c[0]-a[0],ay=c[1]-a[1],az=c[2]-a[2],bx=d[0]-a[0],by=d[1]-a[1],bz=d[2]-a[2];
    if(Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)<.001)return;
    b.triangle(id,az*bx>ax*bz?[a,c,d]:[a,d,c],color,material);
  }
  function quad(b,id,a,c,d,e,color,material){
    face(b,id+"a",a,c,d,color,material);
    face(b,id+"b",a,d,e,color,material);
  }
  function lift(point,height){return [point[0],point[1]+height,point[2]];}
  function coat(lead,at,time,age,event,i,lane){
    var moving=event.reducedMotion?0:time;
    var broad=.64+.36*Math.sin(at*.18-moving*2.24+lane*.77);
    var tiny=.56+.44*Math.sin(at*.31-moving*3.1-lane*.83);
    var thermal=1.-ease(54,100,age);
    var fresh=1.-ease(9,69,lead-at);
    var feed=.62+.38*clamp(event.intensity??1);
    var energy=thermal*feed*clamp(.36+.38*fresh+.19*broad+.07*tiny);
    var heat=energy*LANE_HEAT[lane];
    var spectrum=tint(RED,tint(ORANGE,CORE,broad*.44),ease(.12,.77,heat));
    var dark=tint(CRUST,ASH,grain(i,lane)*.49);
    return {energy:energy,shell:1-fresh,color:tint(dark,spectrum,ease(.015,.53,heat)),
      style:heat>.105?{material:6,emission:heat*2.05,solid:false}:STONE};
  }
  function plate(b,id,a,c,lane,i,energy,shell){
    var seed=grain(i,lane),later=grain(i+371,lane),side=grain(i+553,lane);
    var start=.08+.27*seed,end=.75+.19*later;
    var coverage=.27+shell*.27+(1-energy)*.18;
    var lateral=mix(.22,.73,side),w0=Math.max(.025,lateral-coverage),w1=Math.min(.975,lateral+coverage);
    function point(u,v){return sample(sample(a[lane],c[lane],u),sample(a[lane+1],c[lane+1],u),v);}
    var lo=point(start,w0+.12*seed),tip=point(start+.15,w1),hi=point(end,w1-.12),tail=point(end-.12,w0);
    var mid=lift(point(mix(start,end,.56),mix(w0,w1,.53)),.17+.19*seed+.09*shell);
    var dark=tint(BANK,ASH,seed*.62),edge=tint(CRUST,BANK,side*.67);
    face(b,id+"-flat-a",lo,tip,mid,dark,STONE);
    face(b,id+"-flat-b",tip,hi,mid,tint(dark,ASH,.16),STONE);
    face(b,id+"-flat-c",hi,tail,mid,edge,STONE);
    face(b,id+"-flat-d",tail,lo,mid,tint(edge,dark,.48),STONE);
  }
  function filamentPoint(rows,distance,lane,across){
    var i=rows.findIndex(function(row){return row.distance>=distance;});
    var a=rows[Math.max(0,i-1)],c=rows[Math.max(0,i)];
    var along=i>0?(distance-a.distance)/(c.distance-a.distance):0;
    var upper=sample(a.row[lane],c.row[lane],along),lower=sample(a.row[lane+1],c.row[lane+1],along);
    return lift(sample(upper,lower,across),.064);
  }
  function drawFilaments(b,rows,front,length,time,age,event){
    var pulse=1-ease(55,88,age),motion=event.reducedMotion?0:time;
    if(front<19||pulse<.08)return;
    for(var i=0;i<22;i++){
      var seed=grain(i,23),speed=3.0+seed*2.65;
      var at=(i*17.64+motion*speed)%length;
      var end=at+5.3+seed*8.8;
      if(end>=front-9||at<1)continue;
      var lane=2+(i%4),cross=.13+grain(i,24)*.54;
      var width=.14+seed*.18,mid=mix(at,end,.42);
      var a=filamentPoint(rows,at,lane,cross+.014),c=filamentPoint(rows,mid,lane,cross-width*.24);
      var d=filamentPoint(rows,end,lane,cross+width*.82),e=filamentPoint(rows,mid,lane,cross+width);
      var paint=tint(RED,CORE,pulse*(.44+seed*.24));
      quad(b,"hot-thread-"+i,a,c,d,e,paint,{material:6,emission:pulse*1.45,solid:false});
    }
  }
  function draw(b,site,event,eye){
    if(!event||event.phase==="warning")return;
    var path=pathFor(site);
    if(!path)return;
    var front=frontOf(path,event);
    if(front<.12)return;
    var age=ageOf(event),time=event.age??age;
    var ex=eye?.x??eye?.[0]??site.vent?.x??0,ez=eye?.z??eye?.[2]??site.vent?.z??0;
    var closest=path.coarse.reduce(function(best,p){return Math.min(best,Math.hypot(p.x-ex,p.z-ez));},Infinity);
    if(closest>=2050)return;
    b.site("volcano-flow","黑石岬熔岩沟",0,0,"流动的熔岩、凝固的表壳与前缘",function(mesh){
      var rows=closest<810?path.stations:path.coarse;
      var pre=drawRow(site,rows[0],front,path.length);
      for(var i=1;i<rows.length;i++){
        var left=rows[i-1],right=rows[i],tip=front<right.distance;
        if(front-left.distance<.1)break;
        if(tip)right=station(site,left,right,(front-left.distance)/(right.distance-left.distance));
        var post=drawRow(site,right,front,path.length);
        var mid=(left.distance+right.distance)*.5,range=Math.hypot((left.x+right.x)*.5-ex,(left.z+right.z)*.5-ez);
        if(range<2050){
          for(var j=0;j<CROSS.length-1;j++){
            var paint=coat(front,mid,time,age,event,i,j),id="lava-"+i+"-"+j;
            quad(mesh,id,pre[j],post[j],post[j+1],pre[j+1],paint.color,paint.style);
            var crustChance=paint.shell*.51+(1-paint.energy)*.37;
            if(range<680&&j>0&&j<7&&right.distance-left.distance>1.1&&grain(i+59,j)<crustChance){
              plate(mesh,id,pre,post,j,i,paint.energy,paint.shell);
            }
          }
          if(tip||i===rows.length-1){
            for(var edge=0;edge<CROSS.length-1;edge++){
              var a=post[edge],c=post[edge+1],edgeStyle=coat(front,front,time,age,event,i,edge);
              quad(mesh,"lava-front-"+edge,a,c,lift(c,-.22),lift(a,-.22),edgeStyle.color,edgeStyle.style);
            }
          }
        }
        pre=post;
        if(tip)break;
      }
      if(closest<470)drawFilaments(mesh,rows,front,path.length,time,age,event);
    });
  }
  function hazardAt(site,event,x,z,feetY){
    if(!event||event.phase==="warning"||ageOf(event)>98)return false;
    var path=pathFor(site);
    if(!path)return false;
    var front=frontOf(path,event);
    if(front<=0)return false;
    var rows=path.stations;
    for(var i=1;i<rows.length;i++){
      var a=rows[i-1],c=rows[i],span=c.distance-a.distance;
      if(a.distance>=front)break;
      var dx=c.x-a.x,dz=c.z-a.z,t=((x-a.x)*dx+(z-a.z)*dz)/(span*span);
      if(t<0||t>1)continue;
      var travelled=a.distance+t*span;
      if(travelled>front)continue;
      var delta=(-dz*(x-a.x)+dx*(z-a.z))/span;
      var width=(delta<0?mix(a.left,c.left,t):mix(a.right,c.right,t))*closingWidth(travelled,front,path.length);
      if(Math.abs(delta)>width*.83)continue;
      var y=ground(site,x,z,mix(a.y,c.y,t));
      if(feetY==null||feetY>=y-2.5&&feetY<=y+2.65)return true;
    }
    return false;
  }
  return Object.freeze({draw:draw,hazardAt:hazardAt});
});
