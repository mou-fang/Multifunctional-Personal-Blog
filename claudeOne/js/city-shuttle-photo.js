/* Print a postcard from the pixels of the just-rendered city frame. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttlePhoto=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var STOCK="#edf6fe",INK="#102444",BLUE="#245baa",RULE="#91b2dc";
  var FONT='"Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif';
  var MAX_IMAGE_WIDTH=1104,MAX_IMAGE_HEIGHT=1400;

  function shotName(shot){return shot?.selection==="portrait"?"特写":"全景";}
  function filename(shot){return (shot?.kind==="port-shift"?"东港-北岸交班照":shot?.kind==="barber"?"石渠坊-榕桥理髮":"艾希城-自由补丁像")+"-"+shotName(shot)+".png";}

  function captionLines(ctx,text,width){
    var lines=[],line="";
    for(var character of Array.from(text).slice(0,180)){
      if(line&&ctx.measureText(line+character).width>width){
        lines.push(line.trimEnd());
        line=character.trimStart();
      }else line+=character;
    }
    if(line)lines.push(line);
    if(lines.length>3){
      lines.length=3;
      while(lines[2]&&ctx.measureText(lines[2]+"…").width>width)lines[2]=lines[2].slice(0,-1);
      lines[2]+="…";
    }
    return lines;
  }

  function compose(canvas,shot){
    if(!(canvas?.width>0&&canvas.height>0))return null;
    var scale=Math.min(1,MAX_IMAGE_WIDTH/canvas.width,MAX_IMAGE_HEIGHT/canvas.height);
    var width=Math.max(1,Math.round(canvas.width*scale)),height=Math.max(1,Math.round(canvas.height*scale));
    var card=canvas.ownerDocument.createElement("canvas");
    var ctx=card.getContext("2d",{alpha:false});
    if(!ctx)return null;

    var unit=Math.max(.5,width/MAX_IMAGE_WIDTH);
    var pad=Math.round(48*unit),header=Math.round(88*unit),lineHeight=Math.round(32*unit);
    var title=String(shot?.title||"自由补丁像").trim(),caption=String(shot?.caption||"").trim().replace(/\s+/g," ");
    var stampWidth=Math.round(Math.min(112*unit,width*.22));
    var textWidth=Math.max(1,width-stampWidth-Math.round(22*unit));
    var captionFont="500 "+Math.round(23*unit)+"px "+FONT;
    ctx.font=captionFont;
    var lines=captionLines(ctx,caption,textWidth);
    var footer=Math.round(106*unit)+lineHeight*lines.length;
    card.width=width+pad*2;
    card.height=header+height+footer;

    ctx.fillStyle=STOCK;
    ctx.fillRect(0,0,card.width,card.height);
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality="high";
    // Copy before returning to the browser, while the WebGL drawing buffer is readable.
    ctx.drawImage(canvas,0,0,canvas.width,canvas.height,pad,header,width,height);
    ctx.strokeStyle=RULE;
    ctx.lineWidth=Math.max(1,2*unit);
    ctx.strokeRect(pad,header,width,height);

    ctx.textBaseline="middle";
    ctx.fillStyle=INK;
    ctx.font="700 "+Math.round(25*unit)+"px "+FONT;
    ctx.fillText(shot?.kind==="port-shift"?"东港 · 北岸交班":shot?.kind==="barber"?"石渠坊 · 榕桥理髮":"艾希城 · 创作广场",pad,header*.48,width*.67);
    ctx.textAlign="right";
    ctx.fillStyle=BLUE;
    ctx.font="600 "+Math.round(22*unit)+"px "+FONT;
    ctx.fillText(shotName(shot)+"明信片",pad+width,header*.48,width*.32);

    var bottom=header+height;
    ctx.textAlign="left";
    ctx.fillStyle=INK;
    ctx.font="700 "+Math.round(44*unit)+"px "+FONT;
    ctx.fillText(title,pad,bottom+Math.round(53*unit),textWidth);
    ctx.fillStyle=BLUE;
    ctx.font=captionFont;
    lines.forEach(function(line,index){
      ctx.fillText(line,pad,bottom+Math.round(98*unit)+lineHeight*index,textWidth);
    });

    var stampLeft=pad+width-stampWidth,stampTop=bottom+Math.round(26*unit),stampHeight=Math.round(62*unit);
    ctx.strokeStyle=RULE;
    ctx.setLineDash([4*unit,3*unit]);
    ctx.strokeRect(stampLeft,stampTop,stampWidth,stampHeight);
    ctx.setLineDash([]);
    ctx.fillStyle=BLUE;
    ctx.textAlign="center";
    ctx.font="700 "+Math.round(24*unit)+"px "+FONT;
    ctx.fillText(shotName(shot),stampLeft+stampWidth*.5,stampTop+stampHeight*.53,stampWidth*.75);
    return card;
  }

  function capture(canvas,shot,callback){
    var settled=false;
    function finish(blob){
      if(settled)return;
      settled=true;
      callback(blob||null);
    }
    try{
      var card=compose(canvas,shot);
      if(card)card.toBlob(finish,"image/png");else finish(null);
    }catch(error){
      if(settled)throw error;
      finish(null);
    }
  }

  // Call synchronously after drawing the WebGL frame. This copies only the
  // game canvas, never the DOM or interface surrounding it.
  function thumbnail(canvas,w,h){
    if(!canvas||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>256)return "";
    try{
      var tiny=canvas.ownerDocument.createElement("canvas");
      tiny.width=w;tiny.height=h;
      var c=tiny.getContext("2d",{alpha:false,willReadFrequently:true});
      if(!c||!canvas.width||!canvas.height)return "";
      var scale=Math.min(w/canvas.width,h/canvas.height),cw=canvas.width*scale,ch=canvas.height*scale;
      c.fillStyle="#111d1b";c.fillRect(0,0,w,h);
      c.drawImage(canvas,0,0,canvas.width,canvas.height,(w-cw)/2,(h-ch)/2,cw,ch);
      var d=c.getImageData(0,0,w,h).data,result="";
      for(var i=0;i<d.length;i++)if(i%4!==3)result+=d[i].toString(16).padStart(2,"0");
      return result;
    }catch(_e){return "";}
  }
  return Object.freeze({capture:capture,filename:filename,thumbnail:thumbnail});
});
