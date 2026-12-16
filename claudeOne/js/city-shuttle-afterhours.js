/* Additional material layers for City Shuttle's instanced WebGL2 passes.
   GPU-only detail instances, no added collision objects, buildings or timers.
   All distances are in scene metres. The existing clock and litRoom occupancy
   drive the lamps, so a dark office at 3 AM doesn't turn on an endless TV. */
(function (root) {
  "use strict";

  const SHOW_SECONDS = 66;
  const ROOM_FADE = Object.freeze([36, 76]);
  const SHADER = `
    #define CITY_AFTERHOURS
    // A compact analytic stroke. Callers provide projected pixel width instead
    // of taking derivatives inside a divergent ray/intersection branch.
    float ahMask(float d,float aa){
      return 1.-smoothstep(-aa,aa,d);
    }
    float ahBox(vec2 p,vec2 h,float aa){
      vec2 q=abs(p)-h;
      return ahMask(max(q.x,q.y),aa);
    }
    float ahOval(vec2 p,vec2 r,float aa){
      return ahMask((length(p/r)-1.)*min(r.x,r.y),aa);
    }
    float ahStroke(vec2 p,vec2 a,vec2 b,float thick,float aa){
      vec2 ba=b-a;
      vec2 v=p-a;
      return ahMask(length(v-ba*clamp(dot(v,ba)/max(.0001,dot(ba,ba)),0.,1.))-thick,aa);
    }
    #ifdef WINDOW_VOLUME
    // Aligned room slabs: rear wall, worktop or sofa, seated figure, fabric,
    // then the outside pane. An obstruction at the side wall clips layers
    // before they can float out of the apartment at oblique viewing angles.
    void ahRoom(inout vec3 albedo,inout vec3 light,vec2 pane,vec2 slope,
                float finish,float seed,float dist,float footprint,float facing,vec3 lamp){
      float lod=(1.-smoothstep(${ROOM_FADE[0]}.0,${ROOM_FADE[1]}.0,dist))
        *(1.-smoothstep(.036,.104,footprint))*smoothstep(.16,.60,facing);
      if(lod<.002)return;

      float aa=clamp(.86*footprint,.002,.11);
      float activeLamp=smoothstep(.015,.23,max(lamp.r,lamp.b));
      bool office=finish==1.;
      bool shop=finish==4.;
      bool home=!office&&!shop;
      bool sofa=home&&seed<.47;
      float t=reducedMotion?1.6:time;
      float variety=fract(seed*33.27);
      if(variety>.5){pane.x=1.-pane.x;slope.x=-slope.x;}
      float depth=(office?3.80:shop?3.02:2.15)+seed*.79;
      vec2 bound=mix(vec2(-.26,-.36),vec2(1.26,1.23),step(vec2(0.),slope));
      vec2 travel=abs(bound-pane)/max(abs(slope),vec2(.00001));
      float hit=min(depth,min(travel.x,travel.y));
      vec2 wall=pane+slope*hit;
      float side=step(travel.x,min(depth,travel.y));
      float horizontal=step(travel.y,min(depth,travel.x));
      float ratio=hit/depth;
      float occ=clamp(.63+.28*ratio+.12*wall.y-.36*side-.21*horizontal,.18,1.1);
      float trim=ahMask(wall.y+.23,aa);
      vec3 plaster=mix(vec3(.43,.362,.285),vec3(.49,.52,.43),seed);
      if(office)plaster=vec3(.46,.54,.62);
      if(shop)plaster=vec3(.36,.445,.40);
      vec3 dark=office?vec3(.048,.069,.106):vec3(.090,.057,.033);
      vec3 surf=mix(plaster,dark*1.8,trim);
      vec3 lit=vec3(.0);
      // A varied wall treatment is visible between the curtains. The dim
      // perimeter hides the join between walls, floor and ceiling.
      float edge=min(1.26-wall.x,wall.x+.26);
      edge=min(edge,min(1.23-wall.y,wall.y+.36));
      occ*=mix(.67,1.,smoothstep(0.,.15,edge));
      float grain=noise(wall*vec2(17.,6.)+seed*17.)-.5;
      surf*=1.+grain*.061;
      // A pool of light stays fixed to the wall, independent of the viewer.
      float pool=clamp(1.-length((wall-vec2(.68,.96))*vec2(1.23,.99)),0.,1.);
      float bounce=.65+pool*.74;
      if(side>.5){
        // Door and frame on the return wall. The facing side has ribbed slats.
        float door=ahBox(vec2(ratio,wall.y)-vec2(.61,.23),vec2(.17,.57),aa);
        surf=mix(surf,dark*1.7,door*.92);
        surf+=vec3(.35,.24,.12)*ahOval(vec2(ratio,wall.y)-vec2(.70,.22),vec2(.021,.023),aa);
        surf*=.92+.08*cos(ratio*61.)*(1.-smoothstep(.02,.047,aa));
      }else if(horizontal>.5){
        if(wall.y>1.){
          vec2 strip=vec2(wall.x,ratio)-vec2(.49,.62);
          lit+=vec3(1.1,.98,.77)*ahBox(strip,vec2(office?.28:.085,.034),aa)*activeLamp;
        }else{
          surf*=.84+.13*cos(wall.x*32.)*(1.-smoothstep(.025,.052,aa));
        }
      }else{
        // A shelf with individual binders, a framed landscape or hazard stripe.
        vec2 pic=wall-vec2(.749+.10*seed,.699+.063*variety);
        float frame=ahBox(pic,vec2(.19,.154),aa);
        float printArea=ahBox(pic,vec2(.171,.134),aa);
        vec3 printTone=mix(vec3(.085,.206,.214),vec3(.449,.284,.119),
                           ahMask(pic.y-.033*sin(pic.x*22.+seed*8.),aa));
        printTone+=vec3(.54,.28,.07)*ahOval(pic-vec2(-.071,.065),vec2(.033,.04),aa);
        if(office||shop){
          float file=fract((pic.x+.17)*24.);
          printTone=(office?vec3(.147,.267,.39):vec3(.55,.30,.056))*
            (.70+.39*step(.4,fract(floor((pic.x+.17)*24.)*.727)));
          printTone*=.58+.42*smoothstep(.0,.17+aa,min(file,1.-file));
          printTone+=vec3(.26)*ahMask(abs(pic.y-.049)-.015,aa);
        }
        surf=mix(mix(surf,dark,frame),printTone,printArea);
        // The ceiling pendant is attached to the room rather than the glass.
        float lampX=office?.36:.32+variety*.09;
        float wire=ahBox(wall-vec2(lampX,1.064),vec2(.004,.18),aa);
        float pendant=ahBox(wall-vec2(lampX,.882),vec2(office?.192:.078,.016),aa);
        if(home)pendant=max(pendant,ahOval(wall-vec2(lampX,.89),vec2(.079,.063),aa)*step(.884,wall.y));
        surf=mix(surf,dark,max(wire,pendant));
        lit+=vec3(1.1,.83,.49)*activeLamp*(pendant+.25*max(0.,1.-length(wall-vec2(lampX,.882))*7.));
      }
      surf*=occ*bounce;
      // The TV sits behind the sofa. Work desks have two blue displays; a
      // different bench has latched yellow drawers and stacked enamel tins.
      if(hit>depth*.62){
        vec2 p=pane+slope*(depth*.62);
        if(sofa){
          vec2 screen=p-vec2(.424+.039*seed,.464);
          float crt=ahBox(screen,vec2(.254,.169),aa);
          float image=ahBox(screen,vec2(.233,.147),aa);
          float sync=.72+.10*sin(t*3.5+seed*67.)+.08*sin(t*5.3+seed*39.);
          float band=ahMask(abs(screen.y-.114*sin(t*.67+seed*4.))-.028,aa);
          float hills=ahMask(screen.y-.062*sin(screen.x*17.+t*.81)-.01,aa);
          vec3 tv=mix(vec3(.058,.494,.69),vec3(.043,.167,.31),hills);
          tv+=vec3(.68,.26,.11)*ahOval(screen-vec2(.112,.062),vec2(.034,.042),aa);
          tv+=vec3(.09,.21,.21)*band;
          float cabinet=ahBox(p-vec2(.43,.119),vec2(.321,.161),aa);
          float slab=ahBox(p-vec2(.43,.264),vec2(.332,.020),aa);
          vec2 doors=vec2(abs(p.x-.43)-.154,p.y-.122);
          float veneer=ahBox(doors,vec2(.146,.111),aa);
          float pull=ahBox(doors-vec2(-.103,.041),vec2(.024,.008),aa);
          surf=mix(surf,dark*.49,max(crt,cabinet));
          surf=mix(surf,vec3(.32,.173,.094)*(.92+.12*cos(p.y*81.)),veneer);
          surf=mix(surf,vec3(.33,.207,.101),slab);
          surf+=pull*vec3(.47,.28,.056);
          float halo=ahMask(length(screen*vec2(.85,1.2))-.25,.146);
          lit=lit*(1.-max(crt,cabinet))+(tv*image*sync+vec3(.01,.06,.085)*halo)*activeLamp;
        }else{
          p.x+=.13*(variety-.5);
          float plank=ahBox(p-vec2(.467,.204),vec2(.436,.024),aa);
          float leg=ahBox(vec2(abs(p.x-.467),p.y)-vec2(.361,.021),vec2(.022,.19),aa);
          float drawer=ahBox(p-vec2(.226,.071),vec2(.138,.116),aa);
          surf=mix(surf,dark,max(plank,max(leg,drawer)));
          surf+=drawer*vec3(.208,.148,.066)*(.63+.32*sin(p.y*58.));
          if(shop){
            vec2 tin=vec2(fract(p.x*9.4)-.5,p.y-.305);
            float can=ahBox(tin,vec2(.34,.079),aa)*ahBox(p-vec2(.42,.29),vec2(.27,.14),aa);
            surf=mix(surf,mix(vec3(.64,.396,.06),dark,ahMask(abs(tin.y)-.02,aa)),can);
          }else{
            bool twin=office&&seed>.21;
            vec2 screen=vec2(twin?abs(p.x-.458)-.146:p.x-.41,p.y-.423);
            screen.y+=.018*(seed-.5)+.028*screen.x;
            if(twin&&p.x>.458)screen.x=-screen.x;
            float bezel=max(ahBox(screen,vec2(.138,.111),aa),
              ahBox(screen-vec2(0.,-.146),vec2(.016,.061),aa));
            float display=ahBox(screen,vec2(.124,.095),aa);
            float row=ahBox(screen-vec2(-.016,.014),vec2(.077,.043),aa);
            float graph=ahMask(abs(screen.y+.029-.032*sin(screen.x*66.+seed*14.))-.006,aa);
            float line=ahBox(screen-vec2(-.012,-.001),vec2(.089,.068),aa);
            float text=line*ahMask(abs(fract(screen.y*43.)-.5)-.15,.079+aa*23.);
            float avatarMark=ahBox(screen-vec2(-.072,.037),vec2(.027,.033),aa);
            vec3 ink=(twin&&p.x>.458)||seed<.23?
              vec3(.049,.149,.217)+vec3(.246,.263,.23)*text+vec3(.19,.18,.07)*avatarMark:
              vec3(.036,.21,.317)+vec3(.095,.195,.20)*row+vec3(.13,.46,.24)*graph;
            surf=mix(surf,dark*.61,bezel);
            lit=lit*(1.-bezel)+ink*activeLamp*display;
            // Mug, handle and a small plant on the end of the worktop.
            float mug=ahBox(p-vec2(.799,.27),vec2(.029,.046),aa);
            float handle=ahMask(abs(length(p-vec2(.832,.271))-.019)-.005,aa);
            float pot=ahBox(p-vec2(.119,.276),vec2(.043,.052),aa);
            float leaves=ahOval(p-vec2(.122,.379),vec2(.023,.084),aa);
            leaves=max(leaves,ahOval(vec2(abs(p.x-.119)-.037,p.y-.354),vec2(.027,.044),aa));
            surf=mix(surf,vec3(.67,.556,.38),max(mug,handle));
            surf=mix(surf,vec3(.396,.216,.121),pot);
            surf=mix(surf,vec3(.071,.239,.092),leaves);
          }
        }
      }
      if(sofa&&hit>depth*.41){
        vec2 s=pane+slope*(depth*.41);
        float back=ahBox(s-vec2(.552,.026),vec2(.366,.131),aa);
        float arm=ahOval(vec2(abs(s.x-.552),s.y)-vec2(.365,.003),vec2(.076,.145),aa);
        float seam=ahMask(abs(s.x-.553)-.004,aa);
        float couch=max(back,arm);
        float slopeLight=clamp((s.y+.187)*2.8,.24,1.);
        float piping=ahMask(abs(s.y-.133)-.003,aa);
        vec3 seat=mix(vec3(.227,.094,.056),vec3(.124,.226,.218),step(.67,variety));
        seat*=(.84+.12*arm-.33*seam+.23*piping)*slopeLight;
        seat*=.71+.34*ahMask(abs(abs(s.x-.552)-.364)-.023,.035);
        float feet=ahBox(vec2(abs(s.x-.552),s.y)-vec2(.35,-.203),vec2(.028,.113),aa);
        surf=mix(surf,dark*.47,feet);
        surf=mix(surf,seat,couch);
        lit*=1.-max(couch,feet);
      }
      // The person walks over, draws the curtain by its leading edge and
      // withdraws behind the fold. No amount of waiting changes an unlit unit.
      float beat=mod(t+seed*31.,23.);
      float draw=smoothstep(4.,8.,beat)*(1.-smoothstep(14.,19.,beat));
      float entered=smoothstep(.6,4.,beat)*(1.-smoothstep(19.,22.5,beat));
      bool resident=home&&variety>.38&&activeLamp>.1;
      float hem=.096+seed*.11+(resident?draw*.58:0.);
      if(resident&&hit>depth*.265){
        vec2 human=pane+slope*(depth*.265);
        vec2 centre=vec2(mix(-.31,hem-.077,entered),.344+.007*sin(beat*4.));
        vec2 r=human-centre;
        float head=ahOval(r-vec2(.0,.202),vec2(.056,.078),aa);
        float torso=ahOval(r-vec2(-.018,-.102),vec2(.109,.254),aa);
        float neck=ahBox(r-vec2(0.,.103),vec2(.032,.064),aa);
        float hand=ahStroke(r,vec2(.024,.059),vec2(.13,.192),.021,aa);
        float person=max(max(head,torso),max(neck,hand));
        surf=mix(surf,dark*.37,person);lit*=1.-person;
      }
      if(home&&hit>.115){
        vec2 p=pane+slope*.115;
        float edge=min(p.x-hem,1.-p.x-(.047+.088*variety))+.009*sin(p.y*7.+seed*15.);
        float cloth=ahMask(edge,aa)*(.83+.12*seed);
        float pleat=.77+.19*cos(edge*124.)*(1.-smoothstep(.009,.032,aa));
        vec3 fabric=mix(vec3(.61,.408,.266),vec3(.41,.482,.464),variety);
        surf=mix(surf,fabric*pleat,cloth);lit*=1.-cloth;
      }
      // At grazing angles retain more of the original sky reflection.
      vec3 tint=lamp*surf*1.77;
      vec3 detail=mix(surf*.76,surf*.22,activeLamp);
      float weight=lod*(office?.79:.87);
      albedo=mix(albedo,detail,weight);
      light=mix(light,tint+lit,weight);

      // Rivulets stay on the outer glass and never parallax with the interior.
      if(weatherRain>.01&&footprint<.045){
        vec2 rain=pane*vec2(19.,4.);
        float jitter=fract(sin(floor(rain.x)*157.+seed*7.)*632.91);
        rain.y+=t*(.26+jitter*.19)+jitter*8.;
        vec2 bead=fract(rain)-.5;
        float wet=ahOval(bead,vec2(.066,.056),aa*4.)*step(.47,jitter);
        float glint=ahOval(bead-vec2(.021,.019),vec2(.022,.015),aa*3.)*step(.47,jitter);
        albedo*=1.-.18*wet*weatherRain*lod;
        light+=vec3(.23,.28,.31)*(.26*wet+.71*glint)*weatherRain*lod;
      }
    }
    #endif
    #ifdef WINDOW_VOLUME
    // The district resolver supplies a stable prosperity for each envelope.
    // World coordinates keep masonry and adhesive remnants fixed during turns.
    void ahPlaster(inout vec3 surface,vec2 p,float seed,float prosperity,float dist,float read){
      float fade=(1.-smoothstep(20.,60.,dist))*read;
      if(fade<.01)return;
      float wear=1.-clamp(prosperity,0.,1.);
      float chips=noise(p*vec2(4.8,3.6)+seed*.07);
      float damp=noise(p*vec2(.68,.39)+seed*.41)*.69+chips*.31;
      float moss=smoothstep(.85-.22*wear,.98-.19*wear,damp);
      float beneath=1.-smoothstep(.01,1.1,p.y);
      surface=mix(surface,surface*vec3(.48,.66,.41),moss*(.41+.42*beneath)*fade);
      float fleck=ahMask(damp-.063-.163*wear,.047);
      surface=mix(surface,vec3(.237,.207,.171)*(.72+.42*chips),fleck*.69*fade);
      // Thin, partly torn stacks with a vermilion header, a stamp and type.
      // A rare intact sheet is preferable to wallpapering every narrow lane.
      if(p.y<2.5&&wear>.32){
        float post=floor(p.x*.47);
        float key=hash(vec2(post,seed));
        if(key<wear*.38){
          vec2 q=vec2(fract(p.x*.47)*2.128-.64-key,p.y-.86-key*1.9);
          q.x+=q.y*(key-.2)*.57;
          float cut=noise(q*vec2(26.,13.)+post)*.039;
          float paper=ahBox(q,vec2(.137,.204-cut),.009);
          float red=max(ahBox(q-vec2(0.,.103),vec2(.104,.035),.009),
            ahOval(q-vec2(.066,-.113),vec2(.037,.036),.008));
          float ink=ahBox(q-vec2(-.02,-.03),vec2(.088,.071),.009)*step(.47,fract(q.y*30.));
          vec3 print=mix(vec3(.78,.67,.49),vec3(.61,.137,.095),red);
          surface=mix(surface,print*(1.-.59*ink),paper*fade*(1.-smoothstep(8.,22.,dist)));
        }
      }
    }
    #endif

    #if !defined(WINDOW_VOLUME) && !defined(ACTOR_SURFACE)
    // Sun-faded condenser paint, rotary fan under a static wire screen.
    void ahCooler(inout vec3 base,inout float rough,vec2 p,float dist,float aa){
      if(dist>35.)return;
      vec2 fan=p-vec2(-.126,0.);
      float r=length(fan);
      float band=atan(fan.y,fan.x);
      float clock=reducedMotion?0.:time;
      float blade=smoothstep(.12,.73,cos((band+1.66*r-clock*1.18)*4.));
      float rim=ahMask(r-.195,aa);
      float core=ahMask(r-.164,aa);
      float vent=min(1.,ahMask(abs(fract(r*35.)-.5)-.067,aa*29.)+
        ahMask(abs(sin(band*7.))-.071,aa*42.));
      float grill=(1.-smoothstep(.004,.021,aa))*vent;
      float hub=ahMask(r-.034,aa);
      float face=ahBox(p-vec2(.266,.024),vec2(.157,.192),aa);
      float slots=ahMask(abs(fract(p.y*27.)-.5)-.15,aa*27.)*face;
      float plaque=ahBox(p-vec2(.26,.11),vec2(.091,.034),aa);
      vec3 detail=base*(1.-.36*face-.41*slots);
      detail=mix(detail,vec3(.357,.367,.327),rim);
      detail=mix(detail,vec3(.081,.109,.113)+vec3(.08*blade+.27*grill+.31*hub),core);
      detail=mix(detail,vec3(.213,.387,.409),plaque);
      detail+=vec3(.65,.57,.19)*ahBox(p-vec2(.206,.11),vec2(.019,.023),aa);
      float bolts=ahOval(abs(p)-vec2(.445,.221),vec2(.012),aa);
      float seam=ahMask(abs(p.x-.088)-.0028,aa);
      detail*=1.-.55*bolts-.34*seam;
      detail+=.18*ahMask(abs(r-.187)-.003,aa);
      detail*=1.-.14*(1.-smoothstep(-.263,-.140,p.y));
      base=mix(base,detail,1.-smoothstep(16.,35.,dist));
      rough=mix(rough,.57,.5);
    }
    // A narrow, eye-facing strip aligned to an authored compressor or stockpot.
    // Only the front surface is drawn. Sheets never enter the physics scene.
    vec4 ahMicro(vec2 local,vec2 radius,float tag,float seed,float dist){
      float clock=reducedMotion?0.:time;
      vec2 aa=clamp(fwidth(local)*.67,vec2(.0006),vec2(.030));
      float lod=1.-smoothstep(13.,28.,dist);
      float phase=seed*1.371;
      if(tag<63.){
        float fall=radius.y-local.y;
        float forming=ahOval(vec2(local.x,fall-.029),vec2(.011,.029),aa.x);
        float drops=0.;
        if(!reducedMotion){
          for(int i=0;i<3;i++){
            float age=fract(clock*(.81+.06*seed)+phase+float(i)/3.);
            float x=sin(age*2.7+phase)*age*.057;
            float h=age*age*radius.y*2.;
            drops=max(drops,ahOval(vec2(local.x-x,fall-h),vec2(.009,.019+.058*age),aa.x));
          }
        }
        return vec4(.68,.90,1.,max(forming,drops)*lod*(.72+.21*weatherRain));
      }
      float h=local.y/radius.y*.5+.5;
      float wav=seed*6.28+h*7.4-clock*1.14;
      float x=local.x/radius.x-h*(.17+.19*sin(wav)+.12*sin(h*14.2+seed*9.7-clock*2.));
      float textureA=noise(vec2(x*3.3+seed*12.,h*4.1-clock*.84));
      float textureB=noise(vec2(x*8.1+seed*19.,h*10.2-clock*1.73));
      float column=1.-smoothstep(.058+.067*h,.14+.43*h,abs(x)+.27*(textureB-.50));
      float fade=smoothstep(.0,.105,h)*(1.-smoothstep(.52,1.,h));
      float alpha=column*fade*lod*(.13+.31*textureA+.16*textureB)*(1.-.69*quietHours);
      return vec4(mix(vec3(.91,.90,.82),vec3(.78,.725,.619),lowLight()),alpha);
    }
    #endif

    // A common signal sweeps through the actual finance and river office
    // envelopes. Each floor samples the same travelling wave, not a local UV.
    vec3 ahRelay(vec3 p,float aperture,float t,bool still){
      if(p.y<23.||aperture<.01)return vec3(0.);
      float rise=smoothstep(23.,38.,p.y);
      float age=still?5.5:mod(t,${SHOW_SECONDS}.0);
      float range=length(p.xz-vec2(1110.,-388.));
      float phase=range*.019+p.y*.092;
      float angle=age*6.2831853/${SHOW_SECONDS}.0;
      float pulse=.5+.5*cos(phase-angle*7.+sin(angle*5.)*.91);
      float crest=smoothstep(.76,.985,pulse);
      float glow=pow(pulse,3.);
      float equalizer=.5+.5*sin(p.x*.067-angle*14.+p.z*.037);
      float cap=ahMask(abs(p.y-35.-equalizer*26.)-1.9,1.62);
      vec3 tint=mix(vec3(.025,.368,.497),vec3(.719,.099,.035),
                    .5+.5*sin(phase*.18-angle*3.));
      return (tint*(.29*glow+.74*crest)+vec3(.119,.527,.36)*cap)*rise*aperture;
    }

    // Each fish is a vector drawing on the shared virtual projection in
    // FinanceShow: swept tail, paired fins, belly, gill, spots, eye and wake.
    vec3 ahKoi(vec2 p,float now,float seed,float aa){
      float stroke=sin(now*2.31+seed);
      float bend=sin(now*1.67+seed+.018*p.y);
      p.x+=bend*(.75+.0068*min(p.y,0.)*min(p.y,0.));
      float y=p.y;
      float width=13.6+.18*clamp(y,-29.,13.);
      float body=ahOval(p-vec2(0.,3.8),vec2(width,29.8),aa);
      vec2 fluke=vec2(abs(p.x+.11*(y+25.)*stroke),y);
      float tail=ahStroke(fluke,vec2(1.,-21.),vec2(11.1,-39.),4.1,aa);
      tail*=ahMask(fluke.x+(y+21.)*.71-3.,aa);
      vec2 fin=vec2(abs(p.x),y);
      float wing=ahStroke(fin,vec2(8.5,9.),vec2(19.6,-.65+stroke*2.),4.1,aa);
      float fan=.69+.19*cos(fin.y*1.39+fin.x*.62+seed);
      float stipple=ahOval(p-vec2(-3.,18.),vec2(11.,9.6),aa);
      stipple=max(stipple,ahOval(p-vec2(6.,-1.),vec2(9.,9.5),aa));
      stipple=max(stipple,ahOval(p-vec2(-6.,-12.),vec2(7.3,7.1),aa));
      vec3 ivory=vec3(1.32,1.03,.63);
      vec3 red=vec3(1.85,.25,.041);
      vec3 fill=mix(ivory,red,stipple);
      float gill=ahMask(abs(length((p-vec2(0.,20.))*vec2(.76,1.))-9.9)-.67,aa)*step(y,18.);
      float pupil=ahOval(fin-vec2(8.2,22.),vec2(2.55,2.61),aa);
      float edge=ahMask(abs(abs(p.x)-width*.73)-.63,aa);
      fill*=1.-.47*gill-.95*pupil;
      fill+=vec3(.89,.38,.097)*edge;
      vec3 fins=mix(red,ivory,.61)*fan*max(tail,wing);
      vec3 drawing=mix(fins,fill,body);
      float wake=ahMask(abs(abs(p.x)-21.+(y+15.)*.18+1.3*cos(y*.32))-.64,aa)
        *(1.-smoothstep(-16.,8.,y))*smoothstep(-55.,-34.,y);
      float bubble=ahMask(abs(length(p-vec2(3.+sin(now)*2.,42.))-2.72)-.81,aa);
      return drawing+vec3(.04,.46,.60)*(wake+bubble);
    }
    float ahDigit(vec2 q,float number,float aa){
      float right=ahBox(q-vec2(6.,0.),vec2(1.98,15.1),aa);
      if(number<1.5)return max(right,ahStroke(q,vec2(-1.,8.),vec2(5.8,13.1),1.79,aa));
      float bars=ahBox(vec2(q.x,min(abs(q.y),abs(abs(q.y)-14.))),vec2(7.3,1.87),aa);
      float down=ahBox(q-vec2(number<2.5?-6.:6.,-7.),vec2(1.86,7.),aa);
      float up=ahBox(q-vec2(6.,7.),vec2(1.86,7.),aa);
      return max(max(up,down),bars);
    }
    vec3 ahShow(vec3 old,vec2 q,float clock,bool still,float aa){
      float t=still?6.:clock;
      float s=mod(t,${SHOW_SECONDS}.0);
      float tower=q.x<-62.?-1.:q.x>82.?1.:0.;
      // Keep the drawing legible on the narrower centre tower.
      vec2 local=q-vec2(tower==0.?23.:tower<0.?-139.:146.,tower==0.?163.:125.);
      vec3 art=old;
      float shoal=smoothstep(.1,1.8,s)*(1.-smoothstep(17.,21.,s));
      if(shoal>.001){
        vec2 pos=local-vec2(3.5*sin(t*.71+tower*3.),18.*sin(t*.76+tower*1.3));
        float scale=tower==0.?.92:1.18;
        vec3 fish=ahKoi(pos/scale,t,tower*2.,aa/scale);
        art=mix(old,old*.46+fish,shoal);
      }
      float race=smoothstep(19.,22.,s)*(1.-smoothstep(35.,38.,s));
      if(race>.001){
        vec2 pos=q-vec2(-222.+(s-19.)*23.2,107.+22.*sin(s*.56));
        vec2 swim=vec2(-pos.y,pos.x);
        float ribbon=ahMask(abs(swim.x+8.*sin(swim.y*.035+t))-.87,aa)*
          smoothstep(-174.,-69.,swim.y)*(1.-smoothstep(-43.,-32.,swim.y));
        art+=race*(ahKoi(swim*1.13,t,1.27,aa*1.13)+vec3(.12,.56,.63)*ribbon);
      }
      if(s>=40.&&s<43.){
        float number=3.-floor(s-40.);
        float size=1.68-.33*fract(s);
        float digit=ahDigit(local/size,number,aa/size);
        float arc=ahMask(abs(length(local)-29.)-1.2,aa);
        art=art*.19+vec3(.60,1.21,1.39)*digit+vec3(.94,.26,.08)*arc;
      }
      // A five-second "out of signal" face at the end of the fireworks.
      if(s>=57.&&s<63.){
        float cut=smoothstep(57.,57.4,s)*(1.-smoothstep(62.,63.,s));
        float row=floor(local.y*.21);
        float dropout=hash(vec2(row,floor(s*5.)));
        local.x+=step(.88,dropout)*6.;
        vec2 a=abs(local);
        float eye=ahBox(vec2(a.x-8.,local.y-9.),vec2(2.28,5.4),aa);
        float mouth=ahStroke(vec2(a.x,local.y),vec2(0.,-8.),vec2(12.,-14.),1.82,aa);
        vec3 error=vec3(.028,.102,.621)*(.80+.14*dropout)+vec3(.67,1.07,1.17)*max(eye,mouth);
        art=mix(art,error,cut);
      }
      return art;
    }
  `;

  // Cache only static building samples. The caller releases the cache after
  // packaging the visibility chunks; per-frame actor buffers do not visit it.
  function sampler(registry) {
    const values = new Map();
    return function sample(x, z) {
      const key = Math.floor(x / 32) + ":" + Math.floor(z / 32);
      if (!values.has(key)) {
        const score = registry?.at?.(x, z)?.prosperityScore;
        values.set(key, Number.isFinite(score) ? Math.min(1, Math.max(0, score)) : .55);
      }
      return values.get(key);
    };
  }
  // GPU-only detail tags on the two physical materials authored in Alley and
  // Litchi. 61/62 face -/+X, 63/64 face -/+Z. One native instance per source.
  // Called while walking existing static batches, never during a dynamic frame.
  const EFFECT = 47;
  const TAG_MIN = 61, TAG_MAX = 64;
  function emit(target, source, i) {
    const tag = source[i + 18];
    if (source[i + 10] !== 21 || tag < TAG_MIN || tag > TAG_MAX) return;
    const drain = tag < 63;
    const side = tag % 2 ? -1 : 1;
    const x = source[i] + (drain ? side * .279 : .089);
    const y = source[i + 1] + (drain ? -3.286 : .434);
    const z = source[i + 2] + (drain ? -.37 : side * .107);
    const key = Math.abs(Math.sin(x * .43 + z * 3.51));
    // 26 floats in the existing Geometry.Builder format, non-solid. The
    // renderer will re-pack this as 24 GPU floats like every other instance.
    target.push(x,y,z,drain?.109:.294,drain?2.863:.408,.001,0,
      1,1,1,EFFECT,0,0,key,1,0,0,0,tag,0,0,0,0,1,0,0);
  }
  const api = Object.freeze({ SHADER, ROOM_FADE, SHOW_SECONDS, sampler, emit, EFFECT });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CityShuttleAfterhours = api;
})(typeof window === "object" ? window : globalThis);
