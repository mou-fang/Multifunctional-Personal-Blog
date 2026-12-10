/* The main view composites rain after depth-based contact shadows. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleWeatherVisual=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var WEATHER_POST=`
    vec3 rainRandom(vec2 cell, float salt){
      vec3 key=fract(vec3(cell.x,cell.y,cell.x+cell.y)*vec3(.1031,.11369,.13787)+salt);
      key+=dot(key,key.yzx+19.19);
      return fract((key.xxy+key.yzz)*key.zyx);
    }

    float rainStreaks(vec2 point, float pixelHeight, float depth, float seconds, float intensity,
      float lean, vec2 grid, vec2 distanceBand, float speed, float lengthRatio, float width, float salt){
      // Each lane has a fixed fall speed. The row index is carried with the drop.
      float sideways=point.x+lean*point.y;
      float lane=floor(sideways/grid.x);
      vec3 laneSeed=rainRandom(vec2(lane,0.),salt);
      float height=(point.y+seconds*speed*mix(.79,1.22,laneSeed.x))/grid.y+laneSeed.y;
      vec3 drop=rainRandom(vec2(lane,floor(height)),salt+.237);
      float density=clamp(intensity*(.32+.40*intensity),0.,.72);
      if(drop.x>=density)return 0.;

      float front=.27+.20*drop.y;
      float trail=lengthRatio*mix(.54,1.08,drop.z)*mix(.85,1.14,intensity);
      float along=(fract(height)-front)/trail;
      if(along<0.||along>1.)return 0.;

      float crossOffset=abs(sideways-(lane+.22+.56*drop.z)*grid.x);
      float core=width*mix(1.,.29,along);
      float edge=max(pixelHeight*.42,width*.28);
      float lateral=1.-smoothstep(max(0.,core-edge),core+edge,crossOffset);
      float tip=smoothstep(0.,.12,along);
      float falloff=(1.-along)*(1.-along);
      float range=mix(distanceBand.x,distanceBand.y,drop.y);
      float visible=smoothstep(range*.78,range*1.15,depth);
      return lateral*tip*falloff*visible*mix(.51,1.,drop.z);
    }

    vec3 rainComposite(vec3 scene, vec2 uv, vec2 pixel, float depthMeters, float weatherTime,
      float intensity, vec2 wind, float night, bool reducedMotion, float foregroundExposure){
      if(intensity<=.001)return scene;

      float depth=max(0.,depthMeters-(1.-foregroundExposure)*6.);
      float hazeStrength=.0011+.014*intensity*intensity;
      float veil=(1.-exp(-min(depth,1800.)*hazeStrength))*intensity*(.24+.53*intensity);
      vec3 vapor=mix(vec3(.44,.49,.54),vec3(.11,.16,.22),night);
      vec3 result=mix(scene,vapor,veil);

      // Plane positions use viewport height for both axes. The streak width is stable
      // across normal and high-resolution render targets.
      vec2 point=(uv-.5)*vec2(pixel.y/pixel.x,1.);
      float clock=reducedMotion?.631:weatherTime;
      float lean=clamp(.76*wind.x,-.76,.76);
      float fall=1.-.19*wind.y;
      float distant=rainStreaks(point,pixel.y,depth,clock,intensity,lean*.72,
        vec2(.0127,.141),vec2(13.,34.),fall*1.34,.26,.00056,.381);
      float middle=0.,close=0.;
      if(!reducedMotion&&foregroundExposure>.001){
        middle=rainStreaks(point,pixel.y,depth,clock,intensity,lean,
          vec2(.026,.231),vec2(3.8,11.),fall*2.24,.43,.00085,.117);
        close=rainStreaks(point,pixel.y,depth,clock,intensity,lean*1.18,
          vec2(.057,.379),vec2(.72,2.8),fall*3.38,.48,.00148,.627);
      }
      float luma=dot(scene,vec3(.2126,.7152,.0722));
      vec3 glint=mix(vec3(.72,.80,.87),vec3(.61,.71,.83),night);
      float opacity=(distant*.22+(middle*.30+close*.38)*foregroundExposure)*mix(.64,1.,smoothstep(.06,.49,luma));
      opacity*=mix(.52,1.,intensity)*(reducedMotion?.53:1.);
      return mix(result,max(result,glint),clamp(opacity,0.,.65));
    }

    float ashMotes(vec2 p,float clock,vec2 spacing,float strength,float salt,float width){
      float column=floor(p.x/spacing.x);
      vec3 columnSeed=rainRandom(vec2(column,0.),salt);
      p.y+=clock*mix(.055,.18,columnSeed.y);
      vec2 scaled=p/spacing,cell=floor(scaled);
      vec3 seed=rainRandom(cell,salt+.4);
      vec2 centre=.20+.60*seed.yz;
      centre.x+=.12*sin(clock*2.1+seed.z*24.);
      vec2 q=fract(scaled)-centre;
      q.x+=.34*q.y;
      float rock=1.-smoothstep(width*.52,width,length(q*vec2(.81,1.13)));
      return rock*step(seed.x,.12+.56*strength)*mix(.40,1.,seed.z);
    }

    vec3 hailComposite(vec3 scene,vec2 uv,vec2 pixel,float depth,float clock,
      float hail,vec2 wind,float night,bool quiet){
      if(hail<.005)return scene;
      float veil=(1.-exp(-max(0.,depth-9.)*(.0012+.0030*hail)))*hail*.48;
      vec3 grey=mix(vec3(.41,.46,.48),vec3(.068,.093,.124),night);
      vec3 result=mix(scene,grey,veil);
      if(quiet||depth<20.)return result;
      vec2 p=(uv-.5)*vec2(pixel.y/pixel.x,1.);
      p.x+=p.y*.37*wind.x;
      vec2 spacing=vec2(.018,.07),grid=p/spacing;
      float lane=floor(grid.x);
      vec3 stream=rainRandom(vec2(lane,1.),.9207);
      grid.y+=clock*mix(17.,31.,stream.y);
      vec3 grain=rainRandom(vec2(lane,floor(grid.y)),.344);
      vec2 offset=fract(grid)-(.23+.55*grain.yz);
      float size=mix(.04,.11,grain.z);
      float drop=(1.-smoothstep(size*.62,size,length(offset*vec2(1.30,.66))))*step(grain.x,.23+.53*hail);
      float stretch=1.-smoothstep(.27,.47,length(offset*vec2(3.2,.92)));
      float gate=smoothstep(20.,58.,depth);
      return mix(result,vec3(.69,.77,.83),gate*hail*(drop*.44+stretch*.072));
    }

    vec3 windDustComposite(vec3 scene,vec2 uv,float depth,float clock,float dust,float night,bool quiet){
      if(dust<.003)return scene;
      float distance=max(0.,depth-8.);
      float fog=(1.-exp(-distance*.0051))*dust*.44;
      vec3 tone=mix(vec3(.48,.415,.351),vec3(.163,.139,.124),night);
      vec3 result=mix(scene,tone,fog);
      if(quiet||depth<15.)return result;
      vec2 p=uv*vec2(8.,31.);
      p.x-=clock*1.36;
      float streak=rainRandom(floor(p),.823).y;
      float band=pow(max(0.,sin(p.y*3.89+.81*streak+.32*p.x)),13.);
      float front=smoothstep(15.,70.,depth)*exp(-max(0.,depth-245.)*.004);
      return mix(result,tone,band*front*dust*.13*(.18+.82*streak));
    }

    vec3 ashComposite(vec3 scene,vec2 uv,vec2 pixel,float depth,float clock,
      float ash,vec2 wind,float night,bool quiet,float exposure){
      if(ash<=.001)return scene;
      float distance=max(0.,depth-(1.-exposure)*9.);
      float veil=(1.-exp(-distance*(.00045+.0052*ash*ash)))*ash*.82;
      vec3 cloud=mix(vec3(.46,.429,.401),vec3(.14,.137,.146),night);
      vec3 result=mix(scene,cloud,veil);
      if(quiet||exposure<.02)return result;
      vec2 p=(uv-.5)*vec2(pixel.y/pixel.x,1.);
      p.x-=wind.x*clock*.013;
      float fine=ashMotes(p,clock,vec2(.010,.018),ash,.916,.064)*smoothstep(6.,17.,depth);
      float middle=ashMotes(p,clock*.73,vec2(.023,.039),ash,.106,.066)*smoothstep(2.,8.,depth);
      float close=ashMotes(p,clock*1.62,vec2(.060,.098),ash,.337,.050)*smoothstep(.72,2.3,depth);
      float grains=(fine*.31+middle*.52+close*.68)*ash*exposure;
      vec3 dust=mix(vec3(.655,.606,.523),vec3(.305,.288,.265),night);
      vec3 flakes=mix(dust,vec3(.20,.179,.157),smoothstep(.22,.66,dot(result,vec3(.22,.70,.08))));
      return mix(result,flakes,clamp(grains,0.,.72));
    }`;

  return Object.freeze({WEATHER_POST:WEATHER_POST});
});
