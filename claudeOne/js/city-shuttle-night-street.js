/* Worker adapter for the optional walk-up performances. Story intents are
 * accepted only at the live player's position. The message carries no score,
 * time, alleged player pose, destination coordinates or quest progress. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-night-lot"):root.CityShuttleNightLot,
    node?require("./city-shuttle-night-cast"):root.CityShuttleNightCast,
    node?require("./city-shuttle-night-story"):root.CityShuttleNightStory,
    node?require("./city-shuttle-night-procession"):root.CityShuttleNightProcession);
  if(node)module.exports=api;
  if(root)root.CityShuttleNightStreet=api;
})(typeof window!=="undefined"?window:globalThis,function(N,Cast,Story,Procession){
  "use strict";
  const waitAt=p=>p&&Math.hypot(p.x-N.SPAWN.x,p.z-N.SPAWN.z)<4;
  function create({ledger,seed,clear,reach,ground}={}){
    const story=Story.create({ledger,seed}),track=Procession.create();
    let serial=0,ticket="",last=null,take=null;
    function invalidate(){
      serial++;
      last=take=null;ticket="";
    }
    function update({dt,time,eye,clock,rain,aspect,reduced,player,busy}){
      const near=Cast.inStreet(player),at=near?N.nearby(player,reach):"";
      const street=Cast.active(eye),program=Cast.schedule(clock.minutes),before=story.view().world;
      let context={time,eye,program,rain,aspect,reduced,observer:player,clear,world:before};
      let cast=street?Cast.ensemble(context):null;
      const view=story.update({dt,clock,at,near,rain,crowd:cast?.people.length||0,busy});
      if(cast&&before.nightOrdinal!==view.world.nightOrdinal){
        context={...context,world:view.world};
        cast=Cast.ensemble(context);
      }
      const key=near&&!busy?[at,view.title,view.e,view.f,view.world.focus,view.world.stage,program.service].join("/"):null;
      if(ticket!==key){serial++;ticket=key;}
      if(!near||busy)last=null;
      else{
        const {world}=view;
        const stage=world.stage;
        const wait=!world.focus&&(at||waitAt(player))?program.service?720:1260:null;
        // Suggestions are local and optional. A temporary performance never
        // overwrites an explicitly selected map pin or changes the tracked job.
        const target=view.target||(!stage?"screen":"");
        last={...view,target,marker:N.NODES[target]||null,serial,wait,
          phase:program.phase,live:program.service,minutes:clock.minutes};
      }
      take=story.takeLedger();
      const motion=track.update({...context,cast,world:view.world,dt,ground,reach});
      if(!cast)return null;
      const people=motion.people.length?[
        ...cast.people.filter(p=>!motion.replaceIds.has(p.id)),...motion.people
      ]:cast.people;
      const state={...context,cast:{...cast,people},world:view.world};
      return (b,audio)=>{
        const stats=Cast.draw(b,audio,state,reach);
        motion.draw(b,audio);
        stats.procession={mode:motion.mode,stamp:motion.stamp,cast:motion.cast,
          travelling:motion.travelling,outside:motion.outside,arrived:motion.arrived};
        return stats;
      };
    }
    function act(message,player){
      if(!last||!Cast.inStreet(player)||message.serial!==serial||last.at!==message.at||
        N.nearby(player,reach)!==last.at)return false;
      if(message.key==="wait"){
        if(last.wait==null||!last.at&&!waitAt(player))return false;
        const minute=last.wait;
        invalidate();
        return {minute};
      }
      if(!["E","F"].includes(message.key)||!story.act(message.key,last.at))return false;
      invalidate();
      return {ledger:story.takeLedger()};
    }
    function drain(){
      const out=take;take=null;
      return out;
    }
    return Object.freeze({update,act,invalidate,drain,view:()=>last});
  }
  return Object.freeze({create});
});
