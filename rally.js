
"use strict";
const $=id=>document.getElementById(id);
function fail(e){document.body.classList.remove('loaded');$('status').textContent='请使用支持 WebGL 2 的 Chrome 或 Edge，并开启硬件加速';$('err').textContent=e.message||String(e);console.error(e);}
window.addEventListener('error',e=>fail(e.error||e.message));
window.addEventListener('unhandledrejection',e=>fail(e.reason));
const canvas=$('world'),gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,preserveDrawingBuffer:true});
if(!gl)throw Error('WebGL 2 unavailable');
const data=window.rallyAssets;delete window.rallyAssets;
const {sin,cos,atan,exp,sqrt,pow,min,max,abs,PI}=Math;
const clamp=(v,l,h)=>max(l,min(h,v)),mix=(a,b,t)=>a+(b-a)*t,S=(a,b,v)=>{let t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
let seed=19882;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function raw(base){if(base instanceof ArrayBuffer)return base;const str=atob(base),out=new Uint8Array(str.length);for(let i=0;i<out.length;i++)out[i]=str.charCodeAt(i);return out.buffer}
function tex(img,repeat=true){
 const t=gl.createTexture(),b=gl.TEXTURE_2D;gl.bindTexture(b,t);
 gl.texImage2D(b,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 gl.generateMipmap(b);
 gl.texParameteri(b,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(b,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 if(!repeat)for(let q of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(b,q,gl.CLAMP_TO_EDGE);
 const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(b,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
 return t;
}
const textures={};
async function imageTex(src,repeat=true){const im=new Image();im.src=src;await im.decode();return tex(im,repeat)}
function prog(v,f){
 function shader(src,type){let s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\nprecision highp float;\nprecision highp int;\n'+src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 let p=gl.createProgram();gl.attachShader(p,shader(v,gl.VERTEX_SHADER));gl.attachShader(p,shader(f,gl.FRAGMENT_SHADER));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 let loc={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){let a=gl.getActiveUniform(p,i);loc[a.name]=[gl.getUniformLocation(p,a.name),a.type]}
 return (params={})=>{gl.useProgram(p);let j=0;
 for(const k in loc){let x=params[k]??U[k]??textures[k];const [l,t]=loc[k];if(x==null)throw Error('Uniform '+k);
 if(t==gl.SAMPLER_2D){gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,x);gl.uniform1i(l,j++)}
 else if(t==gl.FLOAT)gl.uniform1f(l,x);else if(t==gl.FLOAT_VEC3)gl.uniform3fv(l,x);else if(t==gl.FLOAT_VEC2)gl.uniform2fv(l,x);else if(t==gl.FLOAT_VEC4)gl.uniform4fv(l,x);}
 }
}
const U={outside:0,carAt:[0,0,0],carF:[0,0,1],carR:[1,0,0],carV:[0,1,0],braking:0,test:0,pass:0,light:[1,0,0],time:0,aspect:1.778,lens:1.83,ride:0,nightfall:0,steer:0,shake:[0,0,0]},programs={};
function mesh(a,sizes,ix,mode=gl.TRIANGLES){
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const stride=sizes.reduce((a,b)=>a+b,0);let off=0;
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);
 sizes.forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,off*4);off+=n});
 let n=a.length/stride;
 let bi;if(ix){bi=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,bi);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(ix),gl.STATIC_DRAW);n=ix.length}
 gl.bindVertexArray(null);
 const paint=(first=0,len=n)=>{gl.bindVertexArray(vao);if(ix)gl.drawElements(mode,len,gl.UNSIGNED_INT,first*4);else gl.drawArrays(mode,first,len)}
 paint.free=()=>{gl.deleteVertexArray(vao);gl.deleteBuffer(buf);if(bi)gl.deleteBuffer(bi)};return paint
}
const screen=()=>{gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3)};
function target(w,h,shade){
 const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);const t=gl.createTexture(),b=gl.TEXTURE_2D;gl.bindTexture(b,t);
 gl.texImage2D(b,0,shade?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h,0,shade?gl.DEPTH_COMPONENT:gl.RGBA,shade?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
 for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(b,k,shade?gl.NEAREST:gl.LINEAR);
 for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(b,k,gl.CLAMP_TO_EDGE);
 let rb;
 if(shade){gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,b,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
 else{gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,b,t,0);rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb)}
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!=gl.FRAMEBUFFER_COMPLETE)throw Error('framebuffer');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {f,t,free(){gl.deleteFramebuffer(f);gl.deleteTexture(t);if(rb)gl.deleteRenderbuffer(rb)}}
}
const quad=`out vec2 uv;
void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`;
const shared=`
uniform float outside,braking;
uniform vec3 carAt,carR,carF,carV;
uniform vec3 shadowCenter;uniform float skyTurn,course;uniform vec3 eye,R,F,V,light,sun;
uniform float lens,aspect,pass,ride,time,test,steer,nightfall;
uniform vec2 res;
#define dawn light.x
#define day light.y
#define dusk light.z
vec3 view(vec3 v){return vec3(dot(v,R),dot(v,V),dot(v,F));}
vec4 project(vec3 p){return vec4(p.x*lens/aspect,p.y*lens,p.z*1.0002-.10,p.z);}
vec3 ray(vec2 uv){vec2 p=(uv*2.-1.)*vec2(aspect,1.)/lens;return normalize(F+p.x*R+p.y*V);}
vec3 smcoord(vec3 p){
 vec3 d=normalize(vec3(-.39,.255,1.)),a=normalize(vec3(1.,0.,.39)),b=cross(d,a);
 vec3 q=p-shadowCenter;
 return vec3(dot(q,a)/(course==3.?93.:115.),dot(q,b)/(course==3.?53.:66.),-dot(q,d)/229.);
}
vec4 place(vec3 p){if(pass>0.)return vec4(smcoord(p),1.);return project(view(p-eye));}
float hash(vec2 p){vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}

float n2(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
float lum(vec3 c){return dot(c,vec3(.25,.6,.15));}
float sat(float x){return clamp(x,0.,1.);}
vec3 relit(vec3 warm,vec3 cool,vec3 dark){return warm*dawn+cool*day+dark*dusk;}
float beam(vec3 pos){
 vec3 v=view(pos-eye);
 if(outside>.5){
  vec3 d=pos-carAt;
  v=vec3(dot(d,carR),dot(d,carV)-.62,dot(d,carF)-1.91);
  if(v.z<.01)return 0.;
 }
 float d=max(.1,v.z);float edge=abs(v.x/d-.025);
 return nightfall*(1.-smoothstep(.19,.83,edge))*(1.-smoothstep(14.,66.,d))*(1.-smoothstep(.11,.225,v.y/d));
}
vec3 fog(vec3 c,vec3 pos){
 vec3 d=pos-eye;float z=length(d);vec3 e=d/max(.001,z);float g=pow(max(dot(e,sun),0.),9.);
 vec3 f=relit(mix(vec3(.677,.613,.63),vec3(1.,.715,.44),g),vec3(.68,.765,.86),vec3(.15,.215,.337));
 float h=1.-exp(-max(z-5.,0.)*((course==1.?.014:course==2.?.0078:.0105)+.014*dusk)*(.73+g*.57));
 return mix(c,f,min(h,.96));
}
`;
const shade=`
uniform sampler2D shadow;
float visibility(vec3 p){
 vec3 q=smcoord(p)*.5+.5;
 if(q.x<=0.||q.y<=0.||q.x>=1.||q.y>=1.)return 1.;
 float acc=0.;
 for(int i=0;i<6;i++){
 float a=float(i)*2.4;vec2 o=vec2(sin(a),cos(a))*(.5+float(i)*.42);
 acc+=step(q.z-.00054,texture(shadow,q.xy+o/vec2(4096.,2048.)).r);}
 return acc/6.;
}`;
const skyFS=shared+`
in vec2 uv;out vec4 color;
uniform sampler2D sky;
void main(){
 vec3 d=ray(uv);float yaw=atan(d.x,d.z)-skyTurn,alt=asin(d.y);
 if(course==1.){
  float ang=atan(sin(yaw+.218),cos(yaw+.218));
  float weight=smoothstep(.69,2.98,abs(ang));
  yaw=mix(ang,1.95-.09*cos(ang),weight)-.218;
 }
 vec2 tc=vec2(.31+(yaw+.218)/3.17,.665-(alt-.122)/.87);
 tc.x=1.-abs(1.-abs(tc.x));vec3 c=texture(sky,tc).rgb;
 float l=lum(c);
 vec3 grey=mix(vec3(.30,.423,.56),vec3(1.,.982,.946),smoothstep(.21,.86,l));
 grey=mix(grey,vec3(.46,.665,.854),smoothstep(.02,.25,c.b-c.r)*.9);
 vec3 blue=vec3(.025,.067,.154)+vec3(.225,.232,.292)*l*l;
 blue+=vec3(.405,.149,.165)*exp(-abs(tc.y-.646)*31.)*l;
 c=mix(c,vec3(l),.11)+vec3(.016,.025,.018);
 c=relit(c,grey,blue);
 float a=distance(d,sun);
 float disc=1.-smoothstep(.011,.014,a);
 c+=vec3(1.,.9,.58)*(disc+exp(-a*15.)*.28+exp(-a*60.)*.41)*dawn;
 color=vec4(c,1.);
}`;
const track=z=>5.45*(1-cos((z+1)*.061)) + 3*sin(.024*z)+1.65*(1-cos(.041*z));
const slope=z=>(track(z+.1)-track(z-.1))*5;
const grade=z=>stageId!==3?elevation(z):-.034*z+.49*cos(z*.064+.85)+.14*sin(z*.144);
function tw(x,z){return sin(z*1.37+x*2.16)*.27+cos(z*3.8+x*5.27)*.17+sin(z*.67-x*2.92)*.43+cos(z*7.2-x*8.6)*.075}
function verge(x,z){return (x>0?1:-1)*(laneWidth()+.14*sin(z*.71+x*.086)+.10*cos(z*1.03)+.08*sin(z*3.6-.5*x)+.15*sin(.221*z+2*x*.3))}
function land(x,z,base=grade(z)){
 let t=abs(x)-abs(verge(x,z)),n=tw(x,z),a=abs(x);
 let core=.008*n+.01*sin(x*4+z*.2)-.02*pow(min(1,a/3.65),2);
 let h=.56+.135*sin(.67*z+x*.6)+.085*sin(z*.38)+.13*n;
 let bank=h*S(-.19,.48,t+.15*n)+.085*n*S(-.44,.08,t);
 let beyond=.31+sin(.51*x+.13*z)*.32+.38*cos(z*.183+x*.17)+.13*n+(x>0?.08:-.094)*(a-5.);
 if(stageId===0){
   beyond*=.57;bank*=.78
 }else if(stageId===1){
   const water=lakeAt(x,z),open=clearing(z);
   bank*=1.5-.46*open-.29*water;
   beyond+=.32+.048*(a-4)+sin(.053*z+x*.069)*(.1+.92*open);
   beyond=mix(beyond,-.71+.036*sin(z*.42+x),water*S(.6,8,t))
 }else if(stageId===2){
   const cliff=1.53+.142*sin(.24*z)+.107*sin(.62*z+x*.74);
   if(x<0){
    bank*=.86;
    beyond=.46+clamp(a-4.18,0,4.8)*cliff+max(0,a-8.98)*.29+.31*n+sin(z*.84)*.17+.48*sin(.27*z+.22*x);
    return base+core+mix(bank,beyond,S(.4,1.58,t))
   }
   bank*=.57;beyond=.22-.94*max(0,a-4.35)+n*.38;
 }
 return base+core+mix(bank,beyond,S(.62,3.8,t));
}
let road,forest,stakes,powder,flakes,cabin,frame,shadowmap,rockDraw;
const groundVS=shared+`
layout(location=0) in vec3 pos;layout(location=1) in vec3 N;layout(location=2) in vec3 t;
out vec3 P,norm;out vec3 st;
void main(){P=pos;norm=N;st=t;gl_Position=place(P);}`;
const groundFS=shared+shade+`
in vec3 P,norm;in vec3 st;out vec4 color;
uniform sampler2D stone,grain,softmap,rough,hardmap,snow;
void main(){
 if(pass>.0){color=vec4(1.);return;}
 vec3 viewdir=normalize(P-eye);
 float z=course==3.?P.z:st.z,x=st.x,dist=length(P-eye),t=st.y;
 float bank=smoothstep(-.45,.19,t);
 vec2 u=vec2(x,z),g=u*.355;
 float fade=1.-smoothstep(8.,29.,dist);
 vec3 s=texture(snow,g*.77).rgb;
 vec3 soft=texture(softmap,g*.77).rgb*2.-1.;
 vec3 rock=texture(grain,u*.54).rgb;
 vec3 hard=texture(hardmap,u*.54).rgb*2.-1.;
 float grit=lum(rock);
 float glint=texture(rough,u*.54).x;
 float m=n2(u*vec2(3.1,.47))-.5;
 float shift=.25*sin(z*.106)+.06*cos(.52*z)+.036*m+.026*(grit-.5);
 float tx=x+shift,ax=abs(tx);
 float groove=abs(ax-.914);
 float lane=1.-smoothstep(.12,.54,groove+.085*m);
 float side=1.-smoothstep(.15,.42,abs(abs(x-.52+.21*sin(.208*z))-.89));
 float stripe=.65*n2(vec2(x*26.+shift*21.,z*.92))+.35*n2(vec2(x*55.+shift*47.,z*2.));
 float ice=sat(lane*.95+side*.22+.57*(stripe-.34)+.18*m+.22*(grit-.33))*(1.-smoothstep(2.3,3.3,ax));
 float pebble=smoothstep(.61,.79,n2(u*32.)+.18*(glint-.5))*(1.-ice*.63);
 float lines=n2(vec2(tx*102.,z*1.22))-.47;
 float ridge=1.-smoothstep(.015,.083,abs(groove-.235+.044*m));
 float fine=n2(u*53.)-.5;
 float breakUp=n2(u*vec2(14.,4.));
 float tread=(.5+.5*sin((z+abs(groove-.074)*.44)*72.))*smoothstep(.64,.82,ice);
 float grooves=(.4*lines-.062*tread)*(.48+ice*.52);
 float stud=1.-smoothstep(.005,.021,abs(groove-.143-.004*fine));
 float debris=smoothstep(.56,.78,n2(u*18.)+.22*m)*smoothstep(.05,.47,groove);
 float scuff=smoothstep(-2.3,-.2,t);
 vec3 n=normalize(norm+vec3(soft.x,0.,soft.y)*(.14+bank*.84)+vec3(hard.x,0.,hard.y)*(.082-.058*ice)*(1.-bank));
 float albedo=1.005+(s.r-.7)*.285+(grit-.44)*(.29+.023*ice)+.097*m-ice*.351-(1.-bank)*(.152*pebble+.20*debris)-(.04*scuff);
 albedo+=((.082*ridge-.141*stud+grooves)*(.4+.93*breakUp)+.11*fine)*fade*(1.-bank);
 albedo+=bank*.088*fine*fade;
 albedo+=bank*.077;
 float lit=visibility(P+n*.02);
 vec3 l=normalize(vec3(-.39,.255,1.));
 float diff=sat(dot(n,l)*1.95+.33);
 float ao=1.-.19*(1.-smoothstep(.04,.88,abs(t+.035)))-.08*bank*(1.-n.y);
 vec3 morning=vec3(.474,.554,.715)*(.82+.18*n.y)+vec3(.516,.284,.107)*lit*diff;
 vec3 noon=vec3(.623,.709,.811)*(.95+.1*n.y)+vec3(.222,.19,.15)*(.23+.77*lit)*diff;
 vec3 night=vec3(.189,.283,.416)*(.97+.14*n.y)+beam(P)*vec3(.685,.653,.606)*(.84+.16*n.y);
 vec3 c=relit(morning,noon,night)*albedo*ao;
 vec3 refl=reflect(viewdir,n);
 float spec=pow(sat(dot(refl,sun)),mix(91.,318.,ice));
 float sheen=pow(sat(dot(refl,normalize(vec3(-.135,.15,1.)))),30.);
 c+=relit(vec3(1.,.59,.185)*spec*1.24,vec3(.88,.92,.98)*sheen*.38,vec3(.55,.65,.8)*sheen*.12)*(.067+ice*1.02+glint*.16)*(.1+.9*lit);
 c+=vec3(.78,.90,1.)*pow(1.-abs(dot(n,-viewdir)),4.)*ice*.085;
 c+=vec3(.838,.857,.911)*(.45+ice*.36)*smoothstep(.84,.964,n2(u*67.))*(lit+.31)*fade*(.54-.44*dusk);
 if(course==1.){
   c*=vec3(.921,.985,1.05);
   float sheet=smoothstep(7.,13.,abs(x))*smoothstep(.93,.999,normalize(norm).y);
   c=mix(c,c*vec3(.79,.904,1.027)+vec3(.045,.064,.079)*sheen,sheet*.74);
 }
 if(course==2.){
  float salt=smoothstep(.35,.75,ice*.76+grit*.21+glint*.25+m*.13);
  c*=1.-.39*salt*(1.-bank);
  if(x< -3.5){
   vec2 rockUV=vec2(z+.32*P.y,P.y+.12*z)*.185;
   vec3 granite=texture(stone,rockUV).rgb;
   float face=smoothstep(.18,.72,1.-n.y+.4*(granite.r-.45)+.21*n2(rockUV*15.))*smoothstep(.5,1.91,t);
   float seam=.41*n2(rockUV*vec2(5.,46.))+.59*n2(rockUV*4.);
   vec3 dark=relit(vec3(.51,.49,.53),vec3(.58,.61,.67),vec3(.17,.24,.36)+.39*beam(P))*(.2+granite*.84)*(.44+.82*seam);
   c=mix(c,dark,face);
  }
 }
 if(outside>.5){
   vec3 v=P-carAt;
   vec2 b=vec2(dot(v,carR),dot(v,carF));
   float contact=length(max(abs(b)-vec2(.76,1.55),vec2(.0)));
   float dark=1.-smoothstep(.025,.77,contact);
   float tire=length(abs(b)-vec2(.843,1.318));
   vec2 svec=-vec2(dot(sun,carR),dot(sun,carF));
   vec2 proj=b-svec*clamp(dot(b,svec),0.,mix(3.3,1.2,day));
   float carShadow=1.-smoothstep(.16,.88,length(max(abs(proj)-vec2(.77,1.52),vec2(.0))));
   c*=1.-.36*dawn*lit*carShadow;
   c*=1.-.72*dark;
   c*=1.-.86*exp(-tire*tire*7.);
   float spill=length(vec2(abs(b.x)-.76,(b.y+2.18)*.48));
   c+=vec3(.66,.026,.012)*exp(-spill*3.35)*(dusk*.34+braking*(.52+.43*dusk));
 }
 if(test>0.)c=vec3(.78,.803,.84)*(.84+.16*n.y);
 color=vec4(fog(c,P),sat(dist/76.));
}`;

// Each station is measured along the projected road, in metres.
let stageId=1;
const laneWidth=()=>[3.84,3.14,3.18,3.68][stageId];
function pointAt(s,id=stageId){
 if(id===1)return finPoint(s);
 if(id===3)return [track(s),s,atan(slope(s))];
 const v=data.routes[id].line,t=clamp((s+14)*4,0,v.length/3-1.00001),j=Math.floor(t),k=j*3,f=t-j;
 return [mix(v[k],v[k+3],f),mix(v[k+1],v[k+4],f),mix(v[k+2],v[k+5],f)]
}
function placeAt(s,x,p){
 if(stageId===3)return [track(s)+x,s];
 p=p||pointAt(s);
 const offset=x;
 return [p[0]+cos(p[2])*offset+(x-offset),p[1]-sin(p[2])*offset]
}
function elevation(s){
 if(stageId===1)return finAlt(s);
 const e=data.routes[stageId].alt,q=min(28,s/10),j=clamp(Math.floor(q),0,e.length-2),t=q-j;
 let a=e[j],b=e[j+1],c=j?e[j-1]:2*a-b,d=j<e.length-2?e[j+2]:2*b-a;
 let h= (t<0||t>1?mix(a,b,t):a+.5*t*(b-c+t*(2*c-5*a+4*b-d+t*(3*(a-b)+d-c))))-e[0];
 if(stageId===2)return .067*s+.078*h+.047*sin(s*.14);
 if(stageId===0)return h+.61*exp(-((s-103)**2)/145)+.056*sin(.19*s);
 return .88*h+.093*sin(.108*s)+.043*sin(s*.21)
}

// World geometry lives in small sections. The centerline and pace notes remain resident.
const fin=data.fin, fullLength=fin.length, sectorLines=[5000,10000,15000,20000,25000,30000,fullLength];
const longStage=()=>stageId===1;
const lakes=[[0,258,-1],[1872,2388,1],[3486,4126,1],[5894,6990,-1],[11198,11742,-1],[12204,12712,1],[22362,23884,-1],[28116,28784,1]];
const waterMask=new Float32Array(32700);
for(const [a,b,side] of lakes)for(let m=a;m<=b;m++)waterMask[m]=side*S(a,a+55,m)*(1-S(b-55,b,m));
function lakeAt(x,s){return max(0,(waterMask[Math.floor(s)]||0)*(x<0?-1:1))}
function finPoint(s){
 const a=fin.line,n=a.length/4-1,q=s/fin.step,i=clamp(Math.floor(q),0,n-1),f=q-i,j=4*i;
 const yaw=mix(a[j+2],a[j+6],clamp(f,0,1));
 if(f<0||f>1){
  const k=f<0?0:4*n,rem=s-(f<0?0:n*fin.step);
  return [a[k]+sin(yaw)*rem,a[k+1]+cos(yaw)*rem,yaw]
 }
 return [mix(a[j],a[j+4],f),mix(a[j+1],a[j+5],f),yaw]
}
function finAlt(s){
 const a=fin.line,n=a.length/4-1,q=clamp(s/fin.step,0,n),j=min(n-1,Math.floor(q)),k=j*4+3;
 return mix(a[k],a[k+4],q-j)-a[3]+.027*sin(s*.163)+.053*sin(s*.084)
}
function clearing(s){
 return clamp(.48*sin(s*.0087+.6)+.35*cos(s*.0047)+.27*sin(s*.031)+.48,0,1)
}
const region=(s)=>Math.floor((s+444)/1690)%5;
let activeRoad=new Map(),latestBlock=NaN;
function makeGround(from,len){
 const xs=[];
 for(let j=16;j>0;j--)xs.push(-5-.36*j-.097*j*j);
 for(let j=-33;j<=33;j++)xs.push(j*5/33);
 for(let j=1;j<=16;j++)xs.push(5+.36*j+.097*j*j);
 const nx=xs.length,nz=len*4+1,stride=9,V=new Float32Array((nz+2)*nx*stride),ix=new Uint32Array(6*(nx-1)*(nz-1));
 let k=0;
 for(let j=0;j<nz+2;j++){
  const s=from+(j-1)*.25,p=pointAt(s),h=grade(s);
  const c=stageId===3?1:cos(p[2]),sn=stageId===3?0:sin(p[2]);
  for(let i=0;i<nx;i++){
   const x=xs[i],a=j*nx+i,o=a*stride;
   V[o]=p[0]+c*x;V[o+1]=land(x,s,h);V[o+2]=p[1]-sn*x;V[o+6]=x;V[o+7]=abs(x)-abs(verge(x,s));V[o+8]=s;
   if(i&&j>1&&j<=nz){ix[k++]=a-nx-1;ix[k++]=a-nx;ix[k++]=a;ix[k++]=a;ix[k++]=a-1;ix[k++]=a-nx-1}
  }
 }
 for(let j=1;j<=nz;j++)for(let i=0;i<nx;i++){
  const a=(j*nx+i)*stride,b=a-nx*stride,c=a+nx*stride,l=i?a-stride:a,r=i<nx-1?a+stride:a;
  const ux=V[c]-V[b],uy=V[c+1]-V[b+1],uz=V[c+2]-V[b+2],vx=V[r]-V[l],vy=V[r+1]-V[l+1],vz=V[r+2]-V[l+2];
  let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,d=(y<0?-1:1)/max(.00001,sqrt(x*x+y*y+z*z));
  V[a+3]=x*d;V[a+4]=y*d;V[a+5]=z*d
 }
 return mesh(V,[3,3,3],ix)
}
function roadsideKit(){
 const g=document.createElement('canvas');g.width=1024;g.height=1024;
 const c=g.getContext('2d');
 const labels=['SARRIOJÄRVI','FINISH','5 KM','10 KM','15 KM','20 KM','25 KM','30 KM'];
 labels.forEach((t,i)=>{
  c.save();c.translate(0,128*i);
  c.fillStyle='#101b33';c.fillRect(0,0,1024,128);
  c.fillStyle='#157cce';c.fillRect(0,116,1024,12);
  if(i===1){
   c.fillStyle='#fff';
   for(let x=0;x<5;x++)for(let y=0;y<4;y++)if((x+y)%2===0){c.fillRect(x*32,y*32,32,32);c.fillRect(864+x*32,y*32,32,32)}
  }else{
   c.fillStyle='#fff';c.fillRect(36,21,128,83);c.fillStyle='#174e9f';c.fillRect(77,21,22,83);c.fillRect(36,52,128,21);
   c.fillStyle='#ffbf47';for(let j=0;j<3;j++){c.beginPath();let x=865+30*j;c.moveTo(x,99);c.lineTo(x+25,24);c.lineTo(x+43,24);c.lineTo(x+18,99);c.fill()}
  }
  c.fillStyle='white';c.textBaseline='middle';c.textAlign='center';c.font='italic 900 86px Arial';c.fillText(t,512,67,624);
  c.restore()
 });
 textures.boards=tex(g,false)
}
const boardFS=shared+`
in vec3 P;in vec2 uv;out vec4 color;uniform sampler2D boards;
void main(){
 vec3 t=texture(boards,uv,-.7).rgb;
 t*=relit(vec3(.984,.937,.874),vec3(1.),vec3(.46,.59,.85)+.55*beam(P));
 color=vec4(fog(t,P),sat(length(P-eye)/76.));
}`;
function buildTile(id){
 const span=48,a=id*span,b=a+span,finland=longStage();
 seed=(id*17929+[1671,33978,78668,1477][stageId])>>>0;
 const ground=makeGround(a,span);
 let aa=[],indices=[],xs=[0,496,934,1472,1981,2441,2733,3157],pt=[],pi=[],near=[],vapor=[],signs=[];
 function tree(x,s,h,k){
  const [X,Z]=placeAt(s,x),y=land(x,s)-(stageId===2?1.65:.43),
   w=h*(xs[k+1]-xs[k])/1024*(.9+rand()*.18),
   r=.6*(rand()-.5)-pointAt(s)[2],j=aa.length/9,tint=rand()*.55+.71,mirror=rand()<.5;
  for(let [u,v] of [[0,0],[1,0],[1,1],[0,1]])aa.push(X+cos(r)*(u-.5)*w,y+v*h,Z+sin(r)*(u-.5)*w,(xs[k+(mirror?1-u:u)]+.5-u)/3157,1-v,v,tint,0,0);
  indices.push(j,j+1,j+2,j,j+2,j+3)
 }
 function pole(s,x,h,r=.026,code=0,lean=0){
  const [X,Z]=placeAt(s,x),y=grade(s)-.22;
  for(let i=0;i<=6;i++){
   const r0=PI*i/3,j=pt.length/5;
   for(let t of [0,1])pt.push(X+r*cos(r0)+lean*t,y+(h+.22)*t,Z+r*sin(r0),r0,code+t);
   if(i<6)pi.push(j,j+1,j+2,j+1,j+2,j+3)
  }
 }
 function strip(x,s,e,y0,y1,code,sag=0){
  const n=Math.ceil((e-s)*2);
  for(let i=0;i<=n;i++){
   const z=mix(s,e,i/n),[X,Z]=placeAt(z,x),y=grade(z)-sag*(1-cos(z*PI/2)),j=pt.length/5;
   pt.push(X,y+y0,Z,z,code,X,y+y1,Z,z,code+1);
   if(i<n)pi.push(j,j+1,j+2,j+1,j+2,j+3)
  }
 }
 function portal(s,idx){
  if(s<a||s>=b)return;
  const [x,z]=placeAt(s,0),yaw=pointAt(s)[2],c=cos(yaw),d=sin(yaw),h=grade(s),w=4.62;
  for(let side of [-1,1])pole(s,side*w,5.02,.105,6);
  for(let [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   const l=(u-.5)*(w*2+.21);
   signs.push(x+c*l,h+3.78+(1-v)*1.26,z-d*l,u,(idx+.013+v*.974)/8)
  }
 }
 if(finland){portal(7,0);portal(fullLength,1);sectorLines.slice(0,-1).forEach((m,i)=>portal(m,i+2))}
 const routeClear=[];
 if(stageId!==3)for(let s=a-58;s<b+60;s+=3)routeClear.push(pointAt(s));
 function safe(x,s,margin){
  if(stageId===3)return true;
  let [X,Z]=placeAt(s,x);
  for(let [p,q] of routeClear)if((p-X)**2+(q-Z)**2<margin*margin)return false;
  return true
 }
 for(let side of [-1,1]){
  const finOpen=s=>finland?clearing(s)*(side===1?1:.7):0;
  for(let i=0;i<[112,161,106,127][stageId];i++){
   const s=a+rand()*span,open=finOpen(s),gap=finland?S(.54,1,open):0;
   if(finland&&lakeAt(side,s)>.3){if(i%3===0)tree(side*(35+rand()*6),s,5+rand()*6,4);continue}
   let x=side*(7.2+rand()*29+gap*9),h=5+rand()*14;
   if(stageId===0){h*=.79;x+=side*3}
   if(stageId===1){h*=(1.17-.43*gap);if(rand()<.42*gap)continue}
   if(stageId===2){h*=.8;if(side>0)x+=rand()*7}
   if(!safe(x,s,4+h*.15))continue;
   tree(x,s,h,[0,4,5,6,2,4,0,1,6,5,3][Math.floor(rand()*11)])
  }
  for(let i=0;i<9;i++){
   const s=a+(i+rand())*span/9;
   let x=(7.2+rand()*4.1+finOpen(s)*1.7)*side,sz=.48+rand()*.71;
   if(finland&&(lakeAt(side,s)>.08||finOpen(s)>.76&&rand()<.8))continue;
   if(finland)sz*=1.12;
   if(stageId===2&&side>0){x+=6;if(s%36>14)continue}
   if(stageId===0){x*=1.44;sz*=.79}
   if(!safe(x,s,6.35))continue;
   let [X,Z]=placeAt(s,x);near.push([X,land(x,s)-(stageId===2?.93:.26),Z,sz,rand()*6.28,0,s])
  }
  if(stageId!==2)for(let i=0;i<7;i++){
   const s=a+rand()*span,x=(5.6+rand()*2.8)*side;
   if(!safe(x,s,5))continue;
   let [X,Z]=placeAt(s,x);near.push([X,land(x,s)-.09,Z,.25+.63*rand(),rand()*6.28,1,s])
  }
  for(let s=a+(side<0?11:4);s<b;s+=16)pole(s,side*(laneWidth()+.31),1.65+.29*rand(),.026,0,.11*rand()*side);
  if(finland&&id===258){
   for(let s=a;s<b;s+=4)pole(s,side*3.94,1.13,.058,6);
   strip(side*3.81,a,b,.65,1.06,8);strip(side*3.80,a,b,1.06,1.14,10,.006);
  }
  if(stageId===2&&side===1){
   for(let s=a;s<b;s+=4)pole(s,3.86,1.03,.046,6);
   strip(3.73,a,b,.59,.96,8);strip(3.72,a,b,.955,1.02,10,.006);
  }
  const section=finland&&(id===0||id===-1||sectorLines.some(s=>abs(s-(a+24))<61)||((id+58)%97===0));
  if((stageId===0&&(id<5||id===7)&&id>=0)||section){
   const x=side*(finland?5.18:5.55),s0=a+(id===0&&!finland?12:0);
   for(let s=s0;s<=b;s+=4)pole(s,x,1.68,.042,4);
   strip(x,s0,b,.53,1.56,2,.05);
  }
 }
 for(let i=0;i<(finland?23:16);i++){
  const s=a+rand()*span,x=(rand()<.55?1:-1)*(laneWidth()+rand()*.6),y=grade(s)+.82,h=.46+rand()*1.1,w=2+rand()*2.8,[X,Z]=placeAt(s,x),yaw=pointAt(s)[2];
  for(let [r,t] of [[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]])vapor.push(X+cos(yaw)*r*w,y+t*h,Z-sin(yaw)*r*w,r,t,i*.142)
 }
 const parts={ground,trees:mesh(aa,[3,3,3],indices),poles:mesh(pt,[3,2],pi),vapor:mesh(vapor,[3,3]),signs:signs.length?mesh(signs,[3,2]):null,near};
 parts.free=()=>{for(const k of ['ground','trees','poles','vapor','signs'])if(parts[k])parts[k].free()};
 return parts
}
function visibleTiles(station){
 const section=Math.floor(station/48);
 if(section===latestBlock)return;
 latestBlock=section;
 for(let [i,t] of activeRoad)if(i<section-1||i>section+5){t.free();activeRoad.delete(i)}
 for(let i=section-1;i<=section+5;i++)if(!activeRoad.has(i))activeRoad.set(i,buildTile(i));
 const mid=section*48+70,p=pointAt(mid);
 U.shadowCenter=[p[0],grade(mid)+4,p[1]];
 gl.bindFramebuffer(gl.FRAMEBUFFER,shadowmap.f);gl.viewport(0,0,4096,2048);gl.clear(gl.DEPTH_BUFFER_BIT);
 gl.enable(gl.DEPTH_TEST);U.pass=1;textures.shadow=textures.snow;
 programs.track();road();programs.forest();forest();detail();
 textures.shadow=shadowmap.t;U.pass=0;gl.bindFramebuffer(gl.FRAMEBUFFER,null)
}
function roadsideDetail(){
 const {shapes,maps}=treeKit;
 for(let j=0;j<5;j++){
  const o=shapes[j];
  for(let tile of activeRoad.values())for(const [x,y,z,size,a,isRock,s] of tile.near){
   if((j===4)!==!!isRock)continue;
   if(s<U.station-16||s>U.station+(U.pass?143:105))continue;
   programs.prop({shift:o.offset,scale:o.scale,turn:[cos(a),sin(a)],kind:j,base:[x,y,z],size,albedo:maps[j]});o.draw()
  }
 }
}
function renderSigns(){programs.board();for(let tile of activeRoad.values())if(tile.signs)tile.signs()}
async function activateStage(id){
 for(const t of activeRoad.values())t.free();
 activeRoad.clear();latestBlock=NaN;
 stageId=id;U.course=id;U.skyTurn=[-.57,pointAt(0,1)[2]+.16,.54,0][id];U.station=0;
 if(!treeKit){
  const spruce=parseGLB(data.spruce),shapes=[0,1,2,3].map(spruce.shape).concat(plain(data.rock));
  const maps=await Promise.all([0,1,2,0].map(spruce.map));maps.push(textures.stone);treeKit={shapes,maps};
  const bag=[];for(let i=0;i<15000;i++)bag.push(rand(),rand(),rand(),rand(),rand());
  flakes=mesh(bag,[3,2],null,gl.POINTS);
  roadsideKit();
 }
 const part=key=>()=>{for(const t of activeRoad.values())t[key]()};
 road=part('ground');forest=part('trees');stakes=part('poles');detail=roadsideDetail;powder=part('vapor');
 reset(false);render()
}

// DEM cell spacing at the pass is ~13.7 metres. Keep its depth pass separate from the cockpit.
const alpsVS=shared+`
layout(location=0) in vec2 tc;
uniform sampler2D relief;
out vec3 P;
void main(){
 vec2 en=(tc+vec2(.5)-vec2(4.414,106.448))*vec2(13.72,-13.72);
 float a=1.459;
 vec2 xz=vec2(dot(en,vec2(cos(a),-sin(a))),dot(en,vec2(sin(a),cos(a))));
 vec3 v=texelFetch(relief,ivec2(tc),0).rgb;
 float elevation=dot(v,vec3(65280.,255.,.99609375))-32768.-1526.;
 float r=length(vec2(xz.x,xz.y-110.));
 elevation=mix(-168.,elevation*.74-29.,smoothstep(190.,420.,r));
 elevation-=smoothstep(3030.,3510.,r)*414.;
 P=vec3(xz.x,elevation,xz.y);
 vec3 rel=view(P-eye);
 gl_Position=vec4(rel.xy*vec2(lens/aspect,lens),rel.z*1.0004-3.,rel.z);
}`;
const alpsFS=shared+`
in vec3 P;out vec4 color;
void main(){
 vec3 D=P-eye;
 float r=length(D);
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));
 if(n.y<0.)n=-n;
 vec2 uv=P.xz*.028+P.yy*.014;
 float stand=n2(uv)*.45+n2(uv*3.1)*.3+n2(uv*7.)*.25;
 float sunlit=sat(dot(n,normalize(vec3(.61,.34,.75))));
 float ice=smoothstep(.54,.96,.56*stand+.35*n.y+.68*smoothstep(90.,310.,P.y));
 vec3 t=mix(vec3(.078,.126,.158)*(.43+stand),vec3(.64,.71,.82),ice);
 t*=relit(vec3(.89,.82,.85),vec3(1.),vec3(.17,.23,.318));
 t+=sunlit*relit(vec3(.86,.492,.26),vec3(.41,.447,.49),vec3(.066,.08,.12))*(ice+.28);
 float glare=pow(sat(dot(normalize(D),sun)),10.);
 vec3 haze=relit(mix(vec3(.66,.566,.585),vec3(1.,.704,.454),glare),vec3(.675,.769,.86),vec3(.119,.193,.311));
 float f=1.-exp(-r*(.00132+.00035*glare+.00066*dusk)-max(0.,160.-P.y)*.0037-.42);
 color=vec4(mix(t,haze,f),.846);
}`;
function makeAlps(){
 const v=[],ix=[];
 for(let z=0;z<256;z++)for(let x=0;x<256;x++){
  const a=z*256+x;
  v.push(x,z);if(z&&x)ix.push(a-257,a-256,a,a,a-1,a-257)
 }
 const reliefSurface=mesh(v,[2],ix);
 return ()=>{programs.alps();reliefSurface();gl.clear(gl.DEPTH_BUFFER_BIT)}
}
let mountains;

function parseGLB(b64){
 const buf=raw(b64),t=new DataView(buf),len=t.getUint32(12,true),g=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,len))),bin=len+28;
 function arr(id){if(id==null)return null;const a=g.accessors[id],v=g.bufferViews[a.bufferView],n={VEC3:3,VEC2:2,SCALAR:1,VEC4:4}[a.type],T=({5126:Float32Array,5120:Int8Array,5122:Int16Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array})[a.componentType],stride=v.byteStride?v.byteStride/T.BYTES_PER_ELEMENT:n;
 let view=new T(buf,bin+(v.byteOffset||0)+(a.byteOffset||0),stride*a.count),div=a.normalized?({5120:127,5121:255,5122:32767,5123:65535})[a.componentType]:1;
 return Float32Array.from({length:n*a.count},(_,i)=>view[Math.floor(i/n)*stride+i%n]/div)}
 function shape(node,axles){let n=g.nodes[node],p=g.meshes[n.mesh].primitives[0],a=p.attributes;
 let P=arr(a.POSITION),N=arr(a.NORMAL),uv=arr(a.TEXCOORD_0),col=arr(a.COLOR_0),ix=arr(p.indices);
 if(axles&&axles.ids){
  const a=new Uint8Array(raw(axles.ids)),v=[];
  for(let i=0;i<P.length/3;i++)v.push(...P.subarray(3*i,3*i+3),...N.subarray(3*i,3*i+3),uv[2*i],uv[2*i+1],...axles.centers[a[i]],a[i]);
  return {draw:mesh(v,[3,3,2,4],ix)}
 }
 let v=[];for(let i=0;i<P.length/3;i++)v.push(...P.subarray(3*i,3*i+3),...N.subarray(3*i,3*i+3),uv?uv[i*2]:0,uv?uv[i*2+1]:0,col?col[i*3]:1);
 return {draw:mesh(v,[3,3,2,1],ix),offset:n.translation||[0,0,0],scale:n.scale||[1,1,1]}}
 async function map(i){const im=g.images[g.textures[i].source],b=g.bufferViews[im.bufferView],url=URL.createObjectURL(new Blob([new Uint8Array(buf,bin+b.byteOffset,b.byteLength)],{type:im.mimeType}));const m=await imageTex(url);URL.revokeObjectURL(url);return m}
 return {shape,map}
}
function plain(o){let v=[];for(let i=0;i<o.position.length/3;i++)v.push(...o.position.slice(i*3,i*3+3),...o.normal.slice(i*3,i*3+3),o.uv?o.uv[2*i]:0,o.uv?o.uv[2*i+1]:0,1);return {draw:mesh(v,[3,3,2,1],o.index),scale:[1,1,1],offset:[0,0,0]}}
const forestVS=shared+`
layout(location=0) in vec3 p;layout(location=1) in vec3 a;layout(location=2) in vec3 meta;
out vec2 uv;out vec3 P;out float tint;out float at;
void main(){P=p;uv=a.xy;at=a.z;tint=meta.x;gl_Position=place(P);}`;
const forestFS=shared+`
uniform sampler2D trees;in vec2 uv;in vec3 P;in float at,tint;out vec4 color;
void main(){
 vec4 t=texture(trees,uv,-.48);if(t.a<.36)discard;
 if(pass>.0){color=vec4(1.);return;}
 float ll=lum(t.rgb);
 float flakes=smoothstep(.38,.69,ll+.12*(n2(P.xy*3.)-.5));
 vec3 pine=mix(vec3(.023,.044,.049),vec3(.16,.193,.195),ll*1.38)*tint;
 vec3 c=mix(pine,vec3(.575,.65,.748)*ll,flakes*.88)*(.65+.43*at);
 c*=relit(vec3(.94,.859,.94),vec3(1.),vec3(.232,.289,.43));
 float scatter=pow(sat(dot(normalize(P-eye),sun)),15.);
 c+=vec3(1.,.45,.146)*(dawn*scatter*.42*(ll*.96+.084))*smoothstep(.25,.97,at+.12);
 c+=vec3(.73,.79,.84)*beam(P)*(.10+flakes*.36);
 color=vec4(fog(c,P),sat(length(P-eye)/76.));}`;
const propVS=shared+`
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 tc;layout(location=3) in float ao;
uniform vec3 shift,scale,base;uniform float kind;uniform vec2 turn;uniform float size;
out vec3 P,N;out vec2 uv;out float A;
void main(){
 mat2 m=mat2(turn.x,turn.y,-turn.y,turn.x);P=(p*scale+shift)*size;if(kind<4.)P.xz*=1.-.82*smoothstep(8.84,10.16,P.y/size);P.xz=m*P.xz;P+=base;uv=tc;N=n;N.xz=m*N.xz;A=ao;
 gl_Position=place(P);}`;
const propFS=shared+shade+`
uniform sampler2D albedo;uniform float kind;
in vec3 P,N;in vec2 uv;in float A;out vec4 color;
void main(){
 vec4 t=texture(albedo,uv,-.25);if(t.a<.46)discard;
 if(pass>.0){color=vec4(1.);return;}
 vec3 n=normalize(N);float lit=visibility(P+.04*n);
 float f=sat(dot(n,normalize(vec3(-.39,.31,1.)))+.18);
 float s=lum(t.rgb);
 vec3 c=vec3(.107,.11,.119)*s;
 if(kind==1.)c=vec3(.06,.106,.094)*(.45+s*1.3);
 if(kind==2.)c=vec3(.585,.65,.758)*(.76+.25*s)*(.73+.33*n2(P.xz*5.6+P.yy*7.));
 if(kind==4.)c=t.rgb*vec3(.72,.8,.94);
 c*=(.67+.33*A)*(.71+.29*max(n.y,0.));
 c*=relit(vec3(.86,.79,.83),vec3(1.),vec3(.25,.32,.46));
 c+=relit(vec3(1.,.548,.221),vec3(.52,.527,.49),vec3(.02,.025,.035))*f*lit*((kind==2.||kind==4.)?.61:.225);
 c+=vec3(.76,.77,.78)*beam(P)*((kind==2.||kind==4.)?.58:.12);
 color=vec4(fog(c,P),sat(length(P-eye)/76.));
}`;
const poleVS=shared+`
layout(location=0) in vec3 p;layout(location=1) in vec2 tc;out vec3 P;out vec2 uv;void main(){P=p;uv=tc;gl_Position=place(p);}`;
const poleFS=shared+`
in vec3 P;in vec2 uv;out vec4 color;
void main(){
 vec3 c=vec3(1.,.155,.041)*(.68+.4*cos(uv.x+2.3));
 float f=step(.823,uv.y)*step(uv.y,.896);
 c=mix(c,vec3(.86,.818,.74),f)*relit(vec3(1.,.86,.73),vec3(.91,.96,1.),vec3(.56,.47,.6));
 c+=vec3(.69,.158,.062)*beam(P)+vec3(.75)*beam(P)*f;
 if(uv.y>=2.){
  float h=fract(uv.y),d=length(P-eye);
  if(uv.y<4.){
   vec2 grid=abs(fract(vec2(uv.x*10.,h*11.))-.5);
   if(max(grid.x,grid.y)<mix(.415,.16,smoothstep(15.,34.,d))&&h>.035&&h<.968)discard;
   c=mix(vec3(.98,.207,.041),vec3(.62,.24,.16),smoothstep(11.,22.,d))*(.85+.15*cos(uv.x*2.7));
  }else if(uv.y<6.)c=h>.75?vec3(.99,.81,.11):vec3(.09,.28,.51);
  else if(uv.y<8.)c=vec3(.29,.32,.37);
  else if(uv.y<10.){
    float strip=sin(h*13.+.21);
    c=vec3(.45,.49,.56)*(.83+.3*strip+.19*n2(vec2(uv.x*47.,h*12.)))+.15*pow(abs(strip),9.);
    if(abs(fract((uv.x+5.)/7.)-.5)<.014&&h>.2&&h<.81)c=vec3(.96,.198,.09);
  }else c=vec3(.79,.845,.89);
  c*=relit(vec3(.92,.81,.78),vec3(1.),vec3(.39,.46,.65)+.69*beam(P));
 }
 color=vec4(fog(c,P),sat(length(P-eye)/76.));}`;
let detail,treeKit;
const particleVS=shared+`
layout(location=0) in vec3 r;layout(location=1) in vec2 a;
out vec4 tint;out float angle;
void main(){
 vec3 p=mod(r*vec3(44.,12.,49.)+vec3(-time*1.62,-time*(.7+a.x*.78),time*.39)-eye,vec3(44.,12.,49.))-vec3(22.,4.,.2);
 if(course==1.)p.z=mod(p.z+24.5,49.)-24.5;
 vec3 v=view(p);gl_Position=project(v);float d=max(v.z,.6);
 float b=smoothstep(.25,2.5,d)*(1.-smoothstep(25.,47.,d))*step(a.y,(course==1.?.115:.034)+dusk*.974+.035*dawn);
 vec3 c=relit(vec3(1.,.826,.44),vec3(.966,.976,1.),vec3(.71,.844,1.));
 tint=vec4(c,b*(.55+.35*a.x));gl_PointSize=clamp((.012+.059*a.x)*res.y/d,1.,16.);
 angle=atan(v.y+.37,v.x-1.65);
}`;
const particleFS=`
in vec4 tint;in float angle;out vec4 color;
void main(){vec2 d=gl_PointCoord-.5;d=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*d;d.y*=1.7;color=vec4(tint.rgb,(1.-smoothstep(.05,.5,length(d)))*tint.a);}`;
const mistVS=shared+`
layout(location=0) in vec3 pos;layout(location=1) in vec3 attr;
out vec3 P;out vec3 st;
void main(){P=pos;st=attr;P.x+=1.1*sin(attr.z*28.+time*.49);gl_Position=place(P);}`;
const mistFS=shared+`
in vec3 P,st;out vec4 color;
void main(){float h=sat(1.-length(st.xy));vec2 m=P.xz*.55+P.yy*2.+vec2(time*.72,.0);
 float f=(n2(m)*.58+n2(m*1.9)*.28+n2(m*5.)*.14);
 vec3 c=relit(vec3(1.,.787,.602),vec3(.947,.967,1.),vec3(.47,.56,.742)+beam(P)*.31);
 color=vec4(c,h*h*f*smoothstep(1.,6.,length(P-eye))*(.64+dusk*.32));}`;

// Shared drivetrain telemetry. Use the same crank speed for the dash, shift
// controller and sample pitch; update on physics steps, not on wall-clock ticks.
const transmission={
  // Theoretical wheel speeds at 8000 rpm, with a short final drive for snow.
  ratios:[0,65,96,129,164,201],upRPM:7400,idle:1430,redline:8100,
  reset(){
    this.gear=stageId===1?1:2;this.rpm=stageId===1?this.idle:18.6*3.6*8000/this.ratios[2];this.load=.26;
    this.cooldown=0;this.cut=0;this.blip=0;this.changes=0;this.last=0;
  },
  step(dt,gas,brake){
    const kph=speed*3.6;
    this.cooldown=Math.max(0,this.cooldown-dt);
    this.cut=Math.max(0,this.cut-dt);this.blip=Math.max(0,this.blip-dt);
    const coupled=kph*8000/this.ratios[this.gear];
    let shift=0;
    if(!this.cooldown){
      if(coupled>=this.upRPM&&this.gear<5&&!brake)shift=1;
      else if(this.gear>1&&coupled<(brake?4430:3900))shift=-1;
    }
    if(shift){
      this.gear+=shift;this.last=shift;this.changes++;
      this.cooldown=.19;
      if(shift>0)this.cut=.096;else this.blip=.126;
    }
    let requested=brake?0:gas?1:clamp(.25+(18.6-speed)*.027,.032,.42);
    if(this.cut>0)requested=.008;
    if(this.blip>0)requested=.62;
    this.load=mix(this.load,requested,1-exp(-dt*(shift||this.cut||this.blip?62:17)));
    const pull=kph*8000/this.ratios[this.gear];
    const idle=this.idle+gas*1070+sin(elapsed*17.)*12;
    const target=clamp(max(idle,pull)+220*this.blip/.126,this.idle-18,this.redline);
    this.rpm=mix(this.rpm,target,1-exp(-dt*(this.cut||this.blip?29:24)));
  }
};
transmission.reset();
// A live emissive texture on the cluster plane, drawn inside the wheel.
const dashVS=shared+`
uniform vec3 shake;
out vec2 uv;
void main(){
 vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(a.x,1.-a.y);
 vec2 q=a-.5;
 vec3 panel=vec3(q.x*.253+shake.x,q.y*.108-.201-shake.y,.616+q.y*.009-shake.z);
 if(outside>.5){
  float width=clamp(.181*res.x,165.,344.);
  width=min(res.x*.48,width);float height=width*3./7.;
  vec2 origin=vec2(res.x-width-res.x*.024,res.y*.028);
  if(aspect<1.2)origin=vec2((res.x-width)*.5,res.y*.19);
  else if(res.y<560.||aspect>1.98)origin=vec2(res.x*.021,res.y-height-res.y*.022);
  gl_Position=vec4(2.*(origin+a*vec2(width,height))/res-1.,0.,1.);
 }else gl_Position=project(panel);
}`;
const dashFS=shared+`
in vec2 uv;out vec4 color;uniform sampler2D meters;
void main(){
 if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))discard;
 vec4 c=texture(meters,uv);if(c.a<.01)discard;
 float visor=smoothstep(.64,.96,1.-uv.y);
 float edge=abs(uv.x-.5)*2.;
 c.rgb*=1.-.09*dusk;
 c.rgb+=visor*vec3(.081,.046,.021)*dawn*(.93-uv.x*.86);
 c.rgb+=vec3(.019,.031,.061)*dusk*edge;
 color=c;
}`;
function createDisplay(){
 const surface=document.createElement('canvas');
 surface.width=1050;surface.height=450;
 const ctx=surface.getContext('2d',{alpha:true});
 ctx.scale(3,3);
 const out=gl.createTexture(),T=gl.TEXTURE_2D;
 gl.bindTexture(T,out);
 gl.texImage2D(T,0,gl.RGBA,1050,450,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
 for(const v of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(T,v,gl.LINEAR);
 for(const v of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,v,gl.CLAMP_TO_EDGE);
 let key='';
 function rect(x,y,w,h,r,fill){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill()
 }
 function circle(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
 function grad(y,y2,a,b){let g=ctx.createLinearGradient(0,y,0,y2);g.addColorStop(0,a);g.addColorStop(1,b);return g}
 function cut(c,dy=0){
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(54,6+dy);ctx.lineTo(296,6+dy);ctx.lineTo(335,34+dy);
  ctx.lineTo(335,131+dy);ctx.lineTo(323,143+dy);ctx.lineTo(27,143+dy);ctx.lineTo(15,131+dy);ctx.lineTo(15,34+dy);ctx.closePath();ctx.fill()
 }
 function label(str,x,y,size,width,color,weight=700){
  ctx.save();ctx.font=weight+' '+size+'px "Segoe UI", Arial, sans-serif';ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='alphabetic';
  ctx.fillText(str,x,y,width);ctx.restore();
 }
 function paint(kph,rpm,gear){
  ctx.clearRect(0,0,350,150);
  ctx.shadowColor='#000c';ctx.shadowBlur=18;cut('#030405',3);ctx.shadowBlur=0;
  cut(grad(6,140,'#686965','#161a1d'));
  ctx.save();ctx.translate(175,74);ctx.scale(.987,.967);ctx.translate(-175,-74);
  cut(grad(6,140,'#25282b','#080a0d'));ctx.restore();
  rect(28,30,294,105,8,'#030407');rect(30,32,290,101,6,grad(30,113,'#15212c','#070c12'));
  // Top-mounted shift LEDs with recessed bezels and a soft spill.
  const limit=rpm>7050;
  for(let i=0;i<15;i++){
    let x=81.2+i*13.4,y=20.0,on=rpm>=3210+i*284;
    let color=i<7?'#42ffb1':i<11?'#ffb62d':'#ff4634';
    circle(x,y+.6,5.65,'#454953');circle(x,y,5.65,'#080c11');
    if(limit)color='#ff392f';
    if(on){
      ctx.shadowColor=color;ctx.shadowBlur=18;circle(x,y,4.12,color);
      ctx.shadowBlur=0;circle(x,y-.6,2.55,'#ffffff98');
    }else{circle(x,y,4,color+'26');circle(x,y-.8,2.1,'#ffffff0f')}
  }
  // Rubber-mounted case, stainless corner screws and glare lip.
  for(let x of [22.5,327.5])for(let y of [43,123]){
   circle(x,y,4,'#08090a');circle(x,y,2.85,grad(y-3,y+3,'#959794','#3f4242'));
   circle(x,y,1.7,'#121213')
  }
  const amber=limit?'#ff5a45':'#ffc34d';
  rect(139,35,72,75,4,limit?'#502028':'#28261e');
  rect(139,35,2,75,1,amber);rect(209,35,2,75,1,amber);
  ctx.save();ctx.fillStyle='#d6e5ef0d';ctx.fillRect(34,34,282,1);ctx.restore();
  label('KM/H',84,55,14,70,'#b9cedd',750);
  label('GEAR',175,50,11.7,55,amber,800);
  label('RPM',264.5,55,14,72,'#b9cedd',750);
  label(String(kph),84,96,48,92,'#f8fcff',750);
  label(String(gear),175,103,65,58,amber,800);
  label(String(rpm),264.5,94,39,97,limit?'#ff6345':'#f8fcff',700);
  const slots=46;
  for(let i=0;i<slots;i++){
    let lit=rpm>=(i+.5)*8200/slots;
    let c=i<32?'#7fe8ec':i<39?'#ffc04a':'#ff5147';
    rect(38+i*5.965,115,4.5,10,1,lit?c:c+'34');
  }
 }
 return function(){
   const kph=Math.round(speed*3.6),rpm=Math.round(transmission.rpm/10)*10,gear=transmission.gear;
   let token=kph+' '+gear+' '+rpm;
   if(key!==token){
    paint(kph,rpm,gear);key=token;
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(T,out);
    gl.texSubImage2D(T,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,surface);
    $('readout').textContent=kph+' KM/H   ·   '+rpm+' RPM   ·   '+gear+' 挡';
   }
   programs.meter({meters:out});
   gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   screen();gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
 }
}

let chase=true,outerCar,showGauge;
const bodyVS=shared+`
layout(location=0) in vec3 p;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 texcoord;
layout(location=3) in vec4 axle;
layout(location=4) in vec4 paint;
uniform float spin,spinR,wheelYaw;
out vec3 P,N,L;out vec2 tex;flat out vec4 mat;
void main(){
 vec3 b=p,n=normal;
 if(axle.w>.5){
  b-=axle.xyz;
  float angle=axle.w>2.5?spinR:spin;
  float cs=cos(angle),sn=sin(angle);
  mat2 roll=mat2(cs,sn,-sn,cs);
  b.yz=roll*b.yz;n.yz=roll*n.yz;
  if(axle.w<2.5){
   mat2 swivel=mat2(cos(wheelYaw),-sin(wheelYaw),sin(wheelYaw),cos(wheelYaw));
   b.xz=swivel*b.xz;n.xz=swivel*n.xz;
  }
  b+=axle.xyz;
 }
 L=b;mat=paint;
 mat3 M=mat3(carR,carV,carF);
 P=carAt+M*L;N=M*n;
 tex=texcoord;gl_Position=project(view(P-eye));
}`;
const bodyFS=shared+shade+`
in vec3 P,N,L;in vec2 tex;flat in vec4 mat;out vec4 color;
uniform sampler2D graphics,sky;
void main(){
 float id=mat.w;
 if(id==31.)discard;
 vec3 n=normalize(N),toEye=normalize(eye-P);
 if(dot(n,toEye)<0.)n=-n;
 float direct=visibility(P+.04*n)*sat(dot(n,sun));
 float x=abs(L.x),y=L.y,z=L.z;
 bool glass=id==16.||id==29.||id==7.,metal=id==4.||id==23.||id==26.||id==9.;
 bool enamel=id==0.||id==21.;
 vec3 base=mat.rgb;
 float sheen=metal?.74:glass?.35:enamel?.154:.037;
 float skyA=smoothstep(-.64,1.,n.y);
 if(enamel){
  base=mix(vec3(.039,.081,.201),vec3(.066,.17,.426),smoothstep(.035,.58,y));
  float wave=.53+y*.49+.09*sin(z*2.2)+.33*smoothstep(-1.72,-.47,z);
  float band=x-wave+.39-.15*max(0.,-z-1.52);
  if(band>0.&&band<.241)base=vec3(.895,.042,.132);
  if(band>-.049&&band<=0.)base=vec3(1.,.777,.073);
  if(band>.241&&band<.28)base=vec3(.945,.966,1.);
  if(y<.34)base=mix(vec3(.035,.047,.068),base,smoothstep(.215,.34,y));
  if(y>1.265&&x<.65){
   base=mix(vec3(1.,.71,.036),vec3(.955,.077,.138),smoothstep(.44,.5,x));
   if(x>.58)base=vec3(.043,.105,.23);
  }
  if(z< -1.77&&y<1.01){
   float s=x+.66*(.79-y);
   if(s>.49&&s<.545)base=vec3(.95,.068,.15);
   if(s>.56&&s<.588)base=vec3(1.,.757,.039);
   if(y>.952)base=vec3(.032,.052,.128);
  }
 }
 if(glass)base=vec3(.017,.045,.084);
 if(id==19.)base*=.68+.32*step(.16,fract(tex.y*66.+tex.x*4.));
 if(id==23.)base=vec3(.889,.906,.932);
 if(id==5.)base=vec3(1.,.754,.094);
 vec3 al=relit(vec3(.788,.817,.955),vec3(.942,.967,1.),vec3(.385,.543,.822))*(.68+.44*skyA);
 al+=relit(vec3(1.,.53,.27),vec3(.54,.49,.41),vec3(.12,.11,.126))*direct;
 vec3 refl=reflect(-toEye,n);
 float az=atan(refl.x,refl.z)-skyTurn;
 vec2 tc=vec2(.31+(az+.218)/3.17,.665-(asin(clamp(refl.y,-1.,1.))-.122)/.87);
 tc.x=1.-abs(1.-abs(tc.x));
 vec3 sk=texture(sky,tc,2.15).rgb;
 vec3 env=relit(sk,mix(vec3(.227,.39,.62),vec3(.93,.974,1.),lum(sk)),sk*.16+vec3(.013,.049,.096));
 float woods=smoothstep(.01,.25,refl.y+.18*(n2(vec2(az*33.,.28))-.5)+.06*n2(vec2(az*120.,0.)));
 env=mix(relit(vec3(.51,.554,.706),vec3(.67,.692,.76),vec3(.079,.146,.197))*(1.-.86*smoothstep(-.76,-.18,refl.y)),env,woods);
 float fres=pow(1.-sat(dot(n,toEye)),3.);
 vec3 c=mix(base*al,env,min(.94,sheen*(.54+fres*2.)+.21*fres));
 c+=relit(vec3(1.,.612,.316),vec3(.97),vec3(.08,.117,.169))*pow(sat(dot(refl,sun)),104.)*(sheen*5.+.15);
 if(id>=10.&&id<=15.){
  float rows=.84+.16*cos(y*390.);
  float bulbs=1.-smoothstep(.004,.028,abs(fract(x*20.)-.5)*.05);
  vec3 red=vec3(1.,.042,.015);
  c=vec3(.24,.013,.022)+red*(.46+.17*bulbs+.5*dusk+1.43*braking)*rows;
  if(id==15.)c=vec3(.69,.169,.015)*(.82+.22*bulbs);
  c+=env*.176;
  if(abs(y-.776)<.016)c=mix(c,vec3(.98,.848,.716),.72);
  if(abs(y-.815)<.006)c*=.11;
  c+=vec3(1.,.338,.12)*braking*.43;
 }
 if(z< -1.54&&y>.28&&y<1.352&&x<.805){
  vec4 sticker=texture(graphics,vec2(L.x/2.+.5,(1.6-y)/2.),-.5);
  if((glass||enamel||id==5.||id==30.||id==6.)&&x<.728)
   c=mix(c,sticker.rgb*(.36+.69*al),sticker.a);
  float brakeLight=exp(-length(vec2((x-.64)*1.17,(y-.82)*1.54))*13.);
  c+=vec3(.89,.046,.029)*brakeLight*(.07+.32*dusk+.69*braking);
 }
 if(enamel&&x>.721&&abs(z)<.884&&y>.49&&y<.96){
  vec2 uv=vec2(.5+z*sign(L.x)*.54,.824+(.743-y)*.35);
  vec4 badge=texture(graphics,uv);
  c=mix(c,badge.rgb*al,badge.a);
 }
 float dust=hash(floor(L.xy*379.)+L.zz*411.);
 float salt=(1.-smoothstep(.016,.46,L.y))*smoothstep(.48,.88,n2(L.xy*29.+L.zz*19.)*.61+dust*.39);
 c=mix(c,vec3(.598,.68,.812)*(.946-.58*dusk),salt*.51);
 c*=.7+.3*smoothstep(.0,.53,y);
 color=vec4(c,.56);
}`;
async function teamGraphics(){
 const pic=new Image();pic.src=data.bull;await pic.decode();
 const c=document.createElement('canvas');c.width=c.height=2048;
 const g=c.getContext('2d');g.scale(1.024,1.024);g.translate(1000,1600);
 function block(x,y,w,h,fill,r=0){g.fillStyle=fill;g.beginPath();g.roundRect(x,-y-h,w,h,r);g.fill()}
 function text(str,x,y,font,fill,w){g.textAlign='center';g.font=font+'px Arial';g.fillStyle=fill;g.fillText(str,x,-y,w)}
 const gold='#ffcc28',red='#e4093f',ink='#071736';
 // The emblem and wordmark are sampled from the embedded official SVG.
 g.shadowColor='white';g.shadowBlur=4;
 g.drawImage(pic,0,0,768,288,-376,-1257,609,216);
 g.shadowBlur=0;
 text('17',402,1066,'italic 900 181',gold,191);
 block(-535,1273,1070,52,ink,3);
 text('F R O S T L I N E',0,1280,'italic 900 43','#f7faff',471);
 for(let side of [-1,1]){block(side*412-73,1290,146,11,red);block(side*412-48,1304,96,6,gold)}
 block(-312,660,624,119,'#fafcff',14);
 g.drawImage(pic,840,0,960,288,-210,-773,420,109);
 block(-246,431,492,90,'#ffcc32',4);
 text('R  3 2   •   1 7',0,449,'900 76','#101723',403);
 block(-427,-231,854,329,'#f9faff',30);g.drawImage(pic,-393,-63,786,131);
 return tex(c,false)
}
async function initHatchback(){
 const meta=data.r32.meta,ind=new Uint32Array(raw(data.r32.idx)),input=new Float32Array(raw(data.r32.mesh));
 const packed=new Float32Array(meta.vertexCount*16);
 for(let i=0;i<meta.vertexCount;i++){
  const k=i*10,j=i*16,id=input[k+8],ax=input[k+9];
  packed.set(input.subarray(k,k+8),j);packed.set(meta.centers[ax],j+8);packed[j+11]=ax;
  packed.set(meta.materials[id].color.slice(0,3),j+12);packed[j+15]=id
 }
 const whole=mesh(packed,[3,3,2,4,4],ind);
 textures.graphics=await teamGraphics();
 buildSpray(whole)
}
function buildSpray(whole){
 const specs=[];
 let v=57;
 for(let i=0;i<3*580;i++){v=(v*16807)%2147483647;specs.push(v/2147483647)}
 const spray=mesh(specs,[3],null,gl.POINTS);
 iceCloud=()=>{programs.plume();spray()};
 outerCar=()=>{programs.exterior();whole()}
}

const plumeVS=shared+`
uniform float skid;layout(location=0) in vec3 noise;
out vec4 tint;out float spin0;
void main(){
 float s=sign(noise.x-.5),h=fract(noise.x*2.);
 float u=fract(noise.z+time*(2.8+h*1.22)),a=noise.y;
 float len=u*(1.9+2.7*a)*ride;
 float offset=s*(.81+u*(.35+1.03*h+skid*.92))+.17*(a-.5);
 vec3 pos=carAt+carR*offset-carF*(1.37+len)+carV*(.112+.132*h+u*(.66+.88*a+skid*1.05)-u*u*.92);
 vec3 q=view(pos-eye);gl_Position=project(q);
 float grain=step(.88,h);
 float radius=mix(.082+u*.48,.006+.023*a,grain);
 gl_PointSize=clamp(radius*res.y*lens/max(q.z,.85),1.,216.);
 float alpha=smoothstep(0.,.15,u)*(1.-smoothstep(.33,1.,u))*mix(.061,.81,grain)*sat(ride*ride)*smoothstep(.6,1.9,q.z);
 vec3 snowTint=relit(vec3(1.,.883,.776),vec3(.9,.948,1.),vec3(.397,.48,.612));
 snowTint+=vec3(.62,.034,.009)*exp(-len*1.9)*(dusk+.9*braking);
 tint=vec4(snowTint,alpha);spin0=h*270.+u*1.8;
}`;
const plumeFS=shared+`
in vec4 tint;in float spin0;out vec4 color;
void main(){
 vec2 p=gl_PointCoord-.5;
 float r=length(p)*2.;
 float shape=1.-smoothstep(.09,1.,r);
 float w=n2(p*6.+spin0);
 color=tint*vec4(1.,1.,1.,shape*(.4+1.22*w));
}`;
let iceCloud;
function followCamera(s,x,vel,steering,t){
 const dir=pointAt(s)[2],arc=pointAt(s+5)[2]-pointAt(s-1.2)[2];
 const [X,Z]=placeAt(s,x);
 const slopeY=(grade(s+1.32)-grade(s-1.32))/2.64;
 const bodyHeading=dir+headingError+clamp(assistBlend*(vel*.028+steering*.046+arc*.36)+slip,-.72,.72);
 const tilt=Math.atan(slopeY)+.003*cos(s*.85)+.0018*sin(s*1.51);
 const lean=clamp(-steering*.032-assistBlend*arc*.087+.0035*sin(s*.64),-.063,.063);
 const cs=cos(bodyHeading),sn=sin(bodyHeading),cp=cos(tilt),sp=sin(tilt),cr=cos(lean),sr=sin(lean);
 U.carAt=[X,grade(s)-.02+.006*sin(s*.51),Z];
 U.carF=[sn*cp,sp,cs*cp];
 U.carR=[cs*cr-sn*sp*sr,cp*sr,-sn*cr-cs*sp*sr];
 U.carV=[-cs*sr-sn*sp*cr,cp*cr,sn*sr-cs*sp*cr];
 U.spin=frontRoll/.311;U.spinR=rearRoll/.311;U.wheelYaw=clamp(steering*.22+assistBlend*arc*.63-slip*.55,-.4,.4);
 U.braking=+(keys.has('KeyS')||keys.has('ArrowDown')||rearLock>.2||slowing>2.7);
 const lag=pointAt(s-2.4)[2]-dir;
 const trailing=dir+headingError+assistBlend*(lag*.42+vel*.009)-slip*.175;
 const h=2.68+.07*U.ride+.017*cos(s*.29);
 const back=6.25+.19*U.ride;
 const yaw=trailing+assistBlend*.19*arc-steering*.019;
 const pitch=-.178+.86*(grade(s+3.2)-grade(s-back))/(back+3.2)+.0017*sin(s*.85);
 const cy=cos(yaw),sy=sin(yaw),cv=cos(pitch),sv=sin(pitch);
 U.eye=[X-back*sin(trailing),grade(s-back)+h,Z-back*cos(trailing)];
 U.F=[sy*cv,sv,cy*cv];U.R=[cy,0,-sy];U.V=[-sy*sv,cv,-cy*sv];
 U.station=s-back;U.lens=min(1.95,max(.83,U.aspect*1.085));
}
function changeCamera(){
 if(!ready||$('attribution').open)return;
 chase=!chase;menu(false);
 document.body.classList.toggle('external',chase);
 for(const id of ['cam','liveCam']){
  $(id).setAttribute('aria-pressed',String(chase));
  $(id).title=(chase?'切回驾驶舱':'切换第三人称')+'（C）';
  $(id).setAttribute('aria-label',$(id).title)
 }
 $('camText').textContent=chase?'驾驶舱':'第三人称';
 if(phase!=='active')expandPicker(false);
 dirty=true
}
$('cam').onclick=()=>{$('cam').blur();changeCamera()};
$('liveCam').onclick=()=>{$('liveCam').blur();changeCamera()};


const postFS=shared+`
uniform sampler2D scene;
in vec2 uv;out vec4 color;
void main(){
 vec4 v=texture(scene,uv);
 vec2 s=uv-.5;
 vec3 c=v.rgb;
 vec2 px=1./res;
 vec3 va=texture(scene,uv-vec2(0.,px.y)).rgb;
 vec3 vb=texture(scene,uv+vec2(0.,px.y)).rgb;
 vec3 vc=texture(scene,uv-vec2(px.x,0.)).rgb;
 vec3 vd=texture(scene,uv+vec2(px.x,0.)).rgb;
 vec3 avg=.25*(va+vb+vc+vd);
 float jump=abs(lum(c)-lum(avg));
 if(test>.0){color=vec4(c,1.);return;}
 vec2 vel=s*ride*max(0.,1.-v.a*2.1)*.019*vec2(aspect,1.);
 for(int i=1;i<6;i++)c+=texture(scene,uv+vel*(float(i)*.18-.52)).rgb;
 c/=6.;
 c=mix(c,avg,smoothstep(.045,.26,jump)*.52);
 vec3 src=view(sun);vec2 lightUV=.5+.5*src.xy/max(src.z,.1)*vec2(lens/aspect,lens);
 vec2 st=(uv-lightUV)*vec2(aspect,1.);
 float d=length(st);
 float f=0.,w=1.,total=0.;
 float j=hash(gl_FragCoord.xy);
 if(dawn>.008&&src.z>.08){
 for(int i=0;i<18;i++){
 vec2 coord=mix(uv,lightUV,(float(i)+j)*.035);
 vec4 t=texture(scene,coord);
 f+=w*smoothstep(.54,.952,lum(t.rgb))*smoothstep(.875,1.,t.a);
 total+=w;w*=.94;
 }
 f/=total;
 float openSky=smoothstep(.68,.966,texture(scene,lightUV).a);
 float flare=(.068*exp(-2.8*d)+.144*exp(-10.*d)+.37*exp(-30.*d))*openSky;
 float star=exp(-abs(st.y)*510.)*exp(-abs(st.x)*14.)*openSky;
 c+=vec3(1.,.539,.202)*dawn*(f*.35*exp(-d*1.55)+flare+star*.42);
 }
 c=(c-.43)*1.041+.43;
 float trim=smoothstep(.34,.65,length((uv-.5)*vec2(1.,.78)));
 vec2 glass=uv*vec2(326.,187.);
 vec2 seed=floor(glass);
 vec2 gp=fract(glass)-.5;
 gp.y*=.81;
 float speck=(1.-smoothstep(.029,.265,length(gp)))*step(.94,hash(seed))*trim;
 c+=speck*vec3(.697,.74,.82)*(.115+.75*dawn*exp(-2.*d));
 float vign=smoothstep(.215,.78,length(s));c*=1.-.207*vign;
 c+=vec3((j-.5)*.012);
 color=vec4(c,1.);
}`;
const cabinVS=shared+`
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec2 tc;
out vec3 P,N,L;out vec2 uv;
uniform vec3 shift,shake;uniform float kind;
void main(){
 vec3 b=p;N=n;uv=tc;L=p;
 if(kind==1.||kind==2.){
 float ca=cos(steer),sa=sin(steer);mat2 m=mat2(ca,sa,-sa,ca);
 if(kind==2.){b.z-=.018;b.y+=b.z*.13;}
 b.xy=m*b.xy;N.xy=m*N.xy;
 }
 b+=shift;
 if(kind==0.||kind==4.){b.x=.37+(b.x-.37)*2.02;b.y-=.156;b.z-=.158;}
 if(kind==1.||kind==2.){b.y+=.023;b.z+=.086;}
 if(kind==4.){b.x=.37+(b.x-.37)*.488;b.y+=.031;b.z+=.005;}
 if(kind==3.)b=p+vec3(0.,.316,.84);
 P=b;
 vec3 cp=vec3(.37,.927,-.255)+shake;
 vec3 rel=b-cp;rel.x=-rel.x;
 rel.y+=rel.z*.081;
 gl_Position=project(rel);
}`;
const cabinFS=shared+`
uniform sampler2D baseTex;uniform float kind;
in vec3 P,N,L;in vec2 uv;out vec4 color;
void main(){
 if(kind==0.&&P.y>.624 && P.x<.796)discard;
 vec3 n=normalize(N);vec3 al=texture(baseTex,uv).rgb;
 if(kind==0.||kind==1.){
 float grey=lum(al);
 al=mix(vec3(grey),al,.30);
 if(kind==0.){al*=.49;if(P.x>.92&&P.y>.584)al=vec3(.36,.39,.425);}
 if(kind==1.&&L.y>.123&&abs(L.x)<.012)al=vec3(1.,.643,.086);
 }
 if(kind==2.){
 float band=1.-smoothstep(.002,.003,abs(L.z+.103));
 al=mix(vec3(.168,.174,.193),vec3(.75,.81,.844),band*.82);
 al+=vec3(.032*hash(floor(L.xy*1550.)));
 }
 if(kind==3.)al=vec3(.05,.105,.263);
 vec3 viewV=normalize(vec3(.37,.927,-.255)-P);
 float fres=pow(1.-abs(dot(viewV,n)),3.);
 vec3 dir=view(sun);dir.x=-dir.x;
 float edge=sat(dot(n,dir)+.04),up=sat(n.y);
 float occlude=smoothstep(.47,.83,P.y);
 vec3 c=al*relit(vec3(.55,.546,.597),vec3(.68,.752,.844),vec3(.208,.30,.52))*(.49+.55*up+.29*occlude);
 c+=vec3(.092,.1,.119)*fres*(.23+.72*up)*(.8-.26*dusk);
 c+=vec3(1.,.56,.192)*edge*dawn*(.08+fres*.21+al.r*.38)*(.49+.51*occlude);
 if(kind==3.)c+=relit(vec3(.55,.292,.147),vec3(.397,.48,.53),vec3(.06,.104,.18))*fres;
 if(kind==4.)c=vec3(.86,.532,.177);
 float grain=hash(floor(1400.*L.xy+L.zz*400.))-.5;
 c+=vec3(grain*.031+ (hash(gl_FragCoord.xy)-.5)*.011);
 if(kind==0.){
 c+=vec3(1.,.465,.155)*dawn*up*exp(-abs(P.y-.604)*32.)*.092;

}
 color=vec4(c,1.);
}`;
async function makeCabin(){
 const car=parseGLB(data.car);
 const [body,wheel]=await Promise.all([car.map(1),car.map(4)]);
 let dash=car.shape(0),rim=car.shape(6),hands=plain(data.hands),bonnet=plain(data.hood),meter=createDisplay();
 showGauge=meter;
 cabin=()=>{
 let part=(o,kind,baseTex=body,shift=o.offset)=>{programs.car({baseTex,kind,shift});o.draw()};
 part(bonnet,3);part(dash,0);meter();part(rim,1,wheel);part(hands,2,wheel,rim.offset)
 }
}
const anim=data.driving.frames;
function camera(z,x,vel,turn,sec){
 U.outside=chase?1:0;
 if(chase){followCamera(z,x,vel,turn,sec);return}
 U.lens=min(1.89,max(.83,U.aspect*1.065));
 let yaw=atan(slope(z+2.3))+turn*.039+vel*.022,roll=-turn*.023-.008*sin(z*.064)+rideRoll(z),pitch=-.119+.015*cos(z*.084)+.005*sin(z*.28);
 let idx=sec*30%50,k=Math.floor(idx),a=anim[k],b=anim[k+1],lerp=key=>mix(a[key],b[key],idx-k);
 U.station=z;
 if(stageId!==3){
   yaw=pointAt(z+2.3)[2]+turn*.039+vel*.022;
   pitch=-.092+.9*(grade(z+8)-grade(z-3))/11+.004*sin(z*.28);
   roll-=assistBlend*clamp((pointAt(z+4)[2]-pointAt(z-2)[2])*.13,-.03,.03)
 }
 yaw=mix(pointAt(z)[2],yaw,assistBlend)+headingError+slip*.53;roll-=slip*.046;
 let [X,Z]=placeAt(z,x);
 let cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch),cr=cos(roll),sr=sin(roll);
 U.eye=[X,grade(z)+1.47+.006*sin(2*z)+.004*cos(z*5.174)+lerp('headY'),Z];U.F=[sy*cp,sp,cy*cp];
 U.R=[cy*cr-sy*sp*sr,cp*sr,-sy*cr-cy*sp*sr];U.V=[-cy*sr-sy*sp*cr,cp*cr,sy*sr-cy*sp*cr];
 U.shake=[-.007*turn+.0016*sin(.88*z),lerp('shoulderY')*.81+.0022*sin(z*1.9),.002*sin(.57*z)];
 U.steer=clamp(turn*.53+assistBlend*(lerp('angle')-.0427+(stageId===3?(slope(z+6.)-slope(z))*.8:(pointAt(z+6)[2]-pointAt(z)[2])*1.63)),-.545,.545);
}
function rideRoll(z){return .0009*sin(1.33*z)+.0011*cos(z*2.07)}
function setLight(h){
 const a=S(7.35,10.77,h)*(1-S(14.65,17.26,h)),c=S(17.00,18.75,h),b=1-a-c;
 U.light=[b,a,c];U.nightfall=S(16.98,18.30,h);
 let el=.122+a*.354-.087*S(16,18.5,h),az=U.skyTurn-.218+.16*S(11,18,h);
 U.sun=[sin(az)*cos(el),sin(el),cos(az)*cos(el)]
}
let dirty=true,ready=false;
function resize(){
 const s=Math.min(devicePixelRatio,1920/innerWidth,1210/innerHeight);
 const w=canvas.width=Math.round(innerWidth*s),h=canvas.height=Math.round(innerHeight*s);
 U.res=[w,h];U.aspect=w/h;U.lens=Math.min(1.89,Math.max(.83,U.aspect*1.065));
 if(frame)frame.free();frame=target(w,h,false);textures.scene=frame.t;dirty=true
}
function draw(){
 gl.bindFramebuffer(gl.FRAMEBUFFER,frame.f);gl.viewport(0,0,...U.res);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.disable(gl.DEPTH_TEST);programs.sky();screen();
 gl.enable(gl.DEPTH_TEST);if(stageId===2)mountains();programs.track();road();programs.pole();stakes();renderSigns();detail();programs.forest();forest();
 if(chase)outerCar();
 if(U.test===0){
 gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
 programs.mist();powder();programs.particle();flakes();if(chase&&U.ride>.05)iceCloud();
 gl.disable(gl.BLEND);gl.depthMask(true)
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);programs.post();screen();
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
 if(!chase)cabin();else if(phase!=='capture'&&!document.body.classList.contains('clean')&&(phase==='active'||phase==='record'||($('panel').classList.contains('folded')&&U.aspect<1.98&&U.res[1]>=560)))showGauge();
 dirty=false;
}
async function init(){
 let defs={board:[poleVS,boardFS],exterior:[bodyVS,bodyFS],plume:[plumeVS,plumeFS],alps:[alpsVS,alpsFS],meter:[dashVS,dashFS],sky:[quad,skyFS],track:[groundVS,groundFS],forest:[forestVS,forestFS],pole:[poleVS,poleFS],prop:[propVS,propFS],particle:[particleVS,particleFS],mist:[mistVS,mistFS],car:[cabinVS,cabinFS],post:[quad,postFS]};
 for(let k in defs)programs[k]=prog(...defs[k]);
 await Promise.all(Object.entries(data.images).map(async ([k,url])=>{textures[k]=await imageTex(url,k!=='sky'&&k!=='trees')}));
 mountains=makeAlps();await Promise.all([makeCabin(),initHatchback()]);
 resize();window.addEventListener('resize',resize);
 shadowmap=target(4096,2048,true);
 await activateStage(stageId);setStageUI(stageId);
 document.body.classList.add('loaded');ready=true;requestAnimationFrame(tick);
}

// Engine recordings © Ed Pond (Edvvc), Ford Focus RS WRC (2010).
// https://commons.wikimedia.org/wiki/File:Ford_Focus_RS_WRC_(2010).ogg
// Original and derived sample bank / engine mix: CC BY-SA 3.0.
// https://creativecommons.org/licenses/by-sa/3.0/
// Trimmed, equalized, phase aligned, looped and dynamically repitched.
function makeAudio(ctx){
 const samples={},loops={},start=ctx.currentTime+.012;
 const channel=(to,g=0)=>{const a=ctx.createGain();a.gain.value=g;a.connect(to);return a};
 function filter(to,type,f,q=.7){
  let a=ctx.createBiquadFilter();a.type=type;a.frequency.value=f;a.Q.value=q;a.connect(to);return a
 }
 const limit=ctx.createDynamicsCompressor();
 limit.threshold.value=-9;limit.knee.value=4;limit.ratio.value=5;limit.attack.value=.004;limit.release.value=.086;
 limit.connect(ctx.destination);
 const master=channel(limit),bus=filter(master,'lowpass',4200),body=filter(bus,'lowshelf',272);
 body.gain.value=2.9;
 for(const [name,[rpm,src]] of Object.entries(data.focus)){
  const pcm=new Int16Array(raw(src)),b=ctx.createBuffer(1,pcm.length,48000);
  b.getChannelData(0).set(Float32Array.from(pcm,x=>x/32768));samples[name]=b;
  if(!rpm)continue;
  const node=ctx.createBufferSource();node.buffer=b;node.loop=true;
  const amp=channel(body);node.connect(amp);node.playbackRate.value=transmission.rpm/rpm;node.start(start);
  loops[name]={node,amp,rpm};
 }
 // Simultaneous road hiss and turbo air. The combustion sound is fully sampled.
 let state=3751;
 const n=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),v=n.getChannelData(0);
 for(let i=0;i<v.length;i++){state=(1664525*state+1013904223)>>>0;v[i]=state/2147483648-1}
 const air=ctx.createBufferSource();air.buffer=n;air.loop=true;
 const wind=channel(master),tyre=channel(master),boost=channel(master),valve=channel(master);
 const wfilter=filter(wind,'lowpass',450),road=filter(tyre,'bandpass',1500,1.6),whistle=filter(boost,'bandpass',1800,57);
 air.connect(wfilter);air.connect(road);air.connect(whistle);air.connect(filter(valve,'bandpass',2600,2));air.start(start);
 function shot(k,t,level,rate){
  const src=ctx.createBufferSource();src.buffer=samples[k];src.playbackRate.value=rate;
  const tap=channel(bus,level);src.connect(tap);src.onended=()=>{tap.disconnect();src.disconnect()};src.start(t)
 }
 let changes=0,pressed=false,lastLift=-1,prevRpm=transmission.rpm;
 function run(t,on,gas,braking){
  const r=transmission.rpm,load=transmission.load,brisk=S(3400,6500,r);
  const target=(param,x,d=.023)=>param.setTargetAtTime(x,t,d);
  target(master.gain,on ? .285+.149*load : 0,on ? .018 : .011);
  if(!on){pressed=false;changes=transmission.changes;return}
  const low=1-S(2470,4060,r),mid=(1-low)*(1-S(3640,5380,r)),high=1-low-mid;
  const cut=transmission.cut>0?.24:1;
  const gains={
    low:low*(.43+.48*load),
    mid:mid*(.45+.42*load)+low*.093+high*.05,
    coast:high*(.47-.35*load)+mid*.18,
    intake:high*(.11+.5*load)+mid*.16*load,
    exhaust:high*(.16+.19*load)+mid*.065
  };
  for(const k in loops){
   const {node,amp,rpm}=loops[k];
   target(node.playbackRate,r/rpm,.014);
   target(amp.gain,gains[k]*cut,transmission.cut?.008:.028);
  }
  target(bus.frequency,2350+load*4320+860*brisk,.032);
  target(wfilter.frequency,260+speed*17);
  target(wind.gain,.004+speed*.0063,.09);
  target(road.frequency,718+speed*23+skid*1020);
  target(tyre.gain,(.025+abs(turn)*.058+(braking?.074:0)+skid*.26)*S(.2,8,speed));
  target(whistle.frequency,870+.226*r);
  target(boost.gain,.097*load*brisk,.11);
  if(changes<transmission.changes){
    if(transmission.last>0){shot('cut',t,.43,1.02);shot('crack',t+.029,.27,1.15)}
    else{shot('crack',t,.19,.84+.04*transmission.gear)}
  }
  if(pressed&&!gas&&prevRpm>4000&&t-lastLift>.26){
    target(valve.gain,.19,.015);
    valve.gain.setTargetAtTime(0,t+.064,.062);
    if(t-lastLift>.55)shot('crack',t+.036,.18,.84+brisk*.14);
    lastLift=t
  }
  pressed=gas;changes=transmission.changes;prevRpm=r;
 }
 return {run}
}
let engineMix;
function audioStart(){
 if(!window.AudioContext||muted)return;
 if(sound){if(sound.state==='suspended')sound.resume().catch(()=>{});return}
 sound=new AudioContext({latencyHint:'interactive'});engineMix=makeAudio(sound);
 if(sound.state==='suspended')sound.resume().catch(()=>{});
}
function updateAudio(){
 if(!sound)return;
 engineMix.run(sound.currentTime,phase==='active'&&!muted,keys.has('KeyW')||keys.has('ArrowUp'),keys.has('KeyS')||keys.has('ArrowDown'))
}

const info=[
 ['瑞典','科林跳台','Vargåsen','越坡 · 长右弯','瑞典拉力赛，Stefan Brending 摄'],
 ['芬兰','萨里奥湖','Sarriojärvi','EK 12 · 32.65 km','芬兰北极拉力赛，Hannu Rainamo / EKS 摄'],
 ['法国','图里尼山口','Col de Turini','上坡 · 连续急弯','蒙特卡洛拉力赛，Helena El Mokni 摄'],
 ['原创','原创雪林','Frostline','宽路 · 缓弯','雪线实机画面']
];
function ribbon(id){
 const v=Array.from({length:136},(_,k)=>pointAt((id===1?fullLength/135:2)*k,id)),x=v.map(p=>p[1]),y=v.map(p=>p[0]),a=min(...x),b=min(...y),dx=max(...x)-a,dy=max(...y)-b;
 let scale=min(100/dx,38/dy);
 const xy=i=>(55+(x[i]-a-dx/2)*scale).toFixed(2)+','+(24+(y[i]-b-dy/2)*scale).toFixed(2);
 const dot=(i,color)=>'<circle stroke="none" cx="'+xy(i).split(',')[0]+'" cy="'+xy(i).split(',')[1]+'" r="3.55" fill="'+color+'"/>';
 return '<svg aria-hidden="true" viewBox="0 0 110 48"><polyline points="'+v.map((_,i)=>xy(i)).join(' ')+'"/>'+dot(0,'white')+dot(135,'#ffc351')+'</svg>'
}
function setStageUI(id){
 $('currentCourse').textContent=info[id][1];
 [...$('grid').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===id)))
}
function expandPicker(visible){
 dirty=true;
 $('panel').classList.toggle('folded',!visible);$('pickerButton').setAttribute('aria-expanded',String(visible))
}
async function switchStage(id){
 if(!ready||phase==='active')return;
 if(stageId===id){expandPicker(false);return}
 ready=false;menu(false);document.body.classList.add('switching');
 $('go').disabled=true;setStageUI(id);$('currentCourse').textContent='正在载入 '+info[id][1];
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 try{
 await activateStage(id);setStageUI(id);ready=true
 }catch(e){fail(e)}finally{document.body.classList.remove('switching');$('go').disabled=false}
}
function setupPicker(){
 $('pickerButton').onclick=()=>expandPicker($('panel').classList.contains('folded'));
 info.forEach(([region,name,en,type,alt],i)=>{
  const el=document.createElement('button');
  el.id='stage'+i;el.className='stage';el.title=name+' · '+type;
  el.innerHTML='<img draggable="false" alt="'+alt+'"><div class="label"><i></i>'+region+'</div><div class="caption"><span>'+en+'</span><strong>'+name+'</strong><small>'+type+'</small></div>'+ribbon(i);
  el.querySelector('img').loading='lazy';el.querySelector('img').src=data.stagePhotos[i];
  el.onclick=()=>{el.blur();switchStage(i)};$('grid').append(el)
 });
 if($('saveRoutes'))$('saveRoutes').onclick=()=>{
  const a=document.createElement('a');
  a.download='Frostline-routes.json';
  const d={attribution:'© OpenStreetMap contributors, https://www.openstreetmap.org/copyright',license:'ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/',elevations:'Mapzen Terrain Tiles / Tilezen and contributors https://github.com/tilezen/joerd/blob/master/docs/attribution.md',description:'enu = [longitude,latitude] and alt = smoothed terrain metres, each every 10 m from 0 to 270. line = flattened [local X (right), Z (forward), heading in radians] every 0.25 m from -14 m to 345.75 m, rotated to local frame, derived from OSM with cubic spline and Gaussian smoothing. base = starting offset on oriented polyline. First way reversed.',routes:data.routes,fullStage:fin,fullStageFormat:"WGS 84, offset in metres from origin [lon,lat], step 2 m. Each sample is [east,north,unwrapped heading radians,land elevation]. The original Finnish and other short trial traces are retained separately."};
  d.description='Short route enu = [longitude,latitude] every 10 m. alt = terrain heights from 0 to 270 m every 10 m. line = [local X, Z, yaw radians] every 0.25 m starting at -14 m. Sweden uses reversed way order. The former Finland trial is retained for reference. Use fullStage for the current EK 12.';
  a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
}

const maxSpeed=201/3.6;
let rearLock=0,slip=0,driftRate=0,rearRoll=0,frontRoll=0,skid=0,peak=0,waiting=false;
let lastSplit=0,splitTime=0,splits=[],lastStore=-1;
const speeds=new Float32Array(fin.line.length/4);
// Back-propagate a braking envelope from each turn using its actual radius.
for(let j=speeds.length-1;j>=0;j--){
 const s=fin.step*j,r=Math.abs(finPoint(s+8)[2]-finPoint(s-8)[2])/16;
 const turnLimit=Math.sqrt(10.4/Math.max(.00001,r));
 const next=j===speeds.length-1?maxSpeed:speeds[j+1];
 speeds[j]=Math.min(maxSpeed,turnLimit,Math.sqrt(next*next+2*fin.step*7.15));
}
let slowing=0;
let assisted=true,headingError=0,assistBlend=1,bankSide=0;
const handKeys=()=>keys.has('ShiftLeft')||keys.has('ShiftRight')||keys.has('KeyX');
function setAssisted(on){
 if(assisted===!!on)return;
 assisted=!!on;
 slowing=bankSide=0;
 if(phase==='idle'||waiting)assistBlend=+assisted;
 dirty=true
}
function recoverRoad(){
 if(phase!=='active'&&phase!=='pause')return;
 lat=vx=turn=speed=rearLock=slip=driftRate=skid=slowing=headingError=bankSide=0;
 assistBlend=+assisted;
 transmission.reset();transmission.gear=1;transmission.rpm=transmission.idle;
 dirty=true
}
function startDynamics(){
 elapsed=z=lat=vx=turn=distance=rearLock=slip=driftRate=rearRoll=frontRoll=skid=peak=0;
 headingError=bankSide=0;assistBlend=+assisted;
 waiting=longStage();lastSplit=splitTime=slowing=0;splits=[];lastStore=-1;
 $('result').classList.add('hidden');
 speed=longStage()?0:18.6;transmission.reset();setStatus()
}
function bendRate(s,n=10){
 return (pointAt(s+n)[2]-pointAt(s)[2])/n
}
// With assistance off, advance in world coordinates. Project back onto the
// road only to locate the surface under the car and measure race progress.
function driveManual(dt,gas){
 const p=pointAt(z),[X,Z]=placeAt(z,lat,p);
 const steer=turn*(.45+.55*abs(turn));
 // Limit yaw by steering lock at low speed and by grip at high speed.
 // A driver accelerating out of a snowbank can turn free even at a crawl.
 const freeing=bankSide*turn<0&&gas;
 if(!freeing&&bankSide*sin(headingError)>.18&&speed<.7)speed=0;
 const yawRate=max(freeing?.84:0,min(.15*speed,1.11,13.6/max(1,speed))*(1+.38*skid));
 const jammed=bankSide*turn>0&&bankSide*headingError>0;
 const yaw=p[2]+headingError+(jammed?0:steer*yawRate*dt);
 const travel=speed*dt;
 // Let any lateral momentum from assisted driving die out after switching.
 vx*=exp(-dt*8);
 const x=X+travel*sin(yaw)+dt*vx*cos(p[2]),y=Z+travel*cos(yaw)-dt*vx*sin(p[2]);
 if(stageId===3){
  z=max(z,y);lat=x-track(z);headingError=yaw-pointAt(z)[2]
 }else{
  // Solve for the normal through the new position, including the shorter
  // arc length of the inside line on a bend.
  let station=z,q=p;
  for(let n=0;n<3;n++){
   const delta=(x-q[0])*sin(q[2])+(y-q[1])*cos(q[2]);
   if(abs(delta)<.000001)break;
   station+=delta;q=pointAt(station)
  }
  z=station;
  lat=(x-q[0])*cos(q[2])-(y-q[1])*sin(q[2]);
  headingError=yaw-q[2]
 }
 // Only the contact impulse constrains the car. There is no spring to
 // the centre and no steering towards the road tangent on impact.
 const body=headingError+slip;
 const limit=laneWidth()+.21-.91*abs(cos(body))-1.88*abs(sin(body));
 if(abs(lat)>limit){
  const side=signAbs(lat),push=max(0,side*sin(headingError));
  if(side!==bankSide)speed*=1-min(.85,push*1.7);
  lat=side*limit;bankSide=side;vx=0;
  speed*=exp(-dt*(1.05+push*21));
 }else if(abs(lat)<limit-.004)bankSide=0;
 return travel
}
function driveAssisted(dt,input,s,grip,centrifugal){
 headingError*=exp(-dt*8);
 const outward=clamp(centrifugal*.17,-4.8,4.8);
 const wheelGrip=1-.7*rearLock-.15*skid;
 const steerForce=turn*(12.4-4.9*s)*wheelGrip;
 const restore=lat*(input?.62:2.04);
 vx+=dt*grip*(steerForce+slip*4.4-vx*(3.45-1.54*rearLock)-restore-outward*(1+skid*.67));
 lat+=(vx+speed*sin(headingError))*dt*grip;
 // Ease back inside the assisted margin if enabled against the snowbank.
 const limit=laneWidth()-1.12-.85*abs(sin(slip))+.43*(1-assistBlend);
 if(abs(lat)>limit){
  lat=clamp(lat,-limit,limit);
  if(vx*lat>0){speed*=1-min(.15,.056*abs(vx));vx*=-.21}
  speed*=exp(-dt*.77);
 }
 const travel=speed*dt;
 z+=travel*cos(slip*.72)*cos(headingError)/(stageId===3?sqrt(1+slope(z)*slope(z)):1);
 return travel
}
function move(dt){
 const k=(a,b)=>keys.has(a)||keys.has(b)?1:0;
 const gas=k('KeyW','ArrowUp'),brake=k('KeyS','ArrowDown'),input=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft');
 if(waiting&&!gas)return;
 waiting=false;
 const lock=+handKeys();
 assistBlend=mix(assistBlend,+assisted,1-exp(-dt*9));
 const s=clamp(speed/maxSpeed,0,1),grip=S(0,5,speed),direction=assisted?bendRate(z-2,10):0;
 const corner=clamp(direction*speed*speed,-85,85);
 turn=mix(turn,input,1-exp(-dt*(input?7.4:9.5)));
 rearLock=mix(rearLock,lock,1-exp(-dt*(lock?18:9)));
 // A brake impulse removes lateral grip at the rear. The yaw state survives release.
 const flick=clamp(turn*1.72+clamp(direction*22,-.6,.6),-1,1);
 const target=rearLock*flick*(.37+.23*s)*S(1.5,11,speed);
 const recover=slip*turn<-.018?1.65:1;
 driftRate+=dt*((target-slip)*(lock?49:14*recover)-driftRate*(lock?9.3:5.8));
 slip=clamp(slip+dt*driftRate,-.64,.64)*(.9995-.026*(1-grip));
 skid=clamp(abs(slip)*1.75+rearLock*.37,0,1)*grip;
 const centrifugal=signAbs(corner)*max(0,abs(corner)-9.7);
 const drag=.31+speed*.009+speed*speed*.00065;
 const thrust=gas*(transmission.cut>0?.015:1)*(8.4-3.64*s)*(1-rearLock*.92);
 const gravity=clamp(grade(z+3)-grade(z-2),-.53,.53)*1.62;
 const cornerDrag=min(7.45,abs(centrifugal)*.176)*(1-.19*skid);
 const engineBrake=gas?0:.61*grip;
 let accel=thrust-brake*10.4-rearLock*8.38-drag-engineBrake-.65*abs(turn)-skid*2.22-cornerDrag-gravity;
 if(assisted&&longStage()){
  const threshold=speeds[min(speeds.length-1,Math.ceil((z+9)/fin.step))];
  const bonus=clamp(turn*direction*85,0,1)*(1.4+1.5*skid);
  const assist=threshold<maxSpeed?clamp((speed-threshold-bonus)*2.8,0,9.5):0;
  slowing=mix(slowing,assist,1-exp(-dt*13));
  if(slowing>.2)accel=min(accel,mix(accel,-slowing,min(1,slowing*.82)));
 }
 if(speed<=.001&&!gas)accel=0;
 speed=clamp(speed+dt*accel,0,maxSpeed);
 const startZ=z;
 const travel=assisted?driveAssisted(dt,input,s,grip,centrifugal):driveManual(dt,gas);
 const forward=z-startZ;
 frontRoll+=travel;rearRoll+=travel*(1-rearLock);
 distance+=travel;elapsed+=dt;
 peak=max(peak,speed);
 transmission.step(dt,gas&&slowing<1.4,brake||rearLock>.6||slowing>2.7);
 if(longStage()){
  while(lastSplit<sectorLines.length&&z>=sectorLines[lastSplit]){
   const t=elapsed-(z-sectorLines[lastSplit])/max(1,forward/dt);
   splits.push(t);splitTime=t;lastSplit++;
   if(lastSplit===sectorLines.length){elapsed=t;z=fullLength;break}
  }
 }
}
function signAbs(v){return v<0?-1:v>0?1:0}
function raceTime(t){
 const cs=Math.round(max(0,t)*100),two=n=>String(n).padStart(2,'0');
 return two(Math.floor(cs/6000))+':'+two(Math.floor(cs/100)%60)+'.'+two(cs%100)
}
const localId='frostline.fin.ek12.v2';
function getSave(){
 try{
  const a=JSON.parse(localStorage.getItem(localId));
  if(a&&a.z>25&&a.z<fullLength&&a.elapsed>0&&Number.isFinite(a.elapsed)&&Array.isArray(a.splits))return a
 }catch(e){}
 return null
}
function writeSave(clear=false){
 if(!longStage())return;
 try{
  if(clear)localStorage.removeItem(localId);
  else if(z>25&&z<fullLength&&phase!=='capture'&&phase!=='record')localStorage.setItem(localId,JSON.stringify({z,elapsed,splits,peak,distance}))
 }catch(e){}
}
function resumeRoad(){
 if(!ready||!longStage()||phase==='active')return;
 const row=getSave();if(!row)return;
 reset(true);z=row.z;elapsed=row.elapsed;peak=row.peak;distance=row.distance;splits=row.splits;
 lastSplit=splits.length;splitTime=0;lastStore=Math.floor(z/250);
 waiting=true;speed=0;transmission.reset();dirty=true;
}
function setStatus(){
 document.body.classList.toggle('long',longStage());
 $('subhead').textContent=longStage()?'芬兰　/　EK 12　·　32.65 km':'雪线　/　10 秒试驾';
 const saved=longStage()&&phase==='idle'?getSave():null;
 $('resume').classList.toggle('hidden',!saved);
 if(saved)$('resume').textContent='续跑 '+(saved.z/1000).toFixed(2)+' km';
 $('hours').lastElementChild.lastElementChild.textContent=longStage()?'全程':'10 s';
 choices[4][1]=longStage()?'全程':'10 s';bar()
}
function showResults(){
 const results=$('result');
 const bestId=localId+'.best';
 let best=elapsed;
 try{
  const record=Number(localStorage.getItem(bestId));
  if(record>0)best=min(elapsed,record);
  localStorage.setItem(bestId,String(best))
 }catch(e){}
 results.innerHTML='<em>EK 12　 /　 SARRIOJÄRVI</em><h2>完赛　'+raceTime(elapsed)+'</h2><p>32.65 km　 ·　极速 '+Math.round(peak*3.6)+' km/h</p>'+
 splits.map((t,k)=>'<div><span>'+(sectorLines[k]/1000).toFixed(2)+' km</span><span>+'+raceTime(t-(splits[k-1]||0))+'</span><strong>'+raceTime(t)+'</strong></div>').join('')+
 '<p>个人最佳　'+raceTime(best)+'</p>';
 results.classList.remove('hidden')
}
function doneNow(){return longStage()?z>=fullLength:elapsed>=9.999999}
function advance(dt){
 if(waiting&&!keys.has('KeyW')&&!keys.has('ArrowUp'))return;
 let rem=longStage()?dt:min(dt,10-elapsed);
 while(rem>.0000001&&!doneNow()){
  const step=min(rem,.01);move(step);rem-=step
 }
 if(doneNow()){
  if(!longStage())elapsed=10;
  finish()
 }else if(longStage()&&Math.floor(z/250)>lastStore){lastStore=Math.floor(z/250);writeSave()}
}
let lastNote=-1;
function guide(){
 const bucket=Math.floor(z/3);
 if(bucket===lastNote)return;lastNote=bucket;
 let apex=0,rate=0,turnIn=0;
 for(let ds=0;ds<=245;ds+=5){
  const r=bendRate(z+ds,17);
  if(abs(r)>.0045&&!turnIn)turnIn=ds+.01;
  if(turnIn&&ds>turnIn+50)break;
  if(abs(r)>abs(rate)){rate=r;apex=ds}
 }
 const left=fullLength-z;
 let sharp=abs(rate),side=rate>0?'右':'左',arrow=rate>0?'↱':'↰';
 let call=sharp>.033?'急弯':sharp>.019?'紧弯':sharp>.011?'中弯':'缓弯';
 let amount=Math.round(turnIn/5)*5;
 if(!turnIn){arrow='↑';side='';call='直道';amount=250}
 if(left<amount+10||left<40){arrow='⚑';side='';call='终点';amount=Math.ceil(left)}
 $('noteDir').textContent=arrow;$('noteName').textContent=side+call;
 $('noteMeters').textContent=amount<5?'现在':amount+' m';
 $('cue').classList.toggle('alert',sharp>.019&&amount<150);
 const canvas=$('lineMap'),ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,220,208);
 const [x0,y0,b]=pointAt(z),p=[];
 for(let s=-25;s<=231;s+=2){
  if(s+z>fullLength)break;
  const [x,y]=pointAt(z+s),dx=x-x0,dy=y-y0;
  p.push([110+(dx*cos(b)-dy*sin(b))*.68,176-(dy*cos(b)+dx*sin(b))*.68])
 }
 ctx.lineCap='round';ctx.lineJoin='round';
 for(const [color,width] of [['#050f22d7',15],['#ecf6ff',7]]){
  ctx.beginPath();for(const [x,y] of p)ctx.lineTo(x,y);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 ctx.fillStyle='#ffbf47';ctx.beginPath();ctx.moveTo(110,158);ctx.lineTo(98,187);ctx.lineTo(110,182);ctx.lineTo(122,187);ctx.closePath();ctx.fill()
}
function renderHUD(){
 const full=longStage();
 $('remaining').textContent=full?raceTime(elapsed):(10-elapsed).toFixed(2)+' s';
 $('progress').style.width=(full?100*z/fullLength:elapsed*10)+'%';
 const hint=waiting?'按 W 或 ↑ 起步':rearLock>.16?'手刹':abs(slip)>.078?'漂移　'+Math.round(abs(slip)*180/PI)+'°':full&&splitTime&&elapsed-splitTime<4?'分段 '+lastSplit+'　'+raceTime(splitTime):'';
 $('action').textContent=hint;$('action').classList.toggle('hidden',!hint);
 if(!full)return;
 $('trip').textContent=(z/1000).toFixed(2)+' / 32.65 km';
 $('partial').textContent=lastSplit<6?'计时点 '+(lastSplit+1)+'　'+((sectorLines[lastSplit]-z)/1000).toFixed(2)+' km':'终点　'+(max(0,fullLength-z)/1000).toFixed(2)+' km';
 guide()
}
window.addEventListener('pagehide',()=>{if(phase==='active'||phase==='pause')writeSave()});
$('resume').onclick=resumeRoad;
$('pause').onclick=()=>{if(phase==='active')toggle()};

const icons=[
'M3 17h18M6 21h12M7 17a5 5 0 1 1 10 0M12 3v5m-9 1 2 2m16-2-2 2',
'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4M19 5l-1.4 1.4M5 19l1.4-1.4M19 19l-1.4-1.4M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
'M3 17h18M6 21h12M7 17a5 5 0 1 1 10 0M12 2v6m-3-3 3 3 3-3',
'M20.9 14A9 9 0 0 1 10 3.1 9 9 0 1 0 20.9 14M17 3v6m-3-3h6',
'M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l3 2'];
const svg=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
let choices=[['林间晨光','07:20',7.3333],['银白日光','12:30',12.5],['金色晚霞','17:05',17.083],['暮色飞雪','18:45',18.75],['时光流转','10 s',7.3333]];
let mode=0,clock=7.333,phase='idle',muted=false,keys=new Set(),elapsed=0,z=0,lat=0,speed=18.6,turn=0,vx=0,prev=0,distance=0,sound;
const cycle=t=>t<=4.4?7.333+5.167*S(1.35,4.4,t):t<=7.7?12.5+4.583*S(4.4,7.7,t):17.083+1.667*S(7.7,9.65,t);
function bar(){
 $('clock').innerHTML=svg(icons[mode])+'<span>'+choices[mode][1]+'　'+choices[mode][0]+'</span>'+svg('m6 9 6 6 6-6');
 $('sound').innerHTML=svg('M3 9h4l5-4v14l-5-4H3Z'+(muted?'M16 10l5 5m0-5-5 5':'M16 8q4 4 0 8m3-11q6 7 0 14'));
 [...$('hours').children].forEach((el,i)=>el.classList.toggle('chosen',mode==i));
}
function menu(show){$('hours').classList.toggle('open',show);$('clock').setAttribute('aria-expanded',String(show))}
function select(i){mode=i;menu(false);bar();dirty=true;if(phase==='done'&&mode===4)reset(false)}
choices.forEach(([name,label],i)=>{const btn=document.createElement('button');btn.innerHTML=svg(icons[i])+name+'<span>'+label+'</span>';btn.onclick=()=>select(i);$('hours').append(btn)});
$('clock').onclick=()=>menu(!$('hours').classList.contains('open'));bar();
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.controls,#hours'))menu(false)});
$('credit').onclick=()=>{menu(false);$('attribution').showModal()};
$('closeCredit').onclick=()=>$('attribution').close();
function mute(){muted=!muted;bar();if(!muted&&phase==='active')audioStart();updateAudio()}
function full(){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{})}
$('sound').onclick=mute;$('full').onclick=full;
const assistPref='frostline.assist.v1',assistButton=document.createElement('button');
assistButton.id='assist';assistButton.className='clock assist';assistButton.setAttribute('aria-keyshortcuts','G');
$('cam').before(assistButton);
function paintAssist(){
 for(const btn of [assistButton,$('liveAssist')]){
  btn.innerHTML='<span><span class="wideLabel">跟弯</span>辅助</span><span class="trackSwitch">'+(assisted?'开':'关')+'</span><kbd>G</kbd>';
  btn.setAttribute('aria-pressed',String(assisted));
  btn.setAttribute('aria-label','跟弯辅助');
  btn.title=assisted?'关闭跟弯、入弯减速和回正辅助（G）':'开启跟弯、入弯减速和回正辅助（G）';
 }
 $('recover').classList.toggle('hidden',assisted);
 dirty=true
}
function toggleAssist(){
 if(!ready)return;
 menu(false);setAssisted(!assisted);paintAssist();
 try{localStorage.setItem(assistPref,assisted?'1':'0')}catch{}
}
function recoverCar(){
 if(ready&&!assisted&&phase==='active'){recoverRoad();dirty=true}
}
for(const el of [assistButton,$('liveAssist')])el.onclick=()=>{el.blur();toggleAssist()};
$('recover').onclick=()=>{$('recover').blur();recoverCar()};
try{if(localStorage.getItem(assistPref)==='0')setAssisted(false)}catch{}
paintAssist();
function reset(start){
 phase=start?'active':'idle';startDynamics();lastNote=-1;keys.clear();prev=performance.now();clock=choices[mode][2];menu(false);
 document.body.classList.toggle('active',start);$('finish').classList.add('hidden');$('cta').textContent='开始驾驶';dirty=true;
 if(start)audioStart();updateAudio()
}
function toggle(){
 if(!ready)return;
 if(phase==='active'){writeSave();keys.clear();expandPicker(!longStage());phase='pause';$('cta').textContent='继续驾驶';document.body.classList.remove('active');updateAudio();dirty=true}
 else if(phase==='pause'){phase='active';prev=performance.now();document.body.classList.add('active');audioStart();menu(false)}
 else reset(true)
}
$('go').onclick=()=>{$('go').blur();toggle()};
function finish(){
 expandPicker(!longStage());phase='done';document.body.classList.remove('active');$('resume').classList.add('hidden');
 if(longStage()){writeSave(true);showResults()}
 $('finish').textContent=longStage()?'完赛　32.65 km　·　'+raceTime(elapsed)+'　·　极速 '+Math.round(peak*3.6)+' km/h':'试驾结束　10.00 s　·　'+Math.round(distance)+' m　·　'+Math.round(peak*3.6)+' km/h';
 $('finish').classList.toggle('hidden',longStage());$('cta').textContent='再来一次';updateAudio()
}
function render(){
 U.time=elapsed;U.ride=phase==='idle'?0:clamp(speed/20,0,1.68);
 U.skid=skid;U.rearLock=rearLock;camera(z,lat,vx,turn,elapsed);setLight(clock);visibleTiles(z);draw();
 renderHUD()
}
function tick(t){
 let dt=max(0,(t-prev)/1000);prev=t;
 if(phase==='active'){
 advance(min(dt,.35));
 updateAudio();dirty=true;
 }
 let aim=mode===4?cycle(longStage()?z*10/fullLength:elapsed):choices[mode][2];
 if(abs(aim-clock)>.0001){
 clock=mode===4&&phase==='active'?aim:mix(clock,aim,1-exp(-dt*5));if(abs(clock-aim)<.001)clock=aim;dirty=true;
 }
 if(dirty&&ready)render();
 requestAnimationFrame(tick)
}
window.addEventListener('keydown',e=>{
 if($('attribution').open)return;
 if(!ready||e.ctrlKey||e.metaKey||e.altKey)return;
 const key=e.code;if(key==='Space'||key.startsWith('Shift')||key.startsWith('Arrow'))e.preventDefault();
 if(e.repeat)return;
 if(key==='KeyG'){toggleAssist();return}
 if(key==='KeyB'){recoverCar();return}
 if(phase!=='active'&&(key==='KeyQ'||key==='KeyE')){switchStage((stageId+(key==='KeyQ'?3:1))%4);return}
 if((key==='KeyW'||key==='ArrowUp')&&longStage()&&phase==='idle')reset(true);
 if(key==='KeyC')changeCamera();else if(key==='Space')toggle();else if(key==='Escape'&&phase==='active')toggle();else if(key==='KeyR')reset(true);else if(key==='KeyT')select((mode+1)%5);else if(key==='KeyH'){document.body.classList.toggle('clean');dirty=true}else if(key==='KeyM')mute();else if(key==='KeyF')full();
 if(/^Digit[1-5]$/.test(key))select(+key[5]-1);
 keys.add(key)
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();if(phase==='active')toggle()});
document.querySelectorAll('[data-key]').forEach(btn=>{
 btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys.add(btn.dataset.key)};
 btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=()=>keys.delete(btn.dataset.key)
});
canvas.addEventListener('click',()=>{if(document.body.classList.contains('clean')){document.body.classList.remove('clean');dirty=true}});
window.captureState=(h=7.333,before=false,d=0)=>{
 rearLock=slip=skid=driftRate=0;speed=18.6;transmission.reset();transmission.gear=2;transmission.rpm=5580;phase='capture';dirty=false;mode=0;choices[0][2]=h;clock=h;elapsed=d/18.6;z=d;lat=vx=turn=0;U.test=+before;
 document.body.classList.add('clean');render();gl.finish();return gl.getError()
};
setupPicker();expandPicker(false);
$('camText').textContent='驾驶舱';
for(const button of [$('cam'),$('liveCam')]){button.title='切回驾驶舱（C）';button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed','true')}
init().catch(fail);
