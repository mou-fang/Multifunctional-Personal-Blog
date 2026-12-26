/* First-party procedural city foley. One private AudioContext, started only by a user gesture. */
(function(root,factory){var api=factory(root);if(typeof module==="object"&&module.exports)module.exports=api;if(root)root.CityShuttleAudio=api;})(typeof window!=="undefined"?window:globalThis,function(root){
  "use strict";
  var RATE=22050,TAU=Math.PI*2;
  var SONG="icey-plaza-song",REVERSE_SONG="icey-plaza-song-reverse";
  var KINDS=Object.freeze(["river-call","neon-voice","neon-solo","neon-chorus","neon-outro","neon-cup","neon-eaves","neon-tea","neon-bass","neon-drum","neon-break","car","truck","bus","rail","boat","plane","helicopter","machinery","footsteps","puddle-step","cycle","voice","crowd","birds","water","fountain","wind","interior","horn","brake","door","ball","swing","siren","fire","hose","radio","elephant","golf-strike","golf-cup","golf-cart","golf-splash","dog-bark","dog-lap","browse-bell","trail-stamp","sweeper","paper-rustle","pigeon-coo","vote-tap","boardroom-call","boardroom-filed","rain","hail-bed","hail-impact","hail-metal","tornado-wind","tornado-metal","thunder-roll","lightning-breaker","boar-grunt","macaque-contact","cart-rattle","goose-honk","feed-rattle","opening-sizzle","opening-clap","apiary-crank","apiary-pour","duel-score","duel-clash","meteor-entry","meteor-ground","meteor-impact","meteor-debris","volcano-rumble",SONG,REVERSE_SONG]);
  var ONE_SHOT_LENGTH=Object.freeze({"river-call":2.22,"neon-cup":.85,"meteor-ground":2.1,"meteor-impact":5.4,"volcano-rumble":5.6,"hail-impact":.32,"hail-metal":.55,"tornado-metal":1.17,"thunder-roll":7.8,"lightning-breaker":.62,elephant:1.5,"opening-clap":1.5,"pigeon-coo":.81,"boardroom-call":.84,
    "boardroom-filed":.65,"boar-grunt":.53,"macaque-contact":.53,"goose-honk":.65,"feed-rattle":.68,horn:.42});
  var SCORE_ROOTS=[55,48.999,51.913,43.654],SCORE_PHRASE=12.8;
  var PLAZA_BEAT=.48, PLAZA_NOTES=[196,220,246.94,293.66,246.94,220,196,0,174.61,196,220,246.94,293.66,246.94,220,0];
  var REVERSE_NOTES=[293.66,246.94,220,196,0,220,246.94,196,246.94,220,196,174.61,196,220,196,0];
  var PLAZA_BASS=[98,110,87.31,98], PLAZA_PHRASE=PLAZA_BEAT*PLAZA_NOTES.length;
  var RANGES=Object.freeze({car:170,truck:210,bus:180,rail:380,boat:340,plane:1400,helicopter:950,machinery:200,footsteps:32,cycle:38,voice:35,crowd:150,birds:260,water:360,rain:31,"tornado-wind":2100,"tornado-metal":290,"thunder-roll":5800,"lightning-breaker":180,"boar-grunt":37,"macaque-contact":37,"cart-rattle":26,"goose-honk":62,"feed-rattle":29,fountain:55,wind:1,interior:70,horn:240,brake:80,door:40,ball:75,swing:30,siren:380,fire:170,hose:100,radio:100,elephant:155,"golf-strike":104,"golf-cup":39,"golf-cart":80,"dog-bark":29,"dog-lap":12,"browse-bell":24,"trail-stamp":37});
  var FEED_SHAKES=[.020,.164,.353];
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function meteorPulse(kind){return kind==="meteor-ground"||kind==="meteor-impact";}
  function hash(value){var n=2166136261;for(var i=0;i<value.length;i++)n=Math.imul(n^value.charCodeAt(i),16777619);return n>>>0;}
  function bronzeChime(t,frequency,decay){
    if(t<0||t>.85)return 0;
    var phase=frequency*TAU*t;
    return Math.min(1,t*140)*Math.exp(-t*decay)*
      (.27*Math.sin(phase)+.078*Math.sin(phase*2.397)*Math.exp(-t*13)+.047*Math.sin(phase*3.721)*Math.exp(-t*26));
  }
  // Original 16 pulse phrase. The cup, singer, drum finale and the answer
  // from the teashop are separate spatial stems, not a single ambient bed.
  var NIGHT_TUNE=[0,3,7,10,7,3,-2,0,5,7,10,12,10,7,3,0];
  var NIGHT_SOLO=[0,3,7,10,7,3,-2,0,5,7,10,12,15,14,12,7];
  var NIGHT_CHANT=[-5,-2,2,5,2,-2,-7,-5,0,2,5,7,5,2,-2,-5];
  var NIGHT_CROWD=[-5,-2,2,5,2,-2,-7,-5,0,2,5,7,5,7,3,0];
  function nightSample(kind,t,noise,variant){
    if(kind==="neon-cup")return bronzeChime(t,614,5.25);
    var index=Math.floor(t/.45)%16,age=t%.45;
    // The choice at the paper cup changes the arrangement, not the tempo.
    if(kind==="neon-tea"){
      var tone=index%4===3?824:614;
      return (index%4===1?.27:.84)*bronzeChime(age,tone,10.4)*Math.min(1,(.45-age)*42);
    }
    if(kind==="neon-eaves"){
      var tap=t%.1125,drop=index%3===1?1397:1046;
      return noise*(.034+.021*(1+Math.sin(TAU*t/.9)))+
        .095*Math.sin(TAU*tap*drop)*Math.exp(-tap*54)*Math.min(1,tap*410);
    }
    if(kind==="neon-drum"||kind==="neon-break"){
      var hit=kind==="neon-break"&&index>11?t%.1125:age;
      var skin=Math.sin(TAU*(137*hit+.89*(1-Math.exp(-hit*74))));
      return (.27*skin+.063*noise)*Math.exp(-hit*25)*Math.min(1,hit*470)+
        (index%2?.089:.038)*noise*Math.exp(-Math.abs(age-.225)*66);
    }
    if(kind==="neon-bass"){
      var bass=index<8?55:41.2034;
      return (.22*Math.sin(TAU*(bass*age+1.22*(1-Math.exp(-38*age))))+
        .081*Math.sin(TAU*3*bass*age))*Math.exp(-8.5*age)*Math.min(1,age*210);
    }
    var chorus=kind==="neon-chorus"||kind==="neon-outro";
    var melody=chorus?kind==="neon-outro"?NIGHT_CROWD:NIGHT_CHANT:
      kind==="neon-solo"?NIGHT_SOLO:NIGHT_TUNE;
    var pulse=(chorus&&index<8?.29:1)*Math.min(1,age*21,(.45-age)*27);
    var phase=TAU*(220*Math.pow(2,melody[index]/12)*age+.057*Math.sin(age*31+variant));
    var hum=.18*Math.sin(phase)+.058*Math.sin(phase*2)+.039*Math.sin(phase*3)+.012*noise;
    if(chorus)hum+=.068*Math.sin(phase*1.006+.61)+.057*Math.sin(phase*.995+.94);
    return pulse*hum;
  }
  // Six syllables for the paper clerk's tin loudspeaker. Breath and
  // glottal pulses excite three moving formants. No remote speech service.
  function riverCall(rate){
    // onset, voiced start, end, frication centre, pitch contour, vowel glide
    const notes=[
      [0,.115,.372,3130,195,194,[738,1270,2590],[387,904,2380]],    // chāo
      [.396,.51,.696,2810,193,188,[421,1021,2440],[343,807,2290]], // chū
      [.746,.746,1.124,0,151,110,[342,790,2280],[793,1210,2610]],  // wǎng
      [1.154,1.154,1.447,0,211,127,[322,2437,3210],[595,1821,2720]], // yè
      [1.48,1.586,1.818,2870,198,130,[412,1521,2130],[472,1420,1990]], // shì
      [1.86,1.939,2.205,4410,192,104,[291,2272,3150],[323,1728,2360]] // jù
    ];
    const memory=[0,0,0,0],older=memory.slice(),decay=[81,104,159,890].map(hz=>Math.exp(-Math.PI*hz/rate));
    const band=(i,hz,x)=>{
      const r=decay[i],y=x+2*r*Math.cos(TAU*hz/rate)*memory[i]-r*r*older[i];
      older[i]=memory[i];memory[i]=y;
      return y*Math.sin(TAU*hz/rate);
    };
    let n=0,phase=0;
    return function(t,noise){
      while(n<notes.length&&t>notes[n][2])n++;
      if(n>=notes.length||t<notes[n][0])return 0;
      const [start,voice,end,centre,high,low,a,b]=notes[n];
      if(t<voice){
        const hiss=band(3,centre,noise);
        return (.106*hiss+.031*noise)*Math.min(1,(t-start)*256,(voice-t)*68);
      }
      const u=(t-voice)/(end-voice),glide=clamp((u-.15)*1.8,0,1);
      const nasal=n===2?clamp((u-.64)*4,0,1):0;
      phase+=(high+(low-high)*u)/rate;
      const pulse=phase>=1?1:0;phase%=1;
      let signal=0;
      for(let j=0;j<3;j++){
        const hz=a[j]+glide*(b[j]-a[j]);
        signal+=band(j,j===0?hz+(272-hz)*nasal:hz,pulse+.006*noise)*(j===0?.35:j===1?.22:.106);
      }
      return signal*Math.min(1,(t-voice)*52,(end-t)*24)*(1-.65*nasal);
    };
  }
  function synthesize(kind,rate,seconds,variant){
    rate=rate||RATE;seconds=seconds||3.2;variant=variant||0;if(!KINDS.includes(kind))throw new Error("Unknown city sound: "+kind);
    var night=kind.startsWith("neon-"),call=kind==="river-call"?riverCall(rate):null;
    var melody=kind===SONG?PLAZA_NOTES:kind===REVERSE_SONG?REVERSE_NOTES:null;
    var sampleCount=Math.ceil(rate*seconds),vortex=kind==="tornado-wind";
    var crossfade=vortex||kind==="meteor-entry"||kind==="meteor-debris";
    var overlap=crossfade?Math.min(Math.floor(rate*.19),Math.floor(sampleCount/4)):0;
    var rumble=0,gustBand=0,rumbleFilter=1-Math.exp(-TAU*57/rate),gustFilter=1-Math.exp(-TAU*290/rate);
    var out=new Float32Array(sampleCount+overlap),seed=hash(kind)+variant*991,low=0,brown=0,previous=0,fundamental=kind==="truck"?38:kind==="bus"?48:kind==="boat"?32:kind==="rail"?92:kind==="plane"?78:61,peak=0;
    for(var i=0;i<out.length;i++){
      var t=i/rate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;var noise=seed/2147483648-1;low=low*.87+noise*.13;brown=clamp(brown*.996+noise*.035,-.8,.8);var high=noise-previous;previous=noise;
      var value=0;
      if(night)value=nightSample(kind,t,noise,variant);
      else if(call)value=call(t,noise);
      else if(kind==="duel-score"){
        var phrase=t%3.2,rootNote=SCORE_ROOTS[Math.floor(t/3.2)%SCORE_ROOTS.length];
        var air=Math.sin(Math.PI*phrase/3.2)**.68,pulse=t%.80;
        var bass=Math.sin(TAU*rootNote*phrase)+.41*Math.sin(TAU*rootNote*1.4983*phrase);
        var bell=.96+Math.floor(phrase/.80)*.27;
        value=bass*.122*air+(.16*Math.sin(TAU*rootNote*8*bell*pulse)+.075*Math.sin(TAU*rootNote*13.14*bell*pulse))*Math.min(1,pulse*85)*Math.exp(-pulse*5.7);
        value+=.077*(low+Math.sin(TAU*(48*pulse-16*pulse*pulse)))*Math.min(1,pulse*125)*Math.exp(-pulse*15);
      }else if(melody){
        var beat=t/PLAZA_BEAT,index=Math.floor(beat),age=(beat-index)*PLAZA_BEAT;
        var note=melody[index%melody.length],bassNote=PLAZA_BASS[Math.floor(index/4)%PLAZA_BASS.length];
        if(note){
          var sing=Math.sin(TAU*note*age+.61*Math.sin(TAU*4.8*age));
          var breath=Math.min(1,age*19,(PLAZA_BEAT-age)*13);
          value=(sing*.121+Math.sin(TAU*note*2*age)*.027+Math.sin(TAU*note*3*age)*.016+low*.023)*breath;
        }
        var strings=Math.sin(TAU*bassNote*(index%2?1.5:1)*age)+.31*Math.sin(TAU*bassNote*3.01*age);
        value+=(strings*.077+high*.014)*Math.min(1,age*230)*Math.exp(-age*8.2);
      }else if(kind==="duel-clash"){
        var decay=Math.min(1,t*750)*Math.exp(-t*17);
        value=(high*.24+low*.31+Math.sin(TAU*(724+variant*33)*t)*.16+Math.sin(TAU*1259*t)*.11)*decay;
      }else if(vortex){
        rumble+=(noise-rumble)*rumbleFilter;
        gustBand+=(noise-gustBand)*gustFilter;
        var rollingWind=.76+.18*Math.sin(TAU*.33*t)+.12*Math.cos(TAU*.81*t+variant*.51);
        var eddies=.61+.39*Math.sin(TAU*1.6*t+.72*Math.sin(TAU*.39*t))**2;
        var whistle=Math.sin(TAU*(187*t+2.6*Math.sin(t*.74)+.32*Math.sin(t*5.1)));
        value=(rumble*2.05+brown*.19)*rollingWind+(gustBand-rumble)*.86*eddies+
          (low-gustBand)*.23*rollingWind*eddies+noise*.031+whistle*.030*eddies*rollingWind;
      }else if(kind==="tornado-metal"){
        var strike=Math.min(1,t*780)*Math.exp(-t*42)*(low*.53+high*.25);
        var buckling=Math.sin(TAU*((94+variant*11)*t+17.7*(1-Math.exp(-t*8))))*.24*Math.exp(-t*14);
        var panel=(Math.sin(TAU*(337+variant*23)*t)*.24+Math.sin(TAU*(686+variant*29)*t)*.153+
          Math.sin(TAU*(1307+variant*13)*t)*.081)*Math.min(1,t*570)*Math.exp(-t*7.5);
        var rebound=Math.max(0,t-.128);
        var looseMetal=(Math.sin(TAU*(524+variant*17)*rebound)*.185+(high-low)*.14)*
          Math.min(1,rebound*270)*Math.exp(-rebound*25);
        var scrape=Math.max(0,t-.22);
        var scrapeGrain=.41+.59*Math.sin(scrape*145+2*Math.sin(scrape*38))**2;
        value=strike+buckling+panel+looseMetal+high*.116*scrapeGrain*Math.min(1,scrape*19)*Math.exp(-scrape*6.9);
      }else if(kind==="thunder-roll"){
        var shock=(high*.42+low*.49)*Math.min(1,t*480)*Math.exp(-t*33);
        var pressurePhase=TAU*((29+variant*2)*t+2.7*(1-Math.exp(-t*8.9)));
        var pressure=(.49*Math.sin(pressurePhase)+.15*Math.sin(pressurePhase*2.19)+brown*.31)*
          Math.min(1,t*19)*Math.exp(-t*2.63);
        // Later reflections spread into wider, quieter pulses.
        var early=(t-.37-variant*.09)/.14,street=(t-1.07-variant*.18)/.29,late=(t-2.51-variant*.23)/.68;
        var echo=.61*Math.exp(-early*early)+.51*Math.exp(-street*street)+.35*Math.exp(-late*late);
        var tail=Math.min(1,t*2.4)*Math.exp(-t*.52)*(.67+.33*Math.sin(t*11+Math.sin(t*2.4+variant))**2);
        value=shock+pressure+echo*(.78*brown+.30*low)+tail*(.68*brown+.21*low);
      }else if(kind==="lightning-breaker"){
        var snap=(high*.44+low*.29)*Math.min(1,t*840)*Math.exp(-t*98);
        var arcAge=Math.max(0,t-.012),arcGrain=.43+.57*Math.sin(arcAge*191+Math.sin(arcAge*89)*3)**4;
        var arc=(.32*high+.13*low+.07*Math.sin(TAU*(1700+variant*95)*arcAge))*
          Math.min(1,arcAge*430)*Math.exp(-arcAge*24)*arcGrain;
        var latchAge=Math.max(0,t-.069-variant*.008);
        var impact=(.32*low+.17*Math.sin(TAU*(284+variant*17)*latchAge))*
          Math.min(1,latchAge*680)*Math.exp(-latchAge*28);
        var enclosure=(.13*Math.sin(TAU*(572+variant*38)*latchAge)+.065*Math.sin(TAU*971*latchAge))*
          Math.min(1,latchAge*170)*Math.exp(-latchAge*12);
        value=snap+arc+impact+enclosure;
      }else if(kind==="volcano-rumble"){
        var swell=Math.min(1,t*14)*Math.exp(-t*.57);
        var crack=.17*high*Math.exp(-t*9.3);
        var fronts=.54*Math.sin(TAU*(26*t+3.5*(1-Math.exp(-t*9))))*Math.exp(-t*.84);
        var rolling=(.32+.52*Math.sin(TAU*1.9*t)**2)*brown;
        var echo=.16*Math.sin(TAU*(57*t+2.2*Math.sin(t*2.5)))*Math.exp(-t*1.6);
        value=(fronts+rolling+crack+echo+low*.19)*swell;
      }else if(kind==="meteor-entry"){
        rumble+=(noise-rumble)*rumbleFilter;
        gustBand+=(noise-gustBand)*gustFilter;
        var turbulence=.77+.14*Math.sin(TAU*1.8*t+variant)+.09*Math.cos(TAU*4.9*t);
        var flare=.61+.39*Math.sin(TAU*7.7*t+.9*Math.sin(TAU*1.8*t))**2;
        value=(1.12*rumble+.58*(gustBand-rumble)+.23*brown)*turbulence+
          .31*(low-gustBand)*flare+.042*high*flare;
      }else if(kind==="meteor-ground"){
        rumble+=(noise-rumble)*rumbleFilter;
        var groundRise=Math.min(1,t*83),groundDecay=Math.exp(-t*3.5);
        var groundPhase=TAU*((34+variant*1.9)*t+2.6*(1-Math.exp(-t*7.2)));
        var tremor=.47*Math.sin(groundPhase)+.21*Math.sin(groundPhase*1.92)+1.24*rumble;
        var granular=(low*.33+high*.073)*Math.exp(-t*40);
        value=groundRise*groundDecay*(tremor+granular);
      }else if(kind==="meteor-impact"){
        rumble+=(noise-rumble)*rumbleFilter;
        gustBand+=(noise-gustBand)*gustFilter;
        var front=(high*.45+low*.59)*Math.min(1,t*920)*Math.exp(-t*25);
        var pressurePhase=TAU*((33+variant*2)*t+3.1*(1-Math.exp(-t*9.2)));
        var pressure=(.49*Math.sin(pressurePhase)+.18*Math.sin(pressurePhase*1.91)+.92*rumble)*
          Math.min(1,t*56)*Math.exp(-t*2.28);
        // The initial snap gives way to overlapping low reflections and falling fragments.
        var nearEcho=(t-.24-.03*variant)/.11,streetEcho=(t-.78-.09*variant)/.23,lateEcho=(t-1.63-.11*variant)/.45;
        var echo=.67*Math.exp(-nearEcho*nearEcho)+.48*Math.exp(-streetEcho*streetEcho)+.33*Math.exp(-lateEcho*lateEcho);
        var wake=Math.min(1,t*5.4)*Math.exp(-t*.74)*(.62+.38*Math.sin(t*11+.81*Math.sin(t*3+variant))**2);
        var grit=high*.079*Math.min(1,t*5.8)*Math.exp(-t*2.8)*(.42+.58*Math.sin(t*71+Math.sin(t*19))**10);
        value=front+pressure+echo*(1.55*rumble+.38*gustBand)+wake*(1.15*rumble+.28*brown)+grit;
      }else if(kind==="meteor-debris"){
        var grains=.25+.75*Math.sin(t*49+2*Math.sin(t*17+variant))**12;
        var knocks=.26+.74*Math.sin(t*13+3*Math.sin(t*4.8+variant))**16;
        value=(.21*high+.16*low)*grains+(.27*low+.10*brown)*knocks;
      }else if(["car","truck","bus","boat","machinery"].includes(kind)){
        var wobble=1+.024*Math.sin(TAU*.63*t),phase=TAU*fundamental*t;
        value=(Math.sin(phase)*.19+Math.sin(phase*2)*.11+Math.sin(phase*3)*.055)*wobble+low*.13+noise*.013;
        if(kind==="bus")value+=Math.sin(TAU*128*t)*.021;if(kind==="machinery")value+=Math.sin(TAU*17*t)*.12;
      }else if(kind==="rail")value=low*.22+noise*.033+(Math.sin(TAU*148*t)+Math.sin(TAU*301*t))*.038+Math.exp(-((t%(.62))/.021))*high*.34;
      else if(kind==="plane")value=brown*.31+low*.37+noise*.10+Math.sin(TAU*fundamental*t)*.08+Math.sin(TAU*467*t)*.021;
      else if(kind==="helicopter"){var blade=(1+Math.cos(TAU*11.65*t))**3/8;value=blade*(low*.32+Math.sin(TAU*46.6*t)*.21)+brown*.12+Math.sin(TAU*215*t)*.021;}
      else if(kind==="footsteps"){var beat=t%.3927,envelope=Math.exp(-beat*43);value=envelope*(low*.66+Math.sin(TAU*(88+variant*7)*t)*.18)+Math.exp(-beat*17)*high*.032;}
      else if(kind==="puddle-step"){
        var contact=Math.min(1,t*660)*Math.exp(-t*34),splash=Math.min(1,t*53)*Math.exp(-t*16);
        var bubble=TAU*((374+31*variant)*t-360*t*t);
        value=contact*(.31*low+.15*noise)+splash*(.14*high+.13*brown)+Math.sin(bubble)*.13*splash*Math.exp(-t*10);
      }
      else if(kind==="cycle")value=low*.034+Math.exp(-(t%.28)*70)*high*.15;
      else if(kind==="voice"||kind==="crowd"){
        var voices=kind==="crowd"?5:1;for(var j=0;j<voices;j++){var v=t+j*.67,syllable=Math.max(0,Math.sin(v*5.1+j)*Math.sin(v*2.2+.8)),f0=102+j*21+variant*5+11*Math.sin(v*3.2),pulse=Math.sin(TAU*f0*t);
          value+=(pulse*.075+Math.sin(TAU*f0*2*t)*.038+Math.sin(TAU*(570+j*70)*t)*.015+Math.sin(TAU*(1160+j*125)*t)*.011)*syllable/Math.sqrt(voices);}
        value+=low*(kind==="crowd"?.022:.009);
      }else if(kind==="birds"){var phrase=(t+variant*.19)%2.2,note=phrase%.19,envelope=phrase<.72?Math.sin(Math.min(1,note/.035)*Math.PI/2)*Math.exp(-note*18):0;value=Math.sin(TAU*(1970+variant*160+690*Math.sin(note*19))*t)*envelope*.12;}
      else if(kind==="water")value=low*.23+brown*.13+noise*.022+(Math.sin(t*2.5)*.5+.5)*low*.04;
      else if(kind==="rain")value=high*.084+noise*.064+low*.19+Math.exp(-(t%.083)*243)*high*.104;
      else if(kind==="hail-bed"){
        var swells=.73+.32*Math.sin(TAU*t*.91);
        var pecks=Math.exp(-((t+.007*Math.sin(TAU*3*t))%.057)*170)+.54*Math.exp(-(t%.113)*85);
        value=(low*.32+brown*.19+high*(.043+.136*pecks))*swells;
      }else if(kind==="hail-impact"||kind==="hail-metal"){
        var sheet=kind==="hail-metal";
        var onset=Math.min(1,t*900);
        var transient=(high*.36+low*.25)*Math.exp(-t*(sheet?65:102));
        var ring=Math.sin(TAU*(sheet?612:296)*t)*.31+Math.sin(TAU*(sheet?1348:782)*t)*.12;
        var second=Math.exp(-Math.abs(t-.046)*85)*(high*.055+brown*.07);
        value=(transient+ring*Math.exp(-t*(sheet?17:57))+second)*onset;
      }
      else if(kind==="boar-grunt"){
        var owing=Math.exp(-((t-.077)**2)/.0057)+.54*Math.exp(-((t-.254)**2)/.0075),fund=91+variant*9;
        value=(Math.sin(TAU*(fund*t-39*t*t))*.21+low*.43+brown*.26)*owing;
      }else if(kind==="macaque-contact"){
        var note=Math.exp(-((t-.095)**2)/.0038)+.71*Math.exp(-((t-.287)**2)/.0022);
        var chirp=TAU*((1150+variant*61)*t-683*t*t+19*Math.sin(t*25));
        value=(Math.sin(chirp)*.14+Math.sin(chirp*1.97)*.032+high*.039)*note;
      }
      else if(kind==="goose-honk"){
        var second=t>.304,age=second?t-.304:t,length=second?.247:.272;
        var swell=clamp(age*40,0,1)*clamp((length-age)*13,0,1);
        var bend=TAU*((367+variant*18+(second?31:0))*age+116*age**2-417*age**3)+.18*Math.sin(TAU*24*age);
        var nasal=Math.sin(bend)*.15+Math.sin(2*bend)*.09+Math.sin(3*bend)*.19+
          Math.sin(4*bend+.65)*.106+Math.sin(5*bend)*.044;
        value=(nasal*(.88+.12*Math.cos(TAU*29*age))+low*.135+high*.022)*swell*(second?.72:1);
      }
      else if(kind==="feed-rattle"){
        for(var hit=0;hit<FEED_SHAKES.length;hit++){
          var age=t-FEED_SHAKES[hit];
          if(age<=0||age>.26)continue;
          // Dry grains roll against the side after the handle strikes the rim.
          var grains=Math.min(1,age*95)*Math.exp(-age*26);
          var scatter=.54+.46*Math.sin((252+hit*32)*age+13*Math.sin(18*age))**4;
          var metal=Math.min(1,age*820)*Math.exp(-age*33);
          value+=((high*.35+low*.22)*grains*scatter+
            (Math.sin(TAU*(653+variant*14)*age)*.12+Math.sin(TAU*(1268+variant*21)*age)*.075)*metal)/(1+.21*hit);
        }
      }
      else if(kind==="cart-rattle"){
        var seam=Math.exp(-(t%.314)*46),jitter=Math.exp(-((t+.064)%.197)*84);
        value=low*(.18+.31*seam)+high*(.027+.112*jitter)+Math.sin(TAU*(232+variant*16)*t)*.045*seam;
      }
      else if(kind==="fountain")value=low*.27+noise*.085+Math.sin(TAU*413*t)*noise*.008;
      else if(kind==="wind")value=brown*.22+low*.08*(.7+.3*Math.sin(t*1.3));
      else if(kind==="interior")value=low*.024+Math.sin(TAU*50*t)*.014+Math.sin(TAU*150*t)*.006;
      else if(kind==="horn")value=(Math.sin(TAU*345*t)+Math.sin(TAU*430*t))*.17*Math.min(1,t/.035)*Math.max(0,Math.min(1,(seconds-t)/.07));
      else if(kind==="brake")value=high*.16*Math.exp(-t*6)+Math.sin(TAU*(1150-170*t)*t)*.026*Math.exp(-t*5);
      else if(kind==="door")value=low*.09*Math.exp(-t*4)+Math.sin(TAU*(580-160*t)*t)*.075*Math.exp(-t*8);
      else if(kind==="ball")value=(Math.sin(TAU*(100-48*t)*t)*.42+low*.22)*Math.exp(-t*22);
      else if(kind==="golf-strike")value=(high*.44+Math.sin(TAU*(838+variant*31)*t)*.25)*Math.exp(-t*118);
      else if(kind==="golf-cup"){
        var late=Math.max(0,t-.052),ring=Math.sin(TAU*195*t)*.17+Math.sin(TAU*407*t)*.09;
        value=(ring+low*.18)*Math.exp(-t*37)+Math.sin(TAU*284*late)*Math.exp(-late*58)*.13;
      }
      else if(kind==="golf-splash"){
        var splash=Math.exp(-t*36),ripples=Math.exp(-t*13)*(1-Math.exp(-t*35));
        value=(high*.21+low*.34)*splash+(brown*.22+high*.14+Math.sin(TAU*(236-95*t)*t)*.07)*ripples;
      }
      else if(kind==="golf-cart")value=(Math.sin(TAU*178*t)*.064+Math.sin(TAU*361*t)*.020)*(.92+.08*Math.sin(t*5))+low*.025;
      else if(kind==="sweeper")value=(.075*Math.sin(TAU*147*t)+.027*Math.sin(TAU*294*t))+
        (high*.084+low*.17)*(.58+.42*Math.cos(TAU*9*t));
      else if(kind==="paper-rustle")value=(high*.38+low*.07)*(Math.exp(-Math.pow((t-.10)/.065,2))+.61*Math.exp(-Math.pow((t-.37)/.09,2)));
      else if(kind==="pigeon-coo"){
        var cooEnvelope=Math.exp(-((t-.142)**2)/.0047)+.67*Math.exp(-((t-.386)**2)/.006)+.57*Math.exp(-((t-.621)**2)/.012);
        var cooPhase=TAU*((374+variant*21)*t+7.4*Math.sin(t*11)+1.1*Math.sin(t*26.0));
        value=cooEnvelope*(.053*Math.sin(cooPhase)+.021*Math.sin(cooPhase*2)+.012*low);
      }
      else if(kind==="vote-tap"){
        value=(high*.32+Math.sin(TAU*506*t)*.133)*Math.exp(-t*76)+
          Math.sin(TAU*934*t)*.062*Math.max(0,1-Math.abs(t-.083)*48);
      }
      else if(kind==="boardroom-call"){
        value=bronzeChime(t,522+variant*2,9.8)*.72+bronzeChime(t-.164,659+variant*2,8.8);
      }
      else if(kind==="boardroom-filed"){
        value=bronzeChime(t,393+variant*2,11.1)+low*.105*Math.exp(-t*52);
      }
      else if(kind==="apiary-crank"){
        var gear=t*15%1,turn=t*1.6%1;
        value=(high*.082+Math.sin(TAU*411*t)*.07)*Math.exp(-gear*7)*(.55+.45*turn)+
          Math.sin(TAU*94*t)*Math.exp(-turn*5)*.11;
      }
      else if(kind==="apiary-pour"){
        var drip=t*5.2%1;
        value=low*.12*(.74+.26*Math.sin(TAU*1.24*t))+
          (.052*Math.sin(TAU*(193+variant*7)*t)+.026*high)*Math.exp(-drip*9);
      }
      else if(kind==="dog-bark"){
        var pitchArc=TAU*((296+variant*18)*t-214*t*t+18*t*Math.exp(-t*34));
        var bark=Math.min(1,t*129)*Math.exp(-t*12.2)*(.72+.28*Math.sin(TAU*17*t));
        value=(Math.sin(pitchArc)*.28+Math.sin(pitchArc*2.016)*.18+Math.sin(pitchArc*3.044)*.087+low*.29)*bark;
      }
      else if(kind==="dog-lap"){
        var contact=Math.max(0,t-.031);
        value=high*.17*Math.min(1,t*160)*Math.exp(-t*31)+(low*.13+Math.sin(TAU*(574*contact-730*contact*contact))*.068)*Math.exp(-contact*46)*Math.min(1,contact*120);
      }
      else if(kind==="browse-bell"){
        var swing=Math.max(0,t-.069),fund=575+variant*11;
        value=(Math.sin(TAU*fund*t)*.28+Math.sin(TAU*fund*2.61*t)*.093)*Math.exp(-t*12.8)
          +Math.sin(TAU*fund*1.37*swing)*Math.exp(-swing*26)*.102*Math.min(1,swing*370);
      }
      else if(kind==="trail-stamp"){
        var slide=Math.max(0,t-.079);
        value=(low*.52+Math.sin(TAU*194*t)*.258)*Math.exp(-t*37)
          +(high*.24+Math.sin(TAU*448*slide)*.06)*Math.exp(-slide*25)*Math.min(1,slide*210);
      }
      else if(kind==="opening-sizzle"){
        var bubble=Math.pow(Math.max(0,Math.sin(t*118)*Math.sin(t*219+.8)),4);
        value=(noise-low)*(.102+.243*bubble)+low*.067;
      }
      else if(kind==="opening-clap"){
        for(var beat of [.07,.31,.56,.84,1.09,1.36]){
          var age=t-beat;
          if(age<0||age>.11)continue;
          value+=(high*.25+low*.48+Math.sin(TAU*(433+variant*11)*age)*.11)*Math.min(1,age*530)*Math.exp(-age*46);
        }
      }
      else if(kind==="swing")value=Math.sin(TAU*(1090+120*Math.sin(t*4))*t)*.035*Math.max(0,Math.sin(t*4))+.018*high;
      else if(kind==="siren")value=Math.sin(TAU*700*t-(240/.7)*Math.cos(TAU*.7*t))*.24;
      else if(kind==="fire"){var crack=(Math.sin(t*33.1)*Math.sin(t*57.7)>.73?Math.exp(-(t%.027)*90):0);value=brown*.28+low*.15+high*crack*.13;}
      else if(kind==="hose")value=low*.33+noise*.071+Math.sin(TAU*126*t)*.018;
      else if(kind==="radio"){var squelch=(t%1.7)<1.13?1:.15;value=(low*.12+Math.sin(TAU*710*t)*Math.max(0,Math.sin(t*8.3))*.08)*squelch;}
      else if(kind==="elephant"){
        var trumpet=TAU*(198*t+48*t*t+9*Math.sin(t*7.2));
        var swell=Math.min(1,t*13)*Math.exp(-Math.max(0,t-.41)*3.8);
        value=(Math.sin(trumpet)*.17+Math.sin(trumpet*2.007)*.072+Math.sin(trumpet*3.016)*.048+low*.16)*swell;
      }
      out[i]=value;peak=Math.max(peak,Math.abs(value));
    }
    if(overlap){
      // Continue the noise beyond the loop boundary and blend it into the start.
      for(var j=0;j<overlap;j++){
        var blend=.5-.5*Math.cos(Math.PI*j/overlap);
        out[j]=out[sampleCount+j]*(1-blend)+out[j]*blend;
      }
      out=out.subarray(0,sampleCount);
    }else if(!["horn","brake","door","ball","puddle-step","golf-strike","golf-cup","golf-splash","dog-bark","dog-lap","browse-bell","trail-stamp"].includes(kind)){
      var fade=Math.min(Math.floor(rate*.04),Math.floor(out.length/4));
      var sharpAttack=meteorPulse(kind)||kind==="thunder-roll"||kind==="lightning-breaker";
      for(var j=0;j<fade;j++){
        var blend=j/fade;
        out[j]*=sharpAttack?Math.min(blend*8,1):blend;
        out[out.length-1-j]*=blend;
      }
    }
    if(peak>.88){var scale=.88/peak;for(var i=0;i<out.length;i++)out[i]*=scale;}
    return out;
  }
  function attenuation(kind,distance,radius){
    radius=radius||RANGES[kind]||100;
    if(distance>=radius)return 0;
    if(kind==="volcano-rumble")return clamp(1-distance/radius,0,1)/(1+distance/440);
    if(kind==="tornado-wind")return clamp(1-distance/radius,0,1)**.74/(1+distance/560);
    if(kind==="thunder-roll")return clamp(1-distance/radius,0,1)**.77/(1+distance/920);
    if(kind==="meteor-entry")return clamp(1-distance/radius,0,1)**.82/(1+distance/160);
    if(kind==="meteor-ground")return clamp(1-distance/radius,0,1)/(1+distance/105);
    if(kind==="meteor-impact")return clamp(1-distance/radius,0,1)**.79/(1+distance/370);
    if(kind==="meteor-debris")return clamp(1-distance/radius,0,1)**.7/(1+distance/35);
    var reference=kind==="tornado-metal"?34:kind==="lightning-breaker"?28:["crowd","water","rain","birds","plane","helicopter","rail","machinery"].includes(kind)?22:kind==="footsteps"||kind==="voice"?3:8;
    return clamp(1-distance/radius,0,1)**.6/(1+distance/reference);
  }
  function param(p,value,time,smooth){if(!p)return;if(p.setTargetAtTime)p.setTargetAtTime(value,time,smooth||.055);else p.value=value;}
  function position(node,x,y,z,time){if(node.positionX){param(node.positionX,x,time);param(node.positionY,y,time);param(node.positionZ,z,time);}else if(node.setPosition)node.setPosition(x,y,z);}
  function Sound(options){options=options||{};this.Context=options.Context||root.AudioContext||root.webkitAudioContext;this.available=!!this.Context;this.context=null;this.master=null;this.limiter=null;this.buffers=new Map();this.voices=new Map();this.effects=new Set();this.events=new Map();this.volume=options.volume==null?.55:clamp(options.volume,0,1);this.muted=!!options.muted;this.paused=true;this.disposed=false;this.lastTime=0;}
  Sound.prototype.start=function(){if(this.disposed||!this.available)return Promise.resolve(false);try{if(!this.context){var c=this.context=new this.Context({latencyHint:"interactive"});this.master=c.createGain();this.limiter=c.createDynamicsCompressor();this.limiter.threshold.value=-13;this.limiter.knee.value=14;this.limiter.ratio.value=5;this.master.connect(this.limiter);this.limiter.connect(c.destination);}this.setPaused(false);return this.context.resume().then(function(){return !this.disposed;}.bind(this)).catch(function(){return false;});}catch(ignore){this.available=false;return Promise.resolve(false);}};
  Sound.prototype.buffer=function(kind,variant,oneShot){var key=kind+"-"+variant;if(this.buffers.has(key))return this.buffers.get(key);var duration=oneShot?(ONE_SHOT_LENGTH[kind]??.38):kind.startsWith("neon-")?7.2:kind==="tornado-wind"?12:kind==="duel-score"?SCORE_PHRASE:kind===SONG||kind===REVERSE_SONG?PLAZA_PHRASE:kind==="birds"?6.6:kind==="voice"||kind==="crowd"?6.4:3.2,data=synthesize(kind,RATE,duration,variant),buffer=this.context.createBuffer(1,data.length,RATE);buffer.getChannelData(0).set(data);this.buffers.set(key,buffer);return buffer;};
  Sound.prototype.makeVoice=function(desc,oneShot){var c=this.context,source=c.createBufferSource(),gain=c.createGain(),panner=c.createPanner(),filter=c.createBiquadFilter(),variant=hash(desc.id)%3;
    source.buffer=this.buffer(desc.kind,variant,oneShot);source.loop=!oneShot;panner.panningModel="HRTF";panner.distanceModel="inverse";panner.refDistance=1;panner.rolloffFactor=0;panner.maxDistance=6000;filter.type="lowpass";filter.frequency.value=14000;gain.gain.value=0;source.connect(filter);filter.connect(gain);gain.connect(panner);panner.connect(this.master);
    var voice={source:source,gain:gain,panner:panner,filter:filter,kind:desc.kind,lastDistance:0,lastTime:0,desc:desc};source.onended=function(){this.cleanVoice(voice);}.bind(this);if(oneShot)this.effects.add(voice);
    var offset=Number.isFinite(desc.offset)?Math.max(0,desc.offset)%source.buffer.duration:(hash(desc.id)%997)/997*source.buffer.duration;
    if(!oneShot&&desc.kind.startsWith("neon-")){
      // A stem that enters earshot later joins the active WebAudio clock.
      // Frame pacing, lazy sample synthesis and camera cuts must not retime it.
      if(this.nightStart==null)this.nightStart=c.currentTime-offset;
      offset=Math.max(0,c.currentTime-this.nightStart)%source.buffer.duration;
    }
    if(oneShot&&desc.kind==="neon-cup")source.playbackRate.value=clamp(desc.pitch||1,.55,2.1);
    if(oneShot&&meteorPulse(desc.kind)){
      var physicalOffset=Number.isFinite(desc.offset)?clamp(desc.offset,0,source.buffer.duration-.01):0;
      source.playbackRate.value=clamp(desc.pitch||1,.55,2.1);
      if(panner.positionX){panner.positionX.value=desc.x;panner.positionY.value=desc.y;panner.positionZ.value=desc.z;}
      else if(panner.setPosition)panner.setPosition(desc.x,desc.y,desc.z);
      source.start(0,physicalOffset);
    }else source.start(0,oneShot?0:offset);
    return voice;
  };
  Sound.prototype.cleanVoice=function(voice){voice.source.onended=null;try{voice.source.stop();}catch(ignore){}[voice.source,voice.filter,voice.gain,voice.panner].forEach(function(n){try{n.disconnect();}catch(ignore){}});this.effects.delete(voice);};
  Sound.prototype.stopVoices=function(){this.nightStart=null;this.voices.forEach(this.cleanVoice,this);this.voices.clear();Array.from(this.effects).forEach(this.cleanVoice,this);this.events.clear();};
  Sound.prototype.setVolume=function(value){this.volume=clamp(Number(value)||0,0,1);if(this.master)param(this.master.gain,this.muted||this.paused?0:this.volume,this.context.currentTime,.025);};
  Sound.prototype.setMuted=function(value){this.muted=!!value;if(this.muted)this.stopVoices();this.setVolume(this.volume);};
  Sound.prototype.setPaused=function(value){this.paused=!!value;this.setVolume(this.volume);if(this.context){var result=this.paused?this.context.suspend():this.context.resume();if(result&&result.catch)result.catch(function(){});}};
  Sound.prototype.updateVoice=function(voice,desc,state,time){var dx=desc.x-state[0],dy=desc.y-state[1],dz=desc.z-state[2],distance=Math.hypot(dx,dy,dz),dt=time-voice.lastTime,radial=dt>.01&&dt<.25?(distance-voice.lastDistance)/dt:0,doppler=clamp(343/(343+clamp(radial,-100,100)),.74,1.28);position(voice.panner,desc.x,desc.y,desc.z,this.context.currentTime);
    var pulse=meteorPulse(desc.kind);
    var rate=clamp((desc.pitch||1)*(["car","truck","bus","rail","boat","plane","meteor-entry"].includes(desc.kind)?doppler:1),.55,2.1);param(voice.source.playbackRate,rate,this.context.currentTime,.08);param(voice.gain.gain,(desc.gain==null?.4:desc.gain)*attenuation(desc.kind,distance,desc.radius),this.context.currentTime,pulse?.004:undefined);
    var airFilter=Math.max(850,14000/(1+distance/90));
    param(voice.filter.frequency,airFilter*(1-.78*clamp(desc.muffle||0,0,1)),this.context.currentTime,pulse?.008:.12);
    voice.lastDistance=distance;voice.lastTime=time;voice.desc=desc;};
  Sound.prototype.update=function(frame){if(!this.context||this.paused||this.muted||this.disposed)return;var state=frame.state,time=frame.time==null?0:frame.time,c=this.context,listener=c.listener;position(listener,state[0],state[1],state[2],c.currentTime);var yaw=state[3]||0,pitch=state[4]||0,fx=Math.sin(yaw)*Math.cos(pitch),fy=Math.sin(pitch),fz=-Math.cos(yaw)*Math.cos(pitch);
    if(listener.forwardX){param(listener.forwardX,fx,c.currentTime);param(listener.forwardY,fy,c.currentTime);param(listener.forwardZ,fz,c.currentTime);param(listener.upX,0,c.currentTime);param(listener.upY,1,c.currentTime);param(listener.upZ,0,c.currentTime);}else if(listener.setOrientation)listener.setOrientation(fx,fy,fz,0,1,0);
    // A short return can cut the call mid-syllable. End only this crossing's
    // one-shots when the camera is handed back to the pedestrian.
    for(const effect of this.effects){
      const visit=effect.desc.riverVisit;
      if(visit!=null&&visit!==frame.vehicle?.riverClerk?.visit)this.cleanVoice(effect);
    }
    var sounds=(frame.audio||[]).slice(0,23),wind={id:"flight-wind",kind:"wind",x:state[0],y:state[1],z:state[2],gain:.04+Math.min(.21,Math.abs(state[6]||0)*.001)+Math.min(.03,state[1]*.00007),radius:1};sounds.push(wind);var wanted=new Set();
    if(this.nightStart!=null&&!sounds.some(function(s){return !s.oneShot&&s.kind?.startsWith("neon-");}))this.nightStart=null;
    sounds.forEach(function(desc){if(!KINDS.includes(desc.kind))return;var key=desc.id+"/"+desc.kind;if(desc.oneShot){if(this.events.get(key+"/event")!==desc.event){var effect=this.makeVoice(desc,true);this.updateVoice(effect,desc,state,time);this.events.set(key+"/event",desc.event);}return;}wanted.add(key);var voice=this.voices.get(key);if(!voice){voice=this.makeVoice(desc,false);this.voices.set(key,voice);}this.updateVoice(voice,desc,state,time);
      if(desc.horn&&!this.events.get(key+"/horn")){var effect=this.makeVoice(Object.assign({},desc,{kind:"horn"}),true);this.updateVoice(effect,Object.assign({},desc,{kind:"horn",gain:.5,pitch:1}),state,time);}this.events.set(key+"/horn",!!desc.horn);
      if(desc.braking&&!this.events.get(key+"/brake")&&desc.speed>2){var brake=this.makeVoice(Object.assign({},desc,{kind:"brake"}),true);this.updateVoice(brake,Object.assign({},desc,{kind:"brake",gain:.32,pitch:1}),state,time);}this.events.set(key+"/brake",!!desc.braking);
      if(desc.doors&&!this.events.get(key+"/door")){var door=this.makeVoice(Object.assign({},desc,{kind:"door"}),true);this.updateVoice(door,Object.assign({},desc,{kind:"door",gain:.28,pitch:1}),state,time);}this.events.set(key+"/door",!!desc.doors);
    },this);
    this.voices.forEach(function(voice,key){if(!wanted.has(key)){this.cleanVoice(voice);this.voices.delete(key);this.events.delete(key+"/horn");this.events.delete(key+"/brake");this.events.delete(key+"/door");}},this);this.lastTime=time;
  };
  Sound.prototype.dispose=function(){if(this.disposed)return;this.disposed=true;this.stopVoices();this.buffers.clear();if(this.master)this.master.disconnect();if(this.limiter)this.limiter.disconnect();if(this.context){var result=this.context.close();if(result&&result.catch)result.catch(function(){});}this.context=null;this.master=null;this.limiter=null;};
  return Object.freeze({Sound:Sound,synthesize:synthesize,attenuation:attenuation,KINDS:KINDS,RATE:RATE});
});
