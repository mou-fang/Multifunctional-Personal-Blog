/* Native WebGL2 optical passes. Shared by street and building materials. */
(function(root){
  "use strict";
  // A ray starts at the real aperture, not at the facade. Resolve the five walls
  // analytically and intersect equipment and curtains at their own depths.
  const rooms=`
    float roomBox(vec2 p,vec2 center,vec2 extent,float soft){
      vec2 edge=abs(p-center)-extent;
      return 1.-smoothstep(-soft,soft,max(edge.x,edge.y));
    }
    vec3 roomVolume(vec2 pane,vec2 tangent,vec2 opening,float seed,bool office,float footprint,vec3 light){
      vec2 span=max(opening,vec2(.5));
      vec2 ray=tangent/span;
      float t=reducedMotion?4.:time;
      float depth=2.8+1.35*fract(seed*23.46);
      vec2 size=vec2(1.64,1.76);
      vec2 origin=(pane-.5)/size+.5;
      vec2 slope=ray/size;
      vec2 dist=mix(origin,1.-origin,step(vec2(0.),slope))/max(abs(slope),vec2(.0001));
      float travel=min(depth,min(dist.x,dist.y));
      vec2 hit=origin+travel*slope;
      float soft=clamp(footprint*.56,.005,.048);
      float altitude=travel/depth;
      float ambient=.44+.40*hit.y;
      vec3 shade=light*mix(vec3(.96,.82,.68),vec3(.79,.94,1.),float(office));
      shade+=vec3(.065,.062,.057)*(.45+lightWeights.x);
      vec3 result=shade*ambient;
      if(travel==dist.y){
        if(slope.y<0.){
          float seam=smoothstep(.42,.5,abs(fract(hit.x*10.)-.5));
          result=shade*(.27-.047*seam+.13*altitude);
        }else{
          float strip=roomBox(vec2(hit.x,altitude),vec2(.5,.46),vec2(office?.32:.14,.065),soft);
          result=shade*(.55+strip*1.61);
        }
      }else if(travel==dist.x){
        float frame=roomBox(vec2(altitude,hit.y),vec2(.58,.58),vec2(.14,.15),soft);
        result*=.55+.23*altitude-.18*frame;
      }else{
        result*=.86+.14*smoothstep(0.,.11,min(hit.x,1.-hit.x));
        float painting=roomBox(hit,vec2(.32,.63),vec2(.137,.116),soft);
        result*=1.-.52*painting;
        result+=shade*vec3(.08,.37,.48)*roomBox(hit,vec2(.32,.63),vec2(.12,.097),soft);
        result*=1.-.69*roomBox(hit,vec2(.83,.37),vec2(.096,.37),soft);
      }
      // The table and display sit in front of the wall. Occlude the display from oblique angles.
      vec2 desk=origin+slope*depth*.63;
      if(altitude>.63){
        float top=roomBox(desk,vec2(.51,.30),vec2(.38,.024),soft);
        float legs=roomBox(vec2(abs(desk.x-.51),desk.y),vec2(.32,.14),vec2(.018,.14),soft);
        float screen=roomBox(desk,vec2(.55,.467),vec2(.17,.113),soft);
        float neck=roomBox(desk,vec2(.55,.34),vec2(.016,.042),soft);
        result=mix(result,shade*.105,max(max(top,legs),max(neck,screen)));
        float signal=roomBox(desk,vec2(.55,.467),vec2(.154,.095),soft);
        float flicker=.68+.13*sin(2.1*t+seed*63.)+.09*cos(5.2*t+desk.y*20.);
        vec3 television=mix(vec3(.095,.31,.61),vec3(.41,.72,.87),.5+.5*sin(desk.x*28.+t*1.5));
        vec3 display=office?vec3(.37,.63,.72)*(.60+.16*sin(desk.y*130.)):television*flicker;
        result+=display*signal*(.22+min(1.,dot(light,vec3(.73))));
        if(!office){
          vec2 couch=desk-vec2(.24,.2);
          result=mix(result,shade*vec3(.34,.23,.18),roomBox(couch,vec2(0.),vec2(.22,.165),soft*2.));
        }
      }
      float phase=t*.39+seed*74.;
      float walk=.5+.46*sin(phase);
      if(seed>.54&&altitude>.27){
        vec2 q=origin+slope*depth*.27-vec2(walk,.48);
        q.y+=.009*cos(phase*15.);
        float head=1.-smoothstep(.046-soft,.046+soft,length((q-vec2(0.,.14))*vec2(1.17,1.)));
        float body=roomBox(q,vec2(0.,-.104),vec2(.076-q.y*.044,.186),soft*1.5);
        float arm=roomBox(q,vec2(.082*cos(phase),.075),vec2(.083,.023),soft);
        result*=1.-.915*max(head,max(body,arm));
      }
      vec2 curtain=pane+ray*.098;
      float edge=min(curtain.x,1.-curtain.x);
      float width=office?.015:.067+.12*seed+.134*smoothstep(-.16,.8,sin(phase));
      float folds=.67+.16*cos(curtain.x*104.+sin(curtain.y*3.)*.7);
      return mix(result,shade*vec3(1.02,.84,.69)*folds,1.-smoothstep(width-soft,width+soft,edge));
    }`;

  // The game uses a bounded colour target. Convert the resolved image to
  // linear light before the fitted ACES curve and carry broad highlights separately.
  const composite=`
    uniform sampler2D glowFine,glowMiddle,glowWide,glowHalo;
    uniform float afterDark;
    vec3 film(vec3 source,vec2 uv){
      vec3 glow=texture(glowFine,uv).rgb*.28+texture(glowMiddle,uv).rgb*.37+
        texture(glowWide,uv).rgb*.42+texture(glowHalo,uv).rgb*.52;
      vec3 energy=source*source*mix(1.08,1.30,afterDark);
      energy+=glow*mix(.094,.36,afterDark);
      vec3 curve=(energy*(2.51*energy+.03))/(energy*(2.43*energy+.59)+.14);
      vec3 mapped=sqrt(clamp(curve,0.,1.));
      vec3 graded=mix(source,mapped,.53+.10*afterDark);
      float luma=dot(graded,vec3(.2126,.7152,.0722));
      return mix(vec3(luma),graded,1.075)+glow*(.03+.093*afterDark);
    }`;
  const filter=`#version 300 es
    precision highp float;
    in vec2 clip;
    uniform sampler2D inputImage;
    uniform vec2 texel;
    uniform float threshold;
    out vec4 color;
    vec3 sampleLight(vec2 uv){
      vec3 c=texture(inputImage,uv).rgb;
      float peak=max(c.r,max(c.g,c.b));
      return threshold>0.?c*c*smoothstep(threshold,threshold+.22,peak):c;
    }
    void main(){
      vec2 uv=clip*.5+.5;
      vec2 t=texel*.5;
      vec3 sum=sampleLight(uv+vec2(t.x,t.y))+sampleLight(uv-vec2(t.x,t.y))+
               sampleLight(uv+vec2(t.x,-t.y))+sampleLight(uv-vec2(t.x,-t.y));
      color=vec4(sum*.25,1.);
    }`;
  function createBloom(gl,remember,compile,vertex,contact){
    const program=remember(compile(gl,vertex,filter),gl.deleteProgram);
    const texel=gl.getUniformLocation(program,"texel"),threshold=gl.getUniformLocation(program,"threshold");
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program,"inputImage"),0);
    const pyramid=Array.from({length:5},()=>({
      texture:remember(gl.createTexture(),gl.deleteTexture),
      buffer:remember(gl.createFramebuffer(),gl.deleteFramebuffer),
      width:0,height:0
    }));
    const levels=["glowFine","glowMiddle","glowWide","glowHalo"];
    gl.useProgram(contact);
    levels.forEach((name,i)=>gl.uniform1i(gl.getUniformLocation(contact,name),i+2));
    const darkness=gl.getUniformLocation(contact,"afterDark");
    return function bloom(frame,width,height,night){
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      let input=frame,w=width,h=height;
      for(const level of pyramid){
        gl.bindFramebuffer(gl.FRAMEBUFFER,level.buffer);
        const tw=Math.max(1,w>>1),th=Math.max(1,h>>1);
        if(level.width!==tw||level.height!==th){
          gl.bindTexture(gl.TEXTURE_2D,level.texture);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,tw,th,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
          gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,level.texture,0);
          level.width=tw;level.height=th;
        }
        gl.viewport(0,0,tw,th);
        gl.bindTexture(gl.TEXTURE_2D,input);
        gl.uniform2f(texel,1/w,1/h);
        gl.uniform1f(threshold,input===frame ? .735-night*.20 : 0);
        gl.drawArrays(gl.TRIANGLES,0,3);
        input=level.texture;w=tw;h=th;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,width,height);
      gl.useProgram(contact);
      gl.uniform1f(darkness,night);
      for(let i=0;i<levels.length;i++){
        gl.activeTexture(gl.TEXTURE2+i);
        gl.bindTexture(gl.TEXTURE_2D,pyramid[i+1].texture);
      }
    };
  }
  root.CityShuttleOptics=Object.freeze({rooms,composite,createBloom});
})(typeof window!=="undefined"?window:globalThis);
