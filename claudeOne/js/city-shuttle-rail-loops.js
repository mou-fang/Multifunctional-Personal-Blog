/* Closed, metre-addressed 3D metro paths. One geometric source for stations,
 * civil works, timetable, camera and each individual carriage. Y is the
 * station floor, not the rail head. World axes are +X east, +Z south. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleRailLoops=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const OFFSET=4.68,FLOOR=.92,GAUGE=.76;
  const wrap=(d,L)=>(d%L+L)%L;
  const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

  // The previous and next segments share their tangent. Centripetal knot
  // spacing avoids overshoot where a 60 m station joins a long express leg.
  function catmull(a,b,c,d){
    const h=Math.sqrt(gap(a,b)),k=Math.sqrt(gap(b,c)),m=Math.sqrt(gap(c,d));
    if(Math.min(h,k,m)<1e-6)throw new Error("Repeated metro control point");
    return b.map((v,i)=>{
      const left=k*((v-a[i])/h-(c[i]-a[i])/(h+k))+(c[i]-v);
      const right=c[i]-v+k*((d[i]-c[i])/m-(d[i]-v)/(m+k));
      return [v,left,3*(c[i]-v)-2*left-right,2*(v-c[i])+left+right];
    });
  }
  function evalAt(poly,u){return poly.map(([a,b,c,d])=>a+u*(b+u*(c+u*d)));}
  function tangent(poly,u){return poly.map(([,b,c,d])=>b+u*(2*c+3*u*d));}

  class CatmullRomCurve3{
    constructor(points){
      this.closed=true;
      this.length=0;
      this.knots=[];
      this.arcs=[];
      const n=points.length,at=i=>points[(i+n)%n];
      for(let i=0;i<n;i++){
        const poly=catmull(at(i-1),at(i),at(i+1),at(i+2));
        const steps=Math.max(24,Math.ceil(gap(at(i),at(i+1))/2.2));
        this.knots.push(this.length);
        let previous=at(i);
        for(let j=1;j<=steps;j++){
          const next=evalAt(poly,j/steps),length=gap(previous,next);
          this.arcs.push({start:this.length,length,poly,index:j-1,steps,origin:previous});
          this.length+=length;
          previous=next;
        }
      }
    }
    sample(meters){
      if(!Number.isFinite(meters))throw new TypeError("Expected metres along a metro loop");
      const at=wrap(meters,this.length);
      let lo=0,hi=this.arcs.length;
      while(lo+1<hi){
        const mid=(lo+hi)>>1;
        if(this.arcs[mid].start<=at)lo=mid;else hi=mid;
      }
      const span=this.arcs[lo],distance=at-span.start;
      // Correct the lookup-table estimate in arc space. In particular,
      // berth markers stay millimetre-aligned on unequal-length segments.
      const guess=(span.index+distance/span.length)/span.steps;
      const residual=distance-gap(evalAt(span.poly,guess),span.origin);
      const u=guess+residual/Math.hypot(...tangent(span.poly,guess));
      const [x,y,z]=evalAt(span.poly,u),[ex,ey,ez]=tangent(span.poly,u),h=Math.hypot(ex,ez);
      return {x,y,z,dx:ex/h,dz:ez/h,pitch:-Math.atan2(ey,h),yaw:Math.atan2(ex,ez)};
    }
  }

  function authorLine(id,name,draw){
    const stations=[],points=[];
    function guide(...vectors){points.push(...vectors);}
    function stop(id,name,x,y,z,dx,dz,legacy=false){
      const knot=points.length+2;
      // Four collinear controls around the stop give a level, straight
      // docking zone for both 81 m trains, on either side of the island.
      for(const meters of (id==="wild"?[-122,-67,0,67,86]:[-122,-70,0,70,122]))guide([x+dx*meters,y,z+dz*meters]);
      stations.push({id,name,x,y,z,dx,dz,knot,legacy});
    }
    draw(stop,guide);
    const curve=new CatmullRomCurve3(points);
    stations.forEach(s=>{s.at=curve.knots[s.knot];delete s.knot;Object.freeze(s);});
    return Object.freeze({id,name,curve,length:curve.length,stations:Object.freeze(stations)});
  }

  const daylight=authorLine("L1","橘子海观光环线",(stop,guide)=>{
    stop("cbd","CBD 灯光秀总站",1110,21,-389,1,0);
    guide([1390,54,-388],[1540,91,-305],[1580,119,-132],[1490,141,-18],
      [1320,166,-30],[1270,192,-174],[1380,203,-275],[1550,212,-206],
      [1600,198,8],[1550,198,530],[1490,182,1100],[1330,152,1584],
      [887,151,1665],[390,155,1680],[-74,117,1584],[-328,60,1560]);
    stop("kowloon","九龙城寨穿楼站",-620,25,1560,-1,0);
    guide([-908,74,1541],[-1250,110,1390],[-1555,87,1230],[-1870,72,1163],
      [-2200,63,1177],[-2381,58,1120],[-2430,51,970],[-2308,48,834],[-2000,38,820],
      [-1538,33,839],[-1010,27,890],[-515,20,917],[-95,9,912],[180,2.89,880]);
    stop("orange","橘子海跨海低空轨",427,2.89,880,1,0);
    guide([773,2.89,882],[1130,7,890],[1560,18,910],[2050,44,879],
      [2490,69,736],[2670,82,404],[2600,93,-207],[2550,93,-824]);
    stop("port","重工业毒液港",2550,52,-1190,0,-1);
    guide([2660,76,-1612],[2770,85,-1870],[2760,60,-2040],[2670,37,-2170],[2530,15.12,-2220],[2440,15.12,-2220]);
    // The old elevated railway is now the north side of this loop. All
    // five platforms, depot, west driver entrance and street walks remain.
    stop("eastern-terminal","东港枢纽站",2300,15.12,-2220,-1,0,true);
    stop("east","东港站",1710,15.12,-2220,-1,0,true);
    stop("central","北城站",-610,15.12,-2220,-1,0,true);
    stop("west","西湾站",-1490,15.12,-2220,-1,0,true);
    stop("western-terminal","西城枢纽站",-2300,15.12,-2220,-1,0,true);
    guide([-2440,15.12,-2220],[-2465,15.12,-2220],[-2535,31,-2220],[-2710,75,-2132],
      [-2765,106,-1795],[-2530,165,-1360],[-2100,195,-1115],
      [-1570,229,-1080],[-1270,217,-1004],[-1020,199,-1015],[-780,93,-1025]);
    stop("icey-jct","艾希城 · 天台换乘",-480,34,-1025,1,0);
    guide([-255,58,-1025],[-130,101,-1025],[224,172,-998],[625,157,-855],[732,105,-592],[841,59,-441],[936,30,-389]);
  });

  const deep=authorLine("L2","艾希空轨 · 地心环线",(stop,guide)=>{
    stop("icey","艾希城 · 玻璃空轨",-480,25,-1025,1,0);
    // One complete descending turn around the light well.
    for(let n=0;n<=24;n++){
      const a=n*Math.PI/12;
      guide([70+308*Math.sin(a),25-101*(n<6?Math.pow(n/6,2)*.25:n/24),-1333+308*Math.cos(a)]);
    }
    guide([135,-86,-996],[201,-93,-883],[271,-94,-820]);
    stop("crystal","地心璀璨水晶矿场",470,-94,-820,1,0);
    guide([781,-93,-811],[1057,-85,-692],[1206,-89,-467],[1260,-94,-205]);
    stop("jungle","地心发光原始丛林",1260,-94,70,0,1);
    guide([1252,-92,422],[1156,-86,721],[967,-89,1020],[758,-94,1160]);
    stop("lab","废弃生化禁区",455,-94,1160,-1,0);
    guide([-8,-89,1110],[-305,-83,924],[-520,-86,605],[-730,-94,230]);
    stop("ghost404","404 废案幽灵神庙站",-1000,-94,230,-1,0);
    guide([-1355,-90,172],[-1610,-84,-163],[-1773,-87,-517],[-2015,-94,-760]);
    stop("magma","地心岩浆工业峡谷",-2330,-94,-760,-1,0);
    guide([-2665,-58,-724],[-2916,5,-622],[-3077,33,-720],[-3140,48,-986]);
    stop("wild","曹家湾荒野神秘站",-3110,58,-1300,0,-1);
    guide([-3116,71,-1420],[-3136,101,-1487],[-3216,161,-1725],[-2930,220,-1950],[-2465,196,-1860],
      [-2125,197,-1629],[-1600,195,-1515],[-1153,146,-1290],[-843,92,-1050],[-721,55,-1025]);
  });

  const LINES=Object.freeze([daylight,deep]);
  function sample(line,meters){return line.curve.sample(meters);}
  function track(line,meters,direction){
    const p=sample(line,meters),dx=p.dx*direction,dz=p.dz*direction;
    return {x:p.x+dz*OFFSET,y:p.y-FLOOR,z:p.z-dx*OFFSET,yaw:Math.atan2(dx,dz),
      pitch:p.pitch*direction,doorSide:-1,lineId:line.id,meters:wrap(meters,line.length),
      suspended:line===deep&&(p.y>=-5)};
  }
  // Subdivide curves, not straight viaducts. The previous 4,880 m of
  // bridge already carry both tracks; don't draw a second set on top.
  function infrastructure(b,tailId){
    for(const line of LINES){
      if(tailId!=null&&line.id!==tailId)continue;
      b.site("metro-loop-"+line.id,line.name,0,0,"双向实车、分段立体弯轨与贯通站台",()=>{
        let count=0,blade=0,emit=true;
        function chord(a,c,p=sample(line,a),q=sample(line,c)){
          if(p.z===-2220&&q.z===-2220&&Math.max(Math.abs(p.x),Math.abs(q.x))<=2440.001&&p.x>q.x)return;
          const mid=(a+c)/2,m=sample(line,mid);
          const bend=t=>{
            const v=sample(line,a+t*(c-a));
            return Math.hypot(v.x-p.x-(q.x-p.x)*t,v.y-p.y-(q.y-p.y)*t,v.z-p.z-(q.z-p.z)*t);
          };
          if(c-a>52||bend(.5)>.155||bend(.25)>.155||bend(.75)>.155){
            chord(a,mid,p,m);chord(mid,c,m,q);return;
          }
          const local=(v,x,y)=>[v.x+v.dz*x,v.y+y,v.z-v.dx*x];
          const hanging=line===deep&&m.y>=-5;
          const beam=hanging?3.85:-1.48,rail=hanging?3.53:-.96;
          const id="section-"+count++ +"-";
          const trestle=line===daylight&&m.z>705&&m.z<995&&m.y>6&&a>blade;
          if(trestle)blade=a+105;
          if(!emit)return;
          for(const sign of [-1,1]){
            const centre=OFFSET*sign,pa=local(p,centre,beam),pc=local(q,centre,beam);
            const [dx,dy,dz]=pc.map((n,i)=>n-pa[i]);
            b.part(id+"deck-"+sign,(pa[0]+pc[0])/2,(pa[1]+pc[1])/2,(pa[2]+pc[2])/2,
              hanging?2.24:3.72,hanging?.54:.82,Math.hypot(dx,dy,dz)+.52,hanging?"silver":"roof",
              {yaw:Math.atan2(dx,dz),pitch:-Math.atan2(dy,Math.hypot(dx,dz)),material:21,solid:false});
            for(const edge of [-1,1]){
              const x=centre+edge*GAUGE;
              const shimmer=line===deep&&sign===edge;
              b.beam(id+"rail-"+sign+"-"+edge,local(p,x,rail),local(q,x,rail),.14,shimmer?"teal":"silver",
                {solid:false,material:shimmer?6:21,emission:shimmer?1.24:0});
            }
          }
          // River trestles only: city platforms have their own stairs and
          // columns, and no new invisible collision may block existing roads.
          if(trestle){
            b.cylinder(id+"pier",m.x,m.y/2-2,m.z,.94,m.y,.94,"stone",{solid:false});
            b.beam(id+"cap",local(m,-5.9,-2.05),local(m,5.9,-2.05),.83,"silver",{material:21,solid:false});
          }
        }
        // Each loop starts with the five guide points of one terminal.
        // Keep those four real sections with their owner in the compact
        // world. WebGL regenerates the non-solid remainder from this same
        // curve, counting the prefix too so labels and trestle pitch match.
        const knots=line.curve.knots,terminalSpans=4;
        for(let i=0;i<knots.length;i++){
          if(i===terminalSpans&&b.paintRuns){
            b.paintRuns.push({rail:line.id,at:b.objects.length});
            break;
          }
          emit=tailId==null||i>=terminalSpans;
          chord(knots[i],knots[i+1]??line.length);
        }
      },{kind:"rail"});
    }
  }
  return Object.freeze({LINES,CatmullRomCurve3,infrastructure,sample,track,wrap,OFFSET,FLOOR,GAUGE});
});
