/* Near-camera skinning for the residents posed by the simulation worker. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttlePeople=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var BUNDLE="/libs/city-shuttle-people-20261110/",STRIDE=24;
  var OUTFITS=["casual","sleeved","woman","skirt","apron","elder","child"];
  // The packet contains points in the same order as the rest skeleton in the mesh pack.
  var BONES=[[0,1],[1,2],[2,3],[3,4],[5,6],[6,7],[7,8],[9,10],[10,11],[11,12],
    [13,14],[14,15],[15,16],[17,18],[18,19],[19,20]];
  var POINTS=21;
  var VERTEX=`#version 300 es
    precision highp float;
    precision highp int;
    layout(location=0) in vec3 vertex;
    layout(location=1) in vec3 surfaceNormal;
    layout(location=2) in vec2 texcoord;
    layout(location=3) in uvec4 joints;
    layout(location=4) in vec4 weights;
    layout(location=5) in uvec2 layers;
    uniform mat4 bones[16];
    uniform vec3 palette[6];
    uniform vec3 shoeTint;
    uniform vec3 crouchCloth;
    uniform vec3 eye;
    uniform mat3 view;
    uniform vec2 lens;
    #ifdef ACTOR_SHADOW
    uniform vec3 shadowAnchor;
    uniform mat3 sunView;
    uniform float shadowRadius,shadowDepth;
    #endif
    out vec3 vertexPoint,normal,vertexLocal,faceNormal;
    flat out vec3 halfSize;
    flat out vec4 paint,sill,spacing;
    flat out vec3 misc;
    out vec2 actorUV;
    flat out ivec2 actorSurface;
    void main(){
      mat4 blend=weights.x*bones[joints.x]+weights.y*bones[joints.y]+weights.z*bones[joints.z]+weights.w*bones[joints.w];
      vertexLocal=vertex*2.;
      vertexPoint=(blend*vec4(vertexLocal,1.)).xyz;
      if(crouchCloth.z>0.){
        // Let the jacket hem drape over the bent hips and keep the cuffs over the sock shafts.
        float hem=0.,cuff=0.;
        if(layers.y==1u){
          hem=(1.-smoothstep(.82,1.18,vertexLocal.y))*(1.-smoothstep(.13,.21,abs(vertexLocal.x)));
        }else if(layers.y==2u){
          cuff=(smoothstep(.06,.085,vertexLocal.y)-smoothstep(.145,.225,vertexLocal.y))*smoothstep(-.02,.07,-vertexLocal.z);
        }
        vertexPoint.xz-=crouchCloth.xy*(.11*hem+.06*cuff);
        vertexPoint.y-=crouchCloth.z*.10*hem;
      }
      normal=normalize(mat3(blend)*surfaceNormal);
      faceNormal=surfaceNormal;
      halfSize=vec3(1.);sill=vec4(0.);spacing=vec4(1.,1.,0.,0.);misc=vec3(0.);
      vec3 tint=palette[layers.y];
      // Shoes share the accessory palette slot with eyes, which sit much higher on the rest mesh.
      if(layers.y==4u&&vertexLocal.y<.29)tint*=shoeTint;
      paint=vec4(tint,layers.y==0u?28.:layers.y==3u?29.:13.);
      actorUV=texcoord;actorSurface=ivec2(layers);
      #ifdef ACTOR_SHADOW
      vec3 p=(vertexPoint-shadowAnchor)*sunView;
      gl_Position=vec4(p.xy/shadowRadius,-p.z/shadowDepth,1.);
      #else
      vec3 p=(vertexPoint-eye)*view;
      gl_Position=vec4(p.xy/lens,p.z*1.00011-.72004,p.z);
      #endif
    }`;
  function minus(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
  function scale(a,n){return [a[0]*n,a[1]*n,a[2]*n];}
  function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
  function unit(a){return scale(a,1/Math.max(.000001,Math.hypot(...a)));}
  function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function basis(delta,guide){
    var y=unit(delta);
    var x=minus(guide,scale(y,dot(guide,y)));
    if(dot(x,x)<.008)x=cross(y,Math.abs(y[1])>.9?[0,0,1]:[0,1,0]);
    x=unit(x);
    return [x,y,cross(x,y)];
  }
  function anchors(packed){return Array.from({length:POINTS},function(_,i){return Array.from(packed.slice(i*3,i*3+3));});}
  function armGuide(index,right,forward){return minus(forward,scale(right,index<7?.30:-.30));}
  function restBones(points){
    return BONES.map(function(pair,i){
      var a=points[pair[0]],delta=minus(points[pair[1]],a);
      var right=[1,0,0],guide=i>=4&&i<10?armGuide(i,right,[0,0,1]):right;
      return {a:a,length:Math.hypot(...delta),basis:basis(delta,guide)};
    });
  }
  function writeMatrix(out,at,rest,target,axes,scaleAcross,scaleAlong){
    for(var row=0;row<3;row++){
      for(var col=0;col<3;col++){
        out[at+col*4+row]=scaleAcross*(axes[0][row]*rest.basis[0][col]+axes[2][row]*rest.basis[2][col])+
          scaleAlong*axes[1][row]*rest.basis[1][col];
      }
      out[at+12+row]=target[row]-out[at+row]*rest.a[0]-out[at+4+row]*rest.a[1]-out[at+8+row]*rest.a[2];
    }
    out[at+15]=1;
  }
  function shoeMatrix(out,at,rest,target,s,right,forward){
    var up=cross(forward,right);
    for(var row=0;row<3;row++){
      out[at+row]=right[row]*s;out[at+4+row]=up[row]*s;out[at+8+row]=forward[row]*s;
      out[at+12+row]=target[row]-s*(right[row]*rest.a[0]+up[row]*rest.a[1]+forward[row]*rest.a[2]);
    }
    out[at+15]=1;
  }
  function poseMatrices(pose,rest,out){
    var points=anchors(pose.joints),s=pose.scale,yaw=pose.yaw,pitch=pose.pitch;
    var width=pose.bodyWidth||1;
    var sy=Math.sin(yaw),cy=Math.cos(yaw),cp=Math.cos(pitch);
    var right=[cy,0,-sy],forward=[sy*cp,-Math.sin(pitch),cy*cp];
    var look=[Math.cos(yaw+pose.gaze),0,-Math.sin(yaw+pose.gaze)];
    if(pose.grounded){
      for(var i of [12,15]){
        var ankle=BONES[i][0],delta=(rest[i].a[1]-.071)*s;
        points[ankle][1]+=delta;points[ankle+1][1]+=delta;
      }
    }
    for(var i=0;i<BONES.length;i++){
      var pair=BONES[i],a=points[pair[0]],delta=minus(points[pair[1]],a);
      if(pose.grounded&&(i===12||i===15))shoeMatrix(out,i*16,rest[i],a,s,right,forward);
      else{
        var guide=i===3?look:i>=4&&i<10?armGuide(i,right,forward):right;
        var along=Math.hypot(...delta)/rest[i].length;
        var across=s*(i<3?width:1);
        writeMatrix(out,i*16,rest[i],a,basis(delta,guide),across,Math.max(.52*s,Math.min(1.58*s,along)));
      }
    }
    return out;
  }
  function decode(buffer){
    var data=new DataView(buffer),at=12,models={};
    if(data.getUint32(0,false)!==0x43535032||data.getUint16(4,true)!==OUTFITS.length||data.getUint16(10,true)!==POINTS)
      throw new Error("居民模型格式不匹配");
    var tile=data.getUint16(6,true),layers=data.getUint16(8,true);
    if(tile!==512||layers<1||layers>28)throw new Error("居民材质图集格式不匹配");
    for(var key of OUTFITS){
      var vertices=data.getUint32(at,true),indices=data.getUint32(at+4,true);at+=8;
      if(vertices<1||vertices>65535||indices<3||indices%3!==0)throw new Error("居民网格尺寸不正确");
      var points=anchors(new Float32Array(buffer,at,POINTS*3));at+=POINTS*12;
      var geometry=new Uint8Array(buffer,at,vertices*STRIDE);at+=vertices*STRIDE;
      var faces=new Uint16Array(buffer,at,indices);at+=indices*2;
      if(at%4)at+=2;
      models[key]={rest:restBones(points),geometry:geometry,faces:faces};
    }
    if(at!==buffer.byteLength)throw new Error("居民网格数据不完整");
    return {tile:tile,layers:layers,models:models};
  }
  function create(gl,program,signal,refresh,remember,shadowProgram){
    var meshes=null,atlas=null;
    var bones=gl.getUniformLocation(program,"bones[0]"),palette=gl.getUniformLocation(program,"palette[0]");
    var matrices=new Float32Array(BONES.length*16),colors=new Float32Array(18),naturalShoes=new Float32Array([1,1,1]);
    var sampler=gl.getUniformLocation(program,"actorAtlas"),cloth=gl.getUniformLocation(program,"actorCloth"),print=gl.getUniformLocation(program,"actorIceyPrint");
    var shoeTint=gl.getUniformLocation(program,"shoeTint");
    var shadowBones=shadowProgram&&gl.getUniformLocation(shadowProgram,"bones[0]");
    var shadowSampler=shadowProgram&&gl.getUniformLocation(shadowProgram,"actorAtlas");
    var clothPose=gl.getUniformLocation(program,"crouchCloth"),shadowClothPose=shadowProgram&&gl.getUniformLocation(shadowProgram,"crouchCloth");
    async function response(file){
      var result=await fetch(BUNDLE+file,{signal:signal});
      if(!result.ok)throw new Error("居民素材载入失败（"+result.status+"）");
      return result;
    }
    function upload(mesh){
      var vao=remember(gl.createVertexArray(),gl.deleteVertexArray);
      var vertex=remember(gl.createBuffer(),gl.deleteBuffer),element=remember(gl.createBuffer(),gl.deleteBuffer);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,vertex);gl.bufferData(gl.ARRAY_BUFFER,mesh.geometry,gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,element);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.faces,gl.STATIC_DRAW);
      for(var i=0;i<6;i++)gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(0,3,gl.SHORT,true,STRIDE,0);
      gl.vertexAttribPointer(1,3,gl.BYTE,true,STRIDE,6);
      gl.vertexAttribPointer(2,2,gl.UNSIGNED_SHORT,true,STRIDE,12);
      gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,STRIDE,16);
      gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,STRIDE,20);
      gl.vertexAttribIPointer(5,2,gl.UNSIGNED_BYTE,STRIDE,9);
      return {vao:vao,rest:mesh.rest,count:mesh.faces.length};
    }
    async function load(){
      var assets=await Promise.all([response("people.data").then(function(file){return file.arrayBuffer();}),
        response("people.webp").then(function(file){return file.blob();})]);
      var pack=decode(assets[0]),bitmap=await createImageBitmap(assets[1],{colorSpaceConversion:"none"});
      try{
        if(signal.aborted)return;
        if(bitmap.width!==pack.tile||bitmap.height!==pack.tile*pack.layers)throw new Error("居民材质图集尺寸不匹配");
        var canvas=document.createElement("canvas");canvas.width=bitmap.width;canvas.height=bitmap.height;
        var context=canvas.getContext("2d",{willReadFrequently:true});
        context.drawImage(bitmap,0,0);
        var pixels=context.getImageData(0,0,canvas.width,canvas.height).data;
        atlas=remember(gl.createTexture(),gl.deleteTexture);
        gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D_ARRAY,atlas);
        gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,pack.tile,pack.tile,pack.layers,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(pixels.buffer));
        gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
        meshes=Object.fromEntries(Object.entries(pack.models).map(function(entry){return [entry[0],upload(entry[1])];}));
        gl.bindVertexArray(null);
        refresh();
      }finally{bitmap.close();}
    }
    var loaded=load().catch(function(error){if(!signal.aborted)console.warn("居民使用备用模型",error);});
    function select(poses,eye){
      if(!meshes||!poses)return [];
      var selected=poses.filter(function(p){return meshes[p.outfit];});
      if(selected.length>48){
        function distance(p){return (p.joints[0]-eye[0])**2+(p.joints[1]-eye[1])**2+(p.joints[2]-eye[2])**2;}
        selected.sort(function(a,b){return distance(a)-distance(b);});selected.length=48;
      }
      return selected;
    }
    function draw(poses,depthOnly){
      gl.disable(gl.CULL_FACE);
      gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D_ARRAY,atlas);
      gl.uniform1i(depthOnly?shadowSampler:sampler,6);
      var lastLoosen=-1,clothLocation=depthOnly?shadowClothPose:clothPose;
      for(var pose of poses){
        var mesh=meshes[pose.outfit],tint=pose.palette;
        if(!depthOnly){
          for(var i=0;i<3;i++)colors[i]=Math.max(.81,Math.min(1.16,tint[0][i]/[.73,.53,.37][i]));
          colors.set(tint[1],3);colors.set(tint[2],6);
          for(var i=0;i<3;i++)colors[i+9]=Math.min(1.13,.49+tint[3][i]*.99);
          colors.set([1,1,1,.32,.38,.32],12);
          gl.uniform3fv(palette,colors);
          gl.uniform3fv(shoeTint,pose.shoeTint||naturalShoes);
          gl.uniform2f(cloth,pose.cloth?.[0]||0,pose.cloth?.[1]||0);
          gl.uniform1i(print,pose.iceyPatch||0);
        }
        var loosen=pose.outfit==="sleeved"?Math.max(0,Math.min(1,pose.clothFold??pose.crouch??0))*pose.scale:0;
        if(loosen>0||lastLoosen!==loosen){
          gl.uniform3f(clothLocation,Math.sin(pose.yaw)*loosen,Math.cos(pose.yaw)*loosen,loosen);
          lastLoosen=loosen;
        }
        gl.uniformMatrix4fv(depthOnly?shadowBones:bones,false,poseMatrices(pose,mesh.rest,matrices));
        gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);
      }
    }
    return {ready:function(){return !!meshes;},loaded:loaded,select:select,draw:draw};
  }
  return Object.freeze({VERTEX:VERTEX,decode:decode,poseMatrices:poseMatrices,create:create});
});
