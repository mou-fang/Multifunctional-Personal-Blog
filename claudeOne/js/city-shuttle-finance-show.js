/* Coordinated media glazing on three existing towers across Financial Culture Street. */
(function(root){
  "use strict";
  var MATERIAL=43,ID="finance-promenade",X=1110,Z=-388,FLOOR=.374,LENS_PLANE=250;
  var SPAWN=Object.freeze({id:ID,name:"平安商圈 · 楼宇灯光秀",x:X,y:FLOOR+1.66,z:Z,yaw:.046,pitch:.419});
  var PANELS={
    "metro/landmark-pingan":["tapered-tower-"],
    "metro/block-culture-north-corners":["chamfered-financial-","east-offset-office","east-offset-top"]
  };
  var SOURCE="https://cgj.sz.gov.cn/zwgk/tzgg/content/post_10731089.html";

  function author(b){
    for(var site of b.sites){
      var panels=PANELS[site.id];
      if(!panels)continue;
      for(var i=site.start;i<site.start+site.count;i++){
        var object=b.objects[i],material=object.values[16]===3?12:10;
        var part=object.id.slice(site.id.length+1);
        if(object.values[material]===1&&panels.some(function(prefix){return part.startsWith(prefix);}))object.values[material]=MATERIAL;
      }
    }
    b.site(ID,"平安商圈 · 观灯步道",X,Z,
      "文化横街南侧与现有街道相通的公共观灯步道，面向平安主塔、切角金融楼和玻璃办公塔的三面联动灯光",function(){
        b.part("promenade",0,FLOOR-.19,1,104,.38,14,[.482,.483,.456],{material:24,wx:.72,wy:.99});
        b.part("market-square-connection",0,.01,9.1,104,.65,21.2,[.466,.464,.441],{material:24,wx:.76,wy:.84});
        for(var side of [-1,1]){
          var at=side*36;
          b.part("seat-wood-"+side,at,.874,5.3,5.82,.10,.616,[.362,.311,.241],{material:26,wx:.164,wy:.382});
          b.part("seat-back-"+side,at,1.105,5.59,5.82,.39,.089,[.392,.322,.246],{material:26,wx:.204,wy:.383});
          for(var leg of [-1,1])b.part("seat-leg-"+side+"-"+leg,at+leg*2.31,.59,5.36,.13,.52,.51,[.266,.321,.315],{material:21});
          for(var i=0;i<3;i++){
            var x=side*(15+i*15.7);
            b.part("recessed-path-marker-"+side+"-"+i,x,FLOOR+.011,-5.31,.42,.024,.092,
              [.683,.705,.585],{material:6,emission:.18,solid:false});
          }
        }
      },{kind:"public-space",source:SOURCE,bounds:[X-52,X+52,Z-6,Z+19.7]});
  }

  // Project the same artwork from the viewing promenade onto the real tower planes.
  // The existing mullions and LED carrier spacing stay fixed in world space.
  var SHADER=`
    float showBand(float offset,float width){
      return 1.-smoothstep(width*.24,width,abs(offset));
    }
    vec3 promenadeRiver(vec2 q,float t){
      float axial=q.x*.018-t*.69;
      float first=71.+sin(axial)*21.+sin(axial*.57+1.2)*16.;
      float second=104.+sin(axial+.9)*22.+cos(q.x*.033+t*.56)*8.;
      float third=33.+sin(axial*1.35-1.4)*12.;
      float water=(showBand(q.y-first,21.)*.82+showBand(q.y-second,18.)*.65+showBand(q.y-third,14.)*.42);
      float crest=showBand(q.y-first,5.)*.78+showBand(q.y-second,3.4)*.40;
      float ripple=showBand(mod(q.y-7.*sin(q.x*.024-t*.9),16.)-8.,1.6)*water;
      float passage=showBand(q.x-mix(-266.,259.,fract(t/8.)),54.);
      return vec3(.035,.59,.58)*water+vec3(.29,.94,.83)*crest+vec3(.40,.68,.95)*(ripple*.36+passage*water*.62);
    }
    vec3 promenadeHarbor(vec2 q,float t){
      float skyline=67.+13.*sin(q.x*.024)+13.*sin(q.x*.059+1.)+8.*sin(q.x*.105);
      float stepped=5.*floor(skyline*.2)+5.*floor(mod(q.x+210.,34.)*.18);
      float horizon=showBand(q.y-stepped,7.8);
      float body=smoothstep(21.,34.,q.y)*(1.-smoothstep(8.,20.,q.y-stepped));
      float paths=showBand(mod(q.x+11.*sin(t*.62+q.y*.035),33.)-16.5,2.8);
      float sun=showBand(length((q-vec2(12.,163.))*vec2(.91,1.))-49.,5.7);
      float sunFade=smoothstep(71.,104.,q.y);
      float amber=showBand(q.y-110.-abs(q.x)*.16+11.*sin(t*.78-q.x*.04),20.5);
      return vec3(.95,.53,.145)*(horizon*.86+body*.26+sun*sunFade*.68)+
        vec3(.40,.72,.96)*paths*body*.72+vec3(.86,.31,.27)*amber*.76;
    }
    float promenadeBurst(vec2 q,vec2 center,float age,float r,float seed){
      vec2 d=q-center;
      float angle=atan(d.y,d.x)+seed;
      float rad=length(d);
      float spokes=18.;
      float a=angle*spokes/6.2831853;
      float branch=floor(a+.5);
      float grain=fract(sin(branch*207.156+seed*46.27)*4137.916);
      float wheel=fract(a+.5)-.5;
      float radius=r*(1.-exp(-2.8*age))*(.73+.29*grain);
      float sparks=showBand(rad-radius,max(3.,r*.13))*(1.-smoothstep(.055,.26,abs(wheel)));
      float trail=showBand(rad-radius*.76,max(3.7,r*.26))*(1.-smoothstep(.022,.145,abs(wheel)));
      float fade=smoothstep(.04,.25,age)*(1.-smoothstep(.64,1.,age));
      return (sparks*.91+trail*.39)*fade;
    }
    vec3 promenadeFireworks(vec2 q,float t,bool still){
      float local=mod(t,7.8);
      float a=still?.54:clamp(local/3.1,0.,1.);
      float b=still?.46:clamp((local-1.32)/3.3,0.,1.);
      float c=still?.61:clamp((local-2.04)/3.9,0.,1.);
      float left=promenadeBurst(q,vec2(-142.,188.),a,63.,.13);
      float centre=promenadeBurst(q,vec2(25.,187.),b,42.,.84);
      float right=promenadeBurst(q,vec2(145.,169.),c,56.,1.93);
      float crowd=showBand(q.y-48.-sin(q.x*.024)*18.,19.)*.23;
      return vec3(1.,.67,.25)*left+vec3(.26,.74,1.)*centre+vec3(1.,.37,.48)*right+vec3(.32,.77,.72)*crowd;
    }
    vec3 financeScreen(vec3 p,vec3 n,vec2 pane,vec2 footprint,float t,bool still){
      float reach=${LENS_PLANE.toFixed(1)}/max(67.,${Z.toFixed(1)}-p.z);
      vec2 q=vec2(p.x-${X.toFixed(1)},p.y-${(FLOOR+1.66).toFixed(3)})*reach;
      float cycle=mod(t,66.);
      float river=1.-smoothstep(19.,23.,cycle);
      float harbor=smoothstep(18.,23.,cycle)*(1.-smoothstep(41.,46.,cycle));
      float fireworks=smoothstep(41.,46.,cycle)*(1.-smoothstep(62.,66.,cycle));
      river=max(river,smoothstep(63.,66.,cycle));
      vec3 artwork=vec3(0.);
      if(still){
        artwork=promenadeRiver(q,4.5)*.66+promenadeFireworks(q,0.,true)*.51;
      }else{
        if(river>0.)artwork+=promenadeRiver(q,t)*river;
        if(harbor>0.)artwork+=promenadeHarbor(q,t)*harbor;
        if(fireworks>0.)artwork+=promenadeFireworks(q,cycle-43.5,false)*fireworks;
      }
      #ifdef CITY_AFTERHOURS
      vec2 spreadQ=fwidth(q);
      artwork=ahShow(artwork,q,t,still,clamp(.64*max(spreadQ.x,spreadQ.y),.27,1.8));
      #endif
      vec2 lattice=p.xy/vec2(1.84,2.15);
      float spread=max(fwidth(lattice.x),fwidth(lattice.y));
      float diode=1.-smoothstep(.25,.27+spread*.52,length(fract(lattice)-.5));
      float resolution=smoothstep(.19,.72,spread);
      float mullion=min(min(pane.x,1.-pane.x),min(pane.y,1.-pane.y));
      float panel=mix(smoothstep(.04,.11,mullion),.85,smoothstep(.27,.84,max(footprint.x,footprint.y)));
      float screen=smoothstep(13.,29.,p.y)*(1.-smoothstep(545.,588.,p.y))*smoothstep(.09,.37,n.z);
      return artwork*screen*panel*mix(.09+diode*.91,.65,resolution)*1.66;
    }`;

  var api=Object.freeze({ID:ID,SPAWN:SPAWN,MATERIAL:MATERIAL,SOURCE:SOURCE,SHADER:SHADER,author:author,
    revisits:function(id){return !!PANELS[id];}});
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleFinanceShow=api;
})(typeof window!=="undefined"?window:globalThis);
