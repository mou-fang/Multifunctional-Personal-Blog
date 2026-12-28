/* Full-resolution view of the same primitive and triangle scene used by the ASCII ray caster. */
(function(){
  "use strict";
  var STRIDE=24, CHUNK=192, SHADOW_SIZE=1536, SHADOW_RADIUS=86, SHADOW_DEPTH=330, MAX_LAMPS=14;
  var DISTANT_SHADOW_SIZE=2048, DISTANT_SHADOW_RADIUS=620, DISTANT_SHADOW_DEPTH=1220;
  var SHADOW_TILE=112, SHADOW_CITY_HEIGHT=70, FRAME_SAMPLE_BUDGET=9300000;
  var SURFACES="/libs/city-shuttle-surfaces-20261110/", LAYERS=8;
  var MARK_XIAO_PORTRAIT="/libs/city-shuttle-icey-20261126/mark-xiao-bv1rbxy6qe62-29s.jpg";
  var WINDOW_FINISH_STEP=window.CityShuttleBlockBuildings.WINDOW_FINISH_STEP, Lighting=window.CityShuttleLighting;
  var Skyline=window.CityShuttleSkyline, FinanceShow=window.CityShuttleFinanceShow;
  var Afterhours=window.CityShuttleAfterhours;
  var WeatherVisual=window.CityShuttleWeatherVisual;
  var SnowVisual=window.CityShuttleSnowVisual;
  var HeatVisual=window.CityShuttleHeatVisual;
  var AuroraSky=window.CityShuttleAuroraSky,AuroraSites=window.CityShuttleAuroraSites;
  var MarketRoutine=window.CityShuttleMarketRoutine;
  var Frontages=window.CityShuttleFrontages, CITY_SIGN_COUNT=window.CityShuttleFabric.SIGNS.length;
  var NightLot=window.CityShuttleNightLot;
  var SIGN_COLUMNS=8,SIGN_WIDTH=256,SIGN_HEIGHT=128;
  // Track lamps and station names are drawn in world space, not DOM labels.
  var RAIL_TILES=["01  灯光秀总站","02  九龙穿楼站","03  橘子海","04  毒液港","10  艾希换乘",
    "01  艾希空轨","02  水晶矿场","03  发光丛林","04  禁区旧站","4//  废案站","06  岩浆峡谷","07  曹家湾"];
  var GARMENT_PRINTS=(window.CityShuttleActors?.ICEY_PRINTS||[]).map(function(shape,index){
    var lines=shape.map(function(points,i){
      var channel=Math.floor(i/2)%2?"y":"x";
      var vectors=points.map(function(pair){return "vec2("+pair.map(function(value){return value.toFixed(3);}).join(",")+")";});
      return "ink."+channel+"=max(ink."+channel+",inkTriangle(p,"+vectors.join(",")+"));";
    });
    return "if (printId=="+(index+1)+"){"+lines.join("")+"}";
  }).join("\n");
  var TRANSFORM=`
    layout(location=0) in vec3 vertex;
    layout(location=1) in vec3 axis;
    layout(location=2) in vec3 a;
    layout(location=3) in vec3 b;
    layout(location=4) in vec3 c;
    layout(location=5) in vec4 ink;
    layout(location=6) in vec4 trim;
    layout(location=7) in vec4 pattern;
    layout(location=8) in vec3 extras;
    uniform int shape;
    void place(out vec3 world,out vec3 normal,out vec3 local,out vec3 localNormal){
      if(shape==3){
        world=a+(b-a)*vertex.x+(c-a)*vertex.y;
        normal=normalize(cross(b-a,c-a));
        local=world;localNormal=normal;
        return;
      }
      float sy=sin(c.x),cy=cos(c.x),sp=sin(c.y),cp=cos(c.y),sr=sin(c.z),cr=cos(c.z);
      mat3 basis=mat3(vec3(cy*cr+sy*sp*sr,cp*sr,-sy*cr+cy*sp*sr),
        vec3(-cy*sr+sy*sp*cr,cp*cr,sy*sr+cy*sp*cr),vec3(sy*cp,-sp,cy*cp));
      local=vertex*b;localNormal=axis;
      if(shape==2){
        float radius=max(.02,extras.y);
        local.xz*=mix(1.,radius,vertex.y*.5+.5);
        if(abs(axis.y)<.5)localNormal.y=(1.-radius)*.5;
      }
      world=a+basis*local;
      normal=normalize(basis*(localNormal/b));
    }`;
  var VERTEX=`#version 300 es
    precision highp float;
    ${TRANSFORM}
    uniform vec3 eye;
    uniform mat3 view;
    uniform vec2 lens;
    out vec3 vertexPoint,normal,vertexLocal,faceNormal;
    flat out vec3 halfSize;
    flat out vec4 paint,sill,spacing;
    flat out vec3 misc;
    void main(){
      place(vertexPoint,normal,vertexLocal,faceNormal);
      if(shape==0&&ink.a==47.){
        vec2 toward=eye.xz-a.xz;
        toward=length(toward)>.001?normalize(toward):vec2(0.,1.);
        normal=vec3(toward.x,0.,toward.y);
        vertexPoint=a+vec3(toward.y,0.,-toward.x)*vertexLocal.x+
          vec3(0.,vertexLocal.y,0.)+normal*vertexLocal.z;
      }
      if(shape==0&&ink.a==44.&&extras.y>1.5){
        // A limited downward tilt keeps the cutout readable from the plaza and tucked beneath the crown.
        vec3 offset=eye-a;
        float range=length(offset.xz),standOff=2.15;
        vec2 front=range>.01?offset.xz/range:vec2(0.,-1.);
        vec3 horizontal=vec3(front.x,0.,front.y), side=vec3(-front.y,0.,front.x);
        float pitch=clamp(atan(offset.y,max(1.,range-standOff)),-.60,.60);
        normal=horizontal*cos(pitch)+vec3(0.,sin(pitch),0.);
        vertexPoint=a+horizontal*standOff+side*vertexLocal.x+cross(side,normal)*vertexLocal.y-normal*vertexLocal.z;
      }
      halfSize=b;paint=ink;sill=trim;spacing=pattern;misc=extras;
      vec3 p=(vertexPoint-eye)*view;
      gl_Position=vec4(p.xy/lens,p.z*1.00011-.72004,p.z);
    }`;
  var ATMOSPHERE=`
    uniform vec3 sun;
    uniform vec3 moon;
    uniform float harvest;
    uniform vec4 lightWeights;
    uniform float weatherRain,weatherSnow,weatherAurora,weatherAsh,weatherHailCloud;
    uniform vec2 auroraPole;
    uniform vec3 stormDirection;
    uniform float stormCloud,stormFlash;
    float lowLight(){return 1.-lightWeights.x;}
    float overcastLevel(){return max(max(weatherRain,weatherSnow*.84),max(weatherAsh*.72,max(weatherHailCloud*.90,stormCloud*.87)));}
    vec3 haze(){
      return vec3(.73,.79,.80)*lightWeights.x+vec3(.64,.405,.368)*lightWeights.y
        +vec3(.087,.107,.163)*lightWeights.z+vec3(.46,.49,.64)*lightWeights.w;
    }
    vec3 sky(vec3 ray){
      float height=pow(max(0.,ray.y),.52);
      float facing=max(0.,dot(ray,sun));
      vec3 air=mix(haze(),vec3(.30,.56,.76)*lightWeights.x+vec3(.116,.186,.384)*lightWeights.y
        +vec3(.012,.027,.073)*lightWeights.z+vec3(.164,.315,.570)*lightWeights.w,height);
      air+=lightWeights.x*vec3(.26,.18,.09)*pow(facing,13.);
      if(lightWeights.z>0.){
        float glow=exp(-abs(ray.y)*11.)*(.56+.44*dot(ray.xz,vec2(-.79,.61)));
        air+=lightWeights.z*(vec3(.102,.064,.046)*glow+vec3(.074,.110,.164)*pow(max(0.,dot(ray,moon)),38.));
      }
      if(lightWeights.y+lightWeights.w>0.){
        float horizon=exp(-abs(ray.y-.10)*4.7);
        vec3 glow=vec3(.60,.267,.065)*lightWeights.y+vec3(.41,.244,.178)*lightWeights.w;
        air+=glow*(pow(facing,5.)*horizon+.34*pow(facing,41.));
      }
      vec3 storm=mix(vec3(.47,.52,.55),vec3(.065,.094,.141),lightWeights.z);
      vec3 overcast=mix(storm,mix(vec3(.485,.433,.379),vec3(.096,.082,.084),lightWeights.z),weatherAsh);
      overcast=mix(overcast,mix(vec3(.295,.343,.364),vec3(.054,.069,.098),lightWeights.z),weatherHailCloud*.79);
      overcast=mix(overcast,mix(vec3(.295,.362,.438),vec3(.046,.072,.112),lightWeights.z),stormCloud);
      float pulse=stormFlash*(.088+.23*pow(max(0.,dot(ray,stormDirection)),4.));
      return mix(air,overcast,overcastLevel()*.84)+vec3(.66,.77,1.)*pulse;
    }`;
  var SKY_VERTEX=`#version 300 es
    out vec2 clip;
    void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);clip=p*2.-1.;gl_Position=vec4(clip,0.,1.);}`;
  var SKY_FRAGMENT=`#version 300 es
    precision highp float;
    in vec2 clip;
    uniform mat3 view;
    uniform vec2 lens;
    uniform sampler2D skyMap;
    uniform bool skyLoaded, blackSky;
    uniform vec3 trailerMeteorHead, trailerMeteorTail;
    uniform float nightGamma, trailerMeteorOpacity, trailerSkyLight;
    uniform float auroraTime;
    uniform bool weatherStill;
    out vec4 color;
    ${ATMOSPHERE}
    ${AuroraSky.SKY_GLSL}
    float stars(vec2 skyUV){
      vec2 cell=skyUV*vec2(408.,208.);
      vec2 tile=floor(cell);
      float place=fract(sin(dot(tile,vec2(119.53,341.43)))*43758.5453);
      vec2 center=.24+vec2(fract(place*84.),fract(place*125.))*.52;
      float width=max(.036,min(.21,length(fwidth(cell))*.43));
      return step(.976,place)*(1.-smoothstep(.040,.040+width,length(fract(cell)-center)))*(.52+.48*fract(place*197.));
    }
    vec3 meteor(vec3 ray){
      if(trailerMeteorOpacity<=0.)return vec3(0.);
      float distance=length(trailerMeteorHead);
      vec3 head=trailerMeteorHead/max(1.,distance);
      vec3 tail=normalize(trailerMeteorTail);
      float facing=dot(head,tail);
      vec3 towardsTail=tail-head*facing;
      float span=length(towardsTail);
      vec3 tangent=towardsTail/max(.00001,span);
      float end=atan(span,facing);
      float angle=atan(dot(ray,tangent),dot(ray,head));
      float along=clamp(angle/max(.00001,end),0.,1.);
      float width=clamp(4.8/distance,.002,.014);
      float offset=(angle<0.?length(ray-head):angle>end?length(ray-tail):abs(dot(ray,cross(head,tangent))))/width;
      float wake=exp(-offset*(1.2+2.5*along))*(1.-along);
      float flare=length(ray-head)/width;
      return (vec3(1.,.31,.08)*(wake*1.05+exp(-flare*.68)*.8)+
        vec3(1.,.95,.78)*exp(-flare*2.7)*2.)*trailerMeteorOpacity;
    }
    void main(){
      vec3 ray=normalize(view*vec3(clip*lens,1.));
      vec3 star=meteor(ray);
      if(blackSky||trailerSkyLight<=0.){color=vec4(clamp(star,0.,1.),1.);return;}
      float facing=dot(ray,sun);
      float disc=smoothstep(.99970,.99987,facing);
      vec3 atmosphere=sky(ray);
      vec2 uv=vec2(atan(ray.x,ray.z)*.15915494+.5,1.-max(0.,asin(clamp(ray.y,-1.,1.)))*.63661977);
      float sunOpacity=disc*smoothstep(-.025,.008,sun.y)*(1.-lightWeights.z)*(1.-overcastLevel());
      vec3 sunColor=vec3(1.,.94,.83)-lightWeights.y*vec3(0.,.29,.48)-lightWeights.w*vec3(0.,.13,.26);
      if(lightWeights.z>0.){
        float openSky=lightWeights.z*(1.-overcastLevel());
        atmosphere+=auroraGlow(ray,auroraTime,weatherAurora*openSky,weatherStill,auroraPole);
        atmosphere+=openSky*vec3(.50,.65,.89)*stars(uv)*smoothstep(.11,.49,ray.y);
        float phase=1.-smoothstep(.99991,.99997,dot(ray,normalize(moon+vec3(-.005,.001,-.003))));
        float lunar=dot(ray,moon);
        vec3 thin=vec3(.69,.77,.87)*smoothstep(.99993,.99998,lunar)*phase;
        vec3 copper=vec3(1.,.36,.13)*smoothstep(.99948,.99961,lunar)
          *(.64+.36*smoothstep(.99961,1.,lunar)) + vec3(.23,.047,.015)*exp(-max(0.,1.-lunar)*388.);
        atmosphere+=openSky*mix(thin,copper,harvest);
      }
      if(skyLoaded){
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        dx.x-=round(dx.x);dy.x-=round(dy.x);
        vec3 clouds=textureGrad(skyMap,uv,dx,dy).rgb;
        float border=smoothstep(-.034,.044,ray.y);
        vec3 tinted=atmosphere;
        if(lowLight()>0.){
          float cover=smoothstep(.075,.30,clouds.r)*smoothstep(.53,.88,dot(clouds,vec3(.25,.53,.22)));
          float edge=smoothstep(.34,.89,clouds.r);
          float towardSun=pow(max(0.,facing),2.);
          vec3 duskCloud=mix(vec3(.352,.271,.347),vec3(.91,.435,.247),towardSun);
          vec3 dawnCloud=mix(vec3(.292,.346,.478),vec3(.88,.636,.540),towardSun);
          vec3 tint=(vec3(.097,.125,.195)*lightWeights.z+duskCloud*lightWeights.y+dawnCloud*lightWeights.w)/lowLight();
          tinted=mix(atmosphere,tint*(.71+edge*.37),cover*border*.87);
        }
        float clearDay=lightWeights.x*(1.-overcastLevel());
        atmosphere=mix(tinted,mix(atmosphere,clouds,border),clearDay);
      }
      color=vec4(pow(clamp(mix(atmosphere,sunColor,sunOpacity)*trailerSkyLight+star,0.,1.),vec3(nightGamma)),1.);
    }`;
  var CONTACT_FRAGMENT=`#version 300 es
    precision highp float;
    in vec2 clip;
    uniform sampler2D frameColor;
    uniform highp sampler2D frameDepth;
    uniform vec2 lens;
    uniform vec2 pixel;
    uniform float weatherTime,weatherRain,weatherSnow,weatherExposure,weatherNight;
    uniform bool deepView;
    uniform float weatherHeat,heatCameraHeight,weatherAsh,weatherHail,weatherWindDust,meteorDust;
    uniform vec3 heatUp;
    uniform vec2 weatherWind,ashDrift;
    uniform bool weatherStill;
    out vec4 color;
    ${WeatherVisual.WEATHER_POST}
    ${SnowVisual.SNOW_POST}
    vec3 present(vec3 light,vec2 uv,float depth){
      vec3 rain=rainComposite(light,uv,pixel,depth,weatherTime,weatherRain,weatherWind,weatherNight,weatherStill,weatherExposure);
      vec3 snow=snowComposite(rain,uv,pixel,depth,weatherTime,weatherSnow,weatherWind,weatherNight,weatherStill,weatherExposure);
      vec3 hail=hailComposite(snow,uv,pixel,depth,weatherTime,weatherHail,weatherWind,weatherNight,weatherStill);
      vec3 ash=ashComposite(hail,uv,pixel,depth,weatherTime,weatherAsh,ashDrift,weatherNight,weatherStill,weatherExposure);
      vec3 world=windDustComposite(ash,uv,depth,weatherTime,weatherWindDust,weatherNight,weatherStill);
      if(meteorDust<=.001)return world;
      vec3 grit=mix(vec3(.48,.431,.373),vec3(.112,.102,.098),weatherNight);
      float visibility=1.-exp(-max(0.,depth-.45)*meteorDust*.17);
      return mix(world,grit,visibility*meteorDust);
    }
    vec3 positionAt(vec2 uv){
      float depth=texture(frameDepth,uv).r;
      float z=.36002/max(.000055,1.000055-depth);
      return vec3((uv*2.-1.)*lens,1.)*z;
    }
    ${HeatVisual.HEAT_POST}
    void main(){
      vec2 uv=clip*.5+.5;
      vec3 light=texture(frameColor,uv).rgb;
      // Compact mode has no post target; luminous facets still shade there.
      // Full mode reuses this pass and frameColor, with no extra framebuffer.
      if(deepView){
        vec3 glow=vec3(0.);
        for(int i=0;i<12;i++){
          float a=float(i)*2.39996323;
          vec2 ring=vec2(cos(a),sin(a))*(2.1+.88*float(i));
          vec3 c=texture(frameColor,clamp(uv+pixel*ring,vec2(0.),vec2(1.))).rgb;
          float brightness=max(c.r,max(c.g,c.b));
          glow+=c*smoothstep(.69,.99,brightness);
        }
        light+=glow*(1.-.63*light)*.048;
      }
      vec3 p=positionAt(uv);
      light=heatComposite(light,uv,p);
      if(p.z>140.||any(lessThan(min(uv,1.-uv),pixel))){color=vec4(present(light,uv,p.z),1.);return;}
      vec3 left=p-positionAt(uv-vec2(pixel.x,0.));
      vec3 right=positionAt(uv+vec2(pixel.x,0.))-p;
      vec3 down=p-positionAt(uv-vec2(0.,pixel.y));
      vec3 up=positionAt(uv+vec2(0.,pixel.y))-p;
      vec3 n=normalize(cross(abs(left.z)<abs(right.z)?left:right,abs(down.z)<abs(up.z)?down:up));
      if(dot(n,p)>0.)n=-n;
      vec2 radius=vec2(.70)/(lens*p.z*2.);
      radius=clamp(radius,pixel*2.,pixel*42.);
      float occlusion=0.;
      for(int i=0;i<8;i++){
        float angle=float(i)*.78539816+.19635;
        vec2 stepUV=radius*vec2(cos(angle),sin(angle))*(i%2==0?.52:1.);
        vec3 delta=positionAt(uv+stepUV)-p;
        float range=length(delta);
        float above=dot(n,delta);
        occlusion+=clamp((above-.025)/max(range,.04),0.,1.)*(1.-smoothstep(.38,1.55,range));
      }
      float shadow=occlusion*.123*(1.-smoothstep(58.,140.,p.z));
      color=vec4(present(light*(1.-shadow),uv,p.z),1.);
    }`;
  var RAIL_APERTURE=`
    bool railHole(vec2 p,vec4 rail){
      bool wire=rail.w==4.;
      vec2 phase=(p+vec2(rail.z,0.))/max(vec2(wire?.05:1.),rail.xy);
      vec2 cell=fract(phase);
      if(wire){
        vec2 footprint=fwidth(phase);
        if(max(footprint.x,footprint.y)>.72)return true;
        return cell.x>.055&&cell.x<.945&&cell.y>.062&&cell.y<.938;
      }
      return cell.x>.22&&cell.x<.78&&cell.y>.30&&cell.y<.85;
    }`;
  var SHADOW_VERTEX=`#version 300 es
    precision highp float;
    ${TRANSFORM}
    uniform vec3 anchor;
    uniform mat3 sunView;
    uniform vec2 extent;
    out vec3 position,axisNormal;
    flat out vec3 size;
    flat out vec4 rail;
    void main(){
      if(ink.a==44.){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      vec3 world,normal,local,faceNormal;
      place(world,normal,local,faceNormal);
      position=local;axisNormal=faceNormal;size=b;rail=vec4(pattern.xy,trim.a,pattern.z);
      if(shape!=0||ink.a!=10.)rail.x=0.;
      vec3 p=(world-anchor)*sunView;
      gl_Position=vec4(p.xy/extent.x,-p.z/extent.y,1.);
    }`;
  var SHADOW_FRAGMENT=`#version 300 es
    precision highp float;
    in vec3 position,axisNormal;
    flat in vec3 size;
    flat in vec4 rail;
    ${RAIL_APERTURE}
    void main(){
      if(rail.x>0.&&abs(axisNormal.y)<=.6){
        bool endFace=abs(axisNormal.x)>.5;
        vec2 p=vec2(endFace?position.z+size.z:position.x+size.x,position.y+size.y);
        if(railHole(p,rail))discard;
      }
    }`;
  var ACTOR_SHADOW_FRAGMENT=`#version 300 es
    precision highp float;
    uniform highp sampler2DArray actorAtlas;
    in vec2 actorUV;
    flat in ivec2 actorSurface;
    void main(){
      if(texture(actorAtlas,vec3(actorUV,float(actorSurface.x))).a<.40)discard;
    }`;
  var WINDOWS=`
    struct WindowCell{vec2 low,high,pitch,phase;float address,sash;};
    WindowCell windowCell(vec2 position,vec2 size,vec3 face,float key){
      vec2 pitch=size/max(vec2(1.),floor(size/max(vec2(.5),spacing.xy)+.5));
      vec2 index=floor(position/pitch);
      float side=abs(face.x)>.5?(face.x>0.?1.:2.):(face.z>0.?3.:4.);
      float address=mod(index.x*5.+index.y*3.+floor(key/4.)+side*7.,19.);
      float shift=address==1.?.075:address==12.?-.075:0.;
      vec2 sizeFraction=vec2(spacing.z*(address==1.||address==12.?.75:1.),sill.a*(address==7.?.81:1.));
      vec2 center=(index+vec2(.5+shift,.55))*pitch,halfOpening=pitch*sizeFraction*.5;
      return WindowCell(center-halfOpening,center+halfOpening,pitch,position/pitch-vec2(shift,.05),address,mod(key,4.));
    }
    bool withinOpening(vec2 p,WindowCell cell){
      return all(greaterThan(p,cell.low))&&all(lessThan(p,cell.high));
    }
    vec3 paneColor(WindowCell cell,vec2 pane,vec2 beyond,vec3 n,vec3 ray,float finish){
      float address=cell.address;
      vec3 backdrop=mix(vec3(.12,.12,.105),vec3(.27,.22,.17),fract(address*.316));
      if(address==4.||address==16.)backdrop=mix(vec3(.32,.23,.14),vec3(.83,.58,.28),smoothstep(.03,.84,beyond.y));
      if(address==2.||address==5.||address==10.||address==15.){
        float fold=.78+.22*cos(beyond.x*108.+sin(beyond.y*3.5));
        float curtain=1.-smoothstep(.23,.30,min(beyond.x,1.-beyond.x));
        backdrop=mix(backdrop,vec3(.60,.57,.48)*fold,curtain);
      }
      float interiorEdge=max(abs(beyond.x-.5)-.56,abs(beyond.y-.5)-.58);
      backdrop=mix(backdrop,backdrop*.51,smoothstep(0.,.17,interiorEdge));
      bool office=finish==1.,workshop=finish==4.;
      if(office)backdrop=mix(vec3(.104,.157,.176),vec3(.31,.36,.35),fract(address*.651));
      if(workshop)backdrop=mix(backdrop,vec3(.18,.21,.185),.66);
      float fresnel=(office?.30:workshop?.14:.10)+.48*pow(1.-abs(dot(n,ray)),3.);
      float speckle=noise(pane*39.)*.033;
      return mix(backdrop,sky(reflect(ray,n))*.81,fresnel)+speckle;
    }`;
  var FRAGMENT=`#version 300 es
    precision highp float;
    precision highp int;
    uniform vec3 eye;
    #ifdef WINDOW_VOLUME
    uniform mat3 view;
    #endif
    uniform int shape;
    uniform float time;
    uniform sampler2D glyphs;
    uniform sampler2D signs;
    uniform sampler2D memorialPortrait;
    uniform bool portraitLoaded;
    uniform highp sampler2DArray colorMaps;
    uniform highp sampler2DArray surfaceMaps;
    uniform bool surfacesLoaded, shadowsDisabled;
    uniform float nightGamma;
    uniform highp sampler2DShadow shadows;
    uniform highp sampler2DShadow distantShadows;
    uniform vec3 shadowAnchor;
    uniform vec3 distantShadowAnchor;
    uniform mat3 sunView;
    uniform int lampCount;
    uniform vec4 lampPosition[${MAX_LAMPS}];
    uniform vec4 lampColor[${MAX_LAMPS}];
    uniform vec4 lampDirection[${MAX_LAMPS}];
    uniform highp sampler2DArray roadField;
    uniform vec4 roadBounds;
    uniform float lampLevel;
    uniform float weatherWet,weatherExposure,snowCover,hailCover;
    uniform vec4 ashPath;
    uniform vec3 strikePoint;
    uniform vec2 ashWind;
    uniform float quietHours,marketLights;
    uniform sampler2D skylineHeight;
    uniform vec4 skylineBounds;
    uniform bool reducedMotion;
    in vec3 vertexPoint,normal,vertexLocal,faceNormal;
    #ifdef ACTOR_SURFACE
    uniform highp sampler2DArray actorAtlas;
    uniform vec2 actorCloth;
    uniform int actorIceyPrint;
    in vec2 actorUV;
    flat in ivec2 actorSurface;
    #endif
    flat in vec3 halfSize;
    flat in vec4 paint,sill,spacing;
    flat in vec3 misc;
    out vec4 color;
    ${ATMOSPHERE}
    ${SnowVisual.SNOW_SURFACE}
    ${AuroraSky.SKY_GLSL}
    #ifdef ACTOR_SURFACE
    float edge2(vec2 a,vec2 b,vec2 p){
      vec2 d=b-a,q=p-a;
      return d.x*q.y-d.y*q.x;
    }
    float inkTriangle(vec2 p,vec2 a,vec2 b,vec2 c){
      float orient=sign(edge2(a,b,c));
      float interior=min(min(edge2(a,b,p),edge2(b,c,p))*orient,edge2(c,a,p)*orient);
      return smoothstep(-.018,.018,interior);
    }
    vec2 garmentPrint(vec2 p,int printId){
      vec2 ink=vec2(0.);
      ${GARMENT_PRINTS}
      return ink;
    }
    #endif
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){
      vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float line(float value,float width,float blur){return 1.-smoothstep(width,width+blur,abs(value));}
    ${Afterhours?.SHADER||""}
    ${FinanceShow?.SHADER||"vec3 financeScreen(vec3 p,vec3 n,vec2 pane,vec2 footprint,float t,bool still){return vec3(0.);}"}
    float openingIntegral(float phase,float margin){
      float size=1.-2.*margin;
      return floor(phase)*size+clamp(fract(phase)-margin,0.,size);
    }
    float opening(float phase,float margin,float footprint){
      float width=max(.001,footprint);
      return clamp((openingIntegral(phase+width*.5,margin)-openingIntegral(phase-width*.5,margin))/width,0.,1.);
    }
    float strip(float phase,float share,float footprint){
      return opening(phase,(1.-share)*.5,footprint);
    }
    vec2 aperture(vec2 phase,vec2 margin,vec2 footprint){
      margin=clamp(margin,vec2(0.),vec2(.5));
      return vec2(opening(phase.x,margin.x,footprint.x),opening(phase.y,margin.y,footprint.y));
    }
    vec2 readableAxes(vec2 footprint){
      return 1.-smoothstep(vec2(.34),vec2(1.12),footprint);
    }
    // When a room is smaller than a pixel, keep the readable structure of its floor
    // and stack. The group filters use their own periods so they fade at their own scale.
    vec2 facadeGroups(vec2 phase,vec2 footprint,float key){
      vec2 offset=fract(key*vec2(.1037,.2181));
      float stack=strip((phase.x+.46)/3.+offset.x,.38,footprint.x/3.);
      float floorBand=strip((phase.y+.24)/4.+offset.y,.29,footprint.y/4.);
      return vec2(stack-.38,floorBand-.29);
    }
    vec3 litRoom(vec2 phase,float key,bool office,vec2 footprint){
      vec2 unit=floor(phase);
      float unitLight=hash(unit+vec2(key*.17,key*.61));
      float roomInUse=unitLight;
      if(office){
        float suite=hash(vec2(floor((unit.x+1.)/3.)+key*.11,unit.y+key*.29));
        float floorInUse=hash(vec2(unit.y+key*.37,key*.53));
        roomInUse=suite*.63+floorInUse*.37;
      }
      float twilight=lightWeights.y+lightWeights.w;
      float threshold=office?mix(.65,.40,twilight)+quietHours*.23:mix(.54,.66,twilight)+quietHours*.21;
      vec2 axes=readableAxes(footprint);
      float roomRead=min(axes.x,axes.y);
      float lit=smoothstep(threshold-.037,threshold+.037,roomInUse);
      if(roomRead<.999){
        vec2 groups=facadeGroups(phase,footprint,key);
        float grouped=clamp(1.-threshold+dot(groups,office?vec2(.18,.27):vec2(.13,.23)),.05,.95);
        lit=mix(grouped,lit,roomRead);
      }
      float glassTint=mix(.5,unitLight,roomRead);
      vec3 tint=office?mix(vec3(.52,.69,.85),vec3(.81,.80,.70),glassTint)
        :mix(vec3(1.,.48,.16),vec3(1.,.78,.47),glassTint);
      return tint*lit*(.54+.42*glassTint)*(.42*twilight+.92*lightWeights.z);
    }
    float roofHorizon(vec3 point,vec2 offset){
      vec2 uv=(point.xz+offset-skylineBounds.xy)/skylineBounds.zw;
      if(any(lessThanEqual(uv,vec2(0.)))||any(greaterThanEqual(uv,vec2(1.))))return 0.;
      float encoded=textureLod(skylineHeight,uv,0.).r;
      float rise=max(0.,encoded*encoded*${Skyline.HEIGHT_SCALE}.-point.y-1.05);
      return smoothstep(.035,1.,rise/length(offset));
    }
    float urbanShelter(vec3 point,vec3 n){
      vec2 axis=abs(n.y)<.62?normalize(n.xz):normalize(sun.xz);
      vec2 across=vec2(-axis.y,axis.x);
      float head=roofHorizon(point,axis*12.);
      float left=roofHorizon(point,axis*9.+across*15.);
      float right=roofHorizon(point,axis*9.-across*15.);
      return .43*head+.285*(left+right);
    }
    vec3 weathered(vec2 uv,int layer,float strength,inout float rough,inout vec3 n,vec3 px,vec3 py,vec2 ux,vec2 uy){
      vec3 samplePoint=vec3(uv,float(layer));
      vec3 albedo=textureGrad(colorMaps,samplePoint,ux,uy).rgb*2.;
      vec3 surface=textureGrad(surfaceMaps,samplePoint,ux,uy).rgb;
      vec3 a=cross(py,n),b=cross(n,px);
      vec3 tangent=a*ux.x+b*uy.x,bitangent=a*ux.y+b*uy.y;
      float scale=max(length(tangent),length(bitangent));
      vec2 relief=(surface.rg*2.-1.)*strength;
      n=normalize(n+(relief.x*tangent-relief.y*bitangent)/max(.000001,scale));
      rough=mix(rough,surface.b,strength*.72);
      return mix(vec3(1.),albedo,strength);
    }
    float directLight(vec3 point,vec3 n){
      if(shadowsDisabled)return 1.;
      vec3 clip=(point+n*.085-shadowAnchor)*sunView;
      vec2 coord=clip.xy/(${SHADOW_RADIUS*2}.)+.5;
      float depth=.5-clip.z/(${SHADOW_DEPTH*2}.)-.00018;
      float fade=smoothstep(.40,.495,max(abs(coord.x-.5),abs(coord.y-.5)));
      if(fade==0.&&depth>=0.&&depth<=1.)return texture(shadows,vec3(coord,depth));
      vec3 distant=(point+n*.30-distantShadowAnchor)*sunView;
      vec2 broadCoord=distant.xy/(${DISTANT_SHADOW_RADIUS*2}.)+.5;
      float broadDepth=.5-distant.z/(${DISTANT_SHADOW_DEPTH*2}.)-.00019;
      float outer=smoothstep(.40,.495,max(abs(broadCoord.x-.5),abs(broadCoord.y-.5)));
      float broad=1.;
      if(outer<1.&&broadDepth>=0.&&broadDepth<=1.)
        broad=mix(texture(distantShadows,vec3(broadCoord,broadDepth)),1.,outer);
      if(fade>=1.||depth<0.||depth>1.)return broad;
      return mix(texture(shadows,vec3(coord,depth)),broad,fade);
    }
    vec2 faceUV(){
      return vec2(vertexLocal.x/halfSize.x*.5+.5,.5-vertexLocal.y/halfSize.y*.5);
    }
    vec4 atlasMark(float index,vec2 label){
      vec2 grid=vec2(textureSize(signs,0))/vec2(${SIGN_WIDTH}.0,${SIGN_HEIGHT}.0);
      vec2 tile=vec2(mod(index,grid.x),floor(index/grid.x));
      return texture(signs,(tile+mix(vec2(.004),vec2(.996),label))/grid);
    }
    #ifdef WINDOW_VOLUME
    ${WINDOWS}
    #else
    ${RAIL_APERTURE}
    #endif
    #ifdef ACTOR_SURFACE
    float fabricLine(float cell,float thickness){
      return opening(cell,.5-thickness*.5,fwidth(cell));
    }
    float fabricWeave(vec2 uv,float kind){
      float threads=(fabricLine(uv.x*185.,.33)-.33)*.12+(fabricLine(uv.y*163.,.31)-.31)*.09;
      if(kind==1.){
        return 1.+threads+(fabricLine(uv.x*79.+uv.y*103.,.42)-.42)*.22;
      }else if(kind==2.){
        float warp=fabricLine(uv.x*36.,.31),weft=fabricLine(uv.y*29.,.32);
        float bands=fabricLine(uv.x*18.+.12,.09)+fabricLine(uv.y*14.5-.08,.09);
        return .85+threads+warp*.23+weft*.27+warp*weft*.23-bands*.27;
      }else if(kind==3.){
        return .97+threads+fabricLine(uv.x*80.,.137)*.28;
      }
      return 1.+threads*.36+(fabricLine(uv.y*129.,.29)-.29)*.065;
    }
    #endif
    bool outsidePortrait(vec2 pixel){
      // Horizontal bounds traced around the head in the 720 × 1280 source frame.
      const vec3 outline[19]=vec3[19](
        vec3(326.,319.,371.), vec3(344.,255.,405.), vec3(371.,161.,438.), vec3(403.,109.,475.),
        vec3(446.,68.,513.), vec3(497.,36.,542.), vec3(544.,7.,590.), vec3(580.,1.,623.),
        vec3(622.,4.,636.), vec3(654.,11.,634.), vec3(675.,15.,574.), vec3(713.,21.,570.),
        vec3(775.,34.,547.), vec3(835.,52.,511.), vec3(873.,54.,489.), vec3(920.,111.,463.),
        vec3(981.,157.,428.), vec3(1025.,218.,386.), vec3(1049.,276.,328.)
      );
      if(pixel.y<outline[0].x||pixel.y>outline[18].x)return true;
      for(int i=1;i<19;i++){
        vec3 from=outline[i-1],to=outline[i];
        if(pixel.y<=to.x){
          vec2 edge=mix(from.yz,to.yz,(pixel.y-from.x)/(to.x-from.x));
          return pixel.x<edge.x||pixel.x>edge.y;
        }
      }
      return true;
    }
    void main(){
      int mat=int(paint.a+.5);
      bool festivalPanel=mat==43;
      if(festivalPanel)mat=1;
      vec3 point=vertexPoint,local=vertexLocal;
      vec3 direction=normalize(point-eye);
      vec3 n=normalize(normal);
      if(dot(n,direction)>0.)n=-n;
      bool flatFace=abs(faceNormal.y)>.6;
      bool endFace=abs(faceNormal.x)>.5;
      if(mat==55||mat==56){
        if(abs(faceNormal.z)<.9){color=vec4(.06,.034,.07,1.);return;}
        vec2 uv=faceUV();
        if(faceNormal.z<0.)uv.x=1.-uv.x;
        bool blade=mat==56;
        float index=${CITY_SIGN_COUNT+Frontages.PALETTE_COUNT+RAIL_TILES.length}.+spacing.z;
        if(blade){index+=${NightLot?.labels||0}.;uv.x=(uv.x+misc.y-1.)/max(1.,sill.w);}
        vec3 ink=atlasMark(index,uv).rgb;
        // Still legible by day. The highlight is a broad, slow wash, never a strobe.
        float dt=reducedMotion?0.:time;
        float t=uv.x*.78+uv.y*.22;
        float sweep=.5+.5*sin(t*5.7-dt*1.65+sill.w);
        float led=.5+.5*sin(uv.y*440.);
        float dots=1.-smoothstep(.001,.01,fwidth(uv.y));
        float night=smoothstep(.02,.83,lightWeights.z+.34*lightWeights.y);
        vec3 poster=ink*(.43+.15*lightWeights.x);
        vec3 lit=ink*(.85+.32*sweep-.095*led*dots)+.045*vec3(.35,.45,.94)*sweep;
        color=vec4(mix(poster,lit,night),1.);return;
      }
      if(mat==54){
        if(abs(faceNormal.z)<.9){color=vec4(.035,.055,.086,1.);return;}
        vec2 uv=faceUV();
        if(faceNormal.z<0.)uv.x=1.-uv.x;
        uv.y=.5+(uv.y-.5)*.315;
        if(spacing.z==9.&&!reducedMotion)uv.x+=.028*step(.88,fract(time*.67))*sin(uv.y*151.+time*12.);
        vec3 ink=atlasMark(${CITY_SIGN_COUNT+Frontages.PALETTE_COUNT}.+spacing.z,uv).rgb;
        color=vec4(ink*mix(vec3(1.),paint.rgb,.21),1.);
        return;
      }
      // Suppress only surface-water fragments at the two rail penetrations
      // and within the covered escalator. The water collision model is untouched.
      if(mat==3&&point.y<0.&&eye.y<9.){
        if(abs(point.z+820.)<2.75&&point.x>294.95&&point.x<304.)discard;
        if(eye.x>325.&&eye.x<402.&&eye.z>-1478.&&eye.z< -1238.&&
           point.z< -1238.&&point.z> -1485.&&abs(point.x-(378.-pow(abs(point.z+1333.),2.)/616.))<11.)discard;
        if(eye.x< -2810.&&eye.x> -3000.&&point.x< -2820.&&point.x> -2970.&&abs(point.z+624.)<12.)discard;
      }
      if(mat==51||mat==52||mat==53){
        float t=reducedMotion?0.:time;
        float depth=length(point-eye);
        vec2 uv=point.xz*.062+point.y*vec2(.043,-.071);
        float field=noise(uv)+.31*noise(uv*3.08)+.11*noise(uv*10.6);
        float fres=pow(1.-clamp(abs(dot(n,direction)),0.,1.),2.);
        vec3 light=paint.rgb;
        if(mat==51){
          float stria=sin(point.y*.68+field*3.61+point.z*.074);
          float ridge=pow(max(0.,stria),6.);
          float veins=smoothstep(.956,1.,sin(field*11.+stria*1.7));
          light*=.41+.67*field+.27*ridge+.30*abs(n.y);
          light+=veins*(.31+.57*fres)*paint.rgb;
        }else if(mat==52){
          float seam=sin(point.y*.44+field*2.3+point.x*.11);
          float spec=pow(.5+.5*sin(point.y*.102+point.x*.086+point.z*.062+t*.46),5.);
          light*=.72+.39*field+.13*seam+.64*fres;
          light+=mix(paint.rgb,vec3(1.),.55)*spec*.52+vec3(.11,.17,.19)*fres;
        }else{
          bool lava=spacing.z==2.,fall=spacing.z==4.;
          vec2 flow=fall?point.xy*.38+vec2(0.,t*2.3):uv*2.61+vec2(.41*t,.18*t);
          float wave=noise(flow+.46*field)+.48*noise(flow*2.41)-.16;
          if(lava){
            float crust=smoothstep(.18,.49,wave);
            light=mix(vec3(.251,.043,.018),mix(vec3(1.,.096,.009),vec3(1.,.842,.21),smoothstep(.63,1.12,wave)),crust);
          }else{
            float streak=pow(.5+.5*cos((point.x+point.y*.18+point.z)*.42-1.7*t),6.);
            light*=.44+.51*wave+.46*streak;
            light+=vec3(.11,.26,.26)*fres+.26*pow(max(0.,wave),5.);
          }
        }
        color=vec4(mix(light,vec3(.109,.083,.181),.53*smoothstep(67.,340.,depth)),1.);
        return;
      }
      if(mat==44){
        if(!portraitLoaded||faceNormal.z>-.9)discard;
        bool statue=misc.y>1.5;
        vec2 photoUV=vec2(.5)-local.xy/(halfSize.xy*2.);
        vec4 crop=statue?vec4(0.,326.,640.,726.):vec4(0.,305.,720.,840.);
        vec2 pixel=crop.xy+crop.zw*photoUV;
        if(statue&&outsidePortrait(pixel))discard;
        color=texture(memorialPortrait,pixel/vec2(720.,1280.));
        return;
      }
      vec2 surface=flatFace?local.xz:vec2(endFace?local.z:local.x,local.y);
      vec3 dx=dFdx(point),dy=dFdy(point);
      vec2 ux=dFdx(surface),uy=dFdy(surface);
      vec2 baySize=max(vec2(.3),spacing.xy);
      vec2 bay=surface;
      if(shape!=3){
        bay+=flatFace?halfSize.xz:vec2(endFace?halfSize.z:halfSize.x,halfSize.y);
        if(shape==2&&!flatFace)bay=vec2(atan(local.z/halfSize.z,local.x/halfSize.x)*(halfSize.x+halfSize.z)*.5,point.y);
      }
      vec2 phase=(bay+vec2(sill.a,0.))/baySize;
      vec2 uv=fract(phase);
      vec2 footprint=fwidth(phase);
      vec2 aa=clamp(footprint*.7,vec2(.004),vec2(.48));
      float readable=1.-smoothstep(.34,.99,max(footprint.x,footprint.y));
      float d=distance(eye,point);
      vec3 base=paint.rgb;
      float rough=.89, alpha=1., emissive=misc.x*.15;
      vec3 roomLight=vec3(0.);
      float contact=1.,bump=0.,mapStrength=0.,mapScale=1.,glazed=0.;
      float windowShade=1.;
      int mapLayer=0;
      #ifdef ACTOR_SURFACE
      vec4 layer=texture(actorAtlas,vec3(actorUV,float(actorSurface.x)));
      if(layer.a<.40)discard;
      base*=layer.rgb;
      if(actorSurface.y==1&&actorIceyPrint>0){
        bool back=vertexLocal.z<0.;
        vec2 p=(vertexLocal.xy-vec2(back?0.:-.042,back?1.246:1.215))/vec2(back?.116:.094,.081);
        if(max(abs(p.x),abs(p.y))<1.02&&abs(vertexLocal.z)>.045){
          vec2 motif=garmentPrint(p,actorIceyPrint);
          bool pale=paint.r>.54&&paint.b>.85;
          base=mix(base,pale?vec3(.085,.21,.42):vec3(.81,.92,1.),motif.x*.89);
          base=mix(base,pale?vec3(.24,.49,.74):vec3(.29,.64,.97),motif.y*.91);
        }
      }
      rough=actorSurface.y==0?.60:actorSurface.y==3?.70:.84;
      if(actorSurface.y==0)base+=vec3(.065,.031,.019)*(1.-max(0.,dot(n,sun)))*base;
      if(actorSurface.y==1||actorSurface.y==2){
        float cloth=actorSurface.y==1?actorCloth.x:actorCloth.y;
        if(cloth>0.){
          float textile=fabricWeave(actorUV,cloth);
          base*=textile;
          rough=cloth==4.?.48:cloth==3.?.68:.89;
          bump=(textile-1.)*.005;
        }
      }
      #elif defined(WINDOW_VOLUME)
      gl_FragDepth=gl_FragCoord.z;
      if(!flatFace){
        vec3 exterior=normalize(normal);
        vec2 size=vec2(endFace?halfSize.z:halfSize.x,halfSize.y)*2.;
        float finish=floor(spacing.w/${WINDOW_FINISH_STEP}.);
        float key=mod(spacing.w,${WINDOW_FINISH_STEP}.);
        WindowCell cell=windowCell(bay,size,faceNormal,key);
        vec2 footprint=fwidth(bay)/cell.pitch;
        vec2 margin=.5-(cell.high-cell.low)/cell.pitch*.5;
        float width=max(footprint.x,footprint.y);
        float resolving=1.-smoothstep(.10,.36,width);
        vec2 grid=bay/cell.pitch-vec2(0.,.05);
        vec2 nominal=.5-vec2(spacing.z,sill.a)*.5;
        vec2 blend=smoothstep(vec2(.38),vec2(.95),footprint);
        vec2 openAxes=mix(aperture(cell.phase,margin,footprint),aperture(grid,nominal,footprint),blend);
        float clear=openAxes.x*openAxes.y;
        vec3 interiorLight=vec3(0.);
        if(lowLight()>0.){
          float facadeSeed=key+dot(faceNormal,vec3(23.,0.,37.));
          interiorLight=litRoom(bay/cell.pitch,facadeSeed,finish==1.,footprint);
        }
        float waterMarks=noise(surface*vec2(1.02,.12)+vec2(key*.14,.0));
        vec3 unweathered=base;
        vec3 faded=mix(vec3(dot(base,vec3(.25,.61,.14))),base,.47);
        base=mix(faded,vec3(.61,.58,.52),.27+waterMarks*.22);
        float facadeGrain=1.-smoothstep(.20,.80,max(length(ux),length(uy))*.32);
        float slabLip=strip((bay.y/cell.pitch.y)+.5,.091,footprint.y);
        base*=.93+.18*(noise(surface*.32)-.5)*facadeGrain-.124*slabLip;
        float sillDrop=(cell.low.y-bay.y)/cell.pitch.y;
        float runLength=.16+.10*hash(vec2(cell.address,key));
        float wetTrail=smoothstep(.012,.048,sillDrop)*(1.-smoothstep(runLength,runLength+.13,sillDrop));
        float dripEdge=min(abs(bay.x-cell.low.x),abs(bay.x-cell.high.x));
        wetTrail*=1.-smoothstep(.034,.13,dripEdge);
        base=mix(base,base*.76+vec3(.014,.021,.012),wetTrail*resolving);
        mapScale=.87;mapStrength=.73;
        vec3 reflection=sky(reflect(direction,exterior));
        vec3 distant=mix(vec3(.105,.143,.155),reflection,.23);
        float coverage=.78;
        if(finish==0.&&size.y>=8.){
          vec2 level=bay/cell.pitch;
          float repairPhase=fract(key*.618)*1.36;
          float paintedStack=strip((level.x+repairPhase)/3.,.24,footprint.x/3.);
          float oldBeam=strip((level.y+2.)/4.,.085,footprint.y/4.);
          float repaint=noise(vec2(level.x*.33,level.y*.23)+vec2(key*.045,key*.237));
          float roofShade=1.-smoothstep(.13,.86,size.y-bay.y);
          vec3 repaintTone=mix(unweathered*.93,vec3(.555,.556,.485),.53);
          base=mix(base,repaintTone,paintedStack*(.18+.26*repaint));
          base*=.98-.16*oldBeam-.18*roofShade;
          float shadedRooms=strip((level.y+1.38)/5.,.38,footprint.y/5.);
          distant=mix(distant*.81,vec3(.235,.207,.157),repaint*.31+shadedRooms*.16);
          coverage=.92;
        }else if(finish>0.){
          float bays=opening(grid.x/4.,.335,footprint.x/4.);
          float courses=opening((grid.y+.22)/4.,.436,footprint.y/4.);
          coverage=.94;
          if(finish==1.){
            base=mix(unweathered,sill.rgb,bays*.50+courses*.38)*(.95+waterMarks*.07);
            distant=mix(vec3(.090,.165,.198),reflection,.41+.13*bays);
            mapStrength=.28;
          }else if(finish==2.||finish==3.){
            base=mix(base,mix(unweathered,sill.rgb,courses*.66),.73);
            distant=mix(vec3(.087,.136,.14),reflection,.27);
            mapStrength=.48;
          }else if(finish==4.){
            float oxidation=noise(surface*vec2(.14,.080)+key*.081);
            base=mix(unweathered,vec3(.345,.321,.251),oxidation*.44)*(.94-courses*.24+bays*.11);
            distant=mix(vec3(.086,.115,.103),reflection,.13);
          }else{
            float washed=noise(surface*vec2(.164,.089)+key*.067);
            base=mix(unweathered,base,.39+washed*.35)*(.96+courses*.15-wetTrail*resolving*.21);
            distant=mix(vec3(.101,.091,.074),reflection,.19);
          }
        }
        #ifdef CITY_AFTERHOURS
        ahPlaster(base,bay,key,misc.z,d,resolving);
        #endif
        if(resolving<.999){
          // Integrate the opening and the pane separately. Their difference is the
          // window frame, including when only the horizontal or vertical edge fits.
          vec2 jambWidth=clamp(vec2(.072,.084)/cell.pitch,vec2(.018),vec2(.073));
          vec2 inset=mix(aperture(cell.phase,margin+jambWidth,footprint),aperture(grid,nominal+jambWidth,footprint),blend);
          float sash=strip(cell.phase.x,.030,footprint.x)*inset.y;
          float meetingRail=cell.sash==1.?strip(cell.phase.y-.082,.038,footprint.y)*inset.x:0.;
          float glassArea=max(0.,inset.x*inset.y-max(sash,meetingRail));
          float frameArea=clamp(clear-glassArea,0.,1.);
          vec2 axes=readableAxes(footprint);
          vec2 groups=facadeGroups(grid,footprint,key);
          float roomRead=min(axes.x,axes.y);
          float roomTone=hash(floor(grid+vec2(0.,.05))+vec2(key*.151,key*.31));
          vec3 paneTone=distant*(1.+dot(groups,vec2(.22,.29))+(roomTone-.5)*roomRead*.37);
          vec3 frameTone=mix(base*.61,sill.rgb,.50);
          vec3 surfaceTone=base*(1.-clear)+frameTone*frameArea+paneTone*glassArea;
          base=mix(base,surfaceTone,(1.-resolving)*coverage);
          roomLight=interiorLight*glassArea*(1.-resolving)*.74;
        }
        float inward=-dot(exterior,direction);
        if(resolving>.04&&inward>.00001&&withinOpening(bay,cell)){
          // Keep the ray in the same local basis as rotated façades.
          vec3 tangent=endFace?vec3(-exterior.z,0.,exterior.x)*sign(faceNormal.x)
                               :vec3(exterior.z,0.,-exterior.x)*sign(faceNormal.z);
          vec2 delta=vec2(dot(tangent,direction),direction.y)/inward;
          vec2 edge=mix(cell.low,cell.high,step(vec2(0.),delta));
          vec2 toEdge=vec2(abs(delta.x)<.00001?1e6:(edge.x-bay.x)/delta.x,
                           abs(delta.y)<.00001?1e6:(edge.y-bay.y)/delta.y);
          float jamb=min(toEdge.x,toEdge.y);
          float glassDepth=clamp(misc.y,.14,.45),frameDepth=glassDepth-.036;
          vec2 p=bay+delta*frameDepth,openingSize=cell.high-cell.low;
          vec2 pane=(p-cell.low)/openingSize,trimGap=min(p-cell.low,cell.high-p);
          bool side=trimGap.x<.057||(cell.sash==0.&&abs(pane.x-.51)*openingSize.x<.019)||
            (cell.sash==1.&&abs(pane.x-.49)*openingSize.x<.024)||
            (cell.sash==2.&&min(abs(pane.x-.32),abs(pane.x-.69))*openingSize.x<.018);
          bool rail=trimGap.y<.060||(cell.sash==1.&&abs(pane.y-.68)*openingSize.y<.019)||
            (cell.sash==3.&&abs(fract((p.y-cell.low.y)/.146)-.5)<.11);
          bool frame=side||rail;
          float depth=min(jamb,frame?frameDepth:glassDepth);
          float resolvedDepth=depth*resolving;
          point+=direction*(resolvedDepth/inward);
          local+=direction*(resolvedDepth/inward);
          float viewDepth=dot(point-eye,view[2]);
          gl_FragDepth=clamp(1.000055-.36002/viewDepth,0.,1.);
          vec2 openingPoint=bay+delta*depth;
          vec2 sunward=vec2(dot(tangent,sun),sun.y)/max(.001,dot(exterior,sun));
          windowShade=withinOpening(openingPoint+sunward*depth,cell)?1.:.11;
          if(jamb<=depth){
            n=toEdge.x<toEdge.y?-sign(delta.x)*tangent:vec3(0.,-sign(delta.y),0.);
            base*=mix(1.,.80+.13*(1.-depth/glassDepth),resolving);
            contact=.80;mapStrength=.51;
          }else if(frame){
            base=mix(base,mix(sill.rgb,vec3(.30,.33,.31),cell.sash==1.?.19:.49),resolving);
            rough=.47;mapStrength=.21;
          }else{
            pane=(openingPoint-cell.low)/openingSize;
            vec2 beyond=pane+delta*.78/openingSize;
            base=mix(base,paneColor(cell,pane,beyond,exterior,direction,finish),resolving);
            rough=.21;glazed=1.;mapStrength=0.;
            emissive=lightWeights.x*(finish==1.||finish==4.?.034:(cell.address==4.||cell.address==16.)?.21:.045);
            if(lowLight()>0.){
              float aimed=abs(dot(exterior,direction));
              float inside=1.-smoothstep(.35,.79,max(abs(beyond.x-.5),abs(beyond.y-.5)));
              float interior=mix(.37,1.,smoothstep(.01,.74,beyond.y));
              roomLight+=interiorLight*(.24+inside*.60*interior)*(.38+.62*aimed)*resolving;
            }
            #ifdef CITY_AFTERHOURS
            float decor=hash(vec2(key+cell.address*1.71,floor(grid.y+.05)+floor(grid.x)*7.));
            ahRoom(base,roomLight,pane,delta/openingSize,finish,decor,d,width,inward,interiorLight);
            #endif
          }
        }
        #ifdef CITY_AFTERHOURS
        if(finish==1.&&lowLight()>0.)
          roomLight+=ahRelay(point,mix(clear,glazed,resolving),time,reducedMotion)*(lightWeights.y*.55+lightWeights.z);
        #endif
      }else{
        mapScale=.54;mapStrength=.64;mapLayer=6;
      }
      #else
      if(mat==8){
        if(abs(faceNormal.z)<.8)discard;
        vec2 tile=vec2(mod(misc.z,16.),floor(misc.z/16.));
        vec2 mask=(tile+mix(vec2(.10,.14),vec2(.90,.86),faceUV()))/16.;
        if(texture(glyphs,mask).r<.35)discard;
        emissive=.30+misc.x;
      }else if(mat==20){
        if(abs(faceNormal.z)>.85){
          vec2 label=faceUV();if(faceNormal.z<0.)label.x=1.-label.x;
          base=atlasMark(spacing.z,label).rgb;
          rough=.65;emissive=.16;
        }else{base*=.72;}
      }else if(mat==25){
        float shade=1.-smoothstep(.08,.98,length(local.xz/halfSize.xz));
        color=vec4(.035,.040,.033,shade*.32);
        return;
      }else if(mat==16){
        float fresnel=pow(1.-abs(dot(n,direction)),3.);
        base=mix(base,sky(reflect(direction,n)),.42+.36*fresnel);
        rough=.16;
        alpha=mix(.12+.34*fresnel,.063+.36*fresnel,lowLight());
        emissive=mix(.32,.08+.18*fresnel,lowLight());
      }else if(mat==17){
        float rim=smoothstep(0.,.61,abs(dot(n,direction)));
        float swell=noise(point.xz*.012+point.y*.009);
        float light=clamp(.47+n.y*.36+dot(n,sun)*.24+swell*.17,0.,1.);
        vec3 cloud=mix(vec3(.55,.64,.71),vec3(.98,.97,.92),light);
         if(lowLight()>0.)cloud=mix(cloud,mix(haze(),sky(direction),light),lowLight());
         color=vec4(cloud,rim*.92);
        return;
      #ifdef CITY_AFTERHOURS
      }else if(mat==47){
        if(faceNormal.z<.5||d>=28.)discard;
        color=ahMicro(local.xy,halfSize.xy,spacing.z,spacing.x,d);
        return;
      #endif
      }else if(mat==32){
        if(spacing.x==128.){
          // The large vent puffs need broad billows instead of metre-scale fire smoke grain.
          float scale=max(3.,(halfSize.x+halfSize.z)*.225);
          vec3 p=point/scale;
          float drift=reducedMotion?0.:time*.115;
          vec2 uv=p.xy+vec2(p.z*.64,p.z*.37)+vec2(drift*.24,-drift);
          float body=noise(uv);
          float rolls=noise(uv*2.29+vec2(3.4,8.8));
          float fray=noise(uv*4.49+vec2(-7.2,2.8));
          float turbulence=body*.57+rolls*.29+fray*.14;
          float front=abs(dot(n,direction));
          float edge=front+(turbulence-.51)*.63;
          float opticalDepth=smoothstep(.16,.85,edge);
          float density=clamp(spacing.z*opticalDepth*(.44+turbulence*1.08),0.,.79);
          float lit=clamp(.32+n.y*.27+dot(n,sun)*.17+body*.41,0.,1.);
          vec3 ash=mix(base*.72,base*1.44+vec3(.024,.024,.029),lit);
          ash*=.46+.54*(lightWeights.x+.62*lightWeights.y+.70*lightWeights.w);
          ash=mix(ash,mix(haze(),sky(direction),.51),smoothstep(1350.,6200.,d)*.29);
          color=vec4(ash,density);
          return;
        }
        float rim=smoothstep(.015,.54,abs(dot(n,direction)));
        float wisps=noise(point.xy*.61+vec2(time*.14,-time*.22))*noise(point.zy*.83+vec2(time*.11,0.));
        float density=clamp(spacing.z*rim*(.62+wisps*.72),0.,.78);
        color=vec4(base*(.79+max(0.,dot(n,sun))*.24),density);
        return;
      }else if(mat==33){
        if(spacing.x==129.){
          vec3 cell=local/max(halfSize,vec3(.045));
          float rise=reducedMotion?0.:time*6.1;
          vec2 flow=vec2(cell.x*2.7+cell.z*.8,cell.y*3.8-rise);
          float curl=noise(flow+vec2(.42*noise(flow*1.8),0.));
          float filament=noise(flow*2.3+vec2(cell.z*.74,-rise*.42));
          float rim=smoothstep(.08,.66,abs(dot(n,direction)));
          float vertical=smoothstep(-.9,-.54,cell.y)*(1.-smoothstep(.14,.97,cell.y));
          float gaps=smoothstep(.29,.71,curl*.72+filament*.28-cell.y*.12);
          float hot=clamp(.30+curl*.54+filament*.18-cell.y*.40,0.,1.);
          vec3 flame=mix(vec3(.59,.088,.013),vec3(1.,.49,.093),hot);
          flame=mix(flame,vec3(1.,.87,.43),smoothstep(.66,1.,hot));
          color=vec4(flame,rim*vertical*gaps*.91);
          return;
        }
        if(spacing.x==128.){
          float viewFalloff=smoothstep(.10,.85,abs(dot(n,direction)));
          float flicker=reducedMotion?0.:time*2.8;
          vec2 flow=vec2(local.x/max(.05,halfSize.x)*3.8,local.y/max(.10,halfSize.y)*4.5-flicker);
          float streams=noise(flow+local.z*.32)*.68+noise(flow*2.61)*.32;
          float cap=smoothstep(.43,1.,local.y/max(.10,halfSize.y));
          float hot=clamp(viewFalloff*.49+streams*.64-cap*.24,0.,1.);
          vec3 lava=mix(vec3(.84,.159,.022),vec3(1.,.818,.292),hot);
          color=vec4(lava,viewFalloff*(.43+streams*.56)*(1.-cap*.74));
          return;
        }
        float rim=smoothstep(.035,.65,abs(dot(n,direction)));
        float flicker=noise(point.xy*3.7+vec2(time*1.7,-time*4.1));
        float glow=clamp(.52+flicker*.49-local.y/max(.02,halfSize.y)*.30,0.,1.);
        color=vec4(mix(vec3(.91,.10,.012),vec3(1.,.82,.22),glow),rim*(.57+flicker*.34));
        return;
      }else if(mat==34){
        float rim=smoothstep(.015,.37,abs(dot(n,direction)));
        float flow=.5+.5*sin(point.x*2.1+point.z*.9-time*16.);
        color=vec4(mix(base,sky(reflect(direction,n)),.17+flow*.16),rim*clamp(spacing.z,.18,.76)*(.79+flow*.21));
        return;
      }else if(mat==35){
        float edge=length(local.xz/max(halfSize.xz,vec2(.03)))+(noise(point.xz*2.4)-.5)*.21;
        float opacity=(1.-smoothstep(.60,1.02,edge))*clamp(spacing.z,.18,.68);
        float sheen=pow(1.-abs(dot(n,direction)),3.);
        vec3 wet=mix(base,sky(reflect(direction,n))*.51,.27+sheen*.35);
        color=vec4(wet,opacity);
        return;
      }else if(mat==3){
        vec2 wave=point.xz;
        float footprint=max(length(dFdx(wave)),length(dFdy(wave)));
        float visibleRipple=(1.-smoothstep(120.,660.,d))*(1.-smoothstep(.7,3.1,footprint));
        vec2 swell=vec2(.030*sin(wave.x*.27+wave.y*.7+time*.81),.055*cos(wave.x*.19-wave.y*.57-time*.54));
        if(spacing.z==2.){
          float shore=length(local.xz/max(vec2(.01),halfSize.xz));
          float shallow=smoothstep(.37,.76,shore);
          base=mix(base*.60,base*vec3(1.38,1.10,.77),shallow);
          swell+=.019*vec2(sin(wave.x*1.8-wave.y*.37+time*1.17),sin(wave.y*1.31+wave.x*.45-time*.96))*
            (1.-smoothstep(.27,1.34,footprint));
        }
        vec3 ripple=normalize(vec3(visibleRipple*swell.x,1.,visibleRipple*swell.y));
        float angle=abs(dot(ripple,direction));
        float fresnel=.08+pow(1.-angle,3.0)*.75;
        vec3 mirror=reflect(direction,ripple);
        base=mix(base*vec3(.76,.99,1.05),sky(mirror),fresnel);
        roomLight+=fresnel*.59*auroraWater(mirror,time,weatherAurora*lightWeights.z*(1.-overcastLevel()),reducedMotion,auroraPole);
        n=ripple;rough=.14;emissive=mix(.08,.21,lightWeights.x);
      }else if((mat==1||mat==19)&&!flatFace){
        bool house=mat==19;
        bool envelope=shape==3||(halfSize.y>5.&&min(halfSize.x,halfSize.z)>.94);
        bool glazedTower=envelope&&!house&&base.b>base.r*.99&&base.g>base.r*.96;
        vec2 margin=house?vec2(.20,.24):glazedTower?vec2(.096,.183):vec2(.13,.18);
        if(house){margin+=vec2(.035,-.020)*sin(spacing.z*2.71);}
        vec2 axes=readableAxes(footprint);
        float roomRead=min(axes.x,axes.y);
        vec2 openAxes=aperture(phase,margin,footprint);
        vec2 inset=aperture(phase,margin+vec2(.024,.021),footprint);
        float window=openAxes.x*openAxes.y;
        float glassArea=inset.x*inset.y;
        float frameArea=max(0.,window-glassArea);
        // Triangles on one plane share the same bay coordinates and seed.
        float windowVariance=hash(floor(phase)+vec2(sill.a,shape==3?spacing.w:halfSize.y));
        vec3 glass=mix(vec3(.075,.114,.106),sky(reflect(direction,n))*.74,house?.18:.59);
        glass*=mix(1.,.78+windowVariance*.39,roomRead);
        if(house){
          float age=noise(surface*.22);
          base=mix(vec3(dot(base,vec3(.28,.59,.13))),base,.27);
          base=mix(base,vec3(.65,.62,.54),.20+age*.24);
          vec3 tangent=normalize(cross(vec3(0,1,0),n));
          vec2 offset=vec2(dot(direction,tangent),direction.y)/max(.35,abs(dot(direction,n)))*.23/baySize;
          vec2 inner=uv-offset;
          float recess=smoothstep(.205,.265,min(inner.x,1.-inner.x))*smoothstep(.235,.298,min(inner.y,1.-inner.y));
          float curtain=step(.58,windowVariance)*(1.-smoothstep(.23,.32,min(inner.x,1.-inner.x)));
          float fold=.78+.22*cos(inner.x*111.+sin(inner.y*3.8)*.9);
          glass=mix(glass,mix(vec3(.53,.42,.32),vec3(.62,.62,.54),windowVariance)*fold,curtain*.78);
          float room=step(.88,windowVariance)*smoothstep(.28,.70,inner.y);
          glass+=vec3(.22,.14,.063)*room;
          glass=mix(glass*.34,glass,recess);
          float mullion=max(strip(phase.x,.027,footprint.x)*inset.y,strip(phase.y+.05,.024,footprint.y)*inset.x);
          frameArea+=min(glassArea,mullion);
          glassArea=max(0.,glassArea-mullion);
        }
        float glassLevel=glassArea*mix(house?.83:.96,1.,roomRead);
        vec3 distantGlass=mix(vec3(.11,.17,.19),sky(reflect(direction,n)),house?.24:.47);
        if(envelope){
          float framePhase=.5+fract(sill.a*.347)*.51;
          float vertical=strip((phase.x+framePhase)/3.,glazedTower?.105:.174,footprint.x/3.);
          float belt=strip((phase.y+2.)/4.,glazedTower?.091:.063,footprint.y/4.);
          float service=strip((phase.y+3.5)/7.,.118,footprint.y/7.);
          float shadow=vertical*(glazedTower?.50:.37);
          float sheen=dot(sky(reflect(direction,n)),vec3(.21,.63,.16));
          distantGlass*=glazedTower?.69+sheen*.47:.82+sheen*.23;
          vec2 groups=facadeGroups(phase,footprint,sill.a+halfSize.y*.009);
          distantGlass*=1.+dot(groups,glazedTower?vec2(.28,.36):vec2(.19,.26));
          distantGlass=mix(distantGlass,distantGlass*vec3(.71,.80,.89),service*.77);
          glass=mix(glass,glass*.51,service*.53);
          if(!house)base=mix(base,base*vec3(.75,.82,.85),glazedTower?.36:.12);
          base=mix(base,sill.rgb*(glazedTower?.83:.71),belt*.57);
          glassLevel*=1.-clamp(shadow+belt*.68,0.,.84);
          distantGlass*=1.-vertical*.17;
        }
        vec3 paneTone=mix(distantGlass,glass,mix(roomRead,1.,envelope?0.:.50));
        vec3 frameTone=mix(base*.77,sill.rgb*(house?.55:.79),.72);
        base=base*(1.-glassLevel-frameArea)+paneTone*glassLevel+frameTone*frameArea;
        float course=strip(phase.y+.5,.048,footprint.y);
        base*=1.-.17*course;
        if(envelope&&lowLight()>0.){
          float facadeSeed=sill.a+dot(n,vec3(17.,0.,27.));
          roomLight=litRoom(phase,facadeSeed,!house,footprint)*glassLevel*.84;
        }
        #ifdef CITY_AFTERHOURS
        // Glass financial towers, not apartments or the three projection hosts.
        if(glazedTower&&!festivalPanel&&lowLight()>0.&&point.z< -220.&&point.z> -1800.&&
           ((point.x> -1760.&&point.x< -930.)||(point.x>890.&&point.x<1660.)))
          roomLight+=ahRelay(point,glassLevel,time,reducedMotion)*(lightWeights.y*.55+lightWeights.z);
        #endif
        glazed=glassLevel;
        rough=mix(.91,.29,glazed);
        mapScale=.87;mapStrength=(1.-glazed)*(house?.81:.38);
      }else if(mat==10&&!flatFace){
        if(shape==0&&railHole(bay,vec4(spacing.xy,sill.a,spacing.z)))discard;
        rough=.60;
        base*=.79+.27*noise(surface*3.8);
      }else if(mat==4){
        vec2 seed=point.xz*.79+point.y*vec2(.53,.21);
        float fine=noise(seed*8.1);
        float foliage=noise(seed)*.54+noise(seed*2.7)*.30+fine*.16;
        if(shape==1&&(spacing.z==6.||spacing.z==7.)){
          bool pine=spacing.z==7.;
          float facing=abs(dot(n,direction));
          vec2 spray=seed*(pine?7.4:5.2);
          float spread=max(length(dFdx(spray)),length(dFdy(spray)));
          float leafRead=1.-smoothstep(.14,.58,spread);
          if(leafRead>.01){
            vec2 cell=floor(spray);
            float angle=hash(cell)*6.2831853;
            vec2 stem=vec2(cos(angle),sin(angle));
            vec2 offset=fract(spray)-.5;
            vec2 uvLeaf=vec2(dot(offset,stem),dot(offset,vec2(-stem.y,stem.x)));
            // Two leaves rise from opposite sides of each twig. Pine sprays have narrower tips.
            float tip=abs(uvLeaf.y);
            float vein=abs(uvLeaf.x-.36*tip-sign(uvLeaf.y)*.11);
            float blade=vein-max(0.,.45-tip)*(pine?.38:.77);
            float green=1.-smoothstep(-.028-spread*.18,.03+spread*.18,blade);
            if(facing<.16*leafRead&&green<.23&&fine<.51)discard;
            float rib=1.-smoothstep(.008,.038+spread*.21,abs(uvLeaf.y));
            base*=1.+((green-.53)*.23+rib*green*.075)*leafRead;
            bump=(green*.83+fine*.17-.5)*.024*leafRead;
          }
          float sprayTone=smoothstep(.25,.74,foliage);
          vec3 upper=pine?vec3(1.16,1.22,.96):vec3(1.31,1.22,.80);
          base*=mix(vec3(.73,.81,.78),upper,sprayTone);
          base*=.83+.21*smoothstep(-.85,.65,local.y/max(.02,halfSize.y));
          rough=mix(.91,pine?.73:.58,sprayTone*.53);
          mapLayer=3;mapScale=1.1;mapStrength=.13;
        }
        base*=.74+.39*foliage;
        contact=.78+foliage*.22;
      }else if(mat==2||mat==24){
        float fine=noise(point.xz*8.6);
        float stains=noise(point.xz*.19);
        float grout=max(line(min(uv.x,1.-uv.x),.019,aa.x),line(min(uv.y,1.-uv.y),.018,aa.y));
        float paved=mat==24?1.:smoothstep(.20,.36,base.g);
        base*=.86+fine*.09+stains*.15-grout*paved*.11*readable;
        mapLayer=paved>.5?1:2;mapScale=paved>.5?.50:.333;mapStrength=.72;
        if(mat==24){
          float damp=smoothstep(.42,.74,stains);
          float worn=noise(point.xz*2.85)*.6+noise(point.xz*9.4)*.4;
          base=mix(base,base*.70,damp)*(.93+.15*worn);
          rough=mix(.87,.28,damp);
          bump=(worn-.5)*.026;
          if(shape==0){
            vec2 edge=halfSize.xz-abs(local.xz);
            contact=.79+.21*smoothstep(.03,.88,min(edge.x,edge.y));
          }
        }
        if(shape==0&&spacing.z>=70.&&spacing.z<=71.){
          // The same age and upkeep values also drive the ASCII paving glyphs.
          float age=spacing.z-70.,upkeep=sill.a,wear=age*(1.-upkeep);
          float streak=sin(point.x*.76+point.z*.29)*cos(point.z*.81-point.x*.28);
          vec2 pavingPitch=vec2((point.x+streak*wear*.11)/spacing.x,(point.z+streak*wear*.07)/spacing.y);
          vec2 joints=min(fract(pavingPitch),1.-fract(pavingPitch));
          vec2 filterWidth=clamp(fwidth(pavingPitch),vec2(.002),vec2(.45));
          float jointsInk=max(line(joints.x,.026,filterWidth.x),line(joints.y,.023,filterWidth.y));
          float grime=smoothstep(.18,.89,streak*.63+stains*.37)*wear;
          base=paint.rgb*(.94+fine*.09+streak*wear*.16-jointsInk*(.10+wear*.17)-grime*.44);
          rough=mix(.91,.51,upkeep)+grime*.10;
          bump=(fine-.5)*(.006+wear*.026)-jointsInk*.004;
          mapLayer=upkeep>.84?1:2;mapStrength=.28+wear*.52;
        }
      }else if(mat==7){
        float turf=noise(point.xz*.087),texture=noise(point.xz*3.8);
        base*=.80+.27*turf+.20*texture;
        if(base.g>base.r*1.13&&base.g>base.b*1.14){
          base=mix(base,vec3(.39,.40,.25),.23+smoothstep(.46,.83,turf)*.38);
          mapLayer=3;mapScale=.50;mapStrength=.91;
        }else{mapLayer=1;mapScale=.50;mapStrength=.52;}
        bump=(texture-.5)*.031;
      }else if(mat==5||mat==13||mat==21||mat==22){
        float ribs=(!flatFace&&(mat==13||mat==22))?phase.y:phase.x;
        float rib=.94+.12*cos(ribs*6.283);
        base*=mix(1.,rib,readable);
        rough=mat==21?.41:.70;
        if(mat==22)base=mix(vec3(dot(base,vec3(.30,.55,.15))),base,.57);
        if(mat==22)bump=cos(ribs*6.283)*.009*readable;
        if(mat==13){
          mapLayer=7;mapScale=2.5;mapStrength=.39;rough=.92;
          base*=.91+.11*noise(surface*vec2(21.,6.));
          if(spacing.z==13.&&abs(local.y+halfSize.y*.30)<halfSize.y*.084)base=mix(base,vec3(.75,.77,.69),.73);
        }else{
          mapLayer=4;mapStrength=mat==22?.57:.29;
        }
        #ifdef CITY_AFTERHOURS
        if(mat==21&&endFace&&(spacing.z==61.||spacing.z==62.))
          ahCooler(base,rough,local.zy,d,clamp(max(length(ux),length(uy))*.75,.0005,.05));
        #endif
        if(mat==22&&spacing.z==44.){
          // Corrugation and seams resolve to their covered area as the panels recede.
          float lap=strip(phase.x+.50,.14,footprint.x);
          float screws=strip(phase.y/4.+.50,.052,footprint.y/4.)*lap;
          float stain=noise(surface*vec2(.73,.175)+vec2(sill.a,.0));
          float oxidized=smoothstep(.51,.80,stain);
          base=mix(base,vec3(.37,.235,.157),oxidized*.27);
          base*=1.047-.24*lap-screws*.24-.108*stain;
          rough=.81;mapScale=.71;mapStrength=.48;bump=-(lap-.14)*.010;
          float motif=misc.y-${Frontages.PAINT_BASE}.;
          if(motif>=0.&&motif<${Frontages.PALETTE_COUNT}.&&shape==0&&faceNormal.z*sill.a>.85){
            vec2 panel=faceUV();
            if(faceNormal.z<0.)panel.x=1.-panel.x;
            vec4 ink=atlasMark(${CITY_SIGN_COUNT}.+motif,panel);
            float losses=noise(surface*vec2(7.1,3.8)+vec2(4.7,-8.1));
            float chipCoverage=smoothstep(.58,.83,losses)*(.41+.29*stain);
            float adhesion=(1.-chipCoverage)*(.90-.29*lap);
            base=mix(base,ink.rgb*(.76+.21*rib-.17*oxidized),ink.a*adhesion);
          }
        }
      }else if(mat==23){
        vec2 wallPoint=vec2(abs(n.x)>.5?point.z:point.x,point.y);
        vec2 tile=wallPoint/max(spacing.xy,vec2(.085));
        vec2 tileAA=clamp(fwidth(tile)*.58,vec2(.003),vec2(.38));
        if(spacing.z==1.)tile.x+=floor(tile.y)*.5;
        vec2 edge=min(fract(tile),1.-fract(tile));
        float mortar=max(line(edge.x,.022,tileAA.x),line(edge.y,.018,tileAA.y));
        float chips=noise(wallPoint*2.8+vec2(noise(wallPoint*.38)));
        if(spacing.z==3.){
          float tileTint=hash(floor(tile));
          float grout=mortar*(1.-smoothstep(.32,.87,max(tileAA.x,tileAA.y)));
          base=mix(base*(.90+tileTint*.19),vec3(.47,.46,.41),grout*.70);
          rough=mix(.33,.91,grout);
          bump=(chips-.5)*.012-grout*.018;
          mapScale=.58;mapStrength=.22;
        }else{
          float coat=spacing.z==0.?.025:spacing.z==1.?.27:.17;
          float weatherSeed=(abs(n.x)>.5?point.x:point.z)*.19;
          float dampRise=.59+.55*noise(vec2(wallPoint.x*.56,weatherSeed));
          float lower=1.-smoothstep(dampRise-.26,dampRise+.43,point.y);
          float rain=noise(vec2(wallPoint.x*3.1+weatherSeed,wallPoint.y*.18));
          float mineral=(1.-smoothstep(.055,.34,abs(point.y-dampRise-.08)))*smoothstep(.40,.70,chips);
          float runoff=smoothstep(.48,.81,noise(wallPoint*vec2(1.75,.26)+weatherSeed));
          base=mix(vec3(dot(base,vec3(.28,.58,.14))),base,spacing.z==1.?.67:.56);
          float chippedPaint=smoothstep(.54,.76,chips)*smoothstep(.30,.61,noise(wallPoint*.56));
          base=mix(base,vec3(.51,.48,.39),chippedPaint*.19);
          base*=.97+.12*chips-coat*mortar*readable-.17*lower-.12*rain-.16*runoff;
          base=mix(base,vec3(.62,.59,.50),mineral*.16);
          rough=mix(.90,.60,lower*rain);
          bump=(chips-.5)*.027;
          mapScale=.87;mapStrength=spacing.z==2.?.26:.78;
        }
        if(shape==0&&misc.y>=70.&&misc.y<=71.){
          float age=misc.y-70.;
          float peel=age*smoothstep(.48,.72,chips)*smoothstep(.35,.78,noise(wallPoint*.93));
          float wet=age*(1.-smoothstep(.25,1.38,point.y))*(.55+.45*noise(wallPoint*vec2(4.85,.37)));
          base=mix(base,vec3(.51,.46,.35),peel*.37)*(1.-wet*.33);
          rough=mix(rough,.71,wet);
        }
      }else if(mat==26){
        mapLayer=5;mapScale=.67;mapStrength=.79;rough=.74;
      }else if(mat==27){
        mapLayer=6;mapScale=.050;mapStrength=.83;rough=.83;
        vec2 seam=surface/vec2(1.10,5.05);
        vec2 span=fwidth(seam);
        float lap=strip(seam.x+.5,.027,span.x);
        float ends=strip(seam.y+.5,.014,span.y);
        float runoff=noise(surface*vec2(.43,.18)+vec2(halfSize.x*.113,halfSize.z*.085));
        float stain=noise(point.xz*.153);
        vec3 asphalt=mix(base*.65,vec3(.27,.28,.249),.32);
        base=mix(base,asphalt,smoothstep(.44,.81,runoff*.45+stain*.55)*.48);
        base*=.86+.21*stain-lap*.24-ends*.18;
      }else if(mat==28){
        rough=.54;
        base*=.92+.13*noise(surface*19.);
        base=mix(base,base*vec3(1.08,.85,.78),smoothstep(.37,.81,noise(surface*17.))* .23);
      }else if(mat==29){
        rough=.44;
        base*=.82+.22*noise(surface*vec2(136.,14.));
      }else if(mat==36){
        vec2 hide=vec2(local.y,local.z);
        float folds=.5+.5*sin(hide.x*54.+sin(hide.y*13.)*.79+noise(hide*9.3)*3.4);
        float dust=noise(surface*3.7);
        base*=.82+.19*dust-.15*pow(folds,4.);
        rough=.86;
        bump=.021*(dust-.5)-.015*pow(folds,4.);
      }else if(mat==37){
        vec2 tile=surface*vec2(13.,18.);
        tile.x+=floor(tile.y)*.5;
        vec2 edge=min(fract(tile),1.-fract(tile));
        float gap=min(edge.x,edge.y), scale=smoothstep(.020,.17,gap);
        base*=.78+scale*.18+.10*noise(surface*7.);
        rough=.58+scale*.16;
        bump=.018*scale;
      }else if(mat==38){
        float tufts=noise(surface*vec2(80.,34.));
        base*=.82+tufts*.24+.11*noise(surface*7.7);
        rough=.88;
        bump=(tufts-.5)*.010;
      }else if(mat==39){
        float cycle=dot(point.xz,vec2(cos(spacing.w),sin(spacing.w)))/max(spacing.x,1.);
        float stripe=smoothstep(-.64,.64,cos(cycle*3.14159))*2.-1.;
        float readableBands=1.-smoothstep(.18,.90,fwidth(cycle));
        float blade=noise(point.xz*(spacing.z<.5?19.:36.));
        float grain=noise(point.xz*.29),width=length(fwidth(point.xz));
        float fine=1.-smoothstep(.018,.13,width);
        float cut=spacing.z<.5?0.:readableBands*(.105+.011*spacing.z)*stripe;
        base*=.91+cut+grain*.15+(blade-.5)*fine*(spacing.z<.5?.33:.21);
        mapLayer=3;mapScale=.53;mapStrength=spacing.z<.5?.63:.29;
        bump=(blade-.5)*fine*(spacing.z<.5?.044:.016);
        rough=spacing.z<.5?.94:.77;
      }else if(mat==40){
        float rake=cos(dot(point.xz,vec2(6.61,3.19)));
        float grain=noise(point.xz*48.);
        float grainVisibility=1.-smoothstep(.015,.078,length(fwidth(point.xz)));
        base*=.91+.085*rake*readable+grain*.16;
        rough=.91;bump=(grain-.5)*.049*grainVisibility;
      }else if(mat==41){
        vec2 slab=(flatFace?point.xz:vec2(abs(n.x)>.6?point.z:point.x,point.y))/max(spacing.xy,vec2(.22));
        vec2 seam=fract(slab),gap=min(seam,1.-seam),width=fwidth(slab);
        float joint=max(1.-smoothstep(.012,.021+width.x,gap.x),1.-smoothstep(.010,.018+width.y,gap.y));
        float vein=pow(abs(sin(dot(slab,vec2(.73,2.47))*12.+noise(slab*.94)*2.7)),12.);
        base*=.91+.15*noise(floor(slab))-.18*joint-.065*vein*readable;
        rough=.37+.31*joint;mapLayer=0;mapScale=.86;mapStrength=.27;
      }else if(mat==42){
        vec2 grid=(local.xz+local.yy*vec2(.38,.72))/.0032;
        float dimple=1.-smoothstep(.22,.45,length(fract(grid)-.5));
        base*=1.-dimple*.074*(1.-smoothstep(.28,.8,length(fwidth(grid))));
        rough=.24;emissive=.11;
      }else if(mat==45){
        vec2 crystals=(local.xz+local.yy*vec2(.43,.71))*213.;
        float slush=noise(crystals)*.73+noise(crystals*2.7)*.27;
        base*=.88+.18*slush;
        rough=.96;emissive=.105+.055*slush;
      }else if(mat==46){
        vec3 p=local/max(halfSize,vec3(.005));
        float ridged=length(p+vec3(.20,.02,-.12))+.092*noise(p.xz*6.+p.y);
        float lamina=smoothstep(.30,.76,fract(2.7*ridged));
        float frost=smoothstep(.43,.78,noise(local.xz*79.+local.y*43.));
        base=mix(base*vec3(.71,.89,.99),vec3(.89,.95,.981),lamina*.63+frost*.22);
        rough=.31+frost*.37;
        emissive=.16+.095*pow(1.-abs(dot(n,direction)),2.);
      }else if((mat==0||mat==1||mat==19)&&shape==0&&min(halfSize.x,halfSize.z)>1.&&halfSize.y>.14){
        mapLayer=flatFace&&halfSize.y>.9?6:0;mapScale=.67;mapStrength=.47;
      }else if(mat==6||mat==12){
        emissive=.30+misc.x*.48;
        if(mat==6){
          bool roadLens=spacing.z==${Lighting.ROAD_LENS}.;
          bool architecturalLens=spacing.z==${Lighting.ALLEY_LENS}.||spacing.z==${Lighting.TERRACE_LENS}.;
          bool marketLens=spacing.z==${Lighting.MARKET_LENS}.;
          if(spacing.z==${Lighting.FACADE_LENS}.){
            rough=.42;
            emissive=.018;
            if(lampLevel>0.){
              float tower=misc.y-1.;
              float take=fract(time/28.-tower*.083);
              float height=clamp((point.y-sill.a)/max(1.,spacing.w),0.,1.);
              float crest=1.49*take-.245-height;
              float sweep=reducedMotion?.41:exp(-72.*crest*crest);
              vec3 cool=mix(vec3(.20,.70,.90),vec3(.40,.54,.94),tower*.41);
              vec3 warm=mix(vec3(.76,.91,1.),vec3(1.,.69,.34),tower*.46);
              base=mix(cool,warm,sweep);
              emissive=lampLevel*(.31+.84*sweep);
            }
          }else if(roadLens||architecturalLens||marketLens){
            float lensFace=faceNormal.y<-.5?1.:.29;
            emissive=(marketLens?marketLights:lampLevel)*lensFace*1.19;
            rough=.37;
          }else if(lowLight()>0.){
            emissive*=mix(1.,smoothstep(.21,1.25,misc.x),lowLight());
          }
        }
      }
      #endif
      if(d<230.&&mat!=3&&mat!=6&&mat!=8&&mat!=16&&mat!=20){
        float spread=max(length(dx),length(dy));
        float grain=noise(surface*14.)-.5;
        float mottling=noise(surface*.47+vec2(point.y*.06))-.5;
        base*=1.+(.16*grain*(1.-smoothstep(.018,.15,spread))+.17*mottling)*(1.-d/230.);
        if(!flatFace&&(mat==19||mat==0||mat==21)){
          float trail=noise(vec2(surface.x*2.8,surface.y*.13));
          base*=1.-.26*smoothstep(.38,.84,trail)*(1.-d/230.);
        }
      }
      if(d<115.){
        vec3 xGradient=cross(dy,n),yGradient=cross(n,dx);
        float determinant=dot(dx,xGradient);
        vec3 normalDelta=sign(determinant)*(xGradient*dFdx(bump)+yGradient*dFdy(bump))/max(.000001,abs(determinant));
        n=normalize(n-clamp(normalDelta,vec3(-.49),vec3(.49))*(1.-smoothstep(45.,115.,d)));
      }
      if(surfacesLoaded&&mapStrength>0.&&d<185.){
        float detail=mapStrength*(1.-smoothstep(54.,185.,d));
        vec2 shift=vec2(sill.a*.317,halfSize.y*.193);
        vec2 scaled=surface*mapScale;
        base*=weathered(scaled+shift,mapLayer,detail,rough,n,dx,dy,ux*mapScale,uy*mapScale);
      }
      #ifndef ACTOR_SURFACE
      if(surfacesLoaded&&mapStrength>0.&&d>95.&&(mat==1||mat==19||mat==30)){
        // Use the same masonry albedo for metre-scale stains; depth and roughness maps stay close.
        vec2 frequency=flatFace?vec2(.124,.119):vec2(.131,.088);
        vec2 gx=ux*frequency,gy=uy*frequency,spread=abs(gx)+abs(gy);
        float broad=smoothstep(95.,245.,d)*(1.-smoothstep(.53,1.17,max(spread.x,spread.y)));
        if(broad>.001){
          vec2 offset=vec2(fract(spacing.w*.00193),fract(sill.a*.0217));
          vec3 coarseColor=textureGrad(colorMaps,vec3(surface*frequency+offset,float(mapLayer)),gx,gy).rgb*2.;
          base*=mix(vec3(1.),clamp(coarseColor,vec3(.64),vec3(1.31)),min(.65,.91*mapStrength)*broad);
        }
      }
      #endif
      float wetFilm=0.,puddle=0.,rings=0.;
      if(weatherWet>.001&&n.y>.60&&(mat==2||mat==7||mat==11||mat==23||mat==24||mat==27||mat==41)){
        wetFilm=weatherWet*mix(smoothstep(1.1,9.,d),1.,weatherExposure);
        float shape=noise(point.xz*.30)*.72+noise(point.xz*.87)*.28;
        puddle=smoothstep(.70-wetFilm*.36,.87-wetFilm*.36,shape)*wetFilm;
        base*=1.-wetFilm*(.16+.21*puddle);
        rough=mix(rough,mat==7?.66:.13,puddle*.92);
        if(d<42.&&weatherRain>.05&&puddle>.08&&!reducedMotion){
          vec2 cells=point.xz*1.8,cell=floor(cells);
          vec2 centre=.24+.52*vec2(hash(cell),hash(cell+vec2(4.13,9.65)));
          float age=fract(time*1.46+hash(cell+6.1));
          float diff=abs(length(fract(cells)-centre)-age*.32);
          rings=(1.-smoothstep(.010,.028+length(fwidth(cells))*.68,diff))*(1.-age)*puddle*weatherRain;
        }
      }
      #ifndef ACTOR_SURFACE
      if(snowCover>.006&&n.y>.58&&(mat==0||mat==2||mat==4||mat==7||mat==11||mat==19||mat==21||mat==22||mat==23||mat==24||mat==26||mat==27||mat==30||mat==38||mat==41)){
        float openSky=1.-smoothstep(1.78,3.15,roofHorizon(point,vec2(0.))-point.y);
        float exposure=min(openSky,mix(smoothstep(1.9,9.,d),1.,weatherExposure));
        snowDeposit(base,rough,point,n,snowCover,exposure,mat==11?-.25:mat==7?.12:mat==4?.08:0.);
        puddle*=1.-snowCover*exposure*.69;
      }
      #endif
      #ifndef ACTOR_SURFACE
      if(hailCover>.004&&n.y>.63&&(mat==0||mat==2||mat==7||mat==11||mat==19||mat==22||mat==23||mat==24||mat==26||mat==27||mat==41)){
        float openSky=1.-smoothstep(1.45,2.70,roofHorizon(point,vec2(0.))-point.y);
        float exposure=min(openSky,mix(smoothstep(1.4,5.7,d),1.,weatherExposure));
        vec2 iceGrid=point.xz*5.4,iceCell=floor(iceGrid);
        float location=hash(iceCell+.31);
        vec2 speck=fract(iceGrid)-(.24+.51*vec2(location,hash(iceCell+7.2)));
        float diameter=.10+.11*location;
        float gathered=mix(.38,1.,noise(point.xz*.46+3.3));
        float grain=(1.-smoothstep(diameter*.72,diameter+.04,length(speck*vec2(1.,1.17))))*
          step(hash(iceCell+19.1),(.14+.83*hailCover)*gathered);
        float scatter=mix(grain,hailCover*.14,smoothstep(23.,70.,d));
        float ice=scatter*exposure*hailCover;
        base=mix(base,vec3(.73,.81,.86),ice*.83);
        rough=mix(rough,.42,ice);
      }
      if(ashPath.w>.003&&n.y>.45&&(mat==0||mat==2||mat==4||mat==7||mat==11||mat==19||
        mat==21||mat==22||mat==23||mat==24||mat==26||mat==27||mat==30||mat==38||mat==41)){
        vec2 offset=point.xz-ashPath.xy;
        float along=dot(offset,ashWind),side=abs(dot(offset,vec2(ashWind.y,-ashWind.x)));
        float spread=720.+max(along,0.)*.49;
        float deposit=smoothstep(-310.,270.,along)*smoothstep(0.,780.,ashPath.z-along)*
          (1.-smoothstep(0.,spread,side))*ashPath.w;
        if(deposit>.005){
          float openSky=1.-smoothstep(1.78,3.15,roofHorizon(point,vec2(0.))-point.y);
          float coat=mix(.26,1.,smoothstep(.33,.66,noise(point.xz*.19)+.16*noise(point.xz*1.24)));
          float buildUp=deposit*coat*openSky*smoothstep(.45,.86,n.y);
          base=mix(base,vec3(.439,.413,.381)*mix(.76,1.02,noise(point.xz*4.9)),buildUp*.84);
          rough=mix(rough,.96,buildUp);
          puddle*=1.-buildUp*.71;
        }
      }
      #endif
      float solarFade=smoothstep(-.09,.075,sun.y)*(1.-lightWeights.z)*(1.-overcastLevel()*.94);
      float sunlight=solarFade>.001?mix(1.,directLight(vertexPoint,normalize(normal))*windowShade,solarFade):1.;
      float sunLight=max(dot(n,sun),0.)*sunlight*solarFade;
      float roof=clamp(n.y*.5+.5,0.,1.);
      vec3 groundBounce=vec3(.47,.45,.40)*lightWeights.x+vec3(.332,.241,.216)*lightWeights.y
        +vec3(.110,.104,.122)*lightWeights.z+vec3(.225,.243,.311)*lightWeights.w;
      vec3 skyBounce=vec3(.59,.64,.70)*lightWeights.x+vec3(.424,.357,.364)*lightWeights.y
        +vec3(.151,.182,.249)*lightWeights.z+vec3(.324,.379,.514)*lightWeights.w;
      vec3 direct=vec3(.689,.624,.539)*lightWeights.x+vec3(.94,.44,.20)*lightWeights.y
        +vec3(.62,.42,.33)*lightWeights.w;
      vec3 ambient=mix(groundBounce,skyBounce,roof);
      ambient=mix(ambient,vec3(dot(ambient,vec3(.24,.58,.18)))*vec3(.79,.88,1.02),overcastLevel()*.53);
      vec3 shade=ambient*contact*mix(.88,1.,sunlight);
      if(d>46.&&d<2500.&&mat!=3&&mat!=6&&mat!=8&&mat!=12&&mat!=16){
        float distant=smoothstep(46.,105.,d)*(1.-smoothstep(1600.,2500.,d));
        shade*=1.-urbanShelter(point,n)*distant*mix(.53,.35,lightWeights.z);
      }
      float spec=pow(max(dot(n,normalize(sun-direction)),0.),mix(84.,7.,rough))*(1.-rough)*sunLight;
      vec3 moonLight=vec3(.056,.081,.128)*lightWeights.z*max(0.,dot(n,moon));
      vec3 shaded=base*(shade+direct*sunLight+moonLight)+direct*spec*.385+base*emissive+roomLight;
      if(stormFlash>.002){
        vec3 fromStrike=strikePoint-point;
        float strikeRange=max(1.,length(fromStrike));
        vec3 strikeRay=fromStrike/strikeRange;
        float fall=1./(1.+strikeRange*.026);
        float diffuse=max(dot(n,strikeRay),0.);
        float glow=(.09+.71*diffuse)*fall*stormFlash;
        float reflection=pow(max(dot(n,normalize(strikeRay-direction)),0.),mix(51.,10.,rough));
        shaded+=vec3(.59,.73,1.)*(base*glow+reflection*stormFlash*fall*(.07+.39*wetFilm));
      }
      if(puddle>0.){
        float glaze=.28+.46*pow(1.-abs(dot(n,direction)),4.);
        shaded=mix(shaded,sky(reflect(direction,n))*(.58+rings*.64),puddle*glaze);
      }
      float showLevel=lightWeights.y*.55+lightWeights.z;
      if(festivalPanel&&showLevel>0.&&n.z>.09)
        shaded+=financeScreen(point,n,uv,footprint,time,reducedMotion)*showLevel;
      if(mat==4&&solarFade>0.){
        float transmitted=max(dot(-n,sun),0.)*sunlight*solarFade;
        shaded+=base*direct*vec3(1.13,1.27,.55)*(.18*transmitted);
      }
      if(rough<.60&&mat!=3&&mat!=16&&glazed<.15){
        float fresnel=.026+pow(1.-abs(dot(n,direction)),5.)*.35;
        shaded=mix(shaded,sky(reflect(direction,n))*.67,fresnel*(1.-rough)*(.46+.54*sunlight));
      }
      float projected=0.;
      if(lampLevel>0.&&n.y>.63&&(mat==2||mat==11||mat==24||(mat==6&&misc.x<=.21))){
        float low=abs(point.y-${Lighting.PAVEMENT_HEIGHTS[0]}),high=abs(point.y-${Lighting.PAVEMENT_HEIGHTS[1]});
        vec2 uv=(point.xz-roadBounds.xy)/roadBounds.zw;
        if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))){
          projected=smoothstep(36.,71.,d)*(1.-smoothstep(.45,2.3,min(low,high)));
          if(projected>0.)shaded+=base*texture(roadField,vec3(uv,low<high?0.:1.)).rgb*projected*lampLevel*n.y;
        }
      }
      for(int i=0;i<lampCount;i++){
        vec3 delta=lampPosition[i].xyz-point;
        float distance2=dot(delta,delta),reach=lampPosition[i].w;
        if(distance2>reach*reach)continue;
        float lampDistance=sqrt(max(.014,distance2));
        vec3 ray=delta/lampDistance;
        float facing=max(0.,dot(n,ray)),falloff=1.-lampDistance/reach;
        float power=lampColor[i].a*falloff*falloff/(.90+distance2*.37);
        float cone=lampDirection[i].w;
        if(cone>0.){
          float facingLamp=dot(-ray,lampDirection[i].xyz);
          if(cone==2.)power*=smoothstep(${Lighting.ROAD_CONE[0]},${Lighting.ROAD_CONE[1]},facingLamp)*(1.-projected);
          else if(cone==3.)power*=smoothstep(.30,.87,facingLamp);
          else power*=smoothstep(.83,.98,facingLamp);
        }
        float gloss=pow(max(0.,dot(n,normalize(ray-direction))),mix(48.,7.,rough))*(1.-rough)*.28;
        shaded+=lampColor[i].rgb*power*(base*facing+vec3(gloss));
      }
      if(eye.y< -12.){
        // Keep the station readable at midnight without exterior sun or rain.
        vec3 chamber=base*(vec3(.41,.43,.51)+vec3(.24,.22,.20)*max(n.y,0.)+emissive);
        vec3 ambientOnly=mix(chamber,shaded,.44)+roomLight*.25;
        float distanceFade=.69*smoothstep(63.,315.,d);
        color=vec4(mix(ambientOnly,vec3(.061,.066,.145),distanceFade),alpha);
        return;
      }
      // Average the low atmospheric layer along the sight line rather than at its midpoint.
      float bottom=max(0.,min(eye.y,point.y));
      float span=max(.004,abs(max(0.,eye.y)-max(0.,point.y))/94.);
      float groundHaze=exp(-bottom/94.)*(1.-exp(-span))/span;
      float cityVisibility=mix(.73,1.,smoothstep(650.,2550.,d));
      float mist=1.-exp(-d*(.000049+.000161*groundHaze)*cityVisibility);
      vec3 air=mix(haze(),sky(direction),.34);
      color=vec4(pow(clamp(mix(shaded,air,mist),vec3(0.),vec3(1.)),vec3(.90*nightGamma)),alpha);
    }`;

  function program(gl,vertex,fragment){
    var result=gl.createProgram(),shaders=[];
    try{
      [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]].forEach(function(stage){
        var shader=gl.createShader(stage[0]);shaders.push(shader);
        gl.shaderSource(shader,stage[1]);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
        gl.attachShader(result,shader);
      });
      gl.linkProgram(result);
      if(!gl.getProgramParameter(result,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(result));
      return result;
    }catch(error){gl.deleteProgram(result);throw error;}
    finally{shaders.forEach(function(shader){gl.deleteShader(shader);});}
  }
  function box(){
    var data=[];
    for(var axis=0;axis<3;axis++)for(var side of [-1,1]){
      var normal=[0,0,0];normal[axis]=side;
      var corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(function(uv){
        var p=normal.slice();p[(axis+1)%3]=uv[0];p[(axis+2)%3]=uv[1];return p;
      });
      for(var index of (side>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]))data.push(...corners[index],...normal);
    }
    return data;
  }
  function round(kind,sides,rings){
    var data=[];
    function vertex(index,row){
      var angle=index/sides*Math.PI*2,latitude=(row/rings-.5)*Math.PI;
      if(kind===1){
        var p=[Math.cos(angle)*Math.cos(latitude),Math.sin(latitude),Math.sin(angle)*Math.cos(latitude)];
        return p.concat(p);
      }
      return [Math.cos(angle),row*2-1,Math.sin(angle),Math.cos(angle),0,Math.sin(angle)];
    }
    for(var row=0;row<rings;row++)for(var i=0;i<sides;i++){
      var a=vertex(i,row),b=vertex(i+1,row),c=vertex(i+1,row+1),d=vertex(i,row+1);
      data.push(...a,...c,...b,...a,...d,...c);
    }
    if(kind===2)for(var top of [0,1])for(var side=0;side<sides;side++){
      var y=top*2-1,p=vertex(side,top),q=vertex(side+1,top);
      if(top){var swap=p;p=q;q=swap;}
      data.push(0,y,0,0,y,0,p[0],y,p[2],0,y,0,q[0],y,q[2],0,y,0);
    }
    return data;
  }
  function unit(v){var size=Math.hypot(...v);return v.map(function(x){return x/size;});}
  function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function sculptSphere(form,sides,rings) {
    var data=round(1,sides,rings);
    for(var i=0;i<data.length;i+=6){
      var p=data.slice(i,i+3),position=form(p);
      var u=unit(cross(Math.abs(p[1])>.96?[1,0,0]:[0,1,0],p));
      var v=cross(p,u);
      var du=form(unit(p.map(function(value,k){return value+u[k]*.002;}))).map(function(value,k){return value-position[k];});
      var dv=form(unit(p.map(function(value,k){return value+v[k]*.002;}))).map(function(value,k){return value-position[k];});
      var n=unit(cross(du,dv));
      for(var axis=0;axis<3;axis++){data[i+axis]=position[axis];data[i+3+axis]=n[axis];}
    }
    return data;
  }
  function crownMesh(pine,sides,rings,sprigs) {
    function form(p) {
      var x=p[0],y=p[1],z=p[2];
      if(pine){
        // The lower edge of a bough fans out. Its leading tips alternate above and below the tier.
        var angle=Math.atan2(z,x),across=Math.sqrt(Math.max(0,1-y*y));
        var tips=Math.cos(angle*5+y*2.3)*.13+Math.sin(angle*3-y*4.1)*.075;
        var spread=.86-.22*y+tips*across;
        return [x*spread,y*.86+(.13*Math.cos(angle*5)+.092*Math.sin(angle*3))*across**2,z*spread];
      }
      // Overlapping lobes give the crown both broad hollows and smaller branch tips.
      var lobes=Math.sin(x*4.1+z*1.6)*Math.cos(y*4.2-z*3.8)*.112;
      var twigs=Math.sin(x*9+y*5.4)*Math.sin(z*8.1-y*6.2)*.045;
      var radius=.895+lobes+twigs;
      return [x*radius+.068*(1-y*y),y*radius+.063*x*z,z*radius-.041*y];
    }
    var data=sculptSphere(form,sides,rings);
    for(var i=0;i<sprigs;i++){
      var y=(i+.5)/sprigs*1.8-.9,angle=i*2.399963,circle=Math.sqrt(1-y*y);
      var n=[Math.cos(angle)*circle,y,Math.sin(angle)*circle];
      var right=unit(cross([0,1,0],n)),up=cross(n,right),base=form(n);
      // Each blade starts slightly inside the crown and fans toward its edge.
      for(var j of [-1,0,1]){
        var direction=unit(n.map(function(v,k){return v*.64+up[k]*.68+right[k]*j*.71;}));
        var side=unit(cross(n,direction)),start=base.map(function(v,k){return v-n[k]*.032+right[k]*j*.025;});
        var length=pine?.13:.16,width=pine?.017:.036;
        var tip=start.map(function(v,k){return v+direction[k]*length;});
        var middle=start.map(function(v,k){return v+direction[k]*length*.48;});
        var left=middle.map(function(v,k){return v-side[k]*width;});
        var rightEdge=middle.map(function(v,k){return v+side[k]*width;});
        var a=start.concat(n),b=left.concat(n),c=tip.concat(n),d=rightEdge.concat(n);
        data.push(...a,...b,...c,...a,...c,...d,...a,...c,...b,...a,...d,...c);
      }
    }
    return data;
  }
  function sculptHead(){
    return sculptSphere(function(v){
      var x=v[0],y=v[1],z=v[2],front=Math.max(0,z);
      var jaw=Math.max(0,(-y-.28)/.72);
      var nose=Math.exp(-x*x*33-(y+.11)*(y+.11)*24)*front*.218;
      var eyes=Math.exp(-Math.pow(Math.abs(x)-.38,2)*23-Math.pow(y-.18,2)*62)*front*.061;
      var cheeks=Math.exp(-Math.pow(Math.abs(x)-.55,2)*16-Math.pow(y+.21,2)*13)*front*.075;
      return [x*(.99-jaw*.27),y,z+nose-eyes+cheeks+jaw*.10];
    },36,22);
  }
  function clothingMesh(apron){
    // Cross sections run from hem to collar. Each row is height, width and front-to-back radius.
    var rings=apron?[
      [-1,0,0],[-.99,.91,.52],[-.88,1,.78],[-.30,.99,.92],[.31,.90,1],[.78,.68,.82],[.99,.63,.49],[1,0,0]
    ]:[
      [-1,0,0],[-.99,.72,.68],[-.88,.83,.82],[-.62,.86,.89],[-.29,.84,.93],
      [.12,.91,1],[.51,.98,.94],[.69,.91,.86],[.84,.69,.72],[.97,.41,.50],[1,0,0]
    ];
    var sides=24,last=rings.length-1,data=[];
    function point(row,column){
      var level=rings[row],angle=column/sides*Math.PI*2;
      var x=Math.cos(angle),z=Math.sin(angle),fold=1.+.019*Math.cos(angle*5+level[0]*4.7);
      return [x*level[1]*fold,level[0],z*level[2]*fold];
    }
    function vertex(row,column){
      var p=point(row,column);
      if(row===0||row===last)return p.concat([0,row===0?-1:1,0]);
      var left=point(row,column-1),right=point(row,column+1);
      var below=point(row-1,column),above=point(row+1,column);
      var normal=unit(cross(above.map(function(v,i){return v-below[i];}),right.map(function(v,i){return v-left[i];})));
      return p.concat(normal);
    }
    for(var row=0;row<last;row++)for(var i=0;i<sides;i++){
      var a=vertex(row,i),b=vertex(row,i+1),c=vertex(row+1,i+1),d=vertex(row+1,i);
      data.push(...a,...c,...b,...a,...d,...c);
    }
    return data;
  }
  function meshForm(shape,material,detail){
    if(shape!==1)return "";
    if(material===4){
      if(detail===6)return "broadleaf";
      if(detail===7)return "pine";
    }
    if(material===28&&detail===8)return "head";
    if(material===13){
      if(detail===10||detail===13)return "shirt";
      if(detail===20)return "apron";
    }
    return "";
  }
  function batches(source,spatial,skip,collectMicro,paintRuns,inspectCity){
    var extra=collectMicro&&Afterhours?[]:null;
    var buckets=new Map(),records=0,base=source;
    // Preserve source order and cull bounds. Negative references index the
    // small paint buffer; the base packet stays compact and unmodified.
    var layers=paintRuns&&paintRuns.length?window.CityShuttleStreets.paintLayers(base,paintRuns):null;
    var spans=layers?layers.spans:[{start:0,end:base.length}];
    // The development report only schedules a read of the static views.
    // Neither live instances nor the secondary fog pass are sampled.
    if(collectMicro&&typeof inspectCity==="function")inspectCity(base,paintRuns,layers);
    for(var span of spans){
      source=span.paint?layers.packed:base;
      for(var i=span.start;i<span.end;i+=26){
        if(skip&&!span.paint&&skip[i/26])continue;
        records++;
        var shape=source[i+16],triangle=shape===3,mat=source[i+(triangle?12:10)];
        if(extra&&mat===21&&shape!==3&&source[i+18]>=61&&source[i+18]<=64)
          Afterhours.emit(extra,source,i);
        var effect=(mat>=32&&mat<=35)||mat===47;
        var pass=mat===17?1:mat===16||mat===25||effect?2:mat===30?3:0;
        var x=source[i],y=source[i+1],z=source[i+2];
        var chunk=mat===47?32:CHUNK;
        var cx=spatial?Math.floor(x/chunk):0,cz=spatial?Math.floor(z/chunk):0;
        var radius=triangle?Math.max(Math.hypot(source[i+3]-x,source[i+4]-y,source[i+5]-z),Math.hypot(source[i+6]-x,source[i+7]-y,source[i+8]-z)):
          Math.hypot(source[i+3],source[i+4],source[i+5])*(shape===2?Math.max(1,source[i+23]):1);
        var form=meshForm(shape,mat,source[i+18]);
        // Separate deep geometry at upload: otherwise underground and ordinary
        // mesh instances in the same X/Z block defeat the frustum cull.
        var level=triangle?Math.max(y,source[i+4],source[i+7]):y;
        var layer=level<-9?-1:level<-2?0:1;
        // Plain cells dominate the static packet. Avoid concatenating six
        // strings for every instance that shares the same render bucket.
        // Mixed radix 3×4×4×2048×2048 fits exactly (max 201,326,591).
        // Numeric Map keys and the exceptional string keys are disjoint.
        var plain=!form&&!effect&&radius<=CHUNK&&shape>=0&&shape<4&&shape===(shape|0)&&
          cx>=-1024&&cx<1024&&cz>=-1024&&cz<1024;
        // Large and individually sorted pieces need one bucket apiece.
        // i starts at zero in both buffers. records is unique across spans.
        var key=plain?((((layer+1)*4+pass)*4+shape)*2048+cx+1024)*2048+cz+1024:
          layer+"/"+pass+"/"+shape+"/"+cx+"/"+cz+"/"+form+(radius>CHUNK||mat===32||mat===33?"/"+records:effect?"/fx-"+mat:"");
        var bucket=buckets.get(key);
        if(!bucket){bucket={layer:layer,shape:shape,pass:pass,form:form,indices:[],min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};buckets.set(key,bucket);}
        bucket.indices.push(span.paint?~i:i);
        for(var j=0;j<3;j++){bucket.min[j]=Math.min(bucket.min[j],source[i+j]-radius);bucket.max[j]=Math.max(bucket.max[j],source[i+j]+radius);}
      }
    }
    var data=new Float32Array((records+(extra?extra.length/26:0))*STRIDE),out=[],at=0;
    var score;
    for(var item of buckets.values()){
      var start=at;
      for(var ref of item.indices){
        source=ref<0?layers.packed:base;
        var i=ref<0?~ref:ref;
        var triangle=item.shape===3;
        for(var j=0;j<6;j++)data[at++]=source[i+j];
        data[at++]=source[i+6];data[at++]=source[i+(triangle?7:24)];data[at++]=source[i+(triangle?8:25)];
        var paint=triangle?9:7,trim=triangle?20:19;
        for(var j=0;j<4;j++)data[at++]=source[i+paint+j];
        for(var j=0;j<3;j++)data[at++]=source[i+trim+j];
        data[at++]=source[i+(triangle?19:22)];
        data[at++]=source[i+(triangle?15:13)];data[at++]=source[i+(triangle?18:14)];
        data[at++]=source[i+(triangle?25:18)];data[at++]=source[i+(triangle?24:15)];
        data[at++]=source[i+(triangle?14:12)];data[at++]=source[i+23]||1;
        // WINDOW_VOLUME has no glyphs. Reuse its unused GPU channel only;
        // the shared scene, collision records and other materials are untouched.
        if(item.pass===3&&Afterhours){
          score=score||Afterhours.sampler(window.CityShuttleDistricts);
          data[at++]=score(source[i],source[i+2]);
        }else data[at++]=source[i+(triangle?13:11)];
      }
      var center=item.min.map(function(v,i){return (v+item.max[i])*.5;});
      out.push({layer:item.layer,shape:item.shape,pass:item.pass,form:item.form,count:item.indices.length,offset:start*4,center:center,
        radius:Math.hypot(...item.max.map(function(v,i){return v-center[i];}))});
    }
    if(extra&&extra.length){
      // Pack all tiny transparent sheets in the existing static buffer.
      var fog=batches(extra,true,null,false);
      data.set(fog.data,at);
      for(var item of fog.batches){
        item.offset+=at*4;item.micro=true;out.push(item);
      }
    }
    return {data:data,batches:out};
  }
  function skyMeteor(cue){
    // World incidents supply a notice (sometimes with an exposure opacity).
    // Only the trailer's pair of finite world points belongs in the sky shader.
    const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
    return cue&&Number.isFinite(cue.opacity)&&cue.opacity>0&&point(cue.head)&&point(cue.tail)?cue:null;
  }
  function camera(state,aspect,lens){
    var yaw=state[3],pitch=state[4],roll=state[5];
    var sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch),sr=Math.sin(roll),cr=Math.cos(roll);
    var right=[cy,0,sy],up=[-sy*sp,cp,cy*sp],forward=[sy*cp,sp,-cy*cp];
    var view=right.map(function(v,i){return v*cr+up[i]*sr;}).concat(up.map(function(v,i){return v*cr-right[i]*sr;}),forward);
    var vertical=lens||.62;
    return {eye:state.slice(0,3),view:view,lens:[vertical*Math.min(4,Math.max(.5,aspect)),vertical]};
  }
  function dot(a,b,start){return a[0]*b[start]+a[1]*b[start+1]+a[2]*b[start+2];}
  function range(batch,cam){
    if(cam.eye[1]>12&&batch.layer<0)return null;
    if(cam.eye[1]<-22&&batch.layer>0)return null;
    var delta=batch.center.map(function(v,i){return v-cam.eye[i];});
    if(cam.eye[1]<-22&&Math.hypot(delta[0],delta[2])>batch.radius+520)return null;
    var d=dot(delta,cam.view,6),x=dot(delta,cam.view,0),y=dot(delta,cam.view,3),r=batch.radius;
    if(d+r<.36||d-r>6500)return null;
    if(Math.abs(x)>d*cam.lens[0]+r*Math.hypot(1,cam.lens[0])||
       Math.abs(y)>d*cam.lens[1]+r*Math.hypot(1,cam.lens[1]))return null;
    return d;
  }
  function shadowRange(batch,anchor,radius,depth,basis){
    var p=batch.center.map(function(v,i){return v-anchor[i];}),r=batch.radius;
    return Math.abs(dot(p,basis,0))<=radius+r&&Math.abs(dot(p,basis,3))<=radius+r&&
      Math.abs(dot(p,basis,6))<=depth+r;
  }
  function localLamps(data){
    var out=[];
    for(var i=0;i<data.length;i+=26){
      var power=data[i+12],material=data[i+10];
      if(data[i+16]===3||(material!==6&&material!==12)||power<1.8)continue;
      var radius=data[i+23]||10;
      var tag=data[i+18];
      var circuit=material===6&&(tag===Lighting.ROAD_LENS||tag===Lighting.ALLEY_LENS||tag===Lighting.TERRACE_LENS||tag===Lighting.MARKET_LENS)?tag:0;
      var spot=material===12,direction=[0,0,0,0];
      if(spot){
        var yaw=data[i+6],pitch=data[i+24],roll=data[i+25],cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),
          sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll),normalizer=Math.hypot(1,.08);
        direction=[(sy*cp+.08*(cy*sr-sy*sp*cr))/normalizer,(-sp-.08*cp*cr)/normalizer,
          (cy*cp-.08*(sy*sr+cy*sp*cr))/normalizer,1];
      }
      if(circuit===Lighting.ROAD_LENS){
        var heading=data[i+6];direction=[-.42*Math.cos(heading),-Math.sqrt(1-.42*.42),.42*Math.sin(heading),2];
      }else if(circuit){direction=[0,-1,0,3];}
      out.push({x:data[i],y:data[i+1],z:data[i+2],radius:Math.min(radius,spot?70:circuit===Lighting.ROAD_LENS?48:38),direction:direction,
        circuit:circuit,tint:[data[i+7],data[i+8],data[i+9],power*(spot?2.45:circuit?1:.82)]});
    }
    return out;
  }
  function signAtlas(gl){
    var signs=window.CityShuttleFabric.SIGNS||[];
    var canvas=document.createElement("canvas");
    canvas.width=SIGN_COLUMNS*SIGN_WIDTH;
    canvas.height=Math.max(1,Math.ceil((signs.length+Frontages.PALETTE_COUNT+RAIL_TILES.length+(NightLot?.tileCount||0))/SIGN_COLUMNS))*SIGN_HEIGHT;
    var ctx=canvas.getContext("2d");
    signs.forEach(function(sign,index){
      var x=index%SIGN_COLUMNS*SIGN_WIDTH,y=Math.floor(index/SIGN_COLUMNS)*SIGN_HEIGHT;
      ctx.fillStyle=sign[2];ctx.fillRect(x,y,SIGN_WIDTH,SIGN_HEIGHT);
      ctx.strokeStyle=sign[3];ctx.lineWidth=3;ctx.strokeRect(x+8,y+8,240,112);
      ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=sign[3];
      ctx.font="bold 47px 'Microsoft JhengHei','Noto Sans CJK TC',sans-serif";
      ctx.fillText(sign[0],x+128,y+52,223);
      ctx.font="bold 16px Arial,sans-serif";
      ctx.fillText(sign[1],x+128,y+99,222);
    });
    for(var index=0;index<Frontages.PALETTE_COUNT;index++){
      var tile=signs.length+index;
      Frontages.paintTile(ctx,index,tile%SIGN_COLUMNS*SIGN_WIDTH,Math.floor(tile/SIGN_COLUMNS)*SIGN_HEIGHT,SIGN_WIDTH,SIGN_HEIGHT);
    }
    RAIL_TILES.forEach(function(title,i){
      var tile=signs.length+Frontages.PALETTE_COUNT+i;
      var left=tile%SIGN_COLUMNS*SIGN_WIDTH,top=Math.floor(tile/SIGN_COLUMNS)*SIGN_HEIGHT;
      ctx.save();
      ctx.fillStyle="#0a0f19";ctx.fillRect(left,top,SIGN_WIDTH,SIGN_HEIGHT);
      ctx.font="900 29px 'Noto Sans CJK SC','Microsoft YaHei',sans-serif";
      ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#fff7dd";
      ctx.fillText(title,left+128,top+63,229);
      ctx.restore();
    });
    for(var n=0;n<(NightLot?.tileCount||0);n++){
      var tile=signs.length+Frontages.PALETTE_COUNT+RAIL_TILES.length+n;
      NightLot.paintTile(ctx,n,tile%SIGN_COLUMNS*SIGN_WIDTH,Math.floor(tile/SIGN_COLUMNS)*SIGN_HEIGHT);
    }
    var texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return texture;
  }
  async function loadBitmap(url,signal,upload){
    var response=await fetch(url,{signal:signal});
    if(!response.ok)throw new Error(url+" "+response.status);
    var bitmap=await createImageBitmap(await response.blob(),{colorSpaceConversion:"none"});
    try{if(!signal.aborted)upload(bitmap);}
    finally{bitmap.close();}
  }
  function imageAsset(name,signal,upload){return loadBitmap(SURFACES+name+".webp",signal,upload);}
  function uploadAtlas(gl,texture,bitmap,tile){
    if(bitmap.width!==tile||bitmap.height!==tile*LAYERS)throw new Error("原图材质图集尺寸不一致");
    var canvas=document.createElement("canvas");
    canvas.width=bitmap.width;canvas.height=bitmap.height;
    var ctx=canvas.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(bitmap,0,0);
    var pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,texture);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,tile,tile,LAYERS,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(pixels.buffer));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    var anisotropy=gl.getExtension("EXT_texture_filter_anisotropic");
    if(anisotropy)gl.texParameterf(gl.TEXTURE_2D_ARRAY,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
  function create(gl,glyphs,onAssets,{ compact=false, maxSamples=4, nightGamma=1 }={}){
    var resources=[],staticScene=null,dynamic=null,lastDynamic=null,lastShadow="",lastDistantShadow="",lamps=[],movingLamps=[];
    var roadBounds=null,skylineBounds=[0,0,1,1];
    var motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    var actorRenderer=null,actorProgram=null,actorUniforms=null,actorUnavailable=false,actorShadowProgram=null,actorShadow=null;
    var activePeople=[],lastPeople=null,lastPeopleReady=false;
    var assets=new AbortController(),surfacesReady=false,skyReady=false,portraitReady=false,portraitFailed=false;
    var frameWidth=0,frameHeight=0,activeSamples=0;
    var positions=new Float32Array(MAX_LAMPS*4),colors=new Float32Array(MAX_LAMPS*4),directions=new Float32Array(MAX_LAMPS*4);
    function remember(resource,release){resources.push(function(){release.call(gl,resource);});return resource;}
    function dispose(){assets.abort();resources.forEach(function(release){release();});resources=[];}
    try{
      var geometry=remember(program(gl,VERTEX,FRAGMENT),gl.deleteProgram);
      var windows=remember(program(gl,VERTEX,FRAGMENT.replace("#version 300 es","#version 300 es\n#define WINDOW_VOLUME")),gl.deleteProgram);
      var skyProgram=remember(program(gl,SKY_VERTEX,SKY_FRAGMENT),gl.deleteProgram);
      var contactProgram=compact?null:remember(program(gl,SKY_VERTEX,CONTACT_FRAGMENT),gl.deleteProgram);
      var shadowProgram=compact?null:remember(program(gl,SHADOW_VERTEX,SHADOW_FRAGMENT),gl.deleteProgram);
      var signTexture=remember(signAtlas(gl),gl.deleteTexture);
      var portraitTexture=remember(gl.createTexture(),gl.deleteTexture);
      gl.bindTexture(gl.TEXTURE_2D,portraitTexture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      var frameColor=remember(gl.createTexture(),gl.deleteTexture);
      var frameDepth=remember(gl.createTexture(),gl.deleteTexture);
      var frameBuffer=remember(gl.createFramebuffer(),gl.deleteFramebuffer);
      var depthSamples=Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES)||[]);
      var sampleCounts=compact?[]:Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA8,gl.SAMPLES)||[])
        .filter(function(count){return count>1&&count<=maxSamples&&depthSamples.includes(count);}).sort(function(a,b){return b-a;});
      var multisampleBuffer=sampleCounts.length?remember(gl.createFramebuffer(),gl.deleteFramebuffer):null;
      var multisampleColor=sampleCounts.length?remember(gl.createRenderbuffer(),gl.deleteRenderbuffer):null;
      var multisampleDepth=sampleCounts.length?remember(gl.createRenderbuffer(),gl.deleteRenderbuffer):null;
      var shadowTexture=remember(gl.createTexture(),gl.deleteTexture);
      var shadowBuffer=remember(gl.createFramebuffer(),gl.deleteFramebuffer);
      var staticShadowTexture=remember(gl.createTexture(),gl.deleteTexture);
      var staticShadowBuffer=remember(gl.createFramebuffer(),gl.deleteFramebuffer);
      var distantShadowTexture=remember(gl.createTexture(),gl.deleteTexture);
      var distantShadowBuffer=remember(gl.createFramebuffer(),gl.deleteFramebuffer);
      var skyTexture=remember(gl.createTexture(),gl.deleteTexture);
      var skylineTexture=remember(gl.createTexture(),gl.deleteTexture);
      gl.bindTexture(gl.TEXTURE_2D,skylineTexture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,1,1,0,gl.RED,gl.UNSIGNED_BYTE,new Uint8Array(1));
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      var roadTexture=remember(gl.createTexture(),gl.deleteTexture);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY,roadTexture);
      gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,1,1,2,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(8));
      gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      function materialTexture(){
        var texture=remember(gl.createTexture(),gl.deleteTexture);
        var target=gl.TEXTURE_2D_ARRAY;
        gl.bindTexture(target,texture);
        gl.texImage3D(target,0,gl.RGBA8,1,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,255]));
        gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        return texture;
      }
      var materialColor=materialTexture(),materialSurface=materialTexture();
      gl.bindTexture(gl.TEXTURE_2D,skyTexture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([190,205,211,255]));
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      function refresh(){
        if(!assets.signal.aborted)onAssets?.();
      }
      function assetFailure(error){
        if(!assets.signal.aborted)console.warn("原图材质使用程序生成的备用外观",error);
      }
      var materialAssets=Promise.all([
        imageAsset("color",assets.signal,function(bitmap){uploadAtlas(gl,materialColor,bitmap,512);}),
        imageAsset("surface",assets.signal,function(bitmap){uploadAtlas(gl,materialSurface,bitmap,256);})
      ]).then(function(){if(!assets.signal.aborted){surfacesReady=true;refresh();}}).catch(assetFailure);
      var skyAsset=imageAsset("sky",assets.signal,function(bitmap){
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,skyTexture);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D);
        skyReady=true;refresh();
      }).catch(assetFailure);
      var portraitAsset=loadBitmap(MARK_XIAO_PORTRAIT,assets.signal,function(bitmap){
        gl.activeTexture(gl.TEXTURE11);gl.bindTexture(gl.TEXTURE_2D,portraitTexture);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
        gl.generateMipmap(gl.TEXTURE_2D);
        portraitReady=true;refresh();
      }).catch(function(error){portraitFailed=true;assetFailure(error);refresh();});
      for(var target of [[staticShadowTexture,staticShadowBuffer,SHADOW_SIZE],[shadowTexture,shadowBuffer,SHADOW_SIZE],
        [distantShadowTexture,distantShadowBuffer,DISTANT_SHADOW_SIZE]]){
        gl.bindTexture(gl.TEXTURE_2D,target[0]);
        var size=compact?1:target[2];
        gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
        gl.bindFramebuffer(gl.FRAMEBUFFER,target[1]);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,target[0],0);
        gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error("原图光照缓冲区无法创建");
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      var staticBuffer=remember(gl.createBuffer(),gl.deleteBuffer),dynamicBuffer=remember(gl.createBuffer(),gl.deleteBuffer);
      var meshes=[box(),round(1,16,10),round(2,20,1),[0,0,0,0,0,1,1,0,0,0,0,1,0,1,0,0,0,1]];
      var low=[round(1,8,5),round(2,8,1)];
      function uploadMesh(data){
        var buffer=remember(gl.createBuffer(),gl.deleteBuffer),vao=remember(gl.createVertexArray(),gl.deleteVertexArray);
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
        for(var i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);}
        return {vao:vao,count:data.length/6};
      }
      meshes=meshes.map(uploadMesh);low=low.map(uploadMesh);
      var forms={head:uploadMesh(sculptHead()),shirt:uploadMesh(clothingMesh(false)),apron:uploadMesh(clothingMesh(true))};
      var crowns={
        broadleaf:[uploadMesh(crownMesh(false,24,16,20)),uploadMesh(crownMesh(false,14,9,0)),uploadMesh(crownMesh(false,8,5,0))],
        pine:[uploadMesh(crownMesh(true,24,16,16)),uploadMesh(crownMesh(true,14,9,0)),uploadMesh(crownMesh(true,8,5,0))]
      };
      gl.bindVertexArray(null);
      function uniforms(p,names){return Object.fromEntries(names.map(function(n){return [n,gl.getUniformLocation(p,n)];}));}
      function materialUniforms(p){
        var u=uniforms(p,["view","lens","eye","time","shape","glyphs","signs","shadows","shadowAnchor","distantShadows","distantShadowAnchor","sunView","colorMaps","surfaceMaps","surfacesLoaded",
          "lampCount","lampPosition[0]","lampColor[0]","lampDirection[0]","sun","moon","lightWeights","roadField","roadBounds","lampLevel",
          "weatherRain","weatherWet","weatherSnow","weatherExposure","weatherAurora","weatherAsh","weatherHailCloud","stormDirection","stormCloud","stormFlash","strikePoint","hailCover","ashPath","ashWind","auroraPole","snowCover","quietHours","marketLights",
          "skylineHeight","skylineBounds","reducedMotion","memorialPortrait","portraitLoaded","shadowsDisabled","nightGamma"]);
        gl.useProgram(p);gl.uniform1i(u.glyphs,1);gl.uniform1i(u.signs,2);gl.uniform1i(u.shadows,3);
        gl.uniform1i(u.colorMaps,4);gl.uniform1i(u.surfaceMaps,5);gl.uniform1i(u.distantShadows,7);
        gl.uniform1i(u.roadField,9);gl.uniform1i(u.skylineHeight,10);gl.uniform1i(u.memorialPortrait,11);
        return u;
      }
      var u=materialUniforms(geometry),w=materialUniforms(windows);
      var s=uniforms(skyProgram,["view","lens","skyMap","skyLoaded","sun","moon","harvest","lightWeights",
        "weatherRain","weatherSnow","weatherAurora","weatherAsh","weatherHailCloud","stormDirection","stormCloud","stormFlash","auroraTime","auroraPole","weatherStill",
        "blackSky","trailerMeteorHead","trailerMeteorTail","trailerMeteorOpacity","trailerSkyLight","nightGamma"]);
      var contact=contactProgram&&uniforms(contactProgram,["frameColor","frameDepth","lens","pixel","deepView",
        "weatherTime","weatherRain","weatherSnow","weatherExposure","weatherNight","weatherWind","weatherStill",
        "weatherHeat","weatherAsh","weatherHail","weatherWindDust","meteorDust","heatCameraHeight","heatUp","ashDrift"]);
      var shadow=shadowProgram&&uniforms(shadowProgram,["anchor","sunView","extent","shape"]);
      if(contact){gl.useProgram(contactProgram);gl.uniform1i(contact.frameColor,0);gl.uniform1i(contact.frameDepth,1);}
      function attachFrame(texture,attachment,internal,format,type,width,height){
        gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texImage2D(gl.TEXTURE_2D,0,internal,width,height,0,format,type,null);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,attachment,gl.TEXTURE_2D,texture,0);
      }
      function beginFrame(width,height){
        gl.viewport(0,0,width,height);
        if(width!==frameWidth||height!==frameHeight){
          gl.bindFramebuffer(gl.FRAMEBUFFER,frameBuffer);
          gl.activeTexture(gl.TEXTURE0);
          attachFrame(frameColor,gl.COLOR_ATTACHMENT0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,width,height);
          attachFrame(frameDepth,gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,width,height);
          if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error("原图画面缓冲区无法创建");
          // Cap the sum of stored samples so large or high-DPI windows keep a bounded render target.
          activeSamples=sampleCounts.find(function(count){return width*height*count<=FRAME_SAMPLE_BUDGET;})||0;
          if(activeSamples){
            gl.bindFramebuffer(gl.FRAMEBUFFER,multisampleBuffer);
            gl.bindRenderbuffer(gl.RENDERBUFFER,multisampleColor);
            gl.renderbufferStorageMultisample(gl.RENDERBUFFER,activeSamples,gl.RGBA8,width,height);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,multisampleColor);
            gl.bindRenderbuffer(gl.RENDERBUFFER,multisampleDepth);
            gl.renderbufferStorageMultisample(gl.RENDERBUFFER,activeSamples,gl.DEPTH_COMPONENT24,width,height);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,multisampleDepth);
            gl.bindRenderbuffer(gl.RENDERBUFFER,null);
            if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)activeSamples=0;
          }
          frameWidth=width;frameHeight=height;
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER,activeSamples?multisampleBuffer:frameBuffer);
      }
      function resolveFrame(width,height){
        if(!activeSamples)return;
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,multisampleBuffer);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,frameBuffer);
        gl.blitFramebuffer(0,0,width,height,0,0,width,height,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
      }
      function load(buffer,data,spatial,skip,paintRuns,inspectCity){
        var compiled=batches(data,spatial,skip,buffer===staticBuffer,paintRuns,inspectCity);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,compiled.data,spatial?gl.STATIC_DRAW:gl.DYNAMIC_DRAW);
        return compiled.batches;
      }
      function drawList(entries,shapeLocation){
        for(var entry of entries){
          var batch=entry.batch;
          var mesh=meshes[batch.shape],depth=entry.depth*(compact?1.55:1);
          if(crowns[batch.form])mesh=crowns[batch.form][depth>330?2:depth>125?1:0];
          else if(batch.form&&(batch.form==="head"||depth<125))mesh=forms[batch.form];
          else if(depth>330&&batch.pass!==1&&batch.shape>0&&batch.shape<3)mesh=low[batch.shape-1];
          if(batch.shape===3)gl.disable(gl.CULL_FACE);else gl.enable(gl.CULL_FACE);
          gl.bindVertexArray(mesh.vao);gl.bindBuffer(gl.ARRAY_BUFFER,entry.buffer);
          var offset=batch.offset;
          [3,3,3,4,4,4,3].forEach(function(size,i){
            var slot=i+2;gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,size,gl.FLOAT,false,STRIDE*4,offset);
            gl.vertexAttribDivisor(slot,1);offset+=size*4;
          });
          gl.uniform1i(shapeLocation,batch.shape);
          gl.drawArraysInstanced(gl.TRIANGLES,0,mesh.count,batch.count);
        }
      }
      function renderShadows(anchor,distantAnchor,light){
        var key=light.shadowKey+"/"+anchor.join("/");
        function casters(batches,buffer,centre,radius,depth){
          return batches.filter(function(batch){return batch.layer>=0&&(batch.pass===0||batch.pass===3)&&shadowRange(batch,centre,radius,depth,light.view);}).map(function(batch){
            return {batch:batch,buffer:buffer,depth:Math.hypot(...batch.center.map(function(v,i){return v-centre[i];}))};
          });
        }
        gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS);gl.disable(gl.BLEND);
        gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,2);
        gl.useProgram(shadowProgram);
        gl.uniformMatrix3fv(shadow.sunView,false,light.view);
        var distantKey=light.shadowKey+"/"+distantAnchor.join("/");
        if(lastDistantShadow!==distantKey){
          gl.viewport(0,0,DISTANT_SHADOW_SIZE,DISTANT_SHADOW_SIZE);
          gl.uniform3fv(shadow.anchor,distantAnchor);gl.uniform2f(shadow.extent,DISTANT_SHADOW_RADIUS,DISTANT_SHADOW_DEPTH);
          gl.bindFramebuffer(gl.FRAMEBUFFER,distantShadowBuffer);
          gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);
          drawList(casters(staticScene,staticBuffer,distantAnchor,DISTANT_SHADOW_RADIUS,DISTANT_SHADOW_DEPTH),shadow.shape);
          lastDistantShadow=distantKey;
        }
        gl.viewport(0,0,SHADOW_SIZE,SHADOW_SIZE);
        gl.uniform3fv(shadow.anchor,anchor);gl.uniform2f(shadow.extent,SHADOW_RADIUS,SHADOW_DEPTH);
        if(lastShadow!==key){
          gl.bindFramebuffer(gl.FRAMEBUFFER,staticShadowBuffer);
          gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);
          drawList(casters(staticScene,staticBuffer,anchor,SHADOW_RADIUS,SHADOW_DEPTH),shadow.shape);
          lastShadow=key;
        }
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,staticShadowBuffer);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,shadowBuffer);
        gl.blitFramebuffer(0,0,SHADOW_SIZE,SHADOW_SIZE,0,0,SHADOW_SIZE,SHADOW_SIZE,gl.DEPTH_BUFFER_BIT,gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER,shadowBuffer);
        drawList(casters(dynamic,dynamicBuffer,anchor,SHADOW_RADIUS,SHADOW_DEPTH),shadow.shape);
        if(activePeople.length){
          gl.useProgram(actorShadowProgram);
          gl.uniform3fv(actorShadow.shadowAnchor,anchor);gl.uniformMatrix3fv(actorShadow.sunView,false,light.view);
          gl.uniform1f(actorShadow.shadowRadius,SHADOW_RADIUS);gl.uniform1f(actorShadow.shadowDepth,SHADOW_DEPTH);
          actorRenderer.draw(activePeople,true);
        }
        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      }
      function findLamps(eye,light){
        var near=[];
        for(var lamp of lamps.concat(movingLamps)){
          var power=lamp.circuit===Lighting.MARKET_LENS?light.marketLights:lamp.circuit?light.lampLevel:1;
          if(power<=.001)continue;
          var d=Math.hypot(eye[0]-lamp.x,eye[1]-lamp.y,eye[2]-lamp.z);
          if(d<lamp.radius+22)near.push({lamp:lamp,power:power,rank:d-lamp.radius*.24});
        }
        near.sort(function(a,b){return a.rank-b.rank;});
        var count=Math.min(MAX_LAMPS,near.length);
        for(var i=0;i<count;i++){
          var lamp=near[i].lamp;
          positions.set([lamp.x,lamp.y,lamp.z,lamp.radius],i*4);colors.set(lamp.tint,i*4);
          colors[i*4+3]*=near[i].power;
          directions.set(lamp.direction,i*4);
        }
        return count;
      }
      function strikeUniforms(u,cam,weather){
        var storm=weather?.lightning,point=storm?.point||[0,0,0];
        var dx=point[0]-cam.eye[0],dy=point[1]+54-cam.eye[1],dz=point[2]-cam.eye[2];
        var length=Math.max(1,Math.hypot(dx,dy,dz));
        gl.uniform3f(u.stormDirection,dx/length,dy/length,dz/length);
        gl.uniform1f(u.stormCloud,storm?.cloud||0);
        gl.uniform1f(u.stormFlash,storm?.flash||0);
        if(u.strikePoint)gl.uniform3fv(u.strikePoint,point);
      }
      function prepareMaterial(program,u,cam,anchor,distantAnchor,time,count,light,weather,quiet){
        gl.useProgram(program);
        gl.uniformMatrix3fv(u.view,false,cam.view);gl.uniform2fv(u.lens,cam.lens);
        gl.uniform3fv(u.eye,cam.eye);gl.uniform1f(u.time,time);
        gl.uniform3fv(u.shadowAnchor,anchor);gl.uniform3fv(u.distantShadowAnchor,distantAnchor);
        gl.uniform3fv(u.sun,light.sun);gl.uniformMatrix3fv(u.sunView,false,light.view);
        gl.uniform3fv(u.moon,light.moon);gl.uniform4fv(u.lightWeights,light.weights);
        gl.uniform1f(u.lampLevel,light.lampLevel);
        gl.uniform1f(u.weatherRain,weather?.rain||0);gl.uniform1f(u.weatherWet,weather?.wetness||0);
        gl.uniform1f(u.weatherSnow,weather?.snow||0);gl.uniform1f(u.snowCover,weather?.snowCover||0);
        gl.uniform1f(u.weatherAurora,weather?.aurora||0);gl.uniform2fv(u.auroraPole,AuroraSites.POLE);
        gl.uniform1f(u.weatherExposure,weather?.exposure??1);
        var ash=weather?.volcanicAsh;
        gl.uniform1f(u.weatherAsh,ash?.local||0);
        gl.uniform1f(u.weatherHailCloud,Math.max(weather?.hailCloud||0,(weather?.windstorm?.cloud||0)*.92));
        gl.uniform1f(u.hailCover,weather?.hailCover||0);
        strikeUniforms(u,cam,weather);
        gl.uniform4f(u.ashPath,ash?.source[0]||0,ash?.source[1]||0,ash?.reach||0,ash?.deposit||0);
        gl.uniform2f(u.ashWind,ash?.wind.x||0,ash?.wind.z||0);
        gl.uniform1f(u.quietHours,quiet);
        gl.uniform1f(u.marketLights,light.marketLights);
        gl.uniform4fv(u.skylineBounds,skylineBounds);
        gl.uniform1i(u.reducedMotion,motion.matches?1:0);
        if(roadBounds)gl.uniform4fv(u.roadBounds,roadBounds);
        gl.uniform1i(u.surfacesLoaded,surfacesReady?1:0);
        gl.uniform1i(u.shadowsDisabled,compact||light.noShadows?1:0);
        gl.uniform1f(u.nightGamma,1+(nightGamma-1)*light.weights[2]);
        gl.uniform1i(u.portraitLoaded,portraitReady?1:0);
        gl.uniform1i(u.lampCount,count);
        if(count){
          gl.uniform4fv(u["lampPosition[0]"],positions);
          gl.uniform4fv(u["lampColor[0]"],colors);
          gl.uniform4fv(u["lampDirection[0]"],directions);
        }
      }
      function loadActors(frame){
        var people=window.CityShuttlePeople;
        if(!frame.people?.length||!people||actorRenderer||actorUnavailable)return;
        try{
          actorProgram=remember(program(gl,people.VERTEX,FRAGMENT.replace("#version 300 es","#version 300 es\n#define ACTOR_SURFACE")),gl.deleteProgram);
          actorUniforms=materialUniforms(actorProgram);
          if(!compact){
            actorShadowProgram=remember(program(gl,people.VERTEX.replace("#version 300 es","#version 300 es\n#define ACTOR_SHADOW"),ACTOR_SHADOW_FRAGMENT),gl.deleteProgram);
            actorShadow=uniforms(actorShadowProgram,["shadowAnchor","sunView","shadowRadius","shadowDepth"]);
          }
          actorRenderer=people.create(gl,actorProgram,assets.signal,refresh,remember,actorShadowProgram);
        }catch(error){
          actorUnavailable=true;
          console.warn("居民使用备用模型",error);
        }
      }
      function loadDynamic(frame,cam){
        var ready=actorRenderer?.ready()||false;
        if(frame.geometry===lastDynamic&&frame.people===lastPeople&&ready===lastPeopleReady)return;
        activePeople=ready?actorRenderer.select(frame.people,cam.eye):[];
        var skip=null;
        if(activePeople.length){
          skip=new Uint8Array(frame.geometry.length/26);
          for(var pose of activePeople){
            skip.fill(1,pose.first,pose.end);
            for(var item of pose.accessories)skip[item]=0;
          }
        }
        dynamic=load(dynamicBuffer,frame.geometry,true,skip);
        movingLamps=localLamps(frame.geometry);lastDynamic=frame.geometry;lastPeople=frame.people;lastPeopleReady=ready;
      }
      function drawSky(frame,cam,light,weather){
        gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(true);
        gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.bindVertexArray(null);gl.useProgram(skyProgram);
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,skyTexture);
        gl.uniform1i(s.skyMap,0);gl.uniform1i(s.skyLoaded,skyReady?1:0);
        gl.uniform3fv(s.sun,light.sun);gl.uniform3fv(s.moon,light.moon);gl.uniform4fv(s.lightWeights,light.weights);
        gl.uniform1f(s.harvest,frame.redMoon||0);
        gl.uniform1f(s.weatherAsh,weather?.volcanicAsh?.local||0);
        gl.uniform1f(s.weatherHailCloud,Math.max(weather?.hailCloud||0,(weather?.windstorm?.cloud||0)*.92));
        gl.uniform1f(s.weatherRain,weather?.rain||0);
        strikeUniforms(s,cam,weather);
        gl.uniform1f(s.weatherSnow,weather?.snow||0);
        gl.uniform1f(s.weatherAurora,weather?.aurora||0);gl.uniform1f(s.auroraTime,frame.time);
        gl.uniform2fv(s.auroraPole,AuroraSites.POLE);gl.uniform1i(s.weatherStill,motion.matches?1:0);
        gl.uniform1i(s.blackSky,frame.skyOnly||frame.portrait?1:0);
        gl.uniform1f(s.nightGamma,1+(nightGamma-1)*light.weights[2]);
        gl.uniform1f(s.trailerSkyLight,frame.skyLight??1);
        var meteor=skyMeteor(frame.meteor);
        gl.uniform1f(s.trailerMeteorOpacity,meteor?.opacity||0);
        if(meteor){
          // Both endpoints are world positions. The sky pass projects them with the same view as the city.
          gl.uniform3fv(s.trailerMeteorHead,meteor.head.map(function(value,index){return value-cam.eye[index];}));
          gl.uniform3fv(s.trailerMeteorTail,meteor.tail.map(function(value,index){return value-cam.eye[index];}));
        }
        gl.uniformMatrix3fv(s.view,false,cam.view);gl.uniform2fv(s.lens,cam.lens);gl.drawArrays(gl.TRIANGLES,0,3);
      }
      function draw(frame,width,height,period){
        var light=Lighting.sample(period,frame.clock?.seconds??frame.time),weather=frame.weather;
        var cam=camera(frame.photo?.state||frame.state,width/height,frame.photo?.lens||frame.lens);
        if(frame.skyOnly){
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,width,height);
          drawSky(frame,cam,light,weather);
          return surfacesReady&&skyReady;
        }
        if(frame.scene&&staticScene===null){
          staticScene=load(staticBuffer,frame.scene,true,null,frame.paintRuns,frame.inspectCity);lamps=localLamps(frame.scene);
          var roofs=Skyline.heightField(frame.scene);
          if(roofs){
            skylineBounds=roofs.bounds;
            gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,skylineTexture);
            gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
            gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,roofs.width,roofs.height,0,gl.RED,gl.UNSIGNED_BYTE,roofs.pixels);
            gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
          }
        }
        if(!staticScene)throw new Error("原图场景数据尚未准备好");
        light.marketLights=MarketRoutine.hallLights(frame.clock?.minutes);
        var below=cam.eye[1]<-12;
        if(below)weather=null;
        light.noShadows=frame.noShadows||below;
        var directDraw=compact||frame.portrait;
        if(light.lampLevel&&!roadBounds){
          var field=Lighting.roadField(lamps);
          roadBounds=field?field.bounds:[0,0,1,1];
          if(field){
            gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D_ARRAY,roadTexture);
            gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,field.width,field.height,2,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(field.pixels.buffer));
            gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
          }
        }
        loadActors(frame);
        loadDynamic(frame,cam);
        var anchor=cam.eye.map(function(v){return Math.round(v/20)*20;});
        var distantAnchor=[Math.round(cam.eye[0]/SHADOW_TILE)*SHADOW_TILE,SHADOW_CITY_HEIGHT,
          Math.round(cam.eye[2]/SHADOW_TILE)*SHADOW_TILE];
        if(!compact&&!light.noShadows&&light.weights[2]<1&&light.sun[1]>-.09)renderShadows(anchor,distantAnchor,light);
        var lists=[[],[],[],[]];
        var groups=frame.portrait?[[dynamic,dynamicBuffer]]:[[staticScene,staticBuffer],[dynamic,dynamicBuffer]];
        groups.forEach(function(group){
          for(var batch of group[0]){
            if(batch.micro&&Math.hypot(batch.center[0]-cam.eye[0],batch.center[2]-cam.eye[2])>batch.radius+28)continue;
            var depth=range(batch,cam);
            if(depth!==null)lists[batch.pass].push({batch:batch,buffer:group[1],depth:depth});
          }
        });
        lists[0].sort(function(a,b){return a.depth-b.depth;});
        lists[1].sort(function(a,b){return b.depth-a.depth;});
        lists[2].sort(function(a,b){return b.depth-a.depth;});
        lists[3].sort(function(a,b){return a.depth-b.depth;});
        if(directDraw){
          gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,width,height);
        }else beginFrame(width,height);
        drawSky(frame,cam,light,weather);
        gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
        gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,glyphs);
        gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,signTexture);
        gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,shadowTexture);
        gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D_ARRAY,materialColor);
        gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D_ARRAY,materialSurface);
        gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,distantShadowTexture);
        gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D_ARRAY,roadTexture);
        gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,skylineTexture);
        gl.activeTexture(gl.TEXTURE11);gl.bindTexture(gl.TEXTURE_2D,portraitTexture);
        var lampCount=findLamps(cam.eye,light);
        var quiet=frame.clock?.quiet||0;
        prepareMaterial(geometry,u,cam,anchor,distantAnchor,frame.time,lampCount,light,weather,quiet);
        drawList(lists[0],u.shape);
        if(lists[3].length){
          prepareMaterial(windows,w,cam,anchor,distantAnchor,frame.time,lampCount,light,weather,quiet);
          drawList(lists[3],w.shape);
          gl.useProgram(geometry);
        }
        if(activePeople.length){
          prepareMaterial(actorProgram,actorUniforms,cam,anchor,distantAnchor,frame.time,lampCount,light,weather,quiet);
          actorRenderer.draw(activePeople);
          gl.useProgram(geometry);
        }
        gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
        if(!skyReady)drawList(lists[1],u.shape);
        drawList(lists[2],u.shape);
        gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.bindVertexArray(null);
        if(directDraw)return surfacesReady&&skyReady;
        resolveFrame(width,height);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.useProgram(contactProgram);
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,frameColor);
        gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,frameDepth);
        gl.uniform2fv(contact.lens,cam.lens);gl.uniform2f(contact.pixel,1/width,1/height);
        gl.uniform1i(contact.deepView,below?1:0);
        gl.uniform1f(contact.weatherTime,frame.time);
        gl.uniform1f(contact.weatherAsh,weather?.volcanicAsh?.local||0);
        gl.uniform1f(contact.weatherHail,weather?.hail||0);
        gl.uniform1f(contact.weatherWindDust,weather?.windstorm?.dust||0);
        gl.uniform1f(contact.meteorDust,weather?.meteorDust||0);
        gl.uniform1f(contact.weatherRain,weather?.rain||0);
        gl.uniform1f(contact.weatherSnow,weather?.snow||0);
        gl.uniform1f(contact.weatherExposure,weather?.exposure??1);
        gl.uniform1f(contact.weatherNight,light.weights[2]);
        gl.uniform1f(contact.weatherHeat,weather?.heat||0);
        gl.uniform1f(contact.heatCameraHeight,cam.eye[1]-(weather?.ground??(cam.eye[1]-36)));
        gl.uniform3f(contact.heatUp,cam.view[1],cam.view[4],cam.view[7]);
        gl.uniform1i(contact.weatherStill,motion.matches?1:0);
        var ashWind=weather?.volcanicAsh?.wind;
        var wind=weather?.wind;
        gl.uniform2f(contact.ashDrift,ashWind?ashWind.x*cam.view[0]+ashWind.z*cam.view[2]:0,
          ashWind?ashWind.x*cam.view[3]+ashWind.z*cam.view[5]:0);
        gl.uniform2f(contact.weatherWind,wind?wind[0]*cam.view[0]+wind[1]*cam.view[2]:0,
          wind?wind[0]*cam.view[6]+wind[1]*cam.view[8]:0);
        gl.drawArrays(gl.TRIANGLES,0,3);
        return surfacesReady&&skyReady;
      }
      return {draw:draw,dispose:dispose,people:function(){return activePeople.length;},
        assetsReady:function(){return Promise.allSettled([materialAssets,skyAsset,portraitAsset,actorRenderer?.loaded]);},
        portrait:function(){return portraitReady?"ready":portraitFailed?"failed":"loading";}};
    }catch(error){dispose();throw error;}
  }
  function detailScale(width,height){
    var pixelCap=FRAME_SAMPLE_BUDGET/4;
    return Math.min(1.5,Math.max(1,Math.sqrt(pixelCap/Math.max(1,width*height))));
  }
  window.CityShuttleOriginal=Object.freeze({create:create,detailScale:detailScale,skyMeteor:skyMeteor});
})();
