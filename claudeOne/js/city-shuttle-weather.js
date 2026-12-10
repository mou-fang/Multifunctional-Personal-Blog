/* Weather fronts move through the city on its civil clock. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-lighting"):root.CityShuttleLighting);
  if(node)module.exports=api;
  if(root)root.CityShuttleWeather=api;
})(typeof window!=="undefined"?window:globalThis,function(Lighting){
  "use strict";
  var MODES=Object.freeze({auto:"自然天气",clear:"晴天",light:"小雨",rain:"中雨",heavy:"大雨",storm:"特大暴雨",
    flurry:"小雪",snow:"中雪","heavy-snow":"大雪",blizzard:"暴雪",hail:"冰雹","giant-hail":"超大冰雹",
    thunder:"连雷暴",heatwave:"极端热浪",aurora:"极光"});
  var LEVELS={clear:0,light:.24,rain:.49,heavy:.73,storm:1,thunder:.60};
  var SNOW_LEVELS={flurry:.24,snow:.49,"heavy-snow":.74,blizzard:1};
  var CYCLE=Lighting.CYCLE_SECONDS;
  var FRONTS=[
    [0,0],[108,0],[124,.29],[160,.50],[187,.54],[220,0],
    [492,0],[520,.43],[557,.82],[593,1],[629,.86],[673,0],[CYCLE,0]
  ];
  var WINTER_FRONT=[[0,0],[840,0],[877,.27],[908,.46],[951,.72],[987,.91],[1031,.44],[1072,0],[CYCLE,0]];
  var HEAT_FRONT=[[0,0],[251,0],[282,.39],[322,.78],[372,1],[414,.76],[459,0],[CYCLE,0]];
  var AURORA_MINUTE=1275;
  var AURORA_FRONT=[[0,0],[706,0],[732,.45],[761,.96],[791,1],[817,.40],[837,0],[CYCLE,0]];
  var HAIL_FRONT=[[0,0],[548,0],[557,.23],[565,.79],[572,1],[590,.93],[603,.54],[619,0],[CYCLE,0]];
  var HAIL_CLOUD=[[0,0],[528,0],[540,.44],[553,.81],[568,1],[603,.92],[627,.22],[639,0],[CYCLE,0]];
  var THUNDER_FRONT=[[0,0],[468,0],[489,.37],[503,.91],[524,.75],[545,0],[CYCLE,0]];
  function mode(value){return Object.hasOwn(MODES,value)?value:"auto";}
  function clamp(x){return Math.min(1,Math.max(0,x));}
  function blend(a,b,t){return a+(b-a)*t;}
  function forecast(now,front){
    front=front||FRONTS;
    var time=(now%CYCLE+CYCLE)%CYCLE;
    for(var i=1;i<front.length;i++){
      var [to,b]=front[i];
      if(time<to){
        var [from,a]=front[i-1],s=(time-from)/(to-from);
        return blend(a,b,s*s*(3-2*s));
      }
    }
    return 0;
  }
  function label(rain,snow,heat,aurora,hail,hailWarning){
    if(hail>.68)return MODES["giant-hail"];
    if(hail>.085)return MODES.hail;
    if(hailWarning)return "冰雹预警";
    if(aurora>.085&&aurora>Math.max(rain,snow,heat||0))return MODES.aurora;
    if(heat>.055&&heat>Math.max(rain,snow))return heat>.66?MODES.heatwave:"闷热";
    if(snow>.055&&snow>=rain)return snow>.89?MODES.blizzard:snow>.63?MODES["heavy-snow"]:snow>.35?MODES.snow:MODES.flurry;
    return rain>.89?MODES.storm:rain>.62?MODES.heavy:rain>.36?MODES.rain:rain>.055?MODES.light:MODES.clear;
  }
  function Weather(){
    this.time=0;
    this.mode="auto";
    this.rain=0;
    this.wetness=0;
    this.snow=0;
    this.snowCover=0;
    this.heat=0;
    this.aurora=0;
    this.hail=0;
    this.hailCloud=0;
    this.hailCover=0;
  }
  Weather.prototype.update=function(time,requested,clockTime){
    if(!Number.isFinite(time))time=this.time;
    var dt=Math.min(.15,Math.max(0,time-this.time)),selection=mode(requested);
    var ambientTime=clockTime??time;
    var hailGoal=selection==="auto"?forecast(ambientTime,HAIL_FRONT):
      selection==="giant-hail"?1:selection==="hail"?.45:0;
    var cloudGoal=selection==="auto"?forecast(ambientTime,HAIL_CLOUD):hailGoal>0?.64+.36*hailGoal:0;
    var thunder=selection==="auto"?forecast(ambientTime,THUNDER_FRONT):selection==="thunder"?1:0;
    var target=selection==="auto"?forecast(ambientTime)*(1-.48*hailGoal):
      hailGoal>0?.30-.045*hailGoal:LEVELS[selection]||0;
    var snowGoal=selection==="auto"?forecast(ambientTime,WINTER_FRONT):SNOW_LEVELS[selection]||0;
    var heatGoal=selection==="auto"?forecast(ambientTime,HEAT_FRONT):selection==="heatwave"?1:0;
    var auroraGoal=selection==="auto"?forecast(ambientTime,AURORA_FRONT):selection==="aurora"?1:0;
    if(auroraGoal>0)auroraGoal*=Lighting.sample("auto",ambientTime).weights[2];
    if(!dt&&selection!==this.mode){
      this.rain=target;this.snow=snowGoal;this.heat=heatGoal;this.aurora=auroraGoal;
      this.hail=hailGoal;this.hailCloud=cloudGoal;
    }
    else{
      this.rain=blend(this.rain,target,1-Math.exp(-dt/(target>this.rain?1.9:2.5)));
      this.snow=blend(this.snow,snowGoal,1-Math.exp(-dt/(snowGoal>this.snow?2.4:3.6)));
      this.heat=blend(this.heat,heatGoal,1-Math.exp(-dt/(heatGoal>this.heat?1.7:2.5)));
      this.aurora=blend(this.aurora,auroraGoal,1-Math.exp(-dt/(auroraGoal>this.aurora?3.7:5.1)));
      this.hail=blend(this.hail,hailGoal,1-Math.exp(-dt/(hailGoal>this.hail?2.3:3.4)));
      this.hailCloud=blend(this.hailCloud,cloudGoal,1-Math.exp(-dt/(cloudGoal>this.hailCloud?1.45:6.1)));
    }
    if(this.rain<.001&&target===0)this.rain=0;
    if(this.snow<.001&&snowGoal===0)this.snow=0;
    if(this.heat<.001&&heatGoal===0)this.heat=0;
    if(this.aurora<.001&&auroraGoal===0)this.aurora=0;
    if(this.hail<.001&&!hailGoal)this.hail=0;
    if(this.hailCloud<.001&&!cloudGoal)this.hailCloud=0;
    var iceTarget=Math.min(.92,this.hail*.94),previousIce=this.hailCover;
    this.hailCover=blend(this.hailCover,iceTarget,1-Math.exp(-dt/(iceTarget>this.hailCover?8:14)));
    if(this.hailCover<.001&&!iceTarget)this.hailCover=0;
    var accumulation=Math.min(1,this.snow*1.48);
    var formerCover=this.snowCover;
    var thaw=46/(1+this.heat*2.35);
    this.snowCover=blend(this.snowCover,accumulation,1-Math.exp(-dt/(accumulation>this.snowCover?12:this.rain>.25?12:thaw)));
    if(this.snowCover<.001&&!accumulation)this.snowCover=0;
    var melt=dt?(formerCover-this.snowCover)/dt:0;
    var iceMelt=dt?Math.max(0,previousIce-this.hailCover)/dt:0;
    var water=clamp(this.rain*1.55+this.hail*.31+Math.max(0,melt)*30+iceMelt*9);
    this.wetness=blend(this.wetness,water,1-Math.exp(-dt/(water>this.wetness?6.7:33/(1+this.heat*1.4))));
    if(this.wetness<.001&&!water)this.wetness=0;
    this.mode=selection;
    this.time=time;
    var gust=.81+.14*Math.sin(time*.56)+.05*Math.sin(time*1.37);
    var wind=blend(.13,.93,Math.max(this.rain,this.snow*.92,this.hail*.98,this.hailCloud*.72))*gust;
    var dayStep=(ambientTime%CYCLE+CYCLE)%CYCLE;
    var hailWarning=selection==="auto"&&dayStep>=535&&dayStep<553&&this.hail<.16;
    return {mode:selection,rain:this.rain,wetness:this.wetness,snow:this.snow,snowCover:this.snowCover,heat:this.heat,aurora:this.aurora,
      hail:this.hail,hailCloud:this.hailCloud,hailCover:this.hailCover,hailWarning:hailWarning,thunder:thunder,
      label:selection==="thunder"?MODES.thunder:label(this.rain,this.snow,this.heat,this.aurora,this.hail,hailWarning),
      wind:[wind*Math.cos(time*.014+.63),wind*Math.sin(time*.014+.63)]};
  };
  return Object.freeze({MODES:MODES,AURORA_MINUTE:AURORA_MINUTE,mode:mode,forecast:forecast,label:label,Controller:Weather});
});
