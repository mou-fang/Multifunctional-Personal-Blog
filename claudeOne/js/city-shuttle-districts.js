/* A district's authored polygons stay in City; only its art/economy classification lives here. */
(function(host,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-city.js"):host.CityShuttleCity);
  if(node)module.exports=api;
  else host.CityShuttleDistricts=api;
})(typeof self!=="undefined"?self:globalThis,function(City){
  "use strict";
  const all=[
    ["cbd","天际线与名流区",.95,"#ffad42",/^(pudong|bronze-court|shallow-bay-|financial-quay|golden-court|silver-terraces|silver-shift)/],
    ["warren","旧城与城寨",.1,"#ff7d70",/^(oldtown|rongqiao|tangxi|ferry-village|loom-court|nancang|litchi|shijing|shidong|shiqu|dieyan|linen|banyan|short-crossing)/],
    ["arcade","滨江打卡街",.7,"#f87bb0",/^(huacheng|raffles)/],
    ["garden","北城花园与宅邸",.8,"#96cf58",/^(civic|qing-cape-villa)/],
    ["port","东港工业带",.25,"#a592eb",/^(harbor|dock-village|west-701)/],
    ["wild","青岬山海",.44,"#5ecd93",/^(qing-cape|woodland|tide-cape|volcano|park|wetland)/],
    ["icey","艾希城",.58,"#5dd9e8",/^icey-/],
    ["terminal","西湾空港与轨道",.65,"#9faff4",/^(airport|rail)/]
  ].map(([id,name,prosperityScore,color,pattern])=>Object.freeze({id,name,prosperityScore,color,pattern}));
  const byId=id=>all.find(item=>item.id===id||item.pattern.test(id))||null;
  class DistrictRegistry {
    constructor(districts){
      this.areas=[];
      // City.district() prioritises named courts over their parent neighbourhoods.
      for(const area of districts){
        const data=byId(area.id);
        if(data)for(const box of area.regions||[area.bounds])this.areas.push({box,data});
      }
    }
    at(x,z){
      let closest=null,dist=Infinity;
      for(const {box:b,data} of this.areas){
        const dx=Math.max(0,b[0]-x,x-b[1]),dz=Math.max(0,b[2]-z,z-b[3]);
        if(!dx&&!dz)return data;
        const d=dx*dx+dz*dz;
        if(d<dist){dist=d;closest=data;}
      }
      // Shoreline/off-grid scenery inherits the nearest land character, not an invented district.
      return closest||all[5];
    }
  }
  const districts=new DistrictRegistry(City.DISTRICTS);
  return Object.freeze({DistrictRegistry,at:(x,z)=>districts.at(x,z),byId,all:Object.freeze(all)});
});
