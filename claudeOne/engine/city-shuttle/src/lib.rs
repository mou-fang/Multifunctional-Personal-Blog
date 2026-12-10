//! Authored-world ASCII ray caster. No external crates or JavaScript math imports.
use std::cell::RefCell;

const STRIDE: usize = 26;
// Legacy full scene imports include decoration; the original view uploads
// only colliders. Leave space for the same authored scene in either path.
const MAX_STATIC_OBJECTS: u32 = 460_000;
const MAX_DYNAMIC_OBJECTS: u32 = 24000;
const FAR: f32 = 10000.0;
const SERVICE_FINISH: f32 = 70.0;
const PLAYER_RADIUS: f32 = 0.24;
const PLAYER_EYE: f32 = 1.64;
const PLAYER_CROUCH_EYE: f32 = 1.03;
const PLAYER_CROUCH_FLAG: u32 = 1024;
const PLAYER_TRAVERSE_FLAG: u32 = 2048;
const PLAYER_STANDING_SAMPLES: [f32; 4] = [0.30, 0.72, 1.14, 1.54];
const PLAYER_CROUCH_SAMPLES: [f32; 3] = [0.30, 0.68, 1.02];
const WALK_STEP_UP: f32 = 0.34;
const WALK_STEP_DOWN: f32 = 0.52;
const TRAVERSE_MIN_HEIGHT: f32 = 0.36;
const TRAVERSE_MAX_HEIGHT: f32 = 0.95;
const TRAVERSE_REACH: f32 = 1.05;
#[inline(always)] fn small(a:f32,b:f32)->f32 {if a<b {a}else{b}}
#[inline(always)] fn large(a:f32,b:f32)->f32 {if a>b {a}else{b}}
#[inline(always)] fn fract(v:f32)->f32 {v-v.floor()}
#[inline(always)] fn area(lo:V,hi:V)->f32 {let s=hi.sub(lo);s.x*s.y+s.x*s.z+s.y*s.z}
fn sign_row(glyph:u8,row:usize)->u8 {
    // Original block-letter strokes sampled in world space; signs do not repeat a letter per cell.
    let rows=match glyph {
        b'A'=>[14,17,17,31,17,17,17],b'B'=>[30,17,17,30,17,17,30],b'C'=>[14,17,16,16,16,17,14],
        b'D'=>[30,17,17,17,17,17,30],b'E'=>[31,16,16,30,16,16,31],b'F'=>[31,16,16,30,16,16,16],
        b'G'=>[14,17,16,23,17,17,15],b'H'=>[17,17,17,31,17,17,17],b'I'=>[14,4,4,4,4,4,14],
        b'J'=>[7,2,2,2,2,18,12],b'K'=>[17,18,20,24,20,18,17],b'L'=>[16,16,16,16,16,16,31],
        b'M'=>[17,27,21,21,17,17,17],b'N'=>[17,25,25,21,19,19,17],b'O'=>[14,17,17,17,17,17,14],
        b'P'=>[30,17,17,30,16,16,16],b'Q'=>[14,17,17,17,21,18,13],b'R'=>[30,17,17,30,20,18,17],
        b'S'=>[15,16,16,14,1,1,30],b'T'=>[31,4,4,4,4,4,4],b'U'=>[17,17,17,17,17,17,14],
        b'V'=>[17,17,17,17,17,10,4],b'W'=>[17,17,17,21,21,21,10],b'X'=>[17,17,10,4,10,17,17],
        b'Y'=>[17,17,10,4,4,4,4],b'Z'=>[31,1,2,4,8,16,31],
        b'0'=>[14,17,19,21,25,17,14],b'1'=>[4,12,4,4,4,4,14],b'2'=>[14,17,1,2,4,8,31],
        b'3'=>[30,1,1,14,1,1,30],b'4'=>[2,6,10,18,31,2,2],b'5'=>[31,16,16,30,1,1,30],
        b'6'=>[14,16,16,30,17,17,14],b'7'=>[31,1,2,4,8,8,8],b'8'=>[14,17,17,14,17,17,14],
        b'9'=>[14,17,17,15,1,1,14],b'/'=>[1,1,2,4,8,16,16],b'+'=>[0,4,4,31,4,4,0],
        b'-'=>[0,0,0,31,0,0,0],_=>[31,17,21,21,21,17,31]
    };rows[row.min(6)]
}
#[derive(Clone, Copy, Default, Debug)]
struct V { x: f32, y: f32, z: f32 }
impl V {
    fn new(x: f32, y: f32, z: f32) -> Self { Self { x, y, z } }
    fn add(self, b: Self) -> Self { Self::new(self.x+b.x,self.y+b.y,self.z+b.z) }
    fn sub(self, b: Self) -> Self { Self::new(self.x-b.x,self.y-b.y,self.z-b.z) }
    fn mul(self, s: f32) -> Self { Self::new(self.x*s,self.y*s,self.z*s) }
    fn dot(self, b: Self) -> f32 { self.x*b.x+self.y*b.y+self.z*b.z }
    fn cross(self,b:Self)->Self {Self::new(self.y*b.z-self.z*b.y,self.z*b.x-self.x*b.z,self.x*b.y-self.y*b.x)}
    fn unit(self) -> Self { self.mul(1.0/self.dot(self).sqrt().max(0.00001)) }
    fn axis(self, a: usize) -> f32 { match a { 0=>self.x,1=>self.y,_=>self.z } }
    fn along(axis:usize, length:f32)->Self {
        match axis {0=>Self::new(length,0.0,0.0),1=>Self::new(0.0,length,0.0),_=>Self::new(0.0,0.0,length)}
    }
    fn min(self, b: Self) -> Self { Self::new(self.x.min(b.x),self.y.min(b.y),self.z.min(b.z)) }
    fn max(self, b: Self) -> Self { Self::new(self.x.max(b.x),self.y.max(b.y),self.z.max(b.z)) }
}

const SUN:V=V{x:-0.455,y:0.727,z:0.515};
fn daylight(d:V)->V {
    let altitude=d.y.max(0.0).sqrt();
    let horizon=V::new(0.71,0.83,0.91);
    let zenith=V::new(0.19,0.45,0.73);
    let sun=d.dot(SUN).clamp(0.0,1.0);
    let haze=sun.powi(12)*0.105;
    let disc=((sun-0.9992)*2400.0).clamp(0.0,1.0)*0.55;
    horizon.mul(1.0-altitude).add(zenith.mul(altitude)).add(V::new(1.0,0.89,0.64).mul(haze+disc))
}
#[derive(Clone)]
struct Object { p: V, h: V, cos: f32, sin: f32, color: V, material: u32,
    glyph: u8, emission: f32, wx: f32, wy: f32, mask: u32, shape: u32,
    solid: bool, detail: f32, trim: V, phase: f32, lo: V, hi: V, basis:[V;3],tilted:bool,
    parameter:f32,vertices:[V;3] }

enum WindowSurface { Jamb, Frame { rail:bool }, Pane { along:f32 } }
struct WindowHit { distance:f32, normal:V, surface:WindowSurface, address:i32 }

impl Object {
    fn local(&self, v: V) -> V { if self.tilted {V::new(v.dot(self.basis[0]),v.dot(self.basis[1]),v.dot(self.basis[2]))}else{V::new(self.cos*v.x-self.sin*v.z,v.y,self.sin*v.x+self.cos*v.z)} }
    fn world(&self, v: V) -> V { if self.tilted {self.basis[0].mul(v.x).add(self.basis[1].mul(v.y)).add(self.basis[2].mul(v.z))}else{V::new(self.cos*v.x+self.sin*v.z,v.y,-self.sin*v.x+self.cos*v.z)} }
    fn contains(&self,p:V,radius:f32)->bool {
        if self.shape==3 {
            let n=self.vertices[1].sub(self.vertices[0]).cross(self.vertices[2].sub(self.vertices[0])).unit();
            let distance=p.sub(self.vertices[0]).dot(n);
            return distance.abs()<radius&&self.triangle_inside(p.sub(n.mul(distance)),radius);
        }
        let p=self.local(p.sub(self.p));let h=self.h.add(V::new(radius,radius,radius));
        if self.shape==1 {let q=V::new(p.x/h.x,p.y/h.y,p.z/h.z);q.dot(q)<1.0}
        else if self.shape==2 {let factor=self.radius_at(p.y).max(0.02);let x=p.x/(self.h.x*factor+radius);let z=p.z/(self.h.z*factor+radius);p.y.abs()<h.y&&x*x+z*z<1.0}
        else {p.x.abs()<h.x&&p.y.abs()<h.y&&p.z.abs()<h.z}
    }
    fn radius_at(&self,y:f32)->f32 {1.0+(self.parameter.max(0.02)-1.0)*((y/self.h.y+1.0)*0.5)}
    fn triangle_inside(&self,p:V,padding:f32)->bool {
        let a=self.vertices[1].sub(self.vertices[0]);let b=self.vertices[2].sub(self.vertices[0]);let v=p.sub(self.vertices[0]);
        let aa=a.dot(a);let ab=a.dot(b);let bb=b.dot(b);let denom=aa*bb-ab*ab;
        if denom.abs()<0.0000001 {return false;}
        let u=(bb*v.dot(a)-ab*v.dot(b))/denom;let w=(aa*v.dot(b)-ab*v.dot(a))/denom;
        // Adjacent terrain triangles share vertices, but their barycentric sums round independently.
        const EDGE_EPSILON: f32 = 0.000_002;
        if u>=-EDGE_EPSILON&&w>=-EDGE_EPSILON&&u+w<=1.0+EDGE_EPSILON {return true;}
        if padding<=0.0 {return false;}

        // Measure padding in metres along each edge. A shared barycentric tolerance
        // can otherwise inflate the short end of a long, narrow ground triangle.
        let near_segment=|offset: V, edge: V| {
            let along=(offset.dot(edge)/edge.dot(edge)).clamp(0.0,1.0);
            let delta=offset.sub(edge.mul(along));
            delta.dot(delta)<=padding*padding
        };
        near_segment(v,a)||near_segment(v,b)||near_segment(p.sub(self.vertices[1]),b.sub(a))
    }
    // Material 30 encodes a fitted grid, the aperture proportions, and the depth in metres.
    // Trace only the cell the ray enters. The remainder of the wall is structural concrete.
    fn window_hit(&self, point:V, ray:V, axis:usize, sign:f32)->Option<WindowHit> {
        let inward=-ray.axis(axis)*sign;
        if axis==1||inward<=0.00001 {return None;}
        let across=2-axis;
        let span=self.h.axis(across)*2.0;
        let height=self.h.y*2.0;
        let pitch=fitted_pitch(span,self.wx);
        let level=fitted_pitch(height,self.wy);
        let u=point.axis(across)+span*0.5;
        let v=point.y+height*0.5;
        let column=(u/pitch).floor();
        let row=(v/level).floor();
        let face=if axis==0 {if sign>0.0 {1}else{2}}else if sign>0.0 {3}else{4};
        let address=(column as i32*5+row as i32*3+(self.mask/4) as i32+face*7).rem_euclid(19);
        let offset=if address==1 {0.075}else if address==12 {-0.075}else{0.0};
        let width=pitch*self.detail*if address==1||address==12 {0.75}else{1.0};
        let window_height=level*self.phase*if address==7 {0.81}else{1.0};
        let left=(column+0.5+offset)*pitch-width*0.5;
        let bottom=(row+0.55)*level-window_height*0.5;
        let x=u-left;
        let y=v-bottom;
        if x<=0.0||x>=width||y<=0.0||y>=window_height {return None;}
        let horizontal=ray.axis(across);
        let vertical=ray.y;
        let mut jamb=f32::INFINITY;
        let mut reveal=V::default();
        for (coordinate, extent, speed, tangent) in [(x,width,horizontal,across),(y,window_height,vertical,1)] {
            if speed.abs()<=0.00001 {continue;}
            let edge=if speed>0.0 {extent}else{0.0};
            let distance=(edge-coordinate)/speed;
            if distance<jamb {
                jamb=distance;
                reveal=V::along(tangent,-speed.signum());
            }
        }
        let depth=self.parameter.clamp(0.14,0.45);
        let frame=(depth-0.036)/inward;
        if jamb<=frame {
            return Some(WindowHit {distance:jamb,normal:reveal,surface:WindowSurface::Jamb,address});
        }
        let x_frame=x+horizontal*frame;
        let y_frame=y+vertical*frame;
        let along=x_frame/width;
        let high=y_frame/window_height;
        let design=self.mask%4;
        let side=x_frame.min(width-x_frame)<0.057
            || (design==0&&(along-0.51).abs()*width<0.019)
            || (design==1&&(along-0.49).abs()*width<0.024)
            || (design==2&&((along-0.32).abs().min((along-0.69).abs()))*width<0.018);
        let rail=y_frame.min(window_height-y_frame)<0.060
            || (design==1&&(high-0.68).abs()*window_height<0.019)
            || (design==3&&(fract(y_frame/0.146)-0.5).abs()<0.11);
        let normal=V::along(axis,sign);
        if side||rail {
            return Some(WindowHit {distance:frame,normal,surface:WindowSurface::Frame {rail},address});
        }
        let glass=depth/inward;
        if jamb<=glass {
            return Some(WindowHit {distance:jamb,normal:reveal,surface:WindowSurface::Jamb,address});
        }
        Some(WindowHit {distance:glass,normal,surface:WindowSurface::Pane {along},address})
    }
    fn front_of_window(&self, p:V, ray:V)->(V,usize,f32) {
        // Recover the entry face for an interior hit, including a horizontal sill.
        let mut offset=f32::INFINITY;
        let mut axis=1;
        let mut sign=1.0;
        for candidate in 0..3 {
            let d=ray.axis(candidate);
            if d.abs()<0.00001 {continue;}
            let side=-d.signum();
            let t=(p.axis(candidate)-side*self.h.axis(candidate))/d;
            if t>=-0.002&&t<offset {offset=t;axis=candidate;sign=side;}
        }
        (if offset.is_finite(){p.sub(ray.mul(offset))}else{p},axis,sign)
    }
    fn intersect(&self, ro: V, rd: V, max_t: f32, inflate: f32) -> Option<(f32,V,V)> {
        if self.shape==3 {
            let edge1=self.vertices[1].sub(self.vertices[0]);let edge2=self.vertices[2].sub(self.vertices[0]);let normal=edge1.cross(edge2).unit();
            let denominator=normal.dot(rd);if denominator.abs()<0.0000001 {return None;}
            let facing=if denominator>0.0 {normal.mul(-1.0)}else{normal};
            let mut t=(normal.dot(self.vertices[0].sub(ro))-inflate*denominator.signum())/denominator;
            if t<=0.001&&inflate>0.0 {t=(normal.dot(self.vertices[0].sub(ro))+inflate*denominator.signum())/denominator;}
            if t<=0.001||t>=max_t {return None;}
            let point=ro.add(rd.mul(t));let on_plane=point.sub(normal.mul(normal.dot(point.sub(self.vertices[0]))));
            if !self.triangle_inside(on_plane,inflate) {return None;}
            return Some((t,facing,point.sub(self.p)));
        }
        let o=self.local(ro.sub(self.p)); let d=self.local(rd); let h=self.h.add(V::new(inflate,inflate,inflate));
        if self.shape==2 {
            let rx=self.h.x;let rz=self.h.z;let padding=inflate/rx.min(rz).max(0.001);
            let slope=(self.parameter.max(0.02)-1.0)/(2.0*self.h.y);
            let base=(1.0+self.parameter.max(0.02))*0.5+padding;
            let q0=base+slope*o.y;let qd=slope*d.y;
            let a=d.x*d.x/(rx*rx)+d.z*d.z/(rz*rz)-qd*qd;
            let b=o.x*d.x/(rx*rx)+o.z*d.z/(rz*rz)-q0*qd;
            let c=o.x*o.x/(rx*rx)+o.z*o.z/(rz*rz)-q0*q0;
            let mut closest=max_t;let mut result=None;let disc=b*b-a*c;
            if disc>=0.0 {
                let roots=if a.abs()<0.0000001 {[-c/(2.0*b),-c/(2.0*b)]}else{[(-b-disc.sqrt())/a,(-b+disc.sqrt())/a]};
                for t in roots {
                    let p=o.add(d.mul(t));
                    if t>0.001&&t<closest&&p.y.abs()<=h.y {closest=t;let factor=base+slope*p.y;
                        result=Some((t,V::new(p.x/(rx*rx),-slope*factor,p.z/(rz*rz)).unit(),p));}
                }
            }
            if d.y.abs()>0.0000001 {for sign in [-1.0,1.0] {
                let t=(sign*h.y-o.y)/d.y;let p=o.add(d.mul(t));let r=self.radius_at(sign*self.h.y).max(0.02)+padding;
                if t>0.001&&t<closest&&p.x*p.x/(rx*rx)+p.z*p.z/(rz*rz)<=r*r {closest=t;result=Some((t,V::new(0.0,sign,0.0),p));}
            }}
            return result;
        }
        if self.shape==1 {
            let q=V::new(o.x/h.x,o.y/h.y,o.z/h.z); let v=V::new(d.x/h.x,d.y/h.y,d.z/h.z);
            let a=v.dot(v); let b=q.dot(v); let c=q.dot(q)-1.0; let disc=b*b-a*c;
            if disc<0.0 { return None; }
            let t=(-b-disc.sqrt())/a; let t=if t>0.001 { t } else {(-b+disc.sqrt())/a};
            if t<=0.001 || t>=max_t {return None;}
            let point=o.add(d.mul(t));
            return Some((t,V::new(point.x/(h.x*h.x),point.y/(h.y*h.y),point.z/(h.z*h.z)).unit(),point));
        }
        let mut near=-FAR; let mut far=max_t; let mut axis=0; let mut sign=1.0;
        let mut exit_axis=0; let mut exit_sign=1.0;
        for a in 0..3 {
            let da=d.axis(a); let oa=o.axis(a); let ha=h.axis(a);
            if da.abs()<0.000001 { if oa.abs()>ha {return None;} continue; }
            let mut t0=(-ha-oa)/da; let mut t1=(ha-oa)/da; let mut s=-1.0;
            if t0>t1 {std::mem::swap(&mut t0,&mut t1);s=1.0;}
            if t0>near {near=t0;axis=a;sign=s;}
            if t1<far {far=t1;exit_axis=a;exit_sign=-s;}
            if near>far {return None;}
        }
        if far<0.001 {return None;}
        if near<0.001 {near=far;axis=exit_axis;sign=exit_sign;}
        if near>=max_t {return None;}
        let n=V::along(axis,sign);
        let point=o.add(d.mul(near));
        if self.material==30&&inflate==0.0 {
            if let Some(hit)=self.window_hit(point,d,axis,sign) {
                let depth=near+hit.distance;
                if depth>=max_t {return None;}
                return Some((depth,hit.normal,point.add(d.mul(hit.distance))));
            }
        }
        if self.material==8 && inflate==0.0 {
            if n.z.abs()<0.5 {return None;}
            let column=(((point.x/h.x)*0.5+0.5)*5.0).floor().clamp(0.0,4.0) as u32;
            let row=(((1.0-point.y/h.y)*0.5)*7.0).floor().clamp(0.0,6.0) as usize;
            if sign_row(self.glyph,row)&(1<<(4-column))==0 {return None;}
        }
        if self.material==10 && inflate==0.0 && n.y.abs()<0.5 {
            let horizontal=if n.x.abs()>0.5 {point.z+h.z}else{point.x+h.x};
            let wire=self.detail==4.0;
            let min_pitch=if wire {0.05}else{1.0};
            let x=fract((horizontal+self.phase)/self.wx.max(min_pitch));
            let y=fract((point.y+h.y)/self.wy.max(min_pitch));
            let open=if wire {x>0.055&&x<0.945&&y>0.062&&y<0.938}
                else {x>0.22&&x<0.78&&y>0.30&&y<0.85};
            if open {return None;}
        }
        Some((near,n,point))
    }
}
fn decode_object(a:&[f32])->Option<Object> {
    if a.len()!=STRIDE||a.iter().any(|v|!v.is_finite()) {return None;}
    let shape=a[16] as u32;
    let identity=[V::new(1.0,0.0,0.0),V::new(0.0,1.0,0.0),V::new(0.0,0.0,1.0)];
    if shape==3 {
        // Triangles use three world-space vertices, followed by colour and material.
        let vertices=[V::new(a[0],a[1],a[2]),V::new(a[3],a[4],a[5]),V::new(a[6],a[7],a[8])];
        if vertices[1].sub(vertices[0]).cross(vertices[2].sub(vertices[0])).dot(vertices[1].sub(vertices[0]).cross(vertices[2].sub(vertices[0])))<0.000001 {return None;}
        let lo=vertices[0].min(vertices[1]).min(vertices[2]);let hi=vertices[0].max(vertices[1]).max(vertices[2]);
        let p=vertices[0].add(vertices[1]).add(vertices[2]).mul(1.0/3.0);
        return Some(Object {p,h:hi.sub(lo).mul(0.5),cos:1.0,sin:0.0,color:V::new(a[9],a[10],a[11]),material:a[12] as u32,
            glyph:a[13] as u8,emission:a[14],wx:a[15],wy:a[18],mask:a[24] as u32,shape,solid:a[17]>0.5,detail:a[25],
            trim:V::new(a[20],a[21],a[22]),phase:a[19],lo:lo.sub(V::new(0.001,0.001,0.001)),hi:hi.add(V::new(0.001,0.001,0.001)),basis:identity,tilted:false,parameter:1.0,vertices});
    }
    if a[3]<=0.0||a[4]<=0.0||a[5]<=0.0||shape>3 {return None;}
    let p=V::new(a[0],a[1],a[2]);let h=V::new(a[3],a[4],a[5]);let cos=a[6].cos();let sin=a[6].sin();
    let cx=a[24].cos();let sx=a[24].sin();let cz=a[25].cos();let sz=a[25].sin();
    let basis=[V::new(cos*cz+sin*sx*sz,cx*sz,-sin*cz+cos*sx*sz),V::new(-cos*sz+sin*sx*cz,cx*cz,sin*sz+cos*sx*cz),V::new(sin*cx,-sx,cos*cx)];
    let parameter=if a[23]==0.0 {1.0}else{a[23]};let widest=if shape==2 {parameter.max(1.0)}else{1.0};
    let bh=V::new(h.x*widest,h.y,h.z*widest);
    let bound=V::new(basis[0].x.abs()*bh.x+basis[1].x.abs()*bh.y+basis[2].x.abs()*bh.z,basis[0].y.abs()*bh.x+basis[1].y.abs()*bh.y+basis[2].y.abs()*bh.z,basis[0].z.abs()*bh.x+basis[1].z.abs()*bh.y+basis[2].z.abs()*bh.z);
    Some(Object {p,h,cos,sin,color:V::new(a[7],a[8],a[9]),material:a[10] as u32,glyph:a[11] as u8,emission:a[12],wx:a[13],wy:a[14],mask:a[15] as u32,shape,
        solid:a[17]>0.5,detail:a[18],trim:V::new(a[19],a[20],a[21]),phase:a[22],lo:p.sub(bound),hi:p.add(bound),basis,tilted:a[24]!=0.0||a[25]!=0.0,parameter,vertices:[V::default();3]})
}
#[derive(Default)]
struct Node {lo: V, hi: V, left: usize, right: usize, start: usize, count: usize}
#[derive(Clone,Copy)]
struct Light {position:V,direction:V,color:V,radius:f32,spot:bool}
#[derive(Clone,Copy,Default)]
struct Surface {depth:f32,normal:V,outline:bool,wall:u32}
struct ThinFeature {index:usize,axis:V,rim:V,width:f32,kind:FeatureKind}
impl ThinFeature {
    fn from_object(index:usize,obj:&Object)->Option<Self> {
        let facade=!obj.tilted&&obj.h.y>=4.0&&obj.h.x>=0.8&&obj.h.z>=0.8
            &&match obj.shape {
                0=>matches!(obj.material,1|10|14|19|30),
                2=>matches!(obj.material,1|5|14|19),
                _=>false,
            };
        if facade {
            return Some(Self {index,axis:V::along(1,obj.h.y*0.98),rim:V::default(),width:obj.h.x.min(obj.h.z)*2.0,kind:FeatureKind::Facade});
        }
        if obj.shape==3||obj.p.y<4.0||!matches!(obj.material,5|14|21|22|23|27) {return None;}
        let mut axes=[0,1,2];
        axes.sort_unstable_by(|&a,&b|obj.h.axis(b).total_cmp(&obj.h.axis(a)));
        let long=obj.h.axis(axes[0]);let cross=obj.h.axis(axes[1]);
        if obj.shape==2&&obj.material==14&&cross<=2.8&&long>cross*3.0&&(3.0..=245.0).contains(&long) {
            // The true members of towers and bridge trusses can be narrower than
            // a glyph even when their projected diagonal spans much of the view.
            return Some(Self {index,axis:obj.world(V::along(axes[0],long*0.96)),
                rim:V::default(),width:cross*2.0,kind:FeatureKind::Trim});
        }
        if obj.shape==0&&axes[2]==1&&matches!(obj.material,21|22|27)&&obj.h.y<=0.25
            &&(1.4..=28.0).contains(&long)&&(0.52..=3.2).contains(&cross)&&long>cross*2.8 {
            // Sample the visible lip of a projecting canopy or floor slab.
            return Some(Self {index,axis:obj.world(V::along(axes[0],long*0.96)),
                rim:obj.world(V::along(axes[1],cross*0.94)),width:obj.h.y*2.0,kind:FeatureKind::Trim});
        }
        if obj.shape==0&&axes[2]==1&&matches!(obj.material,22|27)&&obj.h.y<=0.28
            &&cross>3.2&&long<=30.0 {
            // Wide roof decks use both real near edges, even when their
            // height falls between centre samples.
            return Some(Self {index,axis:V::default(),rim:V::default(),width:obj.h.y*2.0,kind:FeatureKind::Eave});
        }
        if !(0.42..=14.0).contains(&long)||cross>0.52||long<cross*2.2 {return None;}
        Some(Self {index,axis:obj.world(V::along(axes[0],long*0.94)),rim:V::default(),width:cross*2.0,kind:FeatureKind::Trim})
    }
}
#[derive(Clone,Copy)]
struct FeatureProbe {index:usize,ray:V,depth:f32,glyph:u8,kind:FeatureKind}
#[derive(Clone,Copy,PartialEq)]
enum FeatureKind { Facade, Eave, Trim }
struct FeatureSegment {index:usize,offset:V,axis:V,kind:FeatureKind}
struct RayGrid {origin:V,forward:V,right:V,up:V,dx:f32,dy:f32,columns:usize,rows:usize}
struct SignSlot {center:V,depth:f32,cell:usize}
#[derive(Clone,Copy)]
struct RowEdge {column:f32,depth:f32}
impl RayGrid {
    fn ray(&self,x:f32,y:f32)->V {
        self.forward.add(self.right.mul((x-self.columns as f32*0.5)*self.dx))
            .add(self.up.mul((self.rows as f32*0.5-y)*self.dy))
    }
    fn footprint(&self)->f32 {self.dx.max(self.dy)}

    fn project(&self,offset:V,depth:f32)->(f32,f32) {
        (self.columns as f32*0.5+offset.dot(self.right)/(depth*self.dx),
            self.rows as f32*0.5-offset.dot(self.up)/(depth*self.dy))
    }
    fn sign_slot(&self,obj:&Object)->Option<SignSlot> {
        let to_center=obj.p.sub(self.origin);
        let eye=obj.local(to_center.mul(-1.0));
        if eye.z.abs()<=obj.h.z {return None;}
        let face=V::along(2,obj.h.z*eye.z.signum());
        let center=to_center.add(obj.world(face));
        let depth=center.dot(self.forward);
        if depth<0.5||depth>=FAR {return None;}
        let (x,y)=self.project(center,depth);
        if x<0.0||y<0.0||x>=self.columns as f32||y>=self.rows as f32 {return None;}
        let project=|offset:V| {
            let point=center.add(obj.world(offset));
            self.project(point,point.dot(self.forward).max(0.25))
        };
        let (left,ly)=project(V::along(0,-obj.h.x));
        let (right,ry)=project(V::along(0,obj.h.x));
        let (_,top)=project(V::along(1,obj.h.y));
        let (_,bottom)=project(V::along(1,-obj.h.y));
        let width=(right-left).abs();
        let height=(bottom-top).abs();
        if !(0.86..=2.8).contains(&width)||height>2.7||(ry-ly).abs()>0.85 {return None;}
        Some(SignSlot {center,depth,cell:y as usize*self.columns+x as usize})
    }

    fn wall_edges(&self,obj:&Object,row:f32)->Option<(RowEdge,RowEdge)> {
        // Intersect the actual box edges with the viewing plane of this text row.
        // A corner behind the front face can be the visible edge of a rotated building.
        let height=(self.rows as f32*0.5-row)*self.dy;
        let plane=self.up.sub(self.forward.mul(height));
        let center=obj.p.sub(self.origin);
        let corners:[V;8]=std::array::from_fn(|i| {
            let half=|axis|obj.h.axis(axis)*if i&(1<<axis)==0 {-1.0}else{1.0};
            center.add(obj.world(V::new(half(0),half(1),half(2))))
        });
        let distances=corners.map(|point|point.dot(plane));
        let mut left=RowEdge {column:f32::INFINITY,depth:0.0};
        let mut right=RowEdge {column:f32::NEG_INFINITY,depth:0.0};
        let mut include=|point:V| {
            let depth=point.dot(self.forward);
            if depth<=1.0 {return;}
            let edge=RowEdge {column:self.project(point,depth).0,depth};
            if edge.column<left.column {left=edge;}
            if edge.column>right.column {right=edge;}
        };
        for i in 0..8 {
            let distance=distances[i];
            if distance.abs()<0.0001 {include(corners[i]);}
            for bit in [1,2,4] {
                let j=i|bit;
                if j==i||distance*distances[j]>=0.0 {continue;}
                let t=distance/(distance-distances[j]);
                include(corners[i].add(corners[j].sub(corners[i]).mul(t)));
            }
        }
        (left.column<right.column).then_some((left,right))
    }

    fn facade_span(&self, ray: V, normal: V, horizontal: V, vertical: V, depth: f32) -> (f32, f32) {
        let incidence = normal.dot(ray).min(-0.12);
        let tangent = |step: V| step.sub(ray.mul(normal.dot(step) / incidence));
        let across = tangent(self.right.mul(self.dx));
        let down = tangent(self.up.mul(self.dy));
        let span = |axis: V| depth * (across.dot(axis).abs() + down.dot(axis).abs());
        (span(horizontal), span(vertical))
    }
}
fn visible_pitch(pitch: f32, span: f32) -> f32 {
    // Aggregate only the axis that no longer resolves one window or storey.
    let mut visible = pitch;
    while visible < span * 1.85 { visible *= 2.0; }
    visible
}
fn fitted_pitch(extent: f32, nominal: f32) -> f32 {
    extent / (extent / nominal.max(0.5) + 0.5).floor().max(1.0)
}
fn aperture_coverage(coord: f32, pitch: f32, span: f32, center: f32, width: f32) -> f32 {
    let phase = fract(coord / pitch);
    let radius = (span / pitch * 0.5).max(0.001);
    let start = center - width * 0.5;
    let integral = |edge: f32| edge.floor() * width + (fract(edge) - start).clamp(0.0, width);
    (integral(phase + radius) - integral(phase - radius)) / (2.0 * radius)
}
fn facade_band(coord:f32,pitch:f32,span:f32,extent:f32,center:f32,opening:f32,spacing:f32)->(f32,f32,f32) {
    let mut coarse=pitch;
    while coarse<span*spacing {coarse*=2.0;}
    let hi=coarse.min(extent);
    let band=aperture_coverage(coord,hi,span,center,opening);
    let finer=(coarse*0.5).max(pitch);
    let lo=finer.min(extent);
    if lo==hi {return (hi,band,band);}
    // Use crisp groups for the letters, but ease the ink between scales.
    let fine=aperture_coverage(coord,lo,span,center,opening);
    let blend=((spacing*span-finer)/finer).clamp(0.0,1.0);
    (hi,band,fine+(band-fine)*blend)
}
fn rgb8(c:V)->[u8;3] {
    [c.x,c.y,c.z].map(|channel|(channel.clamp(0.0,1.0)*255.0) as u8)
}

#[derive(Clone,Copy)]
enum TraversalKind { Vault=1, Climb=2 }

#[derive(Clone,Copy)]
struct Traversal {
    kind: TraversalKind,
    points: [V;4],
    yaw: f32,
    contact: V,
    duration: f32,
    elapsed: f32,
    retreating: bool,
}

impl Traversal {
    fn position(&self,elapsed:f32)->V {
        let phase=(elapsed/self.duration).clamp(0.0,1.0);
        // Keep the approach foot on the ground while the hands reach the edge.
        if phase<0.12 {return self.points[0];}
        let (segment,t)=if phase<0.42 {(0,(phase-0.12)/0.30)}
            else if phase<0.81 {(1,(phase-0.42)/0.39)}
            else {(2,(phase-0.81)/0.19)};
        let amount=t*t*(3.0-2.0*t);
        let start=self.points[segment];
        start.add(self.points[segment+1].sub(start).mul(amount))
    }
}

struct Engine {input: Vec<f32>,objects: Vec<Object>,order: Vec<usize>,nodes: Vec<Node>,pixels: Vec<u8>,state:[f32;8],time:f32,player_crouched:bool,
    traversal: Option<Traversal>,traversal_state: [f32;6],traverse_held: bool,
    dynamic_input:Vec<f32>,dynamic_objects:Vec<Object>,dynamic_order:Vec<usize>,dynamic_nodes:Vec<Node>,static_lights:Vec<Light>,active_lights:Vec<Light>,surfaces:Vec<Surface>,
    contour_probes:Vec<u8>,thin_features:Vec<ThinFeature>,feature_probes:Vec<Option<FeatureProbe>>,sign_letters:Vec<usize>}
impl Default for Engine {
    fn default()->Self {Self {input:Vec::new(),objects:Vec::new(),order:Vec::new(),nodes:Vec::new(),pixels:Vec::new(),state:[0.0,18.0,290.0,0.0,0.0,0.0,0.0,0.0],time:0.0,player_crouched:false,
        traversal:None,traversal_state:[0.0;6],traverse_held:false,
        dynamic_input:Vec::new(),dynamic_objects:Vec::new(),dynamic_order:Vec::new(),dynamic_nodes:Vec::new(),static_lights:Vec::new(),active_lights:Vec::new(),surfaces:Vec::new(),
        contour_probes:Vec::new(),thin_features:Vec::new(),feature_probes:Vec::new(),sign_letters:Vec::new()}}
}
thread_local! {static ENGINE: RefCell<Engine> = RefCell::new(Engine::default());}
fn bounds_hit(o:V,d:V,lo:V,hi:V,max:f32)->bool {
    let mut t0: f32=0.0; let mut t1=max;
    for a in 0..3 {
        let da=d.axis(a);let oa=o.axis(a);
        if da.abs()<0.000001 {if oa<lo.axis(a)||oa>hi.axis(a) {return false;}continue;}
        let x=(lo.axis(a)-oa)/da;let y=(hi.axis(a)-oa)/da;
        t0=t0.max(x.min(y));t1=t1.min(x.max(y));if t0>t1 {return false;}
    } true
}
#[inline(always)]
fn bounds_fast(o:V,inv:V,lo:V,hi:V,max:f32)->f32 {
    let x0=(lo.x-o.x)*inv.x;let x1=(hi.x-o.x)*inv.x;
    let y0=(lo.y-o.y)*inv.y;let y1=(hi.y-o.y)*inv.y;
    let z0=(lo.z-o.z)*inv.z;let z1=(hi.z-o.z)*inv.z;
    let near=large(large(large(small(x0,x1),small(y0,y1)),small(z0,z1)),0.0);
    let far=small(small(small(large(x0,x1),large(y0,y1)),large(z0,z1)),max);
    if near<=far {near}else{FAR*10.0}
}
fn trace_tree(objects:&[Object],order:&[usize],nodes:&[Node],o:V,d:V,limit:f32,solid_only:bool)->Option<(usize,f32,V,V)> {
    if nodes.is_empty() {return None;}
    let inv=V::new(if d.x.abs()<0.000001 {1e20}else{1.0/d.x},if d.y.abs()<0.000001 {1e20}else{1.0/d.y},if d.z.abs()<0.000001 {1e20}else{1.0/d.z});
    let mut stack=[0usize;128];let mut entries=[0.0f32;128];let mut size=1;let mut nearest=limit;let mut hit=None;
    entries[0]=bounds_fast(o,inv,nodes[0].lo,nodes[0].hi,nearest);
    while size>0 {
        size-=1;let n=&nodes[stack[size]];if entries[size]>nearest {continue;}
        if n.count>0 {for &i in &order[n.start..n.start+n.count] {
            if solid_only&&!objects[i].solid {continue;}
            if let Some((t,normal,p))=objects[i].intersect(o,d,nearest,0.0) {nearest=t;hit=Some((i,t,normal,p));}
        }}else {
            let left=&nodes[n.left];let right=&nodes[n.right];let a=bounds_fast(o,inv,left.lo,left.hi,nearest);let b=bounds_fast(o,inv,right.lo,right.hi,nearest);
            if a<nearest&&b<nearest {if a<b {stack[size]=n.right;entries[size]=b;stack[size+1]=n.left;entries[size+1]=a;}else {stack[size]=n.left;entries[size]=a;stack[size+1]=n.right;entries[size+1]=b;}size+=2;}
            else if a<nearest {stack[size]=n.left;entries[size]=a;size+=1;}else if b<nearest {stack[size]=n.right;entries[size]=b;size+=1;}
        }
    }hit
}
fn occupied_tree(objects:&[Object],order:&[usize],nodes:&[Node],p:V,radius:f32)->bool {
    if nodes.is_empty(){return false;}let mut stack=[0usize;128];let mut size=1;
    while size>0 {size-=1;let n=&nodes[stack[size]];
        if p.x+radius<n.lo.x||p.x-radius>n.hi.x||p.y+radius<n.lo.y||p.y-radius>n.hi.y||p.z+radius<n.lo.z||p.z-radius>n.hi.z {continue;}
        if n.count>0 {if order[n.start..n.start+n.count].iter().any(|&i|objects[i].solid&&objects[i].contains(p,radius)){return true;}}
        else {stack[size]=n.left;stack[size+1]=n.right;size+=2;}
    }false
}
fn object_light(obj:&Object)->Option<Light> {
    if (obj.material==6||obj.material==12)&&obj.emission>=1.8 {
        Some(Light {position:obj.p,direction:obj.world(V::new(0.0,-0.08,1.0)).unit(),color:obj.color,
            radius:if obj.parameter>1.0 {obj.parameter}else{obj.wx.max(12.0)},spot:obj.material==12})
    }else{None}
}
fn player_samples(crouched: bool) -> &'static [f32] {
    if crouched { &PLAYER_CROUCH_SAMPLES } else { &PLAYER_STANDING_SAMPLES }
}
impl Engine {
    fn build(&mut self,start:usize,end:usize,depth:usize)->usize {
        let mut lo=V::new(FAR*10.0,FAR*10.0,FAR*10.0);let mut hi=lo.mul(-1.0);
        for &i in &self.order[start..end] {lo=lo.min(self.objects[i].lo);hi=hi.max(self.objects[i].hi);}
        let id=self.nodes.len(); self.nodes.push(Node {lo,hi,start,count:end-start,..Node::default()});
        if end-start>4&&depth<48 {
            // Surface-area split keeps long streets and the ground slab out of tower branches.
            let count=end-start;let mut best=f32::INFINITY;let mut split=count/2;let mut selected=Vec::new();
            for axis in 0..3 {
                let mut sorted=self.order[start..end].to_vec();
                sorted.sort_unstable_by(|a,b|self.objects[*a].p.axis(axis).total_cmp(&self.objects[*b].p.axis(axis)));
                let mut suffix=vec![(V::default(),V::default());count];
                let mut tail_lo=V::new(FAR*10.0,FAR*10.0,FAR*10.0);let mut tail_hi=tail_lo.mul(-1.0);
                for i in (0..count).rev() {let obj=&self.objects[sorted[i]];tail_lo=tail_lo.min(obj.lo);tail_hi=tail_hi.max(obj.hi);suffix[i]=(tail_lo,tail_hi);}
                let mut head_lo=V::new(FAR*10.0,FAR*10.0,FAR*10.0);let mut head_hi=head_lo.mul(-1.0);
                let mut better=false;
                for i in 0..count-1 {let obj=&self.objects[sorted[i]];head_lo=head_lo.min(obj.lo);head_hi=head_hi.max(obj.hi);
                    let cost=area(head_lo,head_hi)*(i+1) as f32+area(suffix[i+1].0,suffix[i+1].1)*(count-i-1) as f32;
                    if cost<best {best=cost;split=i+1;better=true;}
                }
                if better {selected=sorted;}
            }
            self.order[start..end].copy_from_slice(&selected);
            let mid=start+split;let left=self.build(start,mid,depth+1);let right=self.build(mid,end,depth+1);
            self.nodes[id].left=left;self.nodes[id].right=right;self.nodes[id].count=0;
        } id
    }
    fn build_dynamic(&mut self,start:usize,end:usize)->usize {
        let mut lo=V::new(FAR*10.0,FAR*10.0,FAR*10.0);let mut hi=lo.mul(-1.0);
        for &i in &self.dynamic_order[start..end] {lo=lo.min(self.dynamic_objects[i].lo);hi=hi.max(self.dynamic_objects[i].hi);}
        let id=self.dynamic_nodes.len();self.dynamic_nodes.push(Node {lo,hi,start,count:end-start,..Node::default()});
        if end-start>4 {let extent=hi.sub(lo);let axis=if extent.x>extent.y&&extent.x>extent.z {0}else if extent.y>extent.z {1}else{2};
            let objects=&self.dynamic_objects;self.dynamic_order[start..end].sort_unstable_by(|a,b|objects[*a].p.axis(axis).total_cmp(&objects[*b].p.axis(axis)));
            let mid=(start+end)/2;let left=self.build_dynamic(start,mid);let right=self.build_dynamic(mid,end);
            self.dynamic_nodes[id].left=left;self.dynamic_nodes[id].right=right;self.dynamic_nodes[id].count=0;
        }id
    }
    fn trace(&self,o:V,d:V)->Option<(bool,usize,f32,V,V)> {
        let first=trace_tree(&self.objects,&self.order,&self.nodes,o,d,FAR,false);let limit=first.map(|h|h.1).unwrap_or(FAR);
        if let Some((i,t,n,p))=trace_tree(&self.dynamic_objects,&self.dynamic_order,&self.dynamic_nodes,o,d,limit,false) {Some((true,i,t,n,p))}
        else {first.map(|(i,t,n,p)|(false,i,t,n,p))}
    }
    fn sweep(&self,start:V,end:V,radius:f32,margin:f32,include_dynamic:bool)->Option<(f32,V)> {
        let delta=end.sub(start);let length=delta.dot(delta).sqrt();if length<0.00001 {return None;}
        let direction=delta.mul(1.0/length);let mut nearest=length+0.01;let mut hit=None;
        let padding=V::new(radius,radius,radius);
        let trees=[(&self.objects,&self.order,&self.nodes),(&self.dynamic_objects,&self.dynamic_order,&self.dynamic_nodes)];
        for &(objects,order,nodes) in &trees[..if include_dynamic {2}else{1}] {
            if nodes.is_empty() {continue;}
            let mut stack=[0usize;128];let mut size=1;
            while size>0 {size-=1;let node=&nodes[stack[size]];
                if !bounds_hit(start,direction,node.lo.sub(padding),node.hi.add(padding),nearest) {continue;}
                if node.count>0 {for &i in &order[node.start..node.start+node.count] {let obj=&objects[i];
                    if obj.solid {if let Some((t,n,_))=obj.intersect(start,direction,nearest,radius) {nearest=t;hit=Some(((t-margin).max(0.0)/length,obj.world(n)));}}
                }}else{stack[size]=node.left;stack[size+1]=node.right;size+=2;}
            }
        }hit
    }
    fn collide(&self,start:V,end:V)->Option<(f32,V)> { self.sweep(start,end,0.8,0.15,true) }
    fn floor_surface(&self,x:f32,z:f32,above:f32,depth:f32)->Option<(f32,u32)> {
        let mut origin=V::new(x,above,z);
        let bottom=above-depth.clamp(0.1,5000.0);
        let down=V::new(0.0,-1.0,0.0);
        for _ in 0..32 {
            let (index,t,normal,_)=trace_tree(&self.objects,&self.order,&self.nodes,origin,down,origin.y-bottom,true)?;
            let object=&self.objects[index];
            let height=origin.y-t;
            if object.world(normal).y>0.45 {return Some((height,object.material));}
            if height-0.02<=bottom {break;}
            origin.y=height-0.02;
        }
        None
    }
    fn player_eye_height(&self) -> f32 {
        if self.player_crouched { PLAYER_CROUCH_EYE } else { PLAYER_EYE }
    }
    fn player_clear(&self,p:V,crouched:bool)->bool {
        player_samples(crouched).iter().all(|height| {
            let q=p.add(V::new(0.0,*height,0.0));
            !occupied_tree(&self.objects,&self.order,&self.nodes,q,PLAYER_RADIUS)
                && !occupied_tree(&self.dynamic_objects,&self.dynamic_order,&self.dynamic_nodes,q,PLAYER_RADIUS)
        })
    }
    fn traversal_edge(&self,start:V,direction:V)->Option<V> {
        let mut reach=TRAVERSE_REACH;
        let mut face=None;
        for height in [0.32,0.53,0.74] {
            let origin=start.add(V::new(0.0,height,0.0));
            if let Some((index,distance,normal,_))=trace_tree(&self.objects,&self.order,&self.nodes,origin,direction,reach,true) {
                reach=distance;
                face=Some(self.objects[index].world(normal));
            }
        }
        let normal=face?;
        if reach<PLAYER_RADIUS-0.02||normal.y.abs()>0.45||normal.dot(direction)>-0.55 {return None;}
        let mut contact=start.add(direction.mul(reach));
        let inside=contact.add(direction.mul(0.055));
        let (height,material)=self.floor_surface(inside.x,inside.z,start.y+TRAVERSE_MAX_HEIGHT+0.05,0.70)?;
        if material==3||!(TRAVERSE_MIN_HEIGHT..=TRAVERSE_MAX_HEIGHT).contains(&(height-start.y)) {return None;}
        contact.y=height;
        Some(contact)
    }
    fn traversal_support(&self,point:V,direction:V)->bool {
        let side=V::new(-direction.z,0.0,direction.x);
        let front=direction.mul(0.19);
        let right=side.mul(0.19);
        [front.add(right),front.sub(right),right.sub(front),front.add(right).mul(-1.0)].iter().all(|offset|{
            let sample=point.add(*offset);
            self.floor_surface(sample.x,sample.z,point.y+0.10,0.22)
                .is_some_and(|(height,material)|material!=3&&(height-point.y).abs()<0.11)
        })
    }
    fn traversal_segment_clear(&self,start:V,end:V)->bool {
        self.player_clear(end,false)&&PLAYER_STANDING_SAMPLES.iter().all(|height|{
            let offset=V::new(0.0,*height,0.0);
            self.sweep(start.add(offset),end.add(offset),PLAYER_RADIUS,0.01,true).is_none()
        })
    }
    fn plan_traversal(&self,start:V,yaw:f32)->Option<Traversal> {
        let direction=V::new(yaw.sin(),0.0,-yaw.cos());
        let contact=self.traversal_edge(start,direction)?;
        let distance=contact.sub(start).dot(direction);
        let mut lift=start.add(direction.mul((distance-PLAYER_RADIUS-0.055).max(0.0)));
        lift.y=contact.y+0.095;
        if !self.traversal_segment_clear(start,lift) {return None;}
        for offset in [0.38,0.50,0.64,0.78,0.93,1.07,1.20] {
            let mut landing=contact.add(direction.mul(offset));
            let Some((height,material))=self.floor_surface(landing.x,landing.z,start.y+1.05,1.38) else {continue;};
            if material==3 {continue;}
            let (kind,duration)=if (height-contact.y).abs()<0.10 {(TraversalKind::Climb,0.83)}
                else if (height-start.y).abs()<0.24 {(TraversalKind::Vault,0.72)}
                else {continue;};
            landing.y=height;
            if !self.traversal_support(landing,direction) {continue;}
            let crest=V::new(landing.x,lift.y,landing.z);
            if self.traversal_segment_clear(lift,crest)&&self.traversal_segment_clear(crest,landing) {
                return Some(Traversal {kind,points:[start,lift,crest,landing],yaw,contact,duration,elapsed:0.0,retreating:false});
            }
        }
        None
    }
    fn reset_traversal(&mut self) {
        self.traversal=None;
        self.traversal_state=[0.0;6];
        self.traverse_held=false;
    }
    fn advance_traversal(&mut self,start:V,dt:f32) {
        let Some(mut action)=self.traversal else {return;};
        let mut elapsed=if action.retreating {(action.elapsed-dt).max(0.0)} else {(action.elapsed+dt).min(action.duration)};
        let mut end=action.position(elapsed);
        if !self.traversal_segment_clear(start,end) {
            // Revalidate against new dynamic solid geometry without jumping across it.
            action.retreating=true;
            elapsed=(action.elapsed-dt).max(0.0);
            end=action.position(elapsed);
            if !self.traversal_segment_clear(start,end) {
                self.traversal=Some(action);
                self.state[6]=0.0;
                self.state[7]=1.0;
                return;
            }
        }
        self.state[0]=end.x;
        self.state[1]=end.y;
        self.state[2]=end.z;
        self.state[6]=end.sub(start).axis(0).hypot(end.z-start.z)/dt;
        self.state[7]=0.0;
        action.elapsed=elapsed;
        if elapsed==action.duration||(action.retreating&&elapsed==0.0) {
            self.traversal=None;
            self.traversal_state=[0.0;6];
        }else{
            self.traversal_state=[action.kind as u32 as f32,elapsed/action.duration,action.yaw,
                action.contact.x,action.contact.y,action.contact.z];
            self.traversal=Some(action);
        }
    }
    fn walk_position(&self,start:V,move_by:V)->Option<V> {
        let mut end=start.add(move_by);
        let above=start.y+WALK_STEP_UP;
        let depth=WALK_STEP_UP+WALK_STEP_DOWN;
        let (height,material)=self.floor_surface(end.x,end.z,above,depth)?;
        if material==3 {return None;}
        end.y=height;
        // Check the next riser slightly beyond the collision envelope so that
        // the sweep can approach a tread even when accelerating from rest.
        let foot_reach=move_by.unit().mul(PLAYER_RADIUS+0.032);
        let toe=end.add(foot_reach);
        if let Some((upper,surface))=self.floor_surface(toe.x,toe.z,above,depth) {
            if surface!=3 {end.y=end.y.max(upper);}
        }
        // A gradual descent can still leave the trailing heel on higher ground.
        if end.y<start.y-0.002 {
            let heel=end.sub(foot_reach);
            if let Some((rear,surface))=self.floor_surface(heel.x,heel.z,start.y+0.11,depth) {
                if surface!=3 {end.y=end.y.max(rear.min(start.y));}
            }
        }
        // Test the upper body before and after an elevation change. On the same
        // level, the swept body also catches thin rails between simulation steps.
        if !self.player_clear(end,self.player_crouched) {return None;}
        let check_from=start.y.max(end.y);
        for &height in player_samples(self.player_crouched) {
            let from=V::new(start.x,check_from+height,start.z);
            let to=V::new(end.x,check_from+height,end.z);
            if self.sweep(from,to,PLAYER_RADIUS,0.01,true).is_some() {return None;}
        }
        Some(end)
    }
    fn prepare_lights(&mut self,camera:V) {
        self.active_lights.clear();
        for light in self.static_lights.iter().copied().chain(self.dynamic_objects.iter().filter_map(object_light)) {
            if light.position.sub(camera).dot(light.position.sub(camera))<(350.0+light.radius).powi(2) {self.active_lights.push(light);}
        }
        self.active_lights.sort_unstable_by(|a,b|a.position.sub(camera).dot(a.position.sub(camera)).total_cmp(&b.position.sub(camera).dot(b.position.sub(camera))));
        self.active_lights.truncate(28);
    }
    fn shade(&self,obj:&Object,t:f32,n:V,p:V,view:&RayGrid,ray:V,projected_depth:f32,outline_normal:&mut V)->(u8,V) {
        let footprint=projected_depth*view.footprint();
        let world_n=*outline_normal;let diffuse=world_n.dot(SUN).max(0.0);
        let incidence=world_n.dot(ray).abs();
        if obj.material==17 {
            let upper=(0.48+p.y/obj.h.y*0.42+diffuse*0.22).clamp(0.0,1.0);
            let underside=V::new(0.63,0.74,0.84);
            let cloud=underside.mul(1.0-upper).add(obj.color.mul(upper));
            let opacity=((incidence*4.6).clamp(0.0,1.0))*(0.72+upper*0.22);
            let ripples=(p.x*0.018+p.z*0.022+p.y*0.043+obj.phase).sin();
            let glyph=if incidence<0.24 {b'.'}else if ripples>0.62 {b'~'}else if ripples< -0.48 {b':'}else if upper>0.69 {b'o'}else{b'-'};
            return (glyph,daylight(ray).mul(0.19*(1.0-opacity)).add(cloud.mul(opacity*(0.42+upper*0.22))));
        }
        let lighting=0.51+diffuse*0.73;
        let mut color=obj.color.mul(lighting);
        let mut glyph=if obj.glyph==b'#' {b'.'}else{obj.glyph};
        let horizontal=if obj.shape==2 {(p.z/obj.h.z).atan2(p.x/obj.h.x)*(obj.h.x+obj.h.z)*0.5}
            else if obj.shape==3 {if n.x.abs()>0.5 {p.z+obj.p.z}else{p.x+obj.p.x}}
            else if n.x.abs()>0.5 {p.z+obj.h.z}else {p.x+obj.h.x};
        let vertical=if obj.shape==2||obj.shape==3 {p.y+obj.p.y}else{p.y+obj.h.y};
        let world_x=if obj.shape==3 {p.x+obj.p.x}else{p.x};
        let world_z=if obj.shape==3 {p.z+obj.p.z}else{p.z};
        match obj.material {
            30=>{
                let local_ray=obj.local(ray);
                let (front,axis,sign)=obj.front_of_window(p,local_ray);
                if axis!=1 {
                    let wall_n=obj.world(V::along(axis,sign));
                    let across=obj.world(V::along(2-axis,1.0));
                    let (span_x,span_y)=view.facade_span(ray,wall_n,across,obj.world(V::along(1,1.0)),projected_depth);
                    let half_width=obj.h.axis(2-axis);
                    let width=half_width*2.0;
                    let height=obj.h.y*2.0;
                    let span_x=span_x.min(width);
                    let span_y=span_y.min(height);
                    if span_x>0.80||span_y>0.78 {
                        // Measure opening coverage across the cell, rather than losing
                        // the whole window when its centre ray lands on a mullion.
                        *outline_normal=wall_n;
                        let pitch=fitted_pitch(width,obj.wx);
                        let level=fitted_pitch(height,obj.wy);
                        let u=front.axis(2-axis)+half_width;
                        let v=front.y+obj.h.y;
                        let (bx,bay,bay_ink)=facade_band(u,pitch,span_x,width,0.5,obj.detail,1.42);
                        let (by,floor,floor_ink)=facade_band(v,level,span_y,height,0.55,obj.phase,1.53);
                        let opening=bay*floor;
                        let phase=fract(u/bx);
                        let band=fract(v/by);
                        let sill_phase=(band+0.45).rem_euclid(1.0)-0.5;
                        let sill=by>=level*1.5&&sill_phase.abs()<=(span_y/by*0.50).min(0.29);
                        let pattern=obj.mask%4;
                        glyph=if floor<0.27||sill {b'='}else if bay<0.23 {b'|'}
                            else if opening<0.31 {if band<0.55 {b'u'}else{b'n'}}else if phase<0.35 {b'['}
                            else if phase>0.65 {b']'}else{[b'H',b'n',b'H',b'8'][pattern as usize]};
                        let wall=obj.color.mul(lighting*0.91).add(obj.trim.mul(0.23));
                        let pane=obj.color.mul(lighting*0.34).add(V::new(0.033,0.051,0.063));
                        let coverage=(opening*0.58+bay_ink*floor_ink*0.42).sqrt();
                        color=wall.mul(1.0-coverage).add(pane.mul(coverage));
                        if matches!(glyph,b'u'|b'n') {color=color.mul(0.73);}
                        // Large scale storeys use the original building's sash variation.
                        if opening>0.37&&bx>=pitch*1.5 {
                            let bay_index=(u/bx).floor() as i32;
                            let level_index=(v/by).floor() as i32;
                            if (bay_index*5+level_index*3+(obj.mask/4) as i32).rem_euclid(11)==4 {
                                color=color.add(V::new(0.16,0.115,0.055));
                            }
                        }
                    }else if let Some(hit)=obj.window_hit(front,local_ray,axis,sign) {
                        match hit.surface {
                            WindowSurface::Jamb=>{
                                glyph=if hit.normal.y.abs()>0.5 {b'_'}else{b'|'};
                                color=obj.color.mul(lighting*0.70);
                            },
                            WindowSurface::Frame {rail}=>{
                                glyph=if rail {b'='}else{b'|'};
                                color=obj.trim.mul(lighting*0.83);
                            },
                            WindowSurface::Pane {along}=>{
                                glyph=if span_x<0.18&&span_y<0.30 {
                                    // Large panes read as holes bounded by their real frames.
                                    if along<0.12 {b'['}else if along>0.88 {b']'}else {b' '}
                                }else if along<0.28 {b'['}else if along>0.72 {b']'}else{b'H'};
                                color=if hit.address==4||hit.address==16 {V::new(0.43,0.33,0.21)}
                                    else{obj.color.mul(0.25).add(V::new(0.055,0.091,0.115))};
                            },
                        }
                    }else{
                        let course=fract((front.y+obj.h.y)/fitted_pitch(obj.h.y*2.0,obj.wy));
                        let grit=(world_x*1.71+world_z*1.87).sin()*(vertical*2.31+obj.phase).cos();
                        glyph=if course<0.09 {b'_'}else if grit>0.79 {b'.'}else{b' '};
                    }
                }else{
                    let seam=fract(world_x/visible_pitch(2.7,footprint));
                    glyph=if seam<0.12 {b'-'}else if (world_x*0.71+world_z*1.31).sin()>0.73 {b'.'}else{b' '};
                }
            },
            1|10|19 if n.y.abs()<0.7 => {
                let across=if obj.shape==2 {V::new(-n.z,0.0,n.x).unit()}
                    else if n.x.abs()>0.5 {V::new(0.0,0.0,1.0)}else{V::new(1.0,0.0,0.0)};
                let up=V::new(0.0,1.0,0.0);
                let (span_x,span_y)=view.facade_span(ray,world_n,obj.world(across),obj.world(up),projected_depth);
                let wx=visible_pitch(obj.wx.max(1.0),span_x);
                let wy=visible_pitch(obj.wy.max(1.0),span_y);
                let bay=(horizontal+obj.phase)/wx;
                let storey=vertical/wy;
                let x=fract(bay);
                let y=fract(storey);
                let lit=obj.mask&(1<<((bay.floor() as i32+storey.floor() as i32*3).rem_euclid(16) as u32))!=0;
                let mullion=x.min(1.0-x)<(span_x/wx*0.62).clamp(0.10,0.25);
                let slab=y.min(1.0-y)<(span_y/wy*0.61).clamp(0.085,0.27);
                if slab||mullion {
                    color=obj.color.mul(0.48).add(obj.trim.mul(0.76)).mul(lighting);
                    glyph=match (slab,mullion) {(true,true)=>b'+',(true,false)=>b'=',_=>b'|'};
                }else if y<0.30||y>0.86 {
                    glyph=if obj.material==19 {b':'}else{b'-'};
                }else {
                    color=obj.color.mul(lighting*if lit {1.08+obj.emission*0.42}else{0.59});
                    glyph=if x<0.33 {b'['}else if x>0.67 {b']'}else if obj.detail>1.0||wx>obj.wx {b'H'}else{b':'};
                }
            },
            1|10|19=> {
                let seam=fract((world_x+world_z*0.35)/visible_pitch(3.8,footprint));
                glyph=if seam<0.22 {b'/'}else if seam<0.32 {b'-'}else{b' '};
            },
            2|24=>{
                if obj.shape==0&&(SERVICE_FINISH..=SERVICE_FINISH+1.0).contains(&obj.detail) {
                    let age=obj.detail-SERVICE_FINISH;
                    let upkeep=obj.phase;
                    let p=obj.world(p).add(obj.p);
                    let stain=(p.x*0.76+p.z*0.29).sin()*(p.z*0.81-p.x*0.28).cos();
                    let wear=age*(1.0-upkeep);
                    let cut_x=fract((p.x+stain*wear*0.11)/obj.wx);
                    let cut_z=fract((p.z+stain*wear*0.07)/obj.wy);
                    let joint_x=cut_x<0.072||cut_x>0.928;
                    let joint_z=cut_z<0.062||cut_z>0.938;
                    let readable=footprint<1.1&&incidence>0.12;
                    glyph=if readable&&joint_x&&joint_z {b'+'}
                        else if readable&&joint_z {b'_'}
                        else if readable&&joint_x {if wear>0.45&&stain>0.12 {b'/'}else{b':'}}
                        else if stain>0.82-wear*0.80 {if wear>0.45&&stain>0.74 {b','}else{b'.'}}
                        else {b' '};
                    color=color.mul(0.92+stain*wear*0.25+upkeep*0.13);
                }else{
                    let a=fract(world_x/obj.wx.max(1.0));let b=fract(world_z/obj.wy.max(1.0));
                    let grain=(world_x*0.78+world_z*0.41).sin();
                    glyph=if footprint>4.0||incidence<0.11 {if grain>0.82 {b'.'}else{b' '}}
                        else if a<0.09&&b<0.10 {b'+'}else if a<0.09 {b':'}else if b<0.10 {b'-'}
                        else if grain>0.68 {b'.'}else{b' '};
                }
            },
            3=>{
                let wave=((p.x+obj.p.x)*0.085+(p.z+obj.p.z)*0.21+self.time*0.62).sin();
                let crest=(wave*0.66+((p.x+obj.p.x)*0.18-(p.z+obj.p.z)*0.17).sin()*0.34).max(0.0);
                let detail=(1.0-footprint/14.0).clamp(0.0,1.0);
                color=obj.color.mul(0.65+crest*0.40*detail).add(V::new(0.04,0.073,0.12).mul(1.0-incidence*0.55));
                let band=(p.z*0.17+p.x*0.028+self.time*0.52).sin();
                glyph=if footprint<8.0&&crest>0.47 {b'~'}else if band>0.33 {b'-'}else{b'.'};
                let mist=(1.0-(-t*0.00032).exp())*0.45;
                return (glyph,color.mul(1.0-mist).add(daylight(ray).mul(mist*0.52)));
            },
            4=>{
                let texture=(p.x*1.15+p.z*1.7+p.y*2.1+obj.phase).sin();
                glyph=if texture>0.58 {b'*'}else if texture< -0.34 {b';'}else{b'+'};
                color=color.mul(0.91+texture*0.13);
            },
            5=> {
                let spacing=visible_pitch(obj.wx.max(1.0),footprint);
                let seam=fract((horizontal+vertical*0.43)/spacing)<0.28;
                glyph=if obj.glyph==b'/'&&seam {b'/'}else if obj.glyph!=b'#'&&obj.glyph!=b'|'&&obj.glyph!=b'/' {obj.glyph}
                    else if n.y.abs()<0.5&&seam {b'|'}else if n.y.abs()<0.5 {b':'}else{b'-'};
            },
            6|12|33=>{color=obj.color.mul(1.25+obj.emission);glyph=obj.glyph;},
            8=>{
                color=obj.color.mul(1.25+obj.emission);
                glyph=if obj.glyph.is_ascii_alphanumeric()&&view.sign_slot(obj).is_some() {b' '}else{b'+'};
            },
            34=>{color=obj.color.mul(1.17);glyph=if n.y.abs()<0.55 {b':'}else{b'.'};},
            36=>{
                let fold=(p.y*23.0+(p.z*7.3).sin()).sin();
                glyph=if fold>0.65 {b':'}else if fold< -0.28 {b'.'}else{b','};
                color=color.mul(0.91+fold*0.10);
            },
            37=>{
                let scale=fract((p.y+p.x.abs()*0.66)*11.3+p.z*7.3);
                glyph=if n.y>0.65&&scale<0.40 {b'='}else if scale>0.70 {b':'}else{b'.'};
                color=color.mul(0.87+scale*0.18);
            },
            38=>{
                let coat=(p.x*18.0+p.z*9.0+p.y*15.7).sin();
                glyph=if coat>0.39 {b';'}else if coat< -0.39 {b','}else{b'.'};
                color=color.mul(0.92+coat*0.11);
            },
            39=>{
                let direction=obj.phase;
                let across=world_x*direction.cos()+world_z*direction.sin();
                let stripe=(across/obj.wx*3.1415927).cos();
                let resolved=(1.0-footprint/(obj.wx*1.85)).clamp(0.0,1.0);
                let grain=(world_x*0.78+world_z*0.97).sin();
                let managed=obj.detail>0.1;
                color=color.mul(0.87+if managed {stripe*resolved*0.19}else{grain*0.048});
                glyph=if managed&&resolved>0.44&&stripe>0.47&&grain>0.29 {b'-'}
                    else if grain>0.42 {b'.'}else if obj.detail<0.1&&grain< -0.84 {b','}else{b' '};
            },
            40=>{
                let rake=(world_x*5.61+world_z*2.29).sin();
                color=color.mul(0.88+rake*0.064);
                glyph=if footprint<0.55&&rake>0.41 {b':'}else if rake> -0.13 {b'.'}else{b' '};
            },
            41=>{
                let u=fract(horizontal/visible_pitch(obj.wx.max(0.3),footprint));
                let v=if n.y.abs()>0.64 {world_z}else{vertical};
                let course=fract(v/visible_pitch(obj.wy.max(0.3),footprint));
                let joint=course<0.094||u<0.072;
                color=color.mul(if joint {0.68}else{1.07});
                glyph=if course<0.094 {b'-'}else if u<0.072 {b':'}else if n.y.abs()>0.67 {b'.'}else{b','};
            },
            42=>{color=obj.color.mul(1.42);glyph=b'o';},
            7=>{let grain=(p.x*0.5+p.z*0.7).sin();glyph=if grain>0.78 {b','}else if grain< -0.77 {b'.'}else{b' '};},
            11=>{if obj.glyph==b'#' {glyph=if (world_x*0.83-world_z*0.52).sin()>0.79 {b'.'}else{b' '};}},
            13=> {let stripe=fract((p.y+obj.h.y)*8.0);if obj.detail==13.0&&(stripe<0.12||stripe>0.91) {color=V::new(0.76,0.78,0.71);glyph=b'=';}else if obj.glyph!=b'#' {glyph=obj.glyph;}},
            14=> {let wave=((p.y+obj.p.y)*0.009+self.time*0.19+obj.phase).sin()*0.5+0.5;
                color=obj.color.mul(0.9+wave*0.33).add(V::new(0.38,0.12,0.31).mul(wave*0.24));
                if n.y.abs()<0.6&&fract(vertical/8.0)<0.22 {glyph=b'|';}
            },
            20=>{color=color.mul(1.25).add(obj.color.mul(obj.emission));glyph=b'=';},
            21|22=>{
                let groove=fract((horizontal+vertical*0.34)/visible_pitch(obj.wx.max(0.35),footprint));
                glyph=if obj.material==22&&obj.glyph==b'/'&&n.y.abs()>0.6&&obj.h.x.max(obj.h.z)>1.4 {
                    let panel=(obj.wx*6.5).max(1.65);
                    let lap=fract((horizontal+0.38)/panel);
                    let lap_z=fract((world_z+0.52)/2.12);
                    if footprint<panel*0.75&&lap<0.14&&lap_z<0.72 {b'/'}
                    else if footprint<1.0&&lap_z<0.12 {b'-'}
                    else if (horizontal*1.73+world_z*1.09).sin()>0.86 {b'.'}else{b' '}
                }else if groove<0.27&&obj.material==22 {b'/'}else{obj.glyph};
                color=color.mul(0.84+groove*0.20);
            },
            23=>{
                if obj.h.y>1.25&&obj.h.x.max(obj.h.z)>2.0 {
                    // The wall surface recedes; seams, pipes and window edges carry the form.
                    let course=vertical/obj.wy.max(0.19);
                    let vertical_joint=fract(horizontal/obj.wx.max(0.26)+course.floor()*0.5);
                    let patina=(horizontal*0.69+obj.p.x*0.19).sin()*(vertical*0.83+horizontal*0.23).cos();
                    glyph=if footprint<0.34&&fract(course)<0.10 {b'-'}
                        else if obj.detail==1.0&&footprint<0.33&&vertical_joint<0.09 {b':'}
                        else if patina>0.25 {b'.'}else{b' '};
                    color=color.mul(0.80+0.19*diffuse);
                    if obj.shape==0&&(SERVICE_FINISH..=SERVICE_FINISH+1.0).contains(&obj.parameter) {
                        let age=obj.parameter-SERVICE_FINISH;
                        let drip=(horizontal*2.31+obj.p.x*0.34).cos();
                        let y=obj.world(p).y+obj.p.y;
                        let damp=(1.0-(y-0.3)/(0.85+0.43*drip)).clamp(0.0,1.0);
                        color=color.mul(1.0-age*(damp*0.33+patina*0.15));
                        if footprint<0.72&&age>0.47&&damp>0.16&&drip+patina>0.84 {
                            glyph=if drip>0.65 {b';'}else{b','};
                        }
                    }
                }else{glyph=if footprint<0.54&&fract(vertical/0.32)<0.15 {b'-'}else{obj.glyph};}
            },
            26=>{
                let grain=fract((horizontal+vertical*0.06)/visible_pitch(0.26,footprint));
                glyph=if n.y.abs()>0.6&&grain<0.19 {b'/'}else if obj.glyph==b'#' {b'-'}else{obj.glyph};
                color=color.mul(0.85+grain*0.19);
            },
            27=>{
                let pitch=obj.wx.clamp(1.1,4.0);
                let lap=fract(horizontal/pitch);
                let transverse=fract((world_z+0.43)/obj.wy.clamp(1.2,4.4));
                let roof_joint=footprint<pitch*0.78&&lap<0.14&&transverse<0.75;
                glyph=if n.y.abs()>0.6 {
                    if roof_joint {b'/'}else if (world_x*0.56+world_z*0.94).sin()>0.76 {b'.'}else{b' '}
                }else{b'='};
                color=color.mul(if roof_joint {0.67}else{0.89});
            },
            _=>{}
        }
        if ![1,10,19,6,8,12,20].contains(&obj.material) {color=color.add(obj.color.mul(obj.emission));}
        if obj.material!=6&&obj.material!=8&&obj.material!=12 {
            let point=if obj.shape==3 {p.add(obj.p)}else{obj.world(p).add(obj.p)};
            for light in &self.active_lights {let delta=point.sub(light.position);let distance2=delta.dot(delta);
                if distance2>=light.radius*light.radius||distance2<0.01 {continue;}
                let distance=distance2.sqrt();let direction=delta.mul(1.0/distance);let mut strength=(1.0-distance/light.radius).powi(2)*world_n.dot(direction.mul(-1.0)).max(0.0);
                if light.spot {strength*=((direction.dot(light.direction)-0.84)/0.16).clamp(0.0,1.0).powi(2);}
                if light.spot&&strength>0.045 {
                    if let Some((moving,index,blocking,_,_))=self.trace(light.position.add(direction.mul(0.6)),direction) {
                        let blocker=if moving {&self.dynamic_objects[index]}else{&self.objects[index]};
                        if blocking<distance-0.9&&blocker.material!=16 {continue;}
                    }
                }
                color=color.add(light.color.mul(strength*if light.spot {0.8}else{0.48}));
            }
        }
        let fog=(-t*0.000055).exp();
        color=color.mul(fog).add(V::new(0.41,0.53,0.64).mul(1.0-fog));
        (glyph,color)
    }
    fn surface_color(&self,view:&RayGrid,ray:V,ray_scale:f32)->(u8,V,Surface) {
        let d=ray.mul(ray_scale);
        let mut origin=view.origin;let mut travelled=0.0;let mut transmission=1.0;let mut glass=V::default();let mut smoke=false;
        for _ in 0..5 {
            if let Some((dynamic,index,t,n,p))=self.trace(origin,d) {
                let obj=if dynamic {&self.dynamic_objects[index]}else{&self.objects[index]};
                if obj.material==32||obj.material==35 {let alpha=(obj.detail*obj.world(n).dot(d).abs().clamp(0.08,1.0)).clamp(0.035,0.65);
                    glass=glass.add(obj.color.mul(alpha*transmission));transmission*=1.0-alpha;smoke|=obj.material==32;
                    origin=origin.add(d.mul(t+0.025));travelled+=t+0.025;continue;}
                if obj.material==16 {glass=glass.add(obj.color.mul(0.055*transmission));transmission*=0.91;origin=origin.add(d.mul(t+0.025));travelled+=t+0.025;continue;}
                let depth=travelled+t;
                let mut normal=obj.world(n);
                let (glyph,c)=self.shade(obj,depth,n,p,view,d,depth*ray_scale,&mut normal);
                let wall=if !dynamic&&obj.shape==0&&obj.h.y>=4.0&&normal.y.abs()<0.38
                    &&matches!(obj.material,1|10|14|19|30) {index as u32+1}else{0};
                return (glyph,c.mul(transmission).add(glass),Surface {depth,normal,wall,
                    outline:matches!(obj.material,0|1|4|5|10|14|19|20|21|22|23|26|27|28|29|30|36|37|38)});
            }
            break;
        }
        let sun=d.dot(SUN);
        let glyph=if smoke {b'~'}else if sun>0.9994 {b'*'}else if sun>0.998 {b'.'}else{b' '};
        let sky_ink=if sun>0.998 {daylight(d)}else{daylight(d).mul(0.23).add(V::new(0.015,0.045,0.085))};
        (glyph,sky_ink.mul(transmission).add(glass),Surface {depth:FAR,normal:V::default(),outline:false,wall:0})
    }
    fn bird_marks(&mut self,view:&RayGrid) {
        // A distant bird can fall between all primary rays. Project its real
        // position, and use both cell depth and a sightline to keep it behind roofs.
        for obj in self.dynamic_objects.iter().filter(|obj|obj.material==18) {
            let offset=obj.p.sub(view.origin);
            let depth=offset.dot(view.forward);
            if depth<55.0 {continue;}
            let x=(view.columns as f32*0.5+offset.dot(view.right)/(depth*view.dx)).floor() as isize;
            let y=(view.rows as f32*0.5-offset.dot(view.up)/(depth*view.dy)).floor() as isize;
            if x<0||y<0||x>=view.columns as isize||y>=view.rows as isize {continue;}
            let i=y as usize*view.columns+x as usize;
            if self.surfaces[i].depth<depth-0.45 {continue;}
            let distance=offset.dot(offset).sqrt();
            let (_,_,sightline)=self.surface_color(view,offset,1.0/distance);
            if sightline.depth<distance-1.15 {continue;}
            self.pixels[i*4]=obj.glyph;
            self.pixels[i*4+1..i*4+4].copy_from_slice(&rgb8(obj.color.mul(0.72).add(V::new(0.23,0.28,0.31))));
            self.surfaces[i].depth=depth;
        }
    }
    fn ball_marks(&mut self,view:&RayGrid) {
        for (expected,obj) in self.dynamic_objects.iter().enumerate().filter(|(_,obj)|obj.material==42) {
            let offset=obj.p.sub(view.origin);
            let depth=offset.dot(view.forward);
            if !(1.0..=158.0).contains(&depth) {continue;}
            let (x,y)=view.project(offset,depth);
            if x<0.0||x>=view.columns as f32||y<0.0||y>=view.rows as f32 {continue;}
            let i=y as usize*view.columns+x as usize;
            if self.surfaces[i].depth+depth*view.footprint().max(0.006)*1.75<depth {continue;}
            let Some((true,index,_,_,_))=self.trace(view.origin,offset.unit()) else {continue;};
            if index!=expected {continue;}
            self.pixels[i*4]=if depth<18.0 {b'o'}else{b'*'};
            self.pixels[i*4+1..i*4+4].copy_from_slice(&[249,246,231]);
            self.surfaces[i].depth=depth;
        }
    }
    fn recover_contours(&mut self,view:&RayGrid) {
        for (i,&probe) in self.contour_probes.iter().enumerate() {
            let (dx,dy,glyph)=match probe {
                1=>(0.42,0.0,b'|'),2=>(-0.42,0.0,b'|'),4=>(0.0,0.42,b'_'),8=>(0.0,-0.42,b'_'),
                // Adjacent sides can both see the same sloped roof edge.
                5=>(0.37,0.37,b'/'),6=>(-0.37,0.37,b'\\'),
                9=>(0.37,-0.37,b'\\'),10=>(-0.37,-0.37,b'/'),
                _=>continue, // Preserve gaps between opposing edges.
            };
            let ray=view.ray((i%view.columns) as f32+0.5+dx,(i/view.columns) as f32+0.5+dy);
            let scale=1.0/ray.dot(ray).sqrt();
            let (_,ink,hit)=self.surface_color(view,ray,scale);
            if !hit.outline||hit.depth*scale+6.0>=self.surfaces[i].depth {continue;}
            self.pixels[i*4]=glyph;
            self.pixels[i*4+1..i*4+4].copy_from_slice(&rgb8(ink.mul(0.82)));
            self.surfaces[i].depth=hit.depth*scale;
        }
    }
    fn recover_wall_gaps(&mut self,view:&RayGrid) {
        // Adjacent centre rays can both hit masonry while a visible alley sits between them.
        let mut budget=view.columns*view.rows/11;
        for y in 0..view.rows {for x in 0..view.columns-1 {
            if budget==0 {return;}
            let i=y*view.columns+x;
            let left=self.surfaces[i];
            let right=self.surfaces[i+1];
            if left.wall==0||right.wall==0||left.wall==right.wall
                ||left.depth.min(right.depth)<68.0||left.depth.max(right.depth)>5400.0 {continue;}
            budget-=1;
            let row=y as f32+0.5;
            let Some((_,west))=view.wall_edges(&self.objects[left.wall as usize-1],row) else {continue;};
            let Some((east,_))=view.wall_edges(&self.objects[right.wall as usize-1],row) else {continue;};
            let start=west.column.max(x as f32+0.5);
            let end=east.column.min(x as f32+1.5);
            if end-start<0.025 {continue;}
            let column=(start+end)*0.5;
            let ray=view.ray(column,row);
            let scale=1.0/ray.dot(ray).sqrt();
            let depth=west.depth.max(east.depth);
            let margin=(depth*view.dx*0.14).max(0.24);
            if self.trace(view.origin,ray.mul(scale)).is_some_and(|(_,_,t,_,_)|t*scale<=depth+margin) {continue;}
            let cell=(i+usize::from(column>=x as f32+1.0))*4;
            self.pixels[cell]=b'|';
            for c in &mut self.pixels[cell+1..cell+4] {*c=(*c as f32*0.58+11.0) as u8;}
        }}
    }
    fn queue_feature(view:&RayGrid,surfaces:&[Surface],pixels:&[u8],probes:&mut [Option<FeatureProbe>],feature:FeatureSegment) {
        let FeatureSegment {index,offset,axis,kind}=feature;
        let depth=offset.dot(view.forward);
        let slope=axis.dot(view.forward);
        if depth-slope.abs()<1.0 {return;}
        let (ax,ay)=view.project(offset.sub(axis),depth-slope);
        let (bx,by)=view.project(offset.add(axis),depth+slope);
        if ax.max(bx)<0.0||ay.max(by)<0.0||ax.min(bx)>=view.columns as f32||ay.min(by)>=view.rows as f32 {return;}
        let sx=bx-ax;let sy=by-ay;let length=sx.abs().max(sy.abs());
        if length<0.33 {return;}
        let glyph=if sx.abs()>sy.abs()*2.0 {
            if kind==FeatureKind::Eave {b'_'}else{b'-'}
        }else if sy.abs()>sx.abs()*2.0 {b'|'}else if sx*sy>0.0 {b'\\'}else{b'/'};
        let samples=(length*1.25).ceil().clamp(1.0,96.0) as usize;
        for sample in 0..samples {
            let along=(sample as f32+0.5)*2.0/samples as f32-1.0;
            let ray=offset.add(axis.mul(along));let depth=depth+slope*along;
            let (x,y)=view.project(ray,depth);
            if x<0.0||y<0.0||x>=view.columns as f32||y>=view.rows as f32 {continue;}
            let i=y as usize*view.columns+x as usize;
            let centre=surfaces[i].depth;
            match kind {
                FeatureKind::Facade if centre<depth+(depth*view.dx*0.18).max(1.2)=>continue,
                FeatureKind::Eave if centre<depth+(depth*view.dx*0.18).max(2.0)=>continue,
                FeatureKind::Trim if centre<depth-(0.6+depth*0.016)||
                    ((centre-depth).abs()<0.34&&matches!(pixels[i*4],b'|'|b'-'|b'_'|b'/'|b'\\'))=>continue,
                _=>{}
            }
            if probes[i].is_none_or(|p|depth<p.depth) {
                probes[i]=Some(FeatureProbe {index,ray,depth,glyph,kind});
            }
        }
    }
    fn recover_thin_features(&mut self,view:&RayGrid) {
        // Antennas, wires and a distant slender building can fall between cell
        // centres. Project their axes and trace the actual object before inking.
        self.feature_probes.resize(self.surfaces.len(),None);
        self.feature_probes.fill(None);
        for feature in &self.thin_features {
            let obj=&self.objects[feature.index];let center=obj.p.sub(view.origin);
            let offset=center.add(feature.rim.mul(if feature.rim.dot(center)>0.0 {-1.0}else{1.0}));
            let depth=offset.dot(view.forward);
            if !(72.0..=FAR).contains(&depth) {continue;}
            let cell_width=depth*view.dx;
            let limit=cell_width*1.18;
            let roof_slab=feature.kind==FeatureKind::Eave;
            if roof_slab&&feature.width>depth*view.dy*0.80 {continue;}
            if feature.kind!=FeatureKind::Trim&&obj.shape==0&&depth*view.dy>=2.0&&depth<=5200.0 {
                // Check the true top of each face toward the camera. Both the
                // entire ledge and gaps between rooflines can straddle rows.
                let eye=obj.local(center.mul(-1.0));
                for face in [0,2] {
                    let side=eye.axis(face);
                    if side.abs()<=obj.h.axis(face) {continue;}
                    let off=V::new(0.0,obj.h.y-0.065_f32.min(obj.h.y*0.35),0.0)
                        .add(V::along(face,obj.h.axis(face)*0.998*side.signum()));
                    let axis=V::along(2-face,obj.h.axis(2-face)*0.98);
                    let segment=FeatureSegment {index:feature.index,offset:center.add(obj.world(off)),
                        axis:obj.world(axis),kind:if roof_slab {FeatureKind::Trim}else{FeatureKind::Eave}};
                    Self::queue_feature(view,&self.surfaces,&self.pixels,&mut self.feature_probes,segment);
                }
            }
            if roof_slab {continue;}
            let kind=if feature.kind==FeatureKind::Facade {
                if feature.width>limit {continue;}
                let lateral=obj.local(view.right.sub(view.forward.mul(offset.dot(view.right)/depth)));
                let width=2.0*(lateral.x.abs()*obj.h.x+lateral.z.abs()*obj.h.z);
                if width>limit {continue;}
                FeatureKind::Facade
            }else{
                if depth>5200.0||feature.width>depth*view.dx.min(view.dy)*0.72 {continue;}
                FeatureKind::Trim
            };
            let segment=FeatureSegment {index:feature.index,offset,axis:feature.axis,kind};
            Self::queue_feature(view,&self.surfaces,&self.pixels,&mut self.feature_probes,segment);
        }
        let budget=(self.surfaces.len()/12).clamp(160,1800);
        let candidates=self.feature_probes.iter().flatten().count();
        // Distribute the cap across the screen when many distant roofs compete.
        let step=budget.min(candidates);
        let mut credit=candidates/2;
        for (i,probe) in self.feature_probes.iter().enumerate().filter_map(|(i,p)|p.map(|p|(i,p))) {
            credit+=step;
            if credit<candidates {continue;}
            credit-=candidates;
            let scale=1.0/probe.ray.dot(probe.ray).sqrt();
            let direction=probe.ray.mul(scale);
            let Some((false,index,distance,normal,point))=self.trace(view.origin,direction) else {continue;};
            if index!=probe.index {continue;}
            let obj=&self.objects[index];
            let depth=distance*probe.depth*scale;
            let (glyph,ink)=if probe.kind==FeatureKind::Facade {
                let mut face=obj.world(normal);
                let (glyph,ink)=self.shade(obj,distance,normal,point,view,direction,depth,&mut face);
                let glyph=if glyph==b' '||glyph==b'.' {probe.glyph}else{glyph};
                (glyph,ink.mul(0.97).add(V::new(0.10,0.10,0.09)))
            }else{(probe.glyph,obj.color.mul(0.90).add(V::new(0.12,0.13,0.12)))};
            self.pixels[i*4]=glyph;
            self.pixels[i*4+1..i*4+4].copy_from_slice(&rgb8(ink));
            self.surfaces[i].depth=depth;
        }
    }
    fn print_sign_letter(&mut self,view:&RayGrid,index:usize,dynamic:bool) {
        let obj=if dynamic {&self.dynamic_objects[index]}else{&self.objects[index]};
        let Some(SignSlot {center,depth,cell:i})=view.sign_slot(obj) else {return;};
        if self.surfaces[i].depth+(depth*view.dx*0.35).max(0.10)<depth {return;}

        // Put a single actual letter at its projected position. Test a small
        // set of filled strokes rather than tracing through a letter's hole.
        let mut checked=0;
        for (row,column) in [(3,2),(3,1),(3,3),(3,0),(3,4),(1,1),(1,3),(5,1),(5,3),(0,2),(6,2)] {
            if sign_row(obj.glyph,row)&(1<<(4-column))==0 {continue;}
            checked+=1;
            let local=V::new(((column as f32+0.5)*0.4-1.0)*obj.h.x,
                (1.0-(row as f32+0.5)*2.0/7.0)*obj.h.y,0.0);
            let ray=center.add(obj.world(local));
            if self.trace(view.origin,ray.unit()).is_some_and(|(t,j,_,_,_)|t==dynamic&&j==index) {
                self.pixels[i*4]=obj.glyph;
                self.pixels[i*4+1..i*4+4].copy_from_slice(&rgb8(obj.color.mul(1.13).add(V::new(0.27,0.27,0.25))));
                self.surfaces[i].depth=depth;
                break;
            }
            if checked==3 {break;}
        }
    }
    fn print_signs(&mut self,view:&RayGrid) {
        for n in 0..self.sign_letters.len() {
            self.print_sign_letter(view,self.sign_letters[n],false);
        }
        for i in 0..self.dynamic_objects.len() {
            let obj=&self.dynamic_objects[i];
            if obj.material==8&&obj.glyph.is_ascii_alphanumeric() {
                self.print_sign_letter(view,i,true);
            }
        }
    }
    fn render(&mut self,columns:usize,rows:usize,aspect:f32) {
        self.pixels.resize(columns*rows*4,0);
        self.surfaces.resize(columns*rows,Surface::default());
        self.contour_probes.resize(columns*rows,0);
        self.contour_probes.fill(0);
        let o=V::new(self.state[0],self.state[1],self.state[2]);let yaw=self.state[3];let pitch=self.state[4];let roll=self.state[5];
        self.prepare_lights(o);
        let forward=V::new(yaw.sin()*pitch.cos(),pitch.sin(),-yaw.cos()*pitch.cos());
        let right=V::new(yaw.cos(),0.0,yaw.sin());let up=V::new(-yaw.sin()*pitch.sin(),pitch.cos(),yaw.cos()*pitch.sin());
        let r=right.mul(roll.cos()).add(up.mul(roll.sin()));let u=up.mul(roll.cos()).sub(right.mul(roll.sin()));
        let tangent=0.62;
        let dx=2.0*tangent*aspect/columns as f32;
        let dy=2.0*tangent/rows as f32;
        let view=RayGrid {origin:o,forward,right:r,up:u,dx,dy,columns,rows};
        let pixel_scale=view.footprint();
        for y in 0..rows {for x in 0..columns {
            let ray=view.ray(x as f32+0.5,y as f32+0.5);
            let ray_scale=1.0/ray.dot(ray).sqrt();
            let (glyph,color,mut surface)=self.surface_color(&view,ray,ray_scale);
            if surface.depth<FAR {surface.depth*=ray_scale;}
            self.surfaces[y*columns+x]=surface;
            let index=(y*columns+x)*4;self.pixels[index]=glyph;
            self.pixels[index+1..index+4].copy_from_slice(&rgb8(color));
        }}
        // Compare against the tangent plane at the adjacent ray. A steep
        // depth gradient on a receding wall is not itself an edge.
        for y in 1..rows-1 {for x in 1..columns-1 {
            let i=y*columns+x;let s=self.surfaces[i];if !s.outline {continue;}
            let nx=s.normal.dot(r)*dx;
            let ny=-s.normal.dot(u)*dy;
            let facing=s.normal.dot(forward)+(x as f32+0.5-columns as f32*0.5)*nx+(y as f32+0.5-rows as f32*0.5)*ny;
            let mut gx=0.0_f32;
            let mut gy=0.0_f32;
            let mut edges_x=0.0_f32;
            let mut edges_y=0.0_f32;
            for (ox,oy,probe) in [(-1isize,0isize,1),(1,0,2),(0,-1,4),(0,1,8)] {
                let j=(i as isize+ox+oy*columns as isize) as usize;
                let q=self.surfaces[j];
                let nearby_facing=facing+ox as f32*nx+oy as f32*ny;
                let tolerance=(s.depth*pixel_scale*0.8).max(0.44);
                let behind_plane=facing*nearby_facing>0.0&&q.depth>s.depth*facing/nearby_facing+tolerance;
                let silhouette=q.depth==FAR||(behind_plane&&q.depth>s.depth+tolerance*0.5);
                let crease=q.outline&&s.depth<=q.depth&&q.depth-s.depth<tolerance*3.0&&s.normal.dot(q.normal)<0.68;
                if silhouette&&s.depth>180.0&&q.depth-s.depth>12.0 {
                    self.contour_probes[j]|=probe;
                }
                if silhouette||crease {
                    let weight=if silhouette {1.0}else{0.6};
                    gx+=ox as f32*weight;gy+=oy as f32*weight;
                    edges_x+=(ox as f32).abs()*weight;edges_y+=(oy as f32).abs()*weight;
                }
            }
            if edges_x+edges_y==0.0 {continue;}
            let j=i*4;
            let outline=if edges_x>edges_y*1.7 {b'|'}else if edges_y>edges_x*1.7 {b'_'}
                else if gx*gy>0.0 {b'/'}else if gx*gy<0.0 {b'\\'}else{b'+'};
            // A one-cell tower can have both depth edges on its front window.
            let opening=matches!(self.pixels[j],b'['|b']'|b'H'|b'8'|b'n'|b'u');
            if !opening||gx.abs()>=0.5||edges_y>0.0 {self.pixels[j]=outline;}
            // Shape edges lead the eye even where two faces have similar brick or glass.
            let edge_light=if s.depth>400.0 {75.0}else{91.0};
            for c in 1..4 {self.pixels[j+c]=(self.pixels[j+c] as f32*0.78+edge_light).min(255.0) as u8;}
        }}
        self.recover_contours(&view);
        self.recover_wall_gaps(&view);
        self.recover_thin_features(&view);
        self.print_signs(&view);
        self.bird_marks(&view);
        self.ball_marks(&view);
    }
}
#[no_mangle] pub extern "C" fn scene_capacity()->u32 {MAX_STATIC_OBJECTS}
#[no_mangle] pub extern "C" fn scene_buffer(count:u32)->*mut f32 {
    if count>MAX_STATIC_OBJECTS {return std::ptr::null_mut();}
    ENGINE.with(|e|{let mut e=e.borrow_mut();e.input.resize(count as usize*STRIDE,0.0);e.input.as_mut_ptr()})
}
#[no_mangle] pub extern "C" fn scene_commit(count:u32)->u32 {ENGINE.with(|e|{
    let mut e=e.borrow_mut();e.objects.clear();let count=(count as usize).min(e.input.len()/STRIDE);
    e.dynamic_objects.clear();e.dynamic_order.clear();e.dynamic_nodes.clear();e.time=0.0;e.player_crouched=false;e.reset_traversal();
    for i in 0..count {
        if let Some(obj)=decode_object(&e.input[i*STRIDE..(i+1)*STRIDE]) {e.objects.push(obj);}
    }
    e.static_lights=e.objects.iter().filter_map(object_light).collect();
    e.thin_features=e.objects.iter().enumerate().filter_map(|(i,obj)|ThinFeature::from_object(i,obj)).collect();
    e.sign_letters=e.objects.iter().enumerate().filter_map(|(i,obj)|{
        (obj.material==8&&obj.glyph.is_ascii_alphanumeric()).then_some(i)
    }).collect();
    e.order=(0..e.objects.len()).collect();e.nodes.clear();let len=e.objects.len();if len>0 {e.build(0,len,0);}len as u32
})}
#[no_mangle] pub extern "C" fn dynamic_buffer(count:u32)->*mut f32 {
    if count>MAX_DYNAMIC_OBJECTS {return std::ptr::null_mut();}
    ENGINE.with(|e|{let mut e=e.borrow_mut();e.dynamic_input.resize(count as usize*STRIDE,0.0);e.dynamic_input.as_mut_ptr()})
}
#[no_mangle] pub extern "C" fn dynamic_commit(count:u32)->u32 {ENGINE.with(|e|{let mut e=e.borrow_mut();e.dynamic_objects.clear();let count=(count as usize).min(e.dynamic_input.len()/STRIDE);
    for i in 0..count {if let Some(obj)=decode_object(&e.dynamic_input[i*STRIDE..(i+1)*STRIDE]) {e.dynamic_objects.push(obj);}}
    e.dynamic_order=(0..e.dynamic_objects.len()).collect();e.dynamic_nodes.clear();let len=e.dynamic_objects.len();if len>0 {e.build_dynamic(0,len);}len as u32
})}
#[no_mangle] pub extern "C" fn world_time()->f32 {ENGINE.with(|e|e.borrow().time)}
#[no_mangle] pub extern "C" fn player_crouched() -> u32 {ENGINE.with(|e|u32::from(e.borrow().player_crouched))}
#[no_mangle] pub extern "C" fn player_eye_height() -> f32 {ENGINE.with(|e|e.borrow().player_eye_height())}
#[no_mangle] pub extern "C" fn player_traversal_ptr() -> *const f32 {ENGINE.with(|e|e.borrow().traversal_state.as_ptr())}
#[no_mangle] pub extern "C" fn reset_player(x:f32,y:f32,z:f32,yaw:f32,pitch:f32)->u32 {ENGINE.with(|slot|{
    let mut e=slot.borrow_mut();
    let offsets=[(0.0,0.0),(0.55,0.0),(-0.55,0.0),(0.0,0.55),(0.0,-0.55)];
    for (dx,dz) in offsets {
        if let Some((height,material))=e.floor_surface(x+dx,z+dz,y+0.25,5.0) {
            if material!=3&&e.player_clear(V::new(x+dx,height,z+dz),false) {
                e.state=[x+dx,height,z+dz,yaw,pitch.clamp(-1.4,1.4),0.0,0.0,0.0];
                e.player_crouched=false;
                e.reset_traversal();
                return 1;
            }
        }
    }
    0
})}
#[no_mangle] pub extern "C" fn player_tick(dt:f32,flags:u32,turn_x:f32,turn_y:f32) {ENGINE.with(|slot|{
    let mut e=slot.borrow_mut();
    let dt=dt.clamp(0.0,0.05);
    if dt==0.0 {return;}
    e.time+=dt;
    let yaw=e.state[3]+turn_x*dt*1.7;
    e.state[3]=yaw;
    e.state[4]=(e.state[4]+turn_y*dt*1.3).clamp(-1.4,1.4);
    let start=V::new(e.state[0],e.state[1],e.state[2]);
    let held=flags&PLAYER_TRAVERSE_FLAG!=0;
    let trigger=held&&!e.traverse_held;
    e.traverse_held=held;
    if e.traversal.is_some() {
        e.advance_traversal(start,dt);
        return;
    }
    // Releasing crouch under a beam keeps the shorter body until standing is clear.
    e.player_crouched=flags&PLAYER_CROUCH_FLAG!=0 || (e.player_crouched&&!e.player_clear(start,false));
    if trigger&&!e.player_crouched {
        e.traversal=e.plan_traversal(start,yaw);
        if e.traversal.is_some() {
            e.advance_traversal(start,dt);
            return;
        }
    }
    let forward=(flags&1!=0) as i32-(flags&2!=0) as i32;
    let side=(flags&8!=0) as i32-(flags&4!=0) as i32;
    if forward==0&&side==0 {
        e.state[6]=0.0;
        e.state[7]=0.0;
        return;
    }
    let precise=flags&128!=0;
    let max_speed=if e.player_crouched {
        if precise {0.68} else {1.26}
    } else if precise {0.86} else if flags&16!=0 {7.7} else {2.12};
    let speed=e.state[6]+(max_speed-e.state[6])*(1.0-(-dt*10.0).exp());
    let speed=if e.player_crouched {speed.min(max_speed)} else {speed};
    let direction=V::new(yaw.sin(),0.0,-yaw.cos()).mul(forward as f32)
        .add(V::new(yaw.cos(),0.0,yaw.sin()).mul(side as f32)).unit();
    let delta=direction.mul(speed*dt);
    let straight=e.walk_position(start,delta);
    let end=straight.or_else(|| {
        [V::new(delta.x,0.0,0.0),V::new(0.0,0.0,delta.z)].into_iter()
            .filter(|part| part.dot(*part)>0.000_000_1)
            .filter_map(|part| e.walk_position(start,part))
            .max_by(|a,b| a.sub(start).dot(delta).total_cmp(&b.sub(start).dot(delta)))
    }).unwrap_or(start);
    e.state[0]=end.x;
    e.state[1]=end.y;
    e.state[2]=end.z;
    e.state[6]=(end.x-start.x).hypot(end.z-start.z)/dt;
    e.state[7]=if straight.is_none(){1.0}else{0.0};
})}
#[no_mangle] pub extern "C" fn player_camera_distance(x:f32,y:f32,z:f32)->f32 {ENGINE.with(|slot|{
    let e=slot.borrow();
    let origin=V::new(e.state[0],e.state[1]+e.player_eye_height(),e.state[2]);
    e.sweep(origin,V::new(x,y,z),0.20,0.13,true).map(|(fraction,_)|fraction.clamp(0.0,1.0)).unwrap_or(1.0)
})}
#[no_mangle] pub extern "C" fn static_camera_distance(x:f32,y:f32,z:f32,to_x:f32,to_y:f32,to_z:f32)->f32 {ENGINE.with(|slot|{
    slot.borrow().sweep(V::new(x,y,z),V::new(to_x,to_y,to_z),0.22,0.15,false)
        .map(|(fraction,_)|fraction.clamp(0.0,1.0)).unwrap_or(1.0)
})}
#[no_mangle] pub extern "C" fn reset_flight(x:f32,y:f32,z:f32,yaw:f32,pitch:f32) {ENGINE.with(|e|{let mut e=e.borrow_mut();e.state=[x,y,z,yaw,pitch,0.0,0.0,0.0];e.player_crouched=false;e.reset_traversal();})}
#[no_mangle] pub extern "C" fn flight_tick(dt:f32,flags:u32,turn_x:f32,turn_y:f32) {ENGINE.with(|e|{
    let mut e=e.borrow_mut();let dt=dt.clamp(0.0,0.05);e.time+=dt;
    e.state[3]+=turn_x*dt*1.7;e.state[4]=(e.state[4]+turn_y*dt*1.3).clamp(-1.45,1.45);
    let precise=flags&128!=0;
    let target=if flags&16!=0&&!precise {210.0}else if flags&1!=0 {if precise {6.0}else{34.0}}
        else if flags&2!=0 {if precise {-4.0}else{-13.0}}else{0.0};
    let response=if precise {8.0}else{3.5};
    e.state[6]+=(target-e.state[6])*(1.0-(-dt*response).exp());
    e.state[5]+=(-turn_x*0.16-e.state[5])*(1.0-(-dt*4.0).exp());
    let yaw=e.state[3];let pitch=e.state[4];let forward=V::new(yaw.sin()*pitch.cos(),pitch.sin(),-yaw.cos()*pitch.cos());
    let side=if flags&4!=0 {-1.0}else if flags&8!=0 {1.0}else{0.0};
    let vertical=if flags&32!=0 {1.0}else if flags&64!=0 {-1.0}else{0.0};
    let cross_speed=if precise {4.0}else{21.0};
    let delta=forward.mul(e.state[6]*dt).add(V::new(yaw.cos(),0.0,yaw.sin()).mul(side*cross_speed*dt)).add(V::new(0.0,vertical*cross_speed*dt,0.0));
    let start=V::new(e.state[0],e.state[1],e.state[2]);let mut end=start.add(delta);e.state[7]=0.0;
    if let Some((fraction,n))=e.collide(start,end) {let contact=start.add(delta.mul(fraction.min(1.0)));let remainder=delta.mul(1.0-fraction.min(1.0));let slide=remainder.sub(n.mul(remainder.dot(n).min(0.0)));end=contact;
        if e.collide(contact,contact.add(slide)).is_none() {end=end.add(slide);}e.state[6]*=0.85;e.state[7]=1.0;}
    e.state[0]=end.x.clamp(-4200.0,4200.0);e.state[1]=end.y.clamp(1.1,1500.0);e.state[2]=end.z.clamp(-4500.0,4200.0);
})}
#[no_mangle] pub extern "C" fn state_ptr()->*const f32 {ENGINE.with(|e|e.borrow().state.as_ptr())}
#[no_mangle] pub extern "C" fn render_ascii(columns:u32,rows:u32,aspect:f32)->*const u8 {ENGINE.with(|e|{let mut e=e.borrow_mut();e.render(columns.clamp(32,840) as usize,rows.clamp(24,480) as usize,aspect.clamp(0.5,4.0));e.pixels.as_ptr()})}
#[no_mangle] pub extern "C" fn engine_version()->u32 {7}
#[no_mangle] pub extern "C" fn scene_stride()->u32 {STRIDE as u32}
#[no_mangle] pub extern "C" fn is_space_clear(x:f32,y:f32,z:f32,radius:f32)->u32 {ENGINE.with(|e|{let e=e.borrow();let p=V::new(x,y,z);let r=radius.clamp(0.0,10.0);u32::from(!occupied_tree(&e.objects,&e.order,&e.nodes,p,r)&&!occupied_tree(&e.dynamic_objects,&e.dynamic_order,&e.dynamic_nodes,p,r))})}
#[no_mangle] pub extern "C" fn static_space_clear(x:f32,y:f32,z:f32,radius:f32)->u32 {ENGINE.with(|e|{let e=e.borrow();u32::from(!occupied_tree(&e.objects,&e.order,&e.nodes,V::new(x,y,z),radius.clamp(0.0,10.0)))})}
#[no_mangle] pub extern "C" fn floor_material(x:f32,z:f32,above:f32,depth:f32)->u32 {ENGINE.with(|e|
    e.borrow().floor_surface(x,z,above,depth).map(|(_,material)|material).unwrap_or(u32::MAX)
)}
#[no_mangle] pub extern "C" fn floor_height(x:f32,z:f32,above:f32,depth:f32)->f32 {ENGINE.with(|e|
    e.borrow().floor_surface(x,z,above,depth).map(|(height,_)|height).unwrap_or(f32::NAN)
)}
