/* World-space auroral light for the original sky shader. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleAuroraSky=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var SKY_GLSL=`
    vec3 auroraCurtain(float azimuth,float elevation,float time,vec4 form,vec3 crest,vec3 veil,vec3 rim){
      float center=form.x,arc=form.y,span=form.z,phase=form.w;
      // Sightlines higher in a curtain drift sideways along its tilt.
      float lean=.15*sin(phase+azimuth*2.7);
      float x=(azimuth-center)+elevation*lean;
      float fold=sin(x*3.8+phase+time*.33)+.48*sin(x*8.3-phase*.8-time*.26);
      float lower=arc+fold*.065+.012*sin(x*16.+phase+time*.41);
      float height=max(0.,elevation-lower);
      float edgeFeather=.006+.018*clamp(abs(x),0.,1.);
      float top=.181+.098*(.5+.5*sin(x*5.4+phase))+.057*fold;
      float silhouette=smoothstep(-edgeFeather,.008,elevation-lower)
        *(1.-smoothstep(top*.36,top,height));
      float envelope=1.-smoothstep(span*.55,span,abs(x));
      float roots=1.+.21*sin(x*47.+phase+sin(x*9.2)*1.94+time*.29)
        +.13*sin(x*108.+phase*.75+time*.11)+.09*sin(x*179.-phase-time*.18);
      float pulse=.79+.14*sin(x*11.7+phase-time*.83)+.07*sin(x*6.+time*.42);
      float body=exp(-height*5.6)*.40;
      float brightEdge=exp(-abs(elevation-lower)*67.)*.69;
      float softBloom=exp(-abs(elevation-lower)*22.)*.11;
      float upper=smoothstep(.049,.195,height)*.87;
      vec3 palette=mix(veil,rim,upper);
      return envelope*envelope*roots*pulse*
        (silhouette*(palette*body+crest*brightEdge)+veil*softBloom);
    }
    float auroraAzimuth(vec3 ray,vec2 pole){
      vec2 east=vec2(-pole.y,pole.x);
      return atan(dot(ray.xz,east),dot(ray.xz,pole));
    }
    vec3 auroraGlow(vec3 ray,float seconds,float strength,bool still,vec2 pole){
      if(strength<.002||ray.y<.035||ray.y>.83||dot(ray.xz,pole)<-.57)return vec3(0.);
      float azimuth=auroraAzimuth(ray,pole);
      float elevation=asin(clamp(ray.y,0.,1.));
      float time=still?0.:seconds*.15;
      float farArc=.13+.021*cos(azimuth*2.5+.8);
      vec3 air=vec3(.016,.093,.088)*exp(-abs(elevation-farArc)*10.)
        *(1.-smoothstep(.88,1.68,abs(azimuth-.04)));
      vec3 farCurtain=auroraCurtain(azimuth,elevation,time,
        vec4(-.24,.164,1.54,1.8),vec3(.10,.46,.33),vec3(.09,.37,.39),vec3(.21,.20,.47));
      vec3 greenCurtain=auroraCurtain(azimuth,elevation,time,
        vec4(.04,.269,1.49,2.8),vec3(.29,.92,.48),vec3(.065,.65,.50),vec3(.47,.23,.72));
      vec3 blueCurtain=auroraCurtain(azimuth,elevation,time,
        vec4(.46,.427,1.22,4.7),vec3(.32,.47,.74),vec3(.18,.38,.56),vec3(.59,.23,.65));
      vec3 lights=air+farCurtain*.60+greenCurtain*.88+blueCurtain*.55;
      return lights*strength*smoothstep(.038,.165,elevation);
    }
    vec3 auroraWater(vec3 ray,float seconds,float strength,bool still,vec2 pole){
      if(strength<.002||ray.y<.006||ray.y>.83||dot(ray.xz,pole)<-.38)return vec3(0.);
      float azimuth=auroraAzimuth(ray,pole);
      float elevation=asin(clamp(ray.y,0.,1.));
      float time=still?0.:seconds*.15;
      float base=.188+.040*sin(azimuth*3.8+2.8+time*.33);
      float halo=exp(-8.3*abs(elevation-base));
      float second=exp(-11.8*abs(elevation-base-.18));
      float aperture=1.-smoothstep(.66,1.44,abs(azimuth));
      return (vec3(.037,.231,.157)*halo+vec3(.068,.084,.139)*second)
        *aperture*strength*smoothstep(.008,.105,elevation);
    }`;

  return Object.freeze({SKY_GLSL:SKY_GLSL});
});
