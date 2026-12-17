/* Local conversations and tasks anchored to accessible places in the city. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleInteractions=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var FIRST_TASK="ferry-fish-scale",VENDOR="ferry-fish-vendor",SCALE="ferry-fish-scale-tray";
  var CLOSE={id:"close",label:"结束对话"};
  var TARGETS=[
    {id:VENDOR,kind:"person",label:"和鱼档老板交谈",speaker:"渡口村鱼档老板",zone:{x:-853.148,y:2.018,z:532.8},reach:1.72,
      actorId:"ferry-village-parcel-3-0-0-vendor",taskId:FIRST_TASK,
      entry:{accept:"greeting",inspect:"reminder",report:"report",done:"completed"}},
    {id:SCALE,kind:"object",label:"查看隔壁鱼档的秤盘",speaker:"隔壁鱼档的秤盘",zone:{x:-830.06,y:2.018,z:532.8},reach:1.59,
      objectId:"metro/ferry-village/stall-1-scale-tray",taskId:FIRST_TASK,
      entry:{accept:"look",inspect:"inspect",report:"checked",done:"checked"}}
  ];
  var TASKS=[{id:FIRST_TASK,title:"看一眼隔壁鱼档的秤",steps:[
    {id:"accept",status:"available",targetId:VENDOR,instruction:"在渡口村滨江夹巷询问鱼档老板。"},
    {id:"inspect",status:"active",targetId:SCALE,instruction:"沿巷子往东走，到对面下一家鱼档查看空秤盘。"},
    {id:"report",status:"active",targetId:VENDOR,instruction:"回去告诉鱼档老板，你看到秤盘是空的。"},
    {id:"done",status:"complete",instruction:"已把秤盘的情况告诉鱼档老板。"}
  ]}];
  var NODES={
    greeting:{text:"这会儿忙着理鱼。你经过隔壁档口的话，能帮我看看秤盘空着没有？等下收货要用那台秤。",
      choices:[{id:"ask-where",label:"隔壁鱼档在哪？",next:"directions"},
        {id:"accept",label:"我去看看",advance:"accept",next:"accepted"},CLOSE]},
    directions:{text:"顺着巷子往东，二十多米，对面摆着三盘鱼的就是。秤盘在案台东边。",
      choices:[{id:"accept",label:"我去看看",advance:"accept",next:"accepted"},CLOSE]},
    accepted:{text:"多谢。看看就行，秤盘不用动。",choices:[CLOSE]},
    reminder:{text:"往东走一点，在对面下一家鱼档的案台边。看完再告诉我。",choices:[CLOSE]},
    look:{text:"档口的案台边有一只金属秤盘，上面空着。",choices:[{id:"close",label:"收起观察"}]},
    inspect:{text:"盘面露着，中间和四角都没放货，可以把情况告诉老板。",
      choices:[{id:"inspect",label:"记下：秤盘是空的",advance:"inspect",next:"checked"},{id:"close",label:"收起观察"}]},
    checked:{text:"秤盘上没有货物。",choices:[{id:"close",label:"收起观察"}]},
    report:{text:"回来啦？隔壁的秤盘能用吗？",
      choices:[{id:"report",label:"秤盘是空的",advance:"report",next:"completed"},CLOSE]},
    completed:{text:"那就好，等收货的人来就能直接上秤。谢谢你特地跑这一趟。",choices:[CLOSE]}
  };

  function byId(items,id){return items.find(function(item){return item.id===id;});}
  function position(player){
    if(!player)return null;
    var p=Array.isArray(player)?{x:player[0],y:player[1],z:player[2]}:player;
    return [p.x,p.y,p.z].every(Number.isFinite)?p:null;
  }
  function distanceTo(zone,p){
    if(!zone||!p||Math.abs(p.y-zone.y)>.92)return Infinity;
    return Math.hypot(p.x-zone.x,p.z-zone.z);
  }
  function reachable(target,zone,p,context){
    var distance=distanceTo(zone,p);
    return distance<=target.reach&&(!target.requiresSight||context.canReach?.(p,zone))?distance:Infinity;
  }
  function targetSnapshot(target,zone,distance,step){
    return {id:target.id,label:target.labels?.[step?.id]||target.label,kind:target.kind,distance:distance,position:{...zone},
      actorId:target.actorId||null,objectId:target.objectId||null};
  }

  class QuestRegistry {
    constructor(){
      // The stock story is registered the same way as district content packs.
      this.packs=new Map([["city-start",{tasks:TASKS,targets:TARGETS,nodes:NODES}]]);
    }
    set(key,pack){
      if(typeof key!=="string"||!key||key==="city-start"||!pack||typeof pack!=="object")
        throw new TypeError("街坊任务登记缺少有效名称或数据");
      this.packs.set(key,pack);
      return this;
    }
    delete(key){return key!=="city-start"&&this.packs.delete(key);}
    compile(){
      var tasks=new Map(),targets=new Map(),nodes=Object.create(null);
      function insert(dest,entries,kind,pack){
        for(var entry of entries||[]){
          if(typeof entry?.id!=="string"||!entry.id||dest.has(entry.id))
            throw new Error("街坊"+kind+" ID 重复或无效："+pack+"/"+entry?.id);
          dest.set(entry.id,entry);
        }
      }
      for(var [id,pack] of this.packs){
        insert(tasks,pack.tasks,"任务",id);
        insert(targets,pack.targets,"地点",id);
        for(var [key,node] of Object.entries(pack.nodes||{})){
          if(Object.hasOwn(nodes,key))throw new Error("街坊对话 ID 重复："+id+"/"+key);
          nodes[key]=node;
        }
      }
      return {tasks,targets,nodes};
    }
  }
  function createSession(content){
    var registry=content instanceof QuestRegistry?content:new QuestRegistry();
    if(Array.isArray(content))content.forEach(function(pack,i){registry.set("district-"+i,pack);});
    var catalog=registry.compile(),taskById=catalog.tasks,targetById=catalog.targets,nodes=catalog.nodes;
    var tasks=Array.from(taskById.values()),targets=Array.from(targetById.values());
    var progress=new Map(tasks.map(function(task){return [task.id,0];}));
    var residentNames=new Map(targets.filter(function(target){return target.kind==="person"&&target.speaker;})
      .map(function(target){return [target.actorId||target.id,target.speaker];}));
    var baselines=new Map(),startedAt=new Map(),outcomes=new Map(),dialogue=null,tracked=null;

    function stepFor(task){return task?task.steps[progress.get(task.id)]:null;}
    function stepTarget(task,step){return step?.targetsByChoice?.[outcomes.get(task?.id)?.selection]||step?.targetId;}
    function seconds(id,time){
      return Number.isFinite(time)?Math.max(0,time-(startedAt.get(id)??time)):0;
    }
    function contextFor(task,context){
      if(!task)return context;
      var baseline=baselines.get(task.id);
      var scope={...context,elapsed:seconds(task.id,context.time)};
      if(context.driven)scope.driven=function(id){return context.driven(id)-(id===baseline?.id?baseline.meters:0);};
      return scope;
    }
    function resolve(target,context){
      var task=taskById.get(target.taskId),step=stepFor(task),scope=contextFor(task,context);
      if(step?.targetsByChoice&&Object.values(step.targetsByChoice).includes(target.id)&&target.id!==stepTarget(task,step))return null;
      var entry=typeof target.entry==="string"?target.entry:target.entry[step?.id||"idle"];
      var zone=target.locate?target.locate(scope,step):target.zone;
      return entry&&zone?{target:target,zone:zone,entry:entry,task:task,step:step,scope:scope}:null;
    }
    function advance(task,context){
      var index=progress.get(task.id),current=task.steps[index],next=task.steps[index+1];
      if(!next)return false;
      progress.set(task.id,index+1);
      if(Number.isFinite(context.time))startedAt.set(task.id,context.time);
      if(next.vehicleId&&next.vehicleId!==current.vehicleId)
        baselines.set(task.id,{id:next.vehicleId,meters:context.driven?.(next.vehicleId)||0});
      if(current.status==="available")tracked=task.id;
      return true;
    }
    function tick(context={}){
      for(var task of tasks){
        var step=stepFor(task);
        if(step.advanceWhen?.(contextFor(task,context),step))advance(task,context);
      }
    }

    function nearby(player,context={}){
      var p=position(player),closest=null,best=Infinity;
      for(var target of targets){
        var resolved=resolve(target,context);
        if(!resolved)continue;
        var distance=reachable(target,resolved.zone,p,context);
        if(distance<best){closest=resolved;best=distance;}
      }
      return closest?targetSnapshot(closest.target,closest.zone,best,closest.step):null;
    }

    function getTask(task,context){
      var step=stepFor(task),targetId=stepTarget(task,step),target=targetById.get(targetId),scope=contextFor(task,context);
      var zone=step.marker|| (target?.locate?target.locate(scope,step):target?.zone);
      return {id:task.id,title:task.title,status:step.status,step:step.id,instruction:step.instruction,
        targetId:targetId||null,target:zone?{...zone}:null};
    }

    function dialogueReach(target,resolved,p,context){
      var valid=!!resolved&&Number.isFinite(reachable(target,resolved.zone,p,context));
      // Opted-in workstations discard the tentative choice on real departure.
      // A null player during a cutscene is not evidence that they walked away.
      if(!valid&&p&&target.dismissOnLeave)dialogue=null;
      return valid;
    }

    function getDialogue(player,context){
      if(!dialogue)return null;
      var target=dialogue.target,resolved=resolve(target,context),node=nodes[dialogue.node];
      if(!resolved||player!==undefined&&!dialogueReach(target,resolved,position(player),context))return null;
      return {targetId:target.id,speaker:target.speaker,text:node.text,
        choices:node.choices.map(function(choice){
          var item={id:choice.id,label:choice.label};
          if(choice.allowed&&!choice.allowed(resolved.scope,position(player),resolved.step)){
            item.disabled=true;item.reason=choice.unavailable||"当前条件未满足";
          }
          return item;
        })};
    }

    function snapshot(player,context={}){
      var journal=tasks.map(function(task){return getTask(task,context);});
      var task=byId(journal,tracked)||journal.find(function(item){return item.status==="active";})||journal[0]||null;
      return {nearby:nearby(player,context),dialogue:getDialogue(player,context),task:task,tasks:journal,trackedTaskId:tracked};
    }

    function track(id,player,context){
      var task=taskById.get(id);
      if(!task||stepFor(task).status==="complete")return null;
      tracked=id;
      return snapshot(player,context);
    }
    function interact(player,targetId,context={}){
      var match=nearby(player,context);
      if(!match||targetId!=null&&targetId!==match.id)return null;
      var target=targetById.get(match.id);
      dialogue={target:target,node:resolve(target,context).entry};
      return snapshot(player,context);
    }

    function dismiss(player,context){dialogue=null;return snapshot(player,context);}

    function respond(actionId,player,context={}){
      if(!dialogue)return null;
      var target=dialogue.target,choice=byId(nodes[dialogue.node].choices,actionId);
      if(!choice)return null;
      if(choice.id==="close")return dismiss(player,context);
      var resolved=resolve(target,context),p=position(player);
      if(!dialogueReach(target,resolved,p,context)||
        choice.allowed&&!choice.allowed(resolved.scope,p,resolved.step))return null;
      if(choice.advance){
        if(resolved.step?.id!==choice.advance||stepTarget(resolved.task,resolved.step)!==target.id||!advance(resolved.task,context))return null;
        if(choice.selection!==undefined){
          var previous=outcomes.get(resolved.task.id);
          outcomes.set(resolved.task.id,Object.freeze({selection:choice.selection,run:(previous?.run||0)+1}));
        }
      }else if(choice.restart){
        var task=resolved.task;
        if(!task||resolved.step.status!=="complete"||task.restartAt!==choice.restart)return null;
        var start=task.steps.findIndex(function(step){return step.id===task.restartAt&&step.targetId===target.id;});
        if(start<0)return null;
        progress.set(task.id,start);
        startedAt.set(task.id,context.time);
        tracked=task.id;
      }
      dialogue=choice.next?{target:target,node:choice.next}:null;
      return snapshot(player,context);
    }

    return Object.freeze({nearby:nearby,interact:interact,respond:respond,dismiss:dismiss,snapshot:snapshot,dialogueAt:getDialogue,track:track,tick:tick,seconds:seconds,
      residentName:function(id){return residentNames.get(id);},
      outcome:function(id){return outcomes.get(id)||null;},
      step:function(id){return stepFor(taskById.get(id))?.id||null;}});
  }

  return Object.freeze({createSession:createSession,QuestRegistry:QuestRegistry});
});
