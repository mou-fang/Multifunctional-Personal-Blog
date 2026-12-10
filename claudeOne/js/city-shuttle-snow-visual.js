/* Screen-space snowfall and world-space snow cover for the original view. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleSnowVisual=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var SNOW_POST=`
    vec3 flakeSeed(vec2 cell,float salt){
      vec3 key=fract(vec3(cell.x,cell.y,cell.x+cell.y)*vec3(.1031,.1123,.1379)+salt);
      key+=dot(key,key.yzx+19.19);
      return fract((key.xxy+key.yzz)*key.zyx);
    }

    float flakeLayer(vec2 point,float pixelHeight,float depth,float seconds,float density,
      vec2 drift,vec2 spacing,vec2 distances,float size,float softness,float salt){
      vec2 at=(point+seconds*drift)/spacing;
      vec2 cell=floor(at);
      vec3 seed=flakeSeed(cell,salt);
      float presence=1.-smoothstep(density-.13,density,seed.x);
      if(presence<=0.)return 0.;

      float phase=seed.z*6.2831853;
      vec2 flutter=vec2(sin(seconds*(.79+seed.y*1.72)+phase),cos(seconds*.93+phase));
      vec2 center=vec2(.30)+.40*seed.yz+flutter*vec2(.093,.045);
      vec2 offset=(fract(at)-center)*spacing;
      offset.x+=offset.y*.30*sin(seconds*1.5+phase);
      float radius=size*mix(.47,1.27,seed.y);
      float edge=max(pixelHeight*.54,radius*softness);
      float silhouette=1.-smoothstep(max(0.,radius-edge),radius+edge,length(offset*vec2(.84,1.)));
      float range=mix(distances.x,distances.y,seed.z);
      return presence*silhouette*smoothstep(range*.81,range*1.12,depth)*mix(.64,1.,seed.z);
    }

    vec3 snowComposite(vec3 scene,vec2 uv,vec2 pixel,float depthMeters,float weatherTime,
      float intensity,vec2 wind,float night,bool reducedMotion,float foregroundExposure){
      if(intensity<=.001)return scene;
      float amount=clamp(intensity,0.,1.);
      float exposure=clamp(foregroundExposure,0.,1.);
      float depth=max(0.,depthMeters-(1.-exposure)*5.);
      float mist=amount*(.18+.53*amount);
      float veil=(1.-exp(-min(depth,1600.)*(.0018+.018*amount*amount)))*mist;
      vec3 frost=mix(vec3(.647,.703,.744),vec3(.145,.195,.269),night);
      vec3 result=mix(scene,frost,veil);

      // All widths are measured in fractions of viewport height.
      vec2 point=(uv-.5)*vec2(pixel.y/pixel.x,1.);
      float clock=reducedMotion?1.21:weatherTime;
      vec2 windDrift=reducedMotion?vec2(0.):vec2(-wind.x,wind.y*.34);
      float density=smoothstep(0.,1.,amount)*.64+amount*.23;
      float distant=flakeLayer(point,pixel.y,depth,clock,density,
        vec2(-.027,.102)+windDrift*.074,vec2(.014,.019),vec2(12.,32.),.00078,.28,.30);
      float middle=0.,nearby=0.;
      if(exposure>.001&&!reducedMotion){
        middle=flakeLayer(point,pixel.y,depth,clock,density,
          vec2(.035,.174)+windDrift*.138,vec2(.039,.054),vec2(3.9,13.),.00179,.23,.61);
        nearby=flakeLayer(point,pixel.y,depth,clock,density*.69,
          vec2(-.063,.267)+windDrift*.243,vec2(.104,.117),vec2(.8,3.7),.0044,.57,.82);
      }
      float opacity=(distant*.36+(middle*.65+nearby*.43)*exposure)*mix(.42,1.,amount);
      if(reducedMotion)opacity*=.59;
      vec3 crystals=mix(vec3(.92,.95,.97),vec3(.61,.70,.82),night);
      return mix(result,max(result,crystals),clamp(opacity,0.,.78));
    }`;

  var SNOW_SURFACE=`
    float snowGrain(vec2 cell){
      vec3 a=fract(vec3(cell.x,cell.y,cell.x+cell.y)*vec3(.1031,.1137,.1379));
      a+=dot(a,a.yzx+17.17);
      return fract((a.x+a.y)*a.z);
    }

    float snowPatch(vec2 coordinate){
      vec2 tile=floor(coordinate),f=fract(coordinate);
      f=f*f*(3.-2.*f);
      return mix(mix(snowGrain(tile),snowGrain(tile+vec2(1.,0.)),f.x),
        mix(snowGrain(tile+vec2(0.,1.)),snowGrain(tile+vec2(1.)),f.x),f.y);
    }

    void snowDeposit(inout vec3 base,inout float rough,vec3 point,vec3 normal,
      float amount,float exposure,float bias){
      float slope=smoothstep(.58,.91,normal.y);
      float volume=clamp(amount,0.,1.)*clamp(exposure,0.,1.)*slope;
      if(volume<=.005)return;

      // Metre-scale islands merge as snow builds up, while tracks keep hard paving visible.
      vec2 world=point.xz;
      float drift=snowPatch(world*vec2(.34,.52)+vec2(point.y*.097,-point.y*.041));
      float edges=snowPatch(world*1.81+vec2(-11.3,8.6));
      float groundShape=drift*.73+edges*.27;
      float coverage=smoothstep(.77-volume*.65,.94-volume*.65,groundShape+bias)
        *smoothstep(.011,.19,volume)*slope;
      float mottling=.90+.10*edges;
      base=mix(base,vec3(.855,.896,.926)*mottling,coverage*.97);
      rough=mix(rough,.86,coverage);
    }`;

  return Object.freeze({SNOW_POST:SNOW_POST,SNOW_SURFACE:SNOW_SURFACE});
});
