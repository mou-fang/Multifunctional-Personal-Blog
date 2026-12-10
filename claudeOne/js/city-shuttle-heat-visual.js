/* Depth-aware refraction over sun-heated streets in the original view. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleHeatVisual=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var HEAT_POST=`
    vec3 heatTap(vec3 original,vec2 at,vec3 point){
      if(any(lessThan(min(at,1.-at),pixel)))return original;
      vec3 samplePoint=positionAt(at);
      // At a grazing angle, two points on the same road may have very different depths.
      float sameHeight=1.-smoothstep(.035,.24,abs(dot(samplePoint-point,heatUp)));
      float allowance=mix(max(.55,point.z*.014),max(1.1,point.z*.11),sameHeight);
      float continuity=1.-smoothstep(allowance,allowance*1.85,abs(samplePoint.z-point.z));
      return mix(original,texture(frameColor,at).rgb,continuity);
    }

    vec3 heatComposite(vec3 scene,vec2 uv,vec3 point){
      if(weatherHeat<=.001)return scene;
      float daylight=1.-smoothstep(.15,.90,weatherNight);
      float exposed=clamp(weatherExposure,0.,1.);
      float strength=clamp(weatherHeat,0.,1.)*daylight;
      float height=dot(point,heatUp)+heatCameraHeight;
      float streetBand=smoothstep(-3.2,-.9,height)*(1.-smoothstep(2.2,5.2,height));
      float midDistance=smoothstep(9.,26.,point.z)*(1.-smoothstep(91.,156.,point.z));
      float groundView=1.-smoothstep(11.,32.,heatCameraHeight);
      float shimmer=strength*streetBand*midDistance*groundView
        *mix(.26*smoothstep(20.,36.,point.z),1.,exposed);

      vec3 refracted=scene;
      if(!weatherStill&&shimmer>.013){
        vec2 pointOnScreen=(uv-.5)*vec2(pixel.y/pixel.x,1.);
        vec2 flow=pointOnScreen-weatherTime*vec2(weatherWind.x*.006,.047);
        float eddy=sin(flow.x*67.+sin(flow.y*49.+weatherTime*1.31)*1.55);
        float sheet=sin(flow.y*167.+flow.x*22.+eddy*1.28);
        float counterflow=sin(flow.y*111.-flow.x*79.+sin(flow.x*28.+flow.y*31.));
        float columns=.64+.36*sin(pointOnScreen.x*28.+eddy*.82);
        float amplitude=clamp(.0016/pixel.y,.9,2.25)*shimmer*columns;
        vec2 offset=vec2(sheet*2.16+counterflow*1.08,eddy*.51+counterflow*.70)*pixel*amplitude;
        vec2 softness=vec2(.62,.78)*pixel*amplitude;
        vec3 first=heatTap(scene,uv+offset-softness,point);
        vec3 second=heatTap(scene,uv+offset+softness,point);
        refracted=mix(scene,(first+second)*.5,.44+.48*shimmer);
      }

      float distanceVeil=(1.-exp(-min(point.z,860.)*.0094))*.084;
      float roadVeil=.051*streetBand*midDistance*groundView;
      float veil=(distanceVeil+roadVeil)*strength*mix(.58,1.,exposed);
      return mix(refracted,vec3(.83,.765,.661),veil);
    }`;

  return Object.freeze({HEAT_POST:HEAT_POST});
});
