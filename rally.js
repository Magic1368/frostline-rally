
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
 return (course==4.?1.13:1.)*nightfall*(1.-smoothstep(.19,.83,edge))*(1.-smoothstep(14.,66.,d))*(1.-smoothstep(.11,.225,v.y/d));
}
vec3 fog(vec3 c,vec3 pos){
 vec3 d=pos-eye;float z=length(d);vec3 e=d/max(.001,z);float g=pow(max(dot(e,sun),0.),9.);
 vec3 f=relit(mix(vec3(.677,.613,.63),vec3(1.,.715,.44),g),vec3(.68,.765,.86),vec3(.15,.215,.337));
 float h=1.-exp(-max(z-5.,0.)*((course==1.?.014:course==2.?.0078:.0105)+.014*dusk)*(.73+g*.57));
 if(course==4.){
  f=relit(mix(vec3(.84,.64,.51),vec3(1.,.764,.465),g),vec3(.768,.817,.87),vec3(.137,.22,.317));
  h=1.-exp(-max(z-11.,0.)*(.0043+.004*dusk)*(.65+.46*g));
 }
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
 if(course==1.||course==4.){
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
 if(course==4.){
  grey=mix(vec3(.296,.521,.756),vec3(.857,.887,.919),pow(1.-sat(alt*1.66),2.9));
  grey=mix(grey,vec3(.97,.974,.98),smoothstep(.38,.85,l)*.59);
  blue=blue*vec3(.9,1.12,1.29)+vec3(.036,.081,.139);
 }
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
 if(stageId===4)return catalanLand(x,z,base,t,n);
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
layout(location=3) in vec3 paths;
out vec3 P,norm;out vec3 st,pathInfo;
void main(){P=pos;norm=N;st=t;pathInfo=paths;gl_Position=place(P);}`;
// Paint on the actual surface so banks, crests, wheels and scenery occlude the guides.
const guidanceFS=`
in vec3 pathInfo;
uniform vec2 guideRange;
float band(float d,float w,float aa){return 1.-smoothstep(w-aa,w+aa,d);}
vec3 markedRoad(vec3 road,vec3 coord){
 if(guideRange.y<=0.)return road;
 float ahead=coord.z-guideRange.x;
 float aa=clamp(fwidth(coord.x)*.64,.009,.12),az=clamp(fwidth(coord.z)*.52,.04,.8);
 if(ahead<1.5||ahead>guideRange.y||abs(coord.x)>2.4)return road;
 float fade=smoothstep(1.5,4.7,ahead)*(1.-smoothstep(guideRange.y*.61,guideRange.y,ahead));
 float d=abs(coord.x-pathInfo.x);
 float arrow=abs(mod(coord.z+2.7*d+3.,6.)-3.);
 float tip=band(d,.355,aa)*band(arrow,.34,az);
 float backing=max(band(d,.166,aa),band(d,.39,aa)*band(arrow,.47,az));
 vec3 c=mix(road,vec3(.014,.105,.157),.66*backing);
 c=mix(c,vec3(.0,.84,1.),.92*band(d,.112,aa));
 c=mix(c,vec3(.60,1.,1.),.93*tip);
 if(pathInfo.z>.0){
  float offset=abs(coord.x-pathInfo.y);
  float dash=abs(mod(coord.z+2.,4.)-2.);
  float edge=band(offset,.215,aa)*band(dash,1.46,az);
  float paint=band(offset,.153,aa)*band(dash,1.33,az);
  vec3 hot=mix(vec3(1.,.265,.021),vec3(1.,.78,.29),band(offset,.054,aa));
  c=mix(c,vec3(.21,.042,.008),.81*edge*pathInfo.z);
  c=mix(c,hot,.99*paint*pathInfo.z);
 }
 return mix(road,c,fade);
}`;
const groundFS=shared+shade+guidanceFS+`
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
  float cover=smoothstep(430.,880.,P.y+42.*(m-.5));
  float wet=smoothstep(-.48,.02,t);
  vec3 tar=c*vec3(.263,.267,.29)*(.84+.21*grit+.27*lines)+vec3(.017,.019,.025);
  c=mix(tar,c*(1.-.39*salt*(1.-bank)),mix(cover,1.,wet));
  c+=vec3(.3,.29,.26)*(1.-smoothstep(.025,.057,abs(t+.27)))*(1.-cover)*(.43+.57*grit)*(1.-.8*dusk);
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
 color=vec4(markedRoad(fog(c,P),st),sat(dist/76.));
}`;

// Each station is measured along the projected road, in metres.
const queryStage=new URLSearchParams(location.search).get('stage');
let stageId=queryStage==='bot'?4:queryStage==='turini'?2:1;
const isBot=()=>stageId===4;
const stageData=id=>id===2?data.turini:id===4?data.bot:id===1?data.fin:null;
const stageOrder=[0,1,4,2,3];
const laneWidth=()=>[3.84,3.14,3.18,3.68,2.94][stageId];
function pointAt(s,id=stageId){
 if(stageData(id))return finPoint(s,stageData(id));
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
 if(longStage())return stageAlt(s);
 const e=data.routes[stageId].alt,q=min(28,s/10),j=clamp(Math.floor(q),0,e.length-2),t=q-j;
 let a=e[j],b=e[j+1],c=j?e[j-1]:2*a-b,d=j<e.length-2?e[j+2]:2*b-a;
 let h= (t<0||t>1?mix(a,b,t):a+.5*t*(b-c+t*(2*c-5*a+4*b-d+t*(3*(a-b)+d-c))))-e[0];
 if(stageId===2)return .067*s+.078*h+.047*sin(s*.14);
 if(stageId===0)return h+.61*exp(-((s-103)**2)/145)+.056*sin(.19*s);
 return .88*h+.093*sin(.108*s)+.043*sin(s*.21)
}

// Terra Alta. Local east/north metres, 30 m cells centred on the route's WGS84 origin.
let reliefGrid,terraAlta;
async function prepareTerra(){
 const img=new Image();img.src=data.images.botrelief;await img.decode();
 const cv=document.createElement('canvas');cv.width=cv.height=512;
 const pen=cv.getContext('2d');pen.drawImage(img,0,0);
 const px=pen.getImageData(0,0,512,512).data;
 reliefGrid=Float32Array.from({length:512*512},(_,i)=>px[i*4]*5+px[i*4+1]*(5/255)-data.bot.line[3]);
 const v=[],ix=[];
 for(let z=0;z<512;z++)for(let x=0;x<512;x++){
  const a=z*512+x;
  v.push(x,z);if(z&&x)ix.push(a-513,a-512,a,a,a-1,a-513)
 }
 const mountains=mesh(v,[2],ix);
 terraAlta=()=>{programs.terra();mountains();gl.clear(gl.DEPTH_BUFFER_BIT)}
}
function dem(X,Z){
 const u=clamp(X/30+255.5,0,510),v=clamp(255.5-Z/30,0,510),j=Math.floor(u),k=Math.floor(v),n=k*512+j,d=reliefGrid;
 return mix(mix(d[n],d[n+1],u-j),mix(d[n+512],d[n+513],u-j),v-k)
}
function catalanLand(x,s,base,t,n){
 const r=abs(x),core=n*.014-.005*r*r,cut=sin(s*.009+.21)+.49*cos(s*.026);
 if(t<-.4)return base+core;
 const side=x>0?1:-1;
 const face=clamp(1.1*(s>6080?-side:side*cut),0,1);
 const k=max(t,0),terrace=.27*sin(x*.39+s*.08)+.19*sin(s*.35+x);
 const bank=(.13+.17*n+.11*sin(.48*s))*S(-.4,.53,t);
 const shelf=face*(1.86+.7*sin(s*.044))*S(.18,2.51,k);
 let dh=core+bank+(shelf+.065*k+.8*terrace+n*.15-.055*k*max(0,-cut*side))*S(0,1.4,k);
 if(r<8)return base+dh;
 const q=placeAt(s,x);
 const y=dem(q[0],q[1]);
 return mix(base+dh,y+terrace-.35,S(8,34,r))-.8*S(29,35,r)
}
function catalanVerge(a,b,id,aa,ix,near,pole,strip,safe){
 const heights=[.727,.79,.977,.977,.977,.787,.912,.394];
 function asset(s,x,k,h,rotation=0,cross=false){
  const [X,Z]=placeAt(s,x),size=h/heights[k];
  const y=land(x,s)-.054-.012*size,dir=-pointAt(s)[2]+rotation;
  const L=k%4/4,T=k<4?0:.5;
  const hue=.78+.37*rand(),flip=rand()<.5;
  function leaf(r){
   const j=aa.length/9;
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
    const xx=(u-.5)*size;
    aa.push(X+cos(r)*xx,y+v*size,Z+sin(r)*xx,L+.0009+(flip?1-u:u)*.2482,T+.002+(1-v)*.496,v,hue,k,0)
   }
   ix.push(j,j+1,j+2,j,j+2,j+3)
  }
  leaf(dir);if(cross)leaf(dir+1.52)
 }
 for(const side of [-1,1]){
  const open=sin(.009*a+side)+.27*cos(.036*a),pine=cos(a*.005-.88*side);
  const grove=open>-.35&&a>48;
  for(let i=0;i<(grove?21:38);i++){
   const s=a+rand()*48,x=side*(6.6+rand()*26);
   const k=rand()<.07?3:pine>.51||!grove&&rand()<.62?2:Math.floor(rand()*2);
   let h=k===3?6+rand()*5:k===2?5+rand()*6:2.25+rand()*2.1;
   if(!safe(x,s,4+h*.32))continue;
   if(grove&&abs(x)<12)continue;
   asset(s,x,k,h,rand()-.5,true)
  }
  // Rows of fruit trees on terraced fields, leaving the corner apex visible.
  if(grove)for(let j=0;j<7;j++){
   const s=a+2+j*6.85;
   const x=side*(9.1+1.4*sin(s*.035));
   if(safe(x,s,6.2))asset(s,x,j%2,2.7+rand()*.91,.06,true)
  }
  for(let i=0;i<55;i++){
   const x=side*(4.34+rand()**1.35*15),s=a+rand()*48;
   if(!safe(x,s,3.85))continue;
   asset(s,x,rand()<.53?4:5,.34+rand()**2*1.94,rand()-.5,true)
  }
  for(let j=0;j<355;j++){
   const s=a+rand()*48,x=side*(3.18+rand()**1.7*5);
   if(abs(x)<3.62&&abs(x)<abs(verge(x,s))+.13)continue;
   if(!safe(x,s,3.08))continue;
   const h=(.145+.43*rand())*(.67+.55*min(1,abs(x)-3.));
   asset(s,x,rand()<.68?6:7,h,(rand()-.5)*2,j%4===0)
  }
  for(let i=0;i<9;i++){
   const x=side*(3.8+rand()*3.7),s=a+rand()*48;
   if(!safe(x,s,3.65))continue;
   const [X,Z]=placeAt(s,x);
   near.push([X,land(x,s)-.13,Z,.16+rand()*.58,rand()*6,1,s])
  }
  if(id===0||id===-1||id===135||id===134||id%19===7){
   const x=side*3.49;
   for(let s=a;s<b;s+=4)pole(s,x,1.06,.033,4);
   strip(x,a,b,.72,.865,12,.052)
  }else{
   for(let s=a+7;s<b;s+=24)pole(s,side*3.42,.73,.052,14)
  }
 }
}
const terraVS=shared+`
layout(location=0) in vec2 tc;
uniform sampler2D botrelief;
uniform float botBase;
out vec3 P;
void main(){
 vec2 q=(tc-vec2(255.5))*vec2(30.,-30.);
 float r=length(q-eye.xz);
 float y=dot(texelFetch(botrelief,ivec2(tc),0).rg,vec2(1275.,5.))-botBase;
 y-=9.*(1.-smoothstep(24.,118.,r))+smoothstep(4800.,7000.,r)*230.;
 P=vec3(q.x,y,q.y);
 vec3 p=view(P-eye);
 gl_Position=vec4(p.xy*vec2(lens/aspect,lens),p.z*.99993-.95,p.z);
}`;
const terraFS=shared+`
in vec3 P;out vec4 color;
void main(){
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));if(n.y<0.)n=-n;
 vec3 d=P-eye;
 float r=length(d),g=pow(sat(dot(normalize(d),sun)),9.);
 float veg=.47*n2(P.xz*.012)+.33*n2(P.xz*.057)+.2*n2(P.xz*.27);
 float slope=1.-n.y;
 float a=dot(n,normalize(vec3(-.45,.49,1.)));
 vec3 t=mix(vec3(.171,.215,.122),vec3(.575,.427,.254),smoothstep(.45,.70,veg+slope*.87));
 t*=.75+.5*veg;
 t*=relit(vec3(.68,.528,.45),vec3(.86,.88,.86),vec3(.24,.31,.45));
 t+=max(0.,a)*relit(vec3(.26,.146,.061),vec3(.222,.179,.108),vec3(.026,.032,.048));
 vec3 haze=relit(mix(vec3(.788,.597,.51),vec3(1.,.747,.49),g),vec3(.712,.782,.852),vec3(.111,.19,.303));
 float f=1.-exp(-r*(.00057+.00045*g+.00025*dusk)-.115);
 color=vec4(mix(t,haze,f),.862);
}`;
const gravelFS=shared+shade+guidanceFS+`
in vec3 P,norm,st;out vec4 color;
uniform sampler2D botroad,botnorm,gravel,gravelnorm,grass,stone;
uniform float paving;
uniform sampler2D botLighting;
// +x is driver-right, s is route station in metres. HTMLImageElement upload has no V flip.
vec3 botBakedLight(float x,float s){
 float colPosition=clamp((s+78.)/416.,0.,16.);
 float column=min(15.,floor(colPosition));
 float u=column*96.+clamp((x+8.)*6.,.5,95.5);
 float v=clamp((colPosition-column)*1664.,.5,1663.5);
 vec3 light=textureLod(botLighting,vec2(u,v)/vec2(1536.,1664.),0.).rgb;
 return mix(light,vec3(1.),smoothstep(7.15,8.,abs(x)));
}
void main(){
 if(pass>0.){color=vec4(1.);return;}
 float x=st.x,s=st.z,t=st.y,dist=length(P-eye);
 vec2 u=vec2(x,s),uv=u*vec2(.38,.344);
 float jitter=n2(u*vec2(6.,.61))-.5;
 float shift=.19*sin(.117*s)+.086*sin(.29*s)+.074*jitter;
 float wheel=abs(abs(x+shift)-.89);
 float worn=1.-smoothstep(.075,.55,wheel+.067*jitter);
 float track=1.-smoothstep(1.07,2.6,abs(x+shift));
 float mixT=smoothstep(-.82,.063,t+jitter*.28);
 vec3 dirt=texture(botroad,uv).rgb;
 vec3 gravelCol=texture(gravel,u*.356).rgb;
 vec3 gn=pow(texture(gravelnorm,u*.356).rgb,vec3(2.2))*2.-1.;
 vec3 rn=texture(botnorm,uv).rgb*2.-1.;
 float foliage=n2(P.xz*.46+.09*P.y);
 float shoulder=smoothstep(-.11,.61,t+jitter*.42);
 float asphalt=smoothstep(paving-.2,paving+.3,s);
 float q=lum(gravelCol);
 float lines=.68*n2(vec2((x+shift)*59.,s*.85))+.32*n2(vec2(x*105.,s*4.2));
 float road=clamp(.36+track*.25+worn*.36+lines*.05-.27*mixT,0.,1.);
 vec3 sand=mix(dirt*vec3(1.07,1.13,1.21),gravelCol*vec3(1.22,1.19,1.21),road);
 sand*=(1.03+.22*(lines-.5)*track+.088*worn+.115*jitter);
 sand+=.067*track;
 float crown=1.-smoothstep(.018,.079,abs(wheel-.211+jitter*.071));
 sand*=1.-.152*crown*(1.-smoothstep(9.,23.,dist));
 vec3 bitumen=vec3(.354,.359,.371)*(.83+.3*q-.1*worn+.16*jitter+.073*lines);
 sand=mix(sand,bitumen,asphalt*(1.-mixT));
 vec3 dry=texture(grass,u*.56).rgb;
 vec3 edge=dry*mix(vec3(.96,.844,.66),vec3(.61,.78,.444),smoothstep(.35,.75,foliage));
 vec2 shale=vec2(s*.254,P.y*.59)+.009*rn.xy;
 vec3 mineral=texture(gravel,shale).rgb;
 float seam=.73+.32*n2(vec2(s*.19,P.y*5.8)+.23*rn.xy)+.17*n2(vec2(s*2.1,P.y*16.));
 vec3 wall=mix(mineral,texture(botroad,shale*1.42).rgb,.57)*vec3(1.09,.818,.657)*seam;
 float ledges=smoothstep(.065,.37,1.-normalize(norm).y);
 edge=mix(edge,wall*(.68+.51*n2(vec2(s*.9,P.y*12.))),ledges);
 sand=mix(sand,edge,shoulder);
 vec2 bump=mix(rn.xy,gn.xy,road)*(.44-.24*worn-.14*asphalt);
 vec3 n=normalize(norm+vec3(bump.x,0.,bump.y));
 float lit=visibility(P+.035*n);
 vec3 baked=botBakedLight(x,s);
 float sunVisibility=mix(baked.r,baked.g,day);
 lit=mix(lit,min(lit,sunVisibility),.82);
 float skyVisibility=mix(1.,baked.b,.52);
 float diff=sat(dot(n,normalize(vec3(-.39,.45,1.)))*1.27+.34);
 float ao=1.-.23*shoulder-.085*(1.-smoothstep(.13,.75,abs(t)));
 vec3 L=relit(vec3(.59,.55,.565)*skyVisibility+vec3(.86,.501,.222)*lit*diff,
              vec3(.668,.735,.84)*skyVisibility+vec3(.585,.464,.293)*lit*diff,
              vec3(.25,.34,.53)*skyVisibility+vec3(1.11,1.04,.872)*beam(P));
 vec3 c=sand*L*ao;
 c+=vec3(.13,.086,.038)*worn*lit*pow(sat(dot(normalize(P-eye),sun)),8.)*(1.-shoulder)*dawn;
 if(outside>.5){
  vec3 v=P-carAt;vec2 b=vec2(dot(v,carR),dot(v,carF));
  float contact=length(max(abs(b)-vec2(.75,1.59),vec2(0.)));
  vec2 w=-vec2(dot(sun,carR),dot(sun,carF));
  vec2 proj=b-w*clamp(dot(b,w),0.,mix(3.1,1.2,day));
  float block=1.-smoothstep(.10,.75,length(max(abs(proj)-vec2(.84,1.6),vec2(0.))));
  c*=1.-(.41*dawn+.22*day)*lit*block;
  c*=1.-.77*(1.-smoothstep(.015,.77,contact));
  c*=1.-.9*exp(-dot(abs(b)-vec2(.84,1.32),abs(b)-vec2(.84,1.32))*7.);
  c+=vec3(.53,.018,.007)*exp(-length(vec2(abs(b.x)-.77,(b.y+2.18)*.55))*3.)*(dusk+braking*.55);
 }
 color=vec4(markedRoad(fog(c,P),st),sat(dist/86.));
}`;


// World geometry lives in small sections. The centerline and pace notes remain resident.
const longStage=()=>!!stageData(stageId);
let route=stageData(stageId), fullLength=route.length,sectorLines=[],localId='',speeds,stageName='';
function selectRoute(){
 route=stageData(stageId);fullLength=route?.length||270;
 sectorLines=stageId===2?[3000,6000,9000,12000,16000,20000,fullLength]:isBot()?[1000,2000,3000,4000,5000,6000,fullLength]:[5000,10000,15000,20000,25000,30000,fullLength];
 localId=stageId===2?'frostline.turini.ss15.v1':isBot()?'frostline.bot.ss2.v1':'frostline.fin.ek12.v2';
 stageName=stageId===2?'TURINI　 /　 SS 15':isBot()?'BOT　 /　 SS 2':'SARRIOJÄRVI　 /　 EK 12';
 if(route)speeds=brakeProfile(route)
}
const lakes=[[0,258,-1],[1872,2388,1],[3486,4126,1],[5894,6990,-1],[11198,11742,-1],[12204,12712,1],[22362,23884,-1],[28116,28784,1]];
const waterMask=new Float32Array(32700);
for(const [a,b,side] of lakes)for(let m=a;m<=b;m++)waterMask[m]=side*S(a,a+55,m)*(1-S(b-55,b,m));
function lakeAt(x,s){return max(0,(waterMask[Math.floor(s)]||0)*(x<0?-1:1))}
function finPoint(s,fin=route){
 const a=fin.line,n=a.length/4-1,q=s/fin.step,i=clamp(Math.floor(q),0,n-1),f=q-i,j=4*i;
 const yaw=mix(a[j+2],a[j+6],clamp(f,0,1));
 if(f<0||f>1){
  const k=f<0?0:4*n,rem=s-(f<0?0:n*fin.step);
  return [a[k]+sin(yaw)*rem,a[k+1]+cos(yaw)*rem,yaw]
 }
 return [mix(a[j],a[j+4],f),mix(a[j+1],a[j+5],f),yaw]
}
function stageAlt(s){
 const fin=route;
 const a=fin.line,n=a.length/4-1,q=clamp(s/fin.step,0,n),j=min(n-1,Math.floor(q)),k=j*4+3;
 return mix(a[k],a[k+4],q-j)-a[3]+.027*sin(s*.163)+.053*sin(s*.084)
}
function clearing(s){
 return clamp(.48*sin(s*.0087+.6)+.35*cos(s*.0047)+.27*sin(s*.031)+.48,0,1)
}
const region=(s)=>Math.floor((s+444)/1690)%5;
let activeRoad=new Map(),latestBlock=NaN;
function cut(x,s){
 const w=route.widths,t=clamp(s*.5,0,w.length/2-1.00001),i=Math.floor(t),k=i*2+(x>0?1:0);
 return mix(w[k],w[k+2],t-i)
}
function makeGround(from,len){
 const xs=[];
 for(let j=16;j>0;j--)xs.push(-5-.36*j-.097*j*j);
 for(let j=-33;j<=33;j++)xs.push(j*5/33);
 for(let j=1;j<=16;j++)xs.push(5+.36*j+.097*j*j);
 const nx=xs.length,nz=len*4+1,stride=12,V=new Float32Array((nz+2)*nx*stride),ix=new Uint32Array(6*(nx-1)*(nz-1));
 let k=0;
 for(let j=0;j<nz+2;j++){
  const s=from+(j-1)*.25,p=pointAt(s),h=grade(s);
  const row=clamp(Math.round(s*4),0,lines.path.length/3-1)*3;
  const c=stageId===3?1:cos(p[2]),sn=stageId===3?0:sin(p[2]);
  for(let i=0;i<nx;i++){
   const x=stageId===2?Math.sign(xs[i])*min(abs(xs[i]),cut(xs[i],s)):xs[i],a=j*nx+i,o=a*stride;
   V[o]=p[0]+c*x;V[o+1]=land(x,s,h);V[o+2]=p[1]-sn*x;V[o+6]=x;V[o+7]=abs(x)-abs(verge(x,s));V[o+8]=s;
   V[o+9]=lines.path[row];V[o+10]=lines.path[row+1];V[o+11]=lines.path[row+2];
   if(i&&j>1&&j<=nz){ix[k++]=a-nx-1;ix[k++]=a-nx;ix[k++]=a;ix[k++]=a;ix[k++]=a-1;ix[k++]=a-nx-1}
  }
 }
 for(let j=1;j<=nz;j++)for(let i=0;i<nx;i++){
  const a=(j*nx+i)*stride,b=a-nx*stride,c=a+nx*stride,l=i?a-stride:a,r=i<nx-1?a+stride:a;
  const ux=V[c]-V[b],uy=V[c+1]-V[b+1],uz=V[c+2]-V[b+2],vx=V[r]-V[l],vy=V[r+1]-V[l+1],vz=V[r+2]-V[l+2];
  let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,d=(y<0?-1:1)/max(.00001,sqrt(x*x+y*y+z*z));
  V[a+3]=x*d;V[a+4]=y*d;V[a+5]=z*d
 }
 return mesh(V,[3,3,3,3],ix)
}
function roadsideKit(){
 const g=document.createElement('canvas');g.width=1024;g.height=1024;
 const c=g.getContext('2d');
 const labels=stageId===2?['TURINI','MOULINET','3 KM','6 KM','9 KM','COL  1607 m','16 KM','20 KM']:isBot()?['BOT','META','1 KM','2 KM','3 KM','4 KM','5 KM','6 KM']:['SARRIOJÄRVI','FINISH','5 KM','10 KM','15 KM','20 KM','25 KM','30 KM'];
 labels.forEach((t,i)=>{
  c.save();c.translate(0,128*i);
  c.fillStyle=isBot()?'#172433':'#101b33';c.fillRect(0,0,1024,128);
  c.fillStyle=isBot()?'#f4b233':'#157cce';c.fillRect(0,116,1024,12);
  if(i===1){
   c.fillStyle='#fff';
   for(let x=0;x<5;x++)for(let y=0;y<4;y++)if((x+y)%2===0){c.fillRect(x*32,y*32,32,32);c.fillRect(864+x*32,y*32,32,32)}
  }else{
   c.fillStyle='#fff';c.fillRect(36,21,128,83);c.fillStyle='#174e9f';c.fillRect(77,21,22,83);c.fillRect(36,52,128,21);
   if(stageId===2){c.fillStyle='#16499a';c.fillRect(36,21,43,83);c.fillStyle='#fff';c.fillRect(79,21,42,83);c.fillStyle='#ed364f';c.fillRect(121,21,43,83)}
   if(isBot()){c.fillStyle='#cb2831';c.fillRect(36,21,128,83);c.fillStyle='#ffce3c';c.fillRect(36,41,128,43)}
   c.fillStyle='#ffbf47';for(let j=0;j<3;j++){c.beginPath();let x=865+30*j;c.moveTo(x,99);c.lineTo(x+25,24);c.lineTo(x+43,24);c.lineTo(x+18,99);c.fill()}
  }
  c.fillStyle='white';c.textBaseline='middle';c.textAlign='center';c.font='italic 900 86px Arial';if(isBot()&&i===0){
   c.textAlign='left';c.font='italic 900 98px Arial';c.fillText('BOT',201,64);
   c.fillStyle='#ffc34c';c.font='bold 31px Arial';c.fillText('CATALUNYA',468,44);
   c.fillStyle='#fff';c.font='bold 28px Arial';c.fillText('COSTA DAURADA',462,80)
  }else c.fillText(t,512,67,624);
  c.restore()
 });
 if(textures.boards)gl.deleteTexture(textures.boards);textures.boards=tex(g,false)
}
const boardFS=shared+`
in vec3 P;in vec2 uv;out vec4 color;uniform sampler2D boards;
void main(){
 vec3 t=texture(boards,uv,-.7).rgb;
 t*=relit(vec3(.984,.937,.874),vec3(1.),vec3(.46,.59,.85)+.55*beam(P));
 color=vec4(fog(t,P),sat(length(P-eye)/76.));
}`;
function buildTile(id){
 const span=48,a=id*span,b=a+span,finland=stageId===1;
 seed=(id*17929+[1671,33978,78668,1477,63741][stageId])>>>0;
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
 if(longStage()){portal(7,0);portal(fullLength,1);sectorLines.slice(0,-1).forEach((m,i)=>portal(m,i+2))}
 const routeClear=[];
 if(stageId!==3)for(let s=a-135;s<b+135;s+=3)routeClear.push(pointAt(s));
 function safe(x,s,margin){
  if(stageId===3)return true;
  if(stageId===2&&abs(x)>cut(x,s)-.8)return false;
  let [X,Z]=placeAt(s,x);
  for(let [p,q] of routeClear)if((p-X)**2+(q-Z)**2<margin*margin)return false;
  return true
 }
 if(isBot())catalanVerge(a,b,id,aa,indices,near,pole,strip,safe);
 else for(let side of [-1,1]){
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
 if(!isBot())for(let i=0;i<(finland?23:16);i++){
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
 for(let [i,t] of activeRoad)if(i<section-((isBot()||stageId===2)?2:1)||i>section+5){t.free();activeRoad.delete(i)}
 for(let i=section-((isBot()||stageId===2)?2:1);i<=section+5;i++)if(!activeRoad.has(i))activeRoad.set(i,buildTile(i));
 const mid=section*48+70,p=pointAt(mid);
 U.shadowCenter=[p[0],grade(mid)+4,p[1]];
 gl.bindFramebuffer(gl.FRAMEBUFFER,shadowmap.f);gl.viewport(0,0,4096,2048);gl.clear(gl.DEPTH_BUFFER_BIT);
 gl.enable(gl.DEPTH_TEST);U.pass=1;textures.shadow=textures.snow;
 (isBot()?programs.gravelRoad:programs.track)();road();programs.forest();forest();detail();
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
async function prepareBotLighting(){
 const img=new Image();
 for(let attempt=0;attempt<3;attempt++){
  img.src=data.botLighting;
  try{await img.decode();break}
  catch(e){
   if(attempt===2){
    // A failed optional image must not strand a driver switching from another stage.
    console.warn('Bot lighting unavailable, using real-time shadows only.',e);
    break
   }
   await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)))
  }
 }
 // Base level and bilinear sampling keep the 16 packed strips independent.
 const t=gl.createTexture(),b=gl.TEXTURE_2D;
 gl.bindTexture(b,t);
 if(img.naturalWidth)gl.texImage2D(b,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 else gl.texImage2D(b,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
 gl.texParameteri(b,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 for(const q of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(b,q,gl.CLAMP_TO_EDGE);
 gl.bindTexture(b,null);
 textures.botLighting=t
}
async function activateStage(id){
 if(id===4&&!textures.botLighting)await prepareBotLighting();
 for(const t of activeRoad.values())t.free();
 activeRoad.clear();latestBlock=NaN;
 stageId=id;selectRoute();U.course=id;
 U.botBase=data.bot.line[3];U.paving=data.bot.asphaltStart;U.skyTurn=[-.57,pointAt(0,1)[2]+.16,.54,0,pointAt(0,4)[2]-.14][id];U.station=0;
 if(!treeKit){
  const spruce=parseGLB(data.spruce),shapes=[0,1,2,3].map(spruce.shape).concat(plain(data.rock));
  const maps=await Promise.all([0,1,2,0].map(spruce.map));maps.push(textures.stone);treeKit={shapes,maps};
  const bag=[];for(let i=0;i<15000;i++)bag.push(rand(),rand(),rand(),rand(),rand());
  flakes=mesh(bag,[3,2],null,gl.POINTS);
 }
 roadsideKit();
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
 vec2 en=(tc-vec2(553.37,359.25))*vec2(13.77,-13.73);
 float a=0.;
 vec2 xz=vec2(dot(en,vec2(cos(a),-sin(a))),dot(en,vec2(sin(a),cos(a))));
 vec3 v=texelFetch(relief,ivec2(tc),0).rgb;
 float elevation=dot(v,vec3(65280.,255.,.99609375))-32768.-690.23;
 float r=length(xz-eye.xz);
 elevation=mix(eye.y-158.,elevation-19.,smoothstep(120.,380.,r));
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
 float ice=smoothstep(.54,.96,.56*stand+.35*n.y+.68*smoothstep(710.,940.,P.y));
 vec3 t=mix(vec3(.078,.126,.158)*(.43+stand),vec3(.64,.71,.82),ice);
 t*=relit(vec3(.89,.82,.85),vec3(1.),vec3(.17,.23,.318));
 t+=sunlit*relit(vec3(.86,.492,.26),vec3(.41,.447,.49),vec3(.066,.08,.12))*(ice+.28);
 float glare=pow(sat(dot(normalize(D),sun)),10.);
 vec3 haze=relit(mix(vec3(.66,.566,.585),vec3(1.,.704,.454),glare),vec3(.675,.769,.86),vec3(.119,.193,.311));
 float f=1.-exp(-r*(.00132+.00035*glare+.00066*dusk)-max(0.,eye.y-P.y)*.0037-.42);
 color=vec4(mix(t,haze,f),.846);
}`;
function makeAlps(){
 const v=[],ix=[];
 for(let z=0;z<384;z++)for(let x=0;x<512;x++){
  const a=z*512+x;
  v.push(x*2,z*2);if(z&&x)ix.push(a-513,a-512,a,a,a-1,a-513)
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
uniform sampler2D trees,canopy;in vec2 uv;in vec3 P;in float at,tint;out vec4 color;
void main(){
 if(course==4.){
  vec4 g=texture(canopy,uv,-.67);
  if(g.a<.305)discard;
  if(pass>0.){color=vec4(1.);return;}
  float top=smoothstep(0.,.82,at);
  float scatter=pow(sat(dot(normalize(P-eye),sun)),11.);
  vec3 c=g.rgb*(.62+.64*top)*tint;
  c*=relit(vec3(1.02,.764,.589),vec3(.96,1.,.96),vec3(.214,.31,.453)+beam(P)*vec3(.97,.86,.68));
  c+=pow(lum(g.rgb),1.2)*vec3(.95,.524,.157)*dawn*(.41+scatter)*top;
  c+=vec3(.019,.025,.014)*(.54+top);
  color=vec4(fog(c,P),sat(length(P-eye)/85.));return;
 }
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
 if(kind==4.)c=t.rgb*(course==4.?vec3(1.03,.769,.505):vec3(.72,.8,.94));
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
  }else if(uv.y>=14.)c=h>.68&&h<.9?vec3(.086,.073,.052):vec3(.931,.882,.781);
  else if(uv.y>=12.)c=fract(uv.x*1.47+h*.29)<.43?vec3(.95,.103,.034):vec3(.969,.957,.887);
  else if(uv.y<6.)c=h>.75?vec3(.99,.81,.11):vec3(.09,.28,.51);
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
    this.gear=longStage()?1:2;this.rpm=longStage()?this.idle:18.6*3.6*8000/this.ratios[2];this.load=.26;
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
 if(outside<.5){
  float w=clamp(aspect*.135,.20,.254);
  vec2 center=vec2(.858,.195);
  if(aspect<1.32){w=.34;center=vec2(.786,.191);}
  vec2 size=vec2(w,w*aspect*3./7.);
  gl_Position=vec4((center+q*size+vec2(shake.x,-shake.y)*.77)*2.-1.,0.,1.);return;
 }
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
uniform float skid,station;layout(location=0) in vec3 noise;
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
 if(course==4.){
  snowTint=relit(vec3(.96,.671,.39),vec3(.835,.688,.514),vec3(.435,.397,.391));
  alpha*=mix(.88,.5,grain)*(1.-.8*smoothstep(5698.,5707.,station));
  gl_PointSize*=mix(1.47,.67,grain);
 }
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


// Cockpit accessories. The mirror is rendered from the left door with a reversed forward axis.
let sideView;
function rearView(){
 if(chase||U.aspect<1.28)return;
 if(!sideView)sideView=target(320,160,false);
 const {eye,F,R,V,aspect,lens,nightfall}=U;
 U.nightfall=0;
 U.eye=eye.map((p,i)=>p-R[i]*.88);
 const h=Math.atan2(F[0],F[2])+PI+.08,sy=sin(h),cy=cos(h),v=-.098;
 U.F=[sy*cos(v),sin(v),cy*cos(v)];U.R=[-cy,0,sy];U.V=[-sy*sin(v),cos(v),-cy*sin(v)];
 U.aspect=2;U.lens=2.13;
 gl.bindFramebuffer(gl.FRAMEBUFFER,sideView.f);gl.viewport(0,0,320,160);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.disable(gl.DEPTH_TEST);programs.sky();screen();gl.enable(gl.DEPTH_TEST);
 (isBot()?programs.gravelRoad:programs.track)();road();programs.pole();stakes();programs.forest();forest();
 Object.assign(U,{eye,F,R,V,aspect,lens,nightfall})
}
const glassVS=shared+`
uniform vec3 shake;out vec2 uv;
void main(){
 vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=vec2(v.x,1.-v.y);
 vec2 q=v-.5;
 uv.x=.5+(uv.x-.5)*min(1.,aspect/1.55);
 uv.y=.5+(uv.y-.5)*clamp(1.7/aspect,.89,1.06);
 uv+=vec2(-shake.x,-shake.y)*.62;
 gl_Position=vec4(q*2.,0.,1.);
}`;
const glassFS=shared+`
uniform sampler2D frameTrim,rear;in vec2 uv;out vec4 color;
void main(){
 vec2 tc0=uv;
 if(aspect<1.22){
  float xScale=max(.53,aspect/1.55);
  float f=smoothstep(.46,.55,uv.y)*(1.-smoothstep(.84,1.22,aspect));
  tc0=.5+(uv-.5)*mix(vec2(1.),vec2(xScale*1.55/aspect,xScale*1.77778/(aspect*1.06)),f);
 }
 vec4 base=texture(frameTrim,tc0);
 vec2 st=tc0*vec2(1600.,900.);
 if(base.a<.004)discard;
 vec3 tint=relit(vec3(.90,.744,.614),vec3(.956,.974,1.),vec3(.355,.545,1.));
 vec3 c=base.rgb;
 if(base.g>base.r+.09&&base.g>base.b+.085){
   vec2 tc=(st-vec2(-18.,473.))/vec2(224.,120.);
   tc=vec2(tc.x,1.-tc.y-.285*(tc.x-.5));
   c=texture(rear,tc).rgb*.78+vec3(.068,.084,.102);
   c+=.1*pow(sat(1.-tc.x),4.);
 }else{
  float g=hash(floor(st*1.9))-.5;
  float metallic=smoothstep(.09,.31,lum(c));
  float lightBand=exp(-abs(uv.y-.65)*17.)*.13;
  c*=mix(tint,vec3(1.),.12);
  c+=vec3(g)*(.019+.019*metallic);
  c+=vec3(.45,.22,.076)*dawn*metallic*(.13+lightBand);
  c+=vec3(.046,.073,.17)*dusk*metallic;
  vec2 point=(st-vec2(801.,654.))/vec2(166.,78.);
  if(dot(point,point)<1.16)c+=base.rgb*dusk*.52;
 }
 color=vec4(c,base.a);
}`;
function makeRaceInterior(){
 programs.trim=prog(glassVS,glassFS);
 const cv=document.createElement('canvas');cv.width=1600;cv.height=900;
 const c=cv.getContext('2d');
 const P=(path,fill,line,width=1)=>{
  const obj=new Path2D(path);
  if(fill){c.fillStyle=fill;c.fill(obj)}
  if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(obj)}
 };
 const G=(a,b,d,e,...colors)=>{
  const g=c.createLinearGradient(a,b,d,e);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g
 };
 const circ=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()};
 const rect=(x,y,w,h,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
 const text=(v,x,y,f,color)=>{c.font=f;c.fillStyle=color;c.textAlign='center';c.fillText(v,x,y)};
 // Sunstrip printed on the upper part of the windscreen.
 P('M0 0H1600V94Q820 71 0 117Z',G(0,5,0,105,'#040c1af7','#0b203bc7','#18345395'));
 P('M101 109 Q857 75 1600 94',null,'#e2ae49aa',3);
 c.save();c.translate(934,49);c.rotate(-.012);c.scale(1.19,1);
 text('F R O S T L I N E     /     R A L L Y',0,11,'italic 900 33px Arial','#d2dce6c2');
 c.restore();
 P('M-20 -30H1620V23 Q1020 -17 490 35L300 107L110 160H-20Z',G(0,0,10,55,'#07090d','#272b2e','#10131a'));
 // Dashboard shelf, vents and resting wipers.
 P('M250 606 Q652 539 1080 562 Q1472 552 1650 572 L1660 908 H-65V742Z',G(0,559,0,908,'#12161c','#424653','#161b22','#080b11','#0b0c10','#020306'));
 P('M250 595 Q911 519 1640 566 L1650 609 Q1145 545 318 639Z',G(0,557,0,633,'#181c23','#585d64','#30343c','#151920'));
 P('M322 591Q693 532 1681 567',null,'#090c12',8);
 P('M354 581L758 549L962 548 M775 554L1120 541L1433 548L1520 545 M1246 544L1470 562',null,'#0a0c11',8);
 P('M362 577L757 547L930 545 M806 548L1118 538L1430 544',null,'#6c7077',1.8);
 for(let j=0;j<7;j++)P('M1045 '+(575+j*3)+'q126 -4 281 9',null,j%2?'#22262e':'#0b0e12',3.2);
 P('M428 746L499 615C611 523 958 519 1042 591L1081 708L1042 862L500 895Z',G(0,548,0,701,'#656774','#343841','#0f1219','#080b0e'));
 P('M454 748L516 624C587 538 938 536 1022 598L1067 712L1021 790H494Z',G(0,560,0,638,'#11151c','#030507','#080a0e'),'#1b1f23',4);
 P('M239 652Q350 600 463 625L447 678L285 700Z','#11141a');
 for(let j=0;j<7;j++)P('M280 '+(649+j*6)+'q99 -32 176 -19',null,'#343740',3);
 // Framed side window and mirror with actual track behind the car.
 P('M-25 675L242 558L408 591L352 940H-25Z',G(121,617,203,819,'#393b40','#0a1017','#030405'));
 P('M-25 642L20 484 Q226 408 231 469L216 571L136 605L56 649Z',G(0,473,70,619,'#535967','#11151b','#020409','#303740'),'#070b10',6);
 P('M-16 519 Q219 436 212 483 L196 551Q188 564 94 593L-18 621Z','#00ff00','#060a12',6);
 P('M238 555L293 548L336 720H177Z','#0b0e13');
 P('M-20 734L285 574L385 684L300 925H-20Z',G(97,642,205,785,'#181c23','#30343a','#0b0d12','#090a0c'));
 P('M-45 -40L248 -43 L431 590L349 639L294 582 L271 445Z',G(127,285,251,224,'#14171d','#262d34','#42454a','#1f232c','#080d16'));
 // Roll cage tubes with welded joints, blue enamel reflections and clamp collars.
 function tube(x,y,a,b,r){
  const dx=a-x,dy=b-y,h=Math.hypot(dx,dy),l=-dy/h*r*.5,m=dx/h*r*.5;
  const g=G(x-l,y-m,x+l,y+m,'#080b0e','#1e2229','#3f464e','#343941','#1c2128','#12171e','#090c10');
  const p='M'+x+' '+y+'L'+a+' '+b;
  P(p,null,'#07090c',r+5);P(p,null,g,r);
  P('M'+(x-l*.58)+' '+(y-m*.58)+'L'+(a-l*.58)+' '+(b-m*.58),null,'#e9eaff39',2)
 }
 tube(-22,26,361,551,56);tube(334,147,618,-41,46);tube(206,-45,413,594,41);
 tube(367,492,405,965,57);tube(274,-53,374,524,62);
 tube(358,400,364,434,66);tube(379,621,383,660,60);
 tube(1680,34,1511,563,40);
 P('M1513 559 L1603 455L1635 611L1513 599Z','#15171e');
 for(const [x,y] of [[359,402],[365,433],[382,624],[385,658]]){
  P('M'+(x-33)+' '+(y+4)+'l66 -9',null,'#888887',2);
  circ(x-21,y+2,4,'#686968');circ(x-22,y+1,1.8,'#161718')
 }
 // Recessed centre console under the digital cluster.
 P('M1058 647Q1070 611 1134 606L1511 626L1580 911H1090Z',G(1060,655,1530,637,'#1c1f26','#080a0d','#15191d','#090a0f'),'#31363b',3);
 for(let x=1160;x<1460;x+=41){circ(x,635,12,'#050709');circ(x,635,9,'#5b6063');circ(x,635,7,'#0b0e11');rect(x-1,624,3,10,1,'#b9c1c4')}
 for(let j=0;j<9;j++){
  let x=1145+39*j;
  rect(x,823,32,27,4,'#25292e');rect(x+2,825,28,23,3,['#192533','#18242f','#601e16','#163234'][j%4]);
  text(['IGN','FAN','HAZ','PIT','AUX','WIP','PWR','ALS','MAP'][j],x+16,839,'bold 8px Arial','#dce4e5')
 }
 function dial(x,label,end,rpm){
  c.save();c.translate(x,643);
  circ(0,0,73,'#030405');circ(0,0,69,G(-28,-65,18,64,'#848981','#1c2124','#41494e'));circ(0,0,66,'#080c14');
  let g=c.createRadialGradient(0,0,15,0,0,64);g.addColorStop(0,'#191c23');g.addColorStop(1,'#07080b');circ(0,0,64,g);
  const steps=rpm?8:11;
  for(let j=0;j<=steps*5;j++){
   const a=(-220+260*j/(steps*5))*PI/180;
   const ink=rpm&&j>=35?'#ff4d3c':'#edeeeb';
   c.save();c.rotate(a);rect(j%5?55:50,-1,j%5?5:11,j%5?1.35:2.7,.45,ink);c.restore();
   if(j%5===0)text(String(end*j/(steps*5)),cos(a)*41,sin(a)*41+5,'bold 13px Arial',ink)
  }
  text(label,0,33,'bold 10px Arial','#b2bec9');
  text('R32',0,48,'italic 800 11px Arial','#efb05b');
  c.restore()
 }
 dial(722,'km/h',220,false);dial(879,'×1000',8,true);
 const stat=tex(cv,false);
 const t=gl.TEXTURE_2D;gl.bindTexture(t,stat);gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 const base=c.getImageData(640,563,322,160);
 let last='';
 function needle(x,ratio){
  c.save();c.translate(x,643);c.rotate((-220+260*clamp(ratio,0,1))*PI/180);
  c.shadowColor='#ff3f19';c.shadowBlur=6;P('M-10 -3 L59 -1L59 1L-10 3Z','#ff4d26');c.shadowBlur=0;
  circ(0,0,8,'#343941');circ(0,0,5,'#080909');c.restore()
 }
 return ()=>{
  const token=Math.round(speed*3.6)+'/'+Math.round(transmission.rpm/40);
  if(token!==last){
   last=token;c.putImageData(base,640,563);
   needle(722,speed*3.6/220);needle(879,transmission.rpm/8000);
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(t,stat);
   gl.texSubImage2D(t,0,640,563,322,160,gl.RGBA,gl.UNSIGNED_BYTE,c.getImageData(640,563,322,160).data)
  }
  gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  programs.trim({frameTrim:stat,rear:sideView?.t||textures.sky});screen();
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST)
 }
}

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
 c+=speck*(course==4.?.19:1.)*vec3(.697,.74,.82)*(.115+.75*dawn*exp(-2.*d));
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
 if(kind==0.||kind==4.){b.x=.37+(b.x-.37)*2.02;b.y-=.073;b.z-=.158;}
 if(kind==1.||kind==2.){b.y+=.089;b.z+=.086;}
 if(kind==4.){b.x=.37+(b.x-.37)*.488;b.y+=.031;b.z+=.005;}
 if(kind==3.)b=p+vec3(0.,.431,.84);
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
 if(kind==0.&&P.y>.71)discard;
 vec3 n=normalize(N);vec3 al=texture(baseTex,uv).rgb;
 if(kind==0.||kind==1.){
 float grey=lum(al);
 al=mix(vec3(grey),al,.30);
 if(kind==0.){al*=.49;if(P.x>.92&&P.y>.584)al=vec3(.36,.39,.425);}
 if(kind==1.){
  vec2 d=vec2(-L.x,L.y+.003);
  float rad=length(d);
  if(rad<.146)al*=.34;
  if(rad<.042){
   al=vec3(.091,.1,.125);
   float ring=abs(rad-.033);
   if(ring<.001)al=vec3(.38,.395,.422);
   for(int i=0;i<6;i++){
    float angle=1.0472*float(i);
    float bolt=length(d-vec2(cos(angle),sin(angle))*.026);
    if(bolt<.0031)al=bolt<.0015?vec3(.041):vec3(.55,.546,.513);
   }
   float logo=abs(mod(d.x-.31*d.y+.011, .008)-.004);
   if(abs(d.x-.31*d.y)<.011&&abs(d.y)<.009&&logo<.0024)al=vec3(1.,.679,.135);
  }
  if(abs(L.x)>.047&&abs(L.x)<.115&&abs(L.y)<.037){
   vec2 a=vec2(abs(L.x)-.081,L.y+.002);
   float r=length(a);
   if(r<.012)al=r<.009?(L.x>0.?vec3(.82,.023,.039):vec3(.14,.37,.74)):vec3(.09);
  }
 }
 if(kind==1.&&L.y>.123&&abs(L.x)<.012)al=vec3(1.,.643,.086);
 }
 if(kind==2.){
 float band=1.-smoothstep(.002,.003,abs(L.z+.103));
 al=mix(vec3(.125,.135,.156),vec3(.67,.696,.711),smoothstep(.049,.13,abs(L.x))*.96);
 if(abs(L.z+.08)<.013||abs(L.y)<.012)al=vec3(.683,.019,.051);
 al=mix(al,vec3(.97,.97,.92),band*.88);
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
 showGauge=meter;const trimCabin=makeRaceInterior();
 cabin=()=>{
 let part=(o,kind,baseTex=body,shift=o.offset)=>{programs.car({baseTex,kind,shift});o.draw()};
 part(bonnet,3);part(dash,0);trimCabin();part(rim,1,wheel);part(hands,2,wheel,rim.offset);meter()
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
 rearView();
 const end=longStage()?fullLength:540;
 const reach=linesOn&&!document.body.classList.contains('clean')?min(104,end-z):0;
 gl.bindFramebuffer(gl.FRAMEBUFFER,frame.f);gl.viewport(0,0,...U.res);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.disable(gl.DEPTH_TEST);programs.sky();screen();
 gl.enable(gl.DEPTH_TEST);if(stageId===2)mountains();if(isBot())terraAlta();
 (isBot()?programs.gravelRoad:programs.track)({guideRange:[z,reach]});road();programs.pole();stakes();renderSigns();detail();programs.forest();forest();
 if(chase)outerCar();
 if(U.test===0){
 gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
 if(!isBot()){programs.mist();powder();programs.particle();flakes();}if(chase&&U.ride>.05)iceCloud();
 gl.disable(gl.BLEND);gl.depthMask(true)
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);programs.post();screen();
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
 if(!chase)cabin();else if(phase!=='capture'&&!document.body.classList.contains('clean')&&(phase==='active'||phase==='record'||($('panel').classList.contains('folded')&&U.aspect<1.98&&U.res[1]>=560)))showGauge();
 dirty=false;
}
async function init(){
 U.guideRange=[0,0]; // No guidance on the shadow map or in the rear-view mirror.
 let defs={gravelRoad:[groundVS,gravelFS],terra:[terraVS,terraFS],board:[poleVS,boardFS],exterior:[bodyVS,bodyFS],plume:[plumeVS,plumeFS],alps:[alpsVS,alpsFS],meter:[dashVS,dashFS],sky:[quad,skyFS],track:[groundVS,groundFS],forest:[forestVS,forestFS],pole:[poleVS,poleFS],prop:[propVS,propFS],particle:[particleVS,particleFS],mist:[mistVS,mistFS],car:[cabinVS,cabinFS],post:[quad,postFS]};
 for(let k in defs)programs[k]=prog(...defs[k]);
 await Promise.all(Object.entries(data.images).map(async ([k,url])=>{textures[k]=await imageTex(url,k!=='sky'&&k!=='trees'&&k!=='canopy'&&k!=='botrelief')}));
 mountains=makeAlps();await Promise.all([makeCabin(),initHatchback(),prepareTerra()]);
 resize();window.addEventListener('resize',resize);
 shadowmap=target(4096,2048,true);
 await activateStage(stageId);setStageUI(stageId);
 document.body.classList.add('loaded');ready=true;if(new URLSearchParams(location.search).get('view')==='cockpit'&&chase)changeCamera();requestAnimationFrame(tick);
}

// Pace notes use the same metre stations as the road mesh and the car.
const paceBooks=new Map(),voicePref='frostline.codriver.v1';
let voiceEnabled=true,paceBook=[],spokenIndex=0,saidFinish=false,saidStraight=-1;
try{voiceEnabled=localStorage.getItem(voicePref)!=='0'}catch{}
function switchVoice(){
 voiceEnabled=!voiceEnabled;
 try{localStorage.setItem(voicePref,voiceEnabled?'1':'0')}catch{}
 updateAudio();
 return voiceEnabled
}
function resetCalls(){
 if(engineMix)engineMix.stopCalls();
 spokenIndex=0;saidFinish=false;saidStraight=-1;
 if(!paceBooks.has(stageId))paceBooks.set(stageId,buildPaceBook(longStage()?fullLength:540));
 paceBook=paceBooks.get(stageId);
 if(!lineBooks.has(stageId))lineBooks.set(stageId,buildLines(longStage()?fullLength:540));
 lines=lineBooks.get(stageId)
}
// Offsets are measured in the same local frame as the car, positive to the right.
// Keep the exit of one bend continuous with the entry of the next.
const lineBooks=new Map();
let lines,linesOn=true,brakeTime=0,driftEnd=-5;
function buildLines(length){
 const path=new Float32Array((length*4+1)*3),drifts=[],turns=[];
 const safe=min(1.56,laneWidth()-1.68);
 for(const n of paceBook){
  if(n.apex<10||n.apex>=length-5)continue;
  const prev=turns.at(-1);
  if(prev&&n.apex-prev.apex<18){
   if(prev.rate*prev.angle>=n.rate*n.angle)continue;
   turns.pop()
  }
  turns.push(n)
 }
 const knots=[[0,0]];
 for(const [i,n] of turns.entries()){
  const sign=n.dir,tip=n.apex;
  const pull=safe*clamp(.2+18*n.rate+.15*n.angle,.24,1);
  const [last]=knots.at(-1),gap=tip-last;
  if(gap>40)knots.push([tip-min(30,gap*.46),-sign*pull*.58]);
  knots.push([tip,sign*pull]);
  const next=turns[i+1]?.apex??length,out=next-tip;
  if(out>76)knots.push([tip+26,-sign*pull*.51]);
  if(out>112)knots.push([tip+55,0],[next-52,0]);
  const tight=stageId===2?n.rate>=.025&&n.angle>=.8:n.rate>=(stageId===0?.014:.016)&&n.angle>=.5;
  if(!tight||tip<35||tip>length-12)continue;
  let entry=tip;
  while(entry>max(n.start,tip-24)&&sign*bendRate(entry-7,12)>=max(.01,n.rate*.52))entry-=2;
  entry=clamp(entry,tip-24,tip-9);
  drifts.push({entry,tip,sign})
 }
 knots.push([length,0]);
 let k=0;
 for(let j=0;j<=length*4;j++){
  const s=j*.25;
  while(knots[k+1][0]<s)k++;
  const [a,x]=knots[k],[b,y]=knots[k+1];
  path[j*3]=mix(x,y,S(a,b,s))
 }
 for(const [i,d] of drifts.entries()){
  const {entry,tip,sign}=d;
  d.begin=max(0,entry-33,i?(drifts[i-1].tip+tip)*.5:0);
  d.end=min(length,tip+34,drifts[i+1]?(tip+drifts[i+1].tip)*.5:length);
  d.entry=max(entry,d.begin+2);
  for(let j=d.begin*4;j<d.end*4;j++){
   const s=j*.25,normal=path[j*3],blend=S(d.begin,min(d.begin+12,tip),s)*(1-S(max(tip,d.end-14),d.end,s));
   const arc=-safe+.99*safe*S(entry-6,tip+4,s)-.68*safe*S(tip+4,tip+22,s);
   const wide=sign*clamp(min(arc,sign*normal-.65),-safe,safe);
   path[j*3+1]=mix(normal,wide,blend);
   path[j*3+2]=blend*S(.15,.5,abs(wide-normal))
  }
 }
 return {path,drifts}
}
function buildPaceBook(length){
 // A 12 m baseline filters centre-line noise. Join shallow gaps in a
 // continuous bend, keeping the fastest change of heading as the apex.
 const sections=[];let run;
 for(let s=0;s<length;s+=2){
  const a=max(0,s-6),b=min(length,s+6),yaw=pointAt(b)[2]-pointAt(a)[2];
  const k=Math.atan2(sin(yaw),cos(yaw))/(b-a),rate=abs(k),dir=k>0?1:-1;
  if(rate<.0034)continue;
  if(!run||dir!==run.dir||s-run.end>20){
   run={start:s,end:s,dir,rate,apex:s,angle:0};
   sections.push(run)
  }
  if(rate>run.rate){run.rate=rate;run.apex=s}
  run.angle+=rate*2;run.end=s
 }
 const notes=sections.filter(n=>n.angle>.16||n.rate>.012&&n.angle>.10);
 for(const n of notes){
  const r=1/n.rate,len=n.end-n.start,side=n.dir<0?'左':'右';
  const hairpin=n.angle>2.36&&r<45;
  n.level=hairpin||r<29?1:r<41?2:r<60?3:r<88?4:r<133?5:6;
  n.text=side+(hairpin?'发卡':(len>=96?'长':'')+'一二三四五六'[n.level-1]);
  let entry=0;
  for(let x=n.start+6;x<n.start+len*.5;x+=4)entry=max(entry,abs(bendRate(x-6,12)));
  n.tight=!hairpin&&len>=52&&n.apex>n.start+len*.63&&n.rate>max(.013,entry*1.6);
  n.pass=max(n.start+len*.53,n.apex);
  n.finish=false
 }
 notes.forEach((n,i)=>{
  const b=notes[i+1];
  n.link=!!b&&b.start-n.end<=42&&b.start-n.start<=132;
  n.extra=n.tight?'收紧':n.link?'接'+b.text:''
 });
 return notes
}
function callIndex(s){
 let lo=0,hi=paceBook.length;
 while(lo<hi){
  const i=(lo+hi)>>>1;
  if(paceBook[i].pass<s)lo=i+1;else hi=i
 }
 return lo
}
function nextCall(s){
 const n=paceBook[callIndex(s)];
 const start=n?n.start:longStage()?fullLength:s+max(0,10-elapsed)*speed;
 const distance=Math.round(max(0,start-s));
 if(n&&distance<=330)return {...n,distance};
 const finish=!n&&distance<=330;
 return {dir:0,level:0,distance,text:finish?'过终点':'直行',extra:'',start,end:start,finish}
}
const metreWords=[[30,'三十'],[50,'五十'],[80,'八十'],[100,'一百'],[150,'一百五'],[200,'两百'],[300,'三百'],[400,'四百'],[500,'五百']];
function metresWord(d){
 return metreWords.reduce((a,b)=>abs(b[0]-d)<abs(a[0]-d)?b:a)[1]
}
function planCall(){
 // Delay speech during staging and after a crash. Recalculate from the
 // current station instead of queuing instructions from an old position.
 if(waiting||saidFinish||(longStage()&&speed<1))return;
 const timeLeft=longStage()?(fullLength-z)/max(4,speed):10-elapsed;
 if(timeLeft<1.42)return [['过终点']];
 if(timeLeft<2.65||speed<1)return;
 const i=spokenIndex=max(spokenIndex,callIndex(z)),n=paceBook[i],b=paceBook[i+1];
 if(!n)return;
 const d=n.start-z;
 if(i!==saidStraight&&d>=390&&d<=510&&speed>10){
  saidStraight=i;return [['直行'],[metresWord(d)]]
 }
 // Allow time to hear the call, then brake down to the radius-limited
 // corner speed. Tighter bends therefore get an earlier call at speed.
 const v=max(speed,9),lead=q=>clamp(v*2.8+max(0,v*v-10.4/q.rate)/14.3,i===0?52:38,300);
 const link=n.link&&!n.tight&&b.start-z<max(86,v*6);
 const urgent=link&&b.start-z<=lead(b);
 if(d>lead(n)&&!urgent)return;
 // Don't give a second distance before the driver reaches the preceding
 // turn unless the two turn-ins are too close to leave enough warning.
 if(i&&paceBook[i-1].start-z>v*.88&&d>v*2.6)return;
 const words=[];
 if(d>=25&&d>v*1.95&&!urgent&&(d>=65||!i||n.start-paceBook[i-1].end>38))words.push([metresWord(d)]);
 words.push([n.text,i+1]);
 if(timeLeft>(words.length>1?4.3:3.28)){
  if(n.tight)words.push(['收紧']);
  else if(link){
   if(b.start-z>v*1.8)words.push(['接']);
   words.push([b.text,i+2])
  }
 }
 return words
}
function makeCoDriver(ctx,out,duck){
 const clips={};
 for(const [word,base] of Object.entries(data.voices||{})){
  const pcm=new Int16Array(raw(base)),b=ctx.createBuffer(1,pcm.length,8000);
  b.getChannelData(0).set(Float32Array.from(pcm,x=>x/32768));clips[word]=b
 }
 let busyUntil=-1,marks=[],nodes=new Set(),bus;
 function heard(t){
  while(marks.length&&marks[0].time<=t){
   const {index,word}=marks.shift();
   if(index)spokenIndex=max(spokenIndex,index);
   if(word==='过终点')saidFinish=true
  }
 }
 function stop(){
  const t=ctx.currentTime;
  heard(t);marks=[];busyUntil=-1;
  if(bus)bus.gain.setTargetAtTime(0,t,.003);
  for(const src of nodes)src.stop(t+.015);
  nodes.clear();bus=null;
  duck.cancelScheduledValues(t);duck.setTargetAtTime(1,t,.055)
 }
 function run(t,active){
  if(!active||!voiceEnabled||ctx.state!=='running'){
   if(busyUntil>=0)stop();
   return
  }
  heard(t);
  if(t<busyUntil)return;
  const words=planCall();
  if(!words||!clips[words[0][0]])return;
  const line=bus=ctx.createGain();line.gain.value=.43;line.connect(out);
  duck.cancelScheduledValues(t);duck.setTargetAtTime(.38,t,.023);
  let at=t+.043,count=0;
  for(const [word,index] of words){
   const clip=clips[word];if(!clip)continue;
   const src=ctx.createBufferSource();src.buffer=clip;src.playbackRate.value=1.045;
   src.connect(line);nodes.add(src);count++;
   src.onended=()=>{
    nodes.delete(src);src.disconnect();
    if(--count===0){line.disconnect();if(bus===line)bus=null}
   };
   const duration=clip.duration/src.playbackRate.value;
   if(index||word==='过终点')marks.push({time:at+duration*.78,index,word});
   src.start(at);at+=duration+.024
  }
  duck.setTargetAtTime(1,at,.105);
  busyUntil=at+.23
 }
 return {run,stop}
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
 const motor=channel(limit,1),coDriver=makeCoDriver(ctx,limit,motor.gain);
 const master=channel(motor),bus=filter(master,'lowpass',4200),body=filter(bus,'lowshelf',272);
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
 return {run,call:coDriver.run,stopCalls:coDriver.stop}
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
 const t=sound.currentTime,active=phase==='active'&&!muted;
 engineMix.call(t,active);
 engineMix.run(t,active,keys.has('KeyW')||keys.has('ArrowUp'),keys.has('KeyS')||keys.has('ArrowDown'))
}

const info=[
 ['瑞典','科林跳台','Vargåsen','越坡 · 长右弯','瑞典拉力赛，Stefan Brending 摄'],
 ['芬兰','萨里奥湖','Sarriojärvi','EK 12 · 32.65 km','芬兰北极拉力赛，Hannu Rainamo / EKS 摄'],
 ['法国','图里尼山口','Col de Turini','SS 15 · 23.45 km','蒙特卡洛拉力赛，Helena El Mokni 摄'],
 ['原创','原创雪林','Frostline','宽路 · 缓弯','雪线实机画面'],
 ['西班牙','博特','Bot · Catalunya','砂石 · 6.50 km','博特砂石赛段游戏实景']
];
function ribbon(id){
 const v=Array.from({length:136},(_,k)=>pointAt((stageData(id)?stageData(id).length/135:2)*k,id)),x=v.map(p=>p[1]),y=v.map(p=>p[0]),a=min(...x),b=min(...y),dx=max(...x)-a,dy=max(...y)-b;
 let scale=min(100/dx,38/dy);
 const xy=i=>(55+(x[i]-a-dx/2)*scale).toFixed(2)+','+(24+(y[i]-b-dy/2)*scale).toFixed(2);
 const dot=(i,color)=>'<circle stroke="none" cx="'+xy(i).split(',')[0]+'" cy="'+xy(i).split(',')[1]+'" r="3.55" fill="'+color+'"/>';
 return '<svg aria-hidden="true" viewBox="0 0 110 48"><polyline points="'+v.map((_,i)=>xy(i)).join(' ')+'"/>'+dot(0,'white')+dot(135,'#ffc351')+'</svg>'
}
function setStageUI(id){
 $('currentCourse').textContent=info[id][1];
 [...$('grid').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(stageOrder[i]===id)))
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
 await activateStage(id);setStageUI(id);ready=true;
 if(longStage())expandPicker(false);
 if(location.protocol.startsWith('http')){
  const here=new URL(location.href);
  if(stageId===2)here.searchParams.set('stage','turini');else if(isBot())here.searchParams.set('stage','bot');else here.searchParams.delete('stage');
  history.replaceState(null,'',here)
 }
 }catch(e){fail(e)}finally{document.body.classList.remove('switching');$('go').disabled=false}
}
function setupPicker(){
 $('pickerButton').onclick=()=>expandPicker($('panel').classList.contains('folded'));
 stageOrder.forEach(i=>{
  const [region,name,en,type,alt]=info[i];
  const el=document.createElement('button');
  el.id='stage'+i;el.className='stage';el.title=name+' · '+type;
  el.innerHTML='<img draggable="false" alt="'+alt+'"><div class="label"><i></i>'+region+'</div><div class="caption"><span>'+en+'</span><strong>'+name+'</strong><small>'+type+'</small></div>'+ribbon(i);
  el.querySelector('img').loading='lazy';el.querySelector('img').src=data.stagePhotos[i];
  el.onclick=()=>{el.blur();switchStage(i)};$('grid').append(el)
 });
 if($('saveRoutes'))$('saveRoutes').onclick=()=>{
  const a=document.createElement('a');
  a.download='Frostline-routes.json';
  const d={attribution:'© OpenStreetMap contributors, https://www.openstreetmap.org/copyright',license:'ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/',elevations:'Mapzen Terrain Tiles / Tilezen and contributors https://github.com/tilezen/joerd/blob/master/docs/attribution.md',description:'enu = [longitude,latitude] and alt = smoothed terrain metres, each every 10 m from 0 to 270. line = flattened [local X (right), Z (forward), heading in radians] every 0.25 m from -14 m to 345.75 m, rotated to local frame, derived from OSM with cubic spline and Gaussian smoothing. base = starting offset on oriented polyline. First way reversed.',routes:data.routes,fullStage:data.fin,bot:data.bot,turini:data.turini,fullStageFormat:"WGS 84, offset in metres from origin [lon,lat], step 2 m. Each sample is [east,north,unwrapped heading radians,land elevation]. The original Finnish and other short trial traces are retained separately."};
  d.description='Short route enu = [longitude,latitude] every 10 m. alt = terrain heights from 0 to 270 m every 10 m. line = [local X, Z, yaw radians] every 0.25 m starting at -14 m. Sweden uses reversed way order. The former Finland trial is retained for reference. Use fullStage for EK 12 and bot for SS 2/5 and turini for Monte Carlo SS 15/17.';
  a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
}

const maxSpeed=201/3.6;
let rearLock=0,slip=0,driftRate=0,rearRoll=0,frontRoll=0,skid=0,peak=0,waiting=false;
let lastSplit=0,splitTime=0,splits=[],lastStore=-1;
function brakeProfile(fin){
const speeds=new Float32Array(fin.line.length/4);
// Back-propagate a braking envelope from each turn using its actual radius.
for(let j=speeds.length-1;j>=0;j--){
 const s=fin.step*j,r=Math.abs(finPoint(s+8,fin)[2]-finPoint(s-8,fin)[2])/16;
 const turnLimit=Math.sqrt(10.4/Math.max(.00001,r));
 const next=j===speeds.length-1?maxSpeed:speeds[j+1];
 speeds[j]=Math.min(maxSpeed,turnLimit,Math.sqrt(next*next+2*fin.step*7.15));
}
return speeds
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
 brakeTime=0;driftEnd=-5;
 lat=vx=turn=speed=rearLock=slip=driftRate=skid=slowing=headingError=bankSide=0;
 assistBlend=+assisted;
 transmission.reset();transmission.gear=1;transmission.rpm=transmission.idle;
 dirty=true
}
function startDynamics(){
 brakeTime=0;driftEnd=-5;
 elapsed=z=lat=vx=turn=distance=rearLock=slip=driftRate=rearRoll=frontRoll=skid=peak=0;
 headingError=bankSide=0;assistBlend=+assisted;
 waiting=longStage();lastSplit=splitTime=slowing=0;splits=[];lastStore=-1;
 $('result').classList.add('hidden');
 speed=longStage()?0:18.6;transmission.reset();resetCalls();setStatus()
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
 brakeTime=lock?brakeTime+dt:0;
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
 if(lock&&abs(slip)>.065)driftEnd=elapsed;
 const centrifugal=signAbs(corner)*max(0,abs(corner)-9.7);
 const drag=.31+speed*.009+speed*speed*.00065;
 const thrust=gas*(transmission.cut>0?.015:1)*(8.4-3.64*s)*(1-rearLock*.92);
 const gravity=clamp(grade(z+3)-grade(z-2),-.53,.53)*1.62;
 const cornerDrag=min(7.45,abs(centrifugal)*.176)*(1-.19*skid);
 const engineBrake=gas?0:.61*grip;
 let accel=thrust-brake*10.4-rearLock*8.38-drag-engineBrake-.65*abs(turn)-skid*2.22-cornerDrag-gravity;
 if(assisted&&longStage()){
  const threshold=speeds[min(speeds.length-1,Math.ceil((z+9)/route.step))];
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
 $('subhead').textContent=stageId===2?'法国　/　SS 15　·　23.45 km':isBot()?'西班牙　/　SS 2　·　6.50 km':longStage()?'芬兰　/　EK 12　·　32.65 km':'雪线　/　10 秒试驾';
 $('roadInfo').querySelector('em').textContent=stageName;
 document.body.classList.toggle('bot',isBot());
 choices[0][0]=isBot()?'山谷晨光':'林间晨光';
 choices[1][0]=isBot()?'晴朗日光':'银白日光';
 choices[3][0]=isBot()?'暮色山道':'暮色飞雪';
 for(const i of [0,1,3])$('hours').children[i].childNodes[1].textContent=choices[i][0];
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
 results.innerHTML='<em>'+stageName+'</em><h2>完赛　'+raceTime(elapsed)+'</h2><p>'+(fullLength/1000).toFixed(2)+' km　 ·　极速 '+Math.round(peak*3.6)+' km/h</p>'+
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
 const note=nextCall(z),arrow=note.finish?'⚑':note.dir>0?'↱':note.dir<0?'↰':'↑';
 const amount=Math.round(note.distance/5)*5;
 $('noteDir').textContent=arrow;
 $('noteName').textContent=note.text+(note.extra?' · '+note.extra:'');
 $('noteMeters').textContent=amount<5?'现在':amount+' m';
 $('cue').classList.toggle('alert',note.level>0&&note.level<=3&&amount<150);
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
const touchUI=matchMedia('(pointer:coarse)');
const touchKeys=[...document.querySelectorAll('#touch [data-key]')];
let previousTip='';
function driftPrompt(){
 if(!linesOn||waiting||speed<6||phase==='done'||phase==='idle'||bankSide)return null;
 const held=handKeys();
 if(held&&brakeTime>=.25){
  return {label:'松开手刹',keys:[keys.has('KeyX')?'X':'Shift'],sign:signAbs(slip)||signAbs(turn),release:true}
 }
 if(!held&&elapsed-driftEnd<1.25){
  if(abs(slip)>.075){
   const sign=slip>0?-1:1;
   return {label:sign>0?'向右反打':'向左反打',sign,keys:[sign>0?'D':'A'],recover:true}
  }
  return {label:'回正补油',keys:['W'],recover:true,sign:0}
 }
 if(speed<8)return null;
 const lead=clamp(speed*2.2,23,88),zone=clamp(speed*.41,4,12);
 for(const [i,d] of lines.drifts.entries()){
  const dist=d.entry-z;
  if(dist>lead||(i&&z<lines.drifts[i-1].tip))return null;
  if(dist< -zone||z>=d.tip-2)continue;
  const now=dist<=zone,sign=d.sign;
  return {label:now?(sign>0?'向右漂移':'向左漂移'):(sign>0?'准备右漂':'准备左漂'),sign,now,
   keys:[sign>0?'D':'A',keys.has('KeyX')?'X':'Shift'],
   meters:now?'':Math.ceil(dist/5)*5+' m',fill:now?1:clamp(1-dist/lead,0,1)}
 }
 return null
}
function drawDriftPrompt(){
 const cue=$('driftCue'),tip=driftPrompt();
 const codes={A:'KeyA',D:'KeyD',Shift:'ShiftLeft',X:'KeyX',W:'KeyW'};
 const touchNames={A:'◀',D:'▶',Shift:'手刹',X:'手刹',W:'油门'};
 const active=tip?.keys.map(k=>keys.has(codes[k])||(k==='Shift'&&handKeys()));
 const id=tip?[tip.label,tip.keys,active,touchUI.matches].join('|'):'';
 if(id!==previousTip){
  previousTip=id;cue.classList.toggle('hidden',!tip);
  for(const btn of touchKeys)btn.classList.toggle('cueKey',!!tip&&!tip.release&&!!(tip.now||tip.recover)&&tip.keys.some(k=>codes[k]===btn.dataset.key));
  if(tip){
   cue.classList.toggle('right',tip.sign>0);
   cue.classList.toggle('recover',!!tip.recover);
   cue.querySelector('svg').style.display=tip.release||!tip.sign?'none':'';
   $('driftLabel').textContent=tip.label;
   const caps=tip.keys.map((k,i)=>'<kbd class="'+(active[i]?'held':'')+'">'+(touchUI.matches?touchNames[k]:k)+'</kbd>');
   $('driftKeys').innerHTML=caps.join(tip.now?' + 轻点 ':' + ')
  }
 }
 if(tip){
  $('driftMeters').textContent=tip.meters||'';
  cue.style.setProperty('--fill',tip.fill??1)
 }
 return !!tip
}
function renderHUD(){
 const full=longStage();
 $('remaining').textContent=full?raceTime(elapsed):(10-elapsed).toFixed(2)+' s';
 $('progress').style.width=(full?100*z/fullLength:elapsed*10)+'%';
 const hint=waiting?'按 W 或 ↑ 起步':rearLock>.16?'手刹':abs(slip)>.078?'漂移　'+Math.round(abs(slip)*180/PI)+'°':full&&splitTime&&elapsed-splitTime<4?'分段 '+lastSplit+'　'+raceTime(splitTime):'';
 const prompting=drawDriftPrompt();
 $('action').textContent=hint;$('action').classList.toggle('hidden',!hint||prompting);
 if(!full)return;
 $('trip').textContent=(z/1000).toFixed(2)+' / '+(fullLength/1000).toFixed(2)+' km';
 $('partial').textContent=lastSplit<sectorLines.length-1?'计时点 '+(lastSplit+1)+'　'+((sectorLines[lastSplit]-z)/1000).toFixed(2)+' km':'终点　'+(max(0,fullLength-z)/1000).toFixed(2)+' km';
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
function voiceUI(){
 for(const el of [$('voice'),$('liveVoice')]){
  el.innerHTML=svg('M3 15v-4a9 9 0 0 1 18 0v4M3 12h4v7H5a2 2 0 0 1-2-2ZM21 12h-4v7h2a2 2 0 0 0 2-2ZM19 19q0 3-6 3'+(voiceEnabled?'M10 11v4m4-5v6':'M2 2l20 20'));
  el.title=(voiceEnabled?'关闭':'开启')+'中文语音路书（V）';
  el.setAttribute('aria-pressed',String(voiceEnabled));
  el.onclick=()=>{el.blur();changeVoice()}
 }
}
function changeVoice(){menu(false);switchVoice();voiceUI()}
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
const linePref='frostline.lines.v1';
try{linesOn=localStorage.getItem(linePref)!=='0'}catch{}
function paintLines(){
 for(const el of [$('lineToggle'),$('liveLines')]){
  el.innerHTML='<span><i></i>走线</span><span class="slide"><i></i>漂移</span><em>关</em><kbd>L</kbd>';
  el.setAttribute('aria-pressed',String(linesOn));
  el.setAttribute('aria-label','走线和漂移提示');
  el.title=(linesOn?'关闭':'开启')+'走线与漂移提示（L）　青蓝实线为走线，橙色虚线为漂移线。入弯按 A 或 D，轻点 Shift 或 X。'
 }
 dirty=true
}
function toggleLines(){
 if(!ready)return;
 linesOn=!linesOn;menu(false);paintLines();
 try{localStorage.setItem(linePref,linesOn?'1':'0')}catch{}
}
for(const el of [$('lineToggle'),$('liveLines')])el.onclick=()=>{el.blur();toggleLines()};
paintLines();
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
 $('finish').textContent=longStage()?'完赛　'+(fullLength/1000).toFixed(2)+' km　·　'+raceTime(elapsed)+'　·　极速 '+Math.round(peak*3.6)+' km/h':'试驾结束　10.00 s　·　'+Math.round(distance)+' m　·　'+Math.round(peak*3.6)+' km/h';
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
 if(key==='KeyV'){changeVoice();return}
 if(key==='KeyG'){toggleAssist();return}
 if(key==='KeyL'){toggleLines();return}
 if(key==='KeyB'){recoverCar();return}
 if(phase!=='active'&&(key==='KeyQ'||key==='KeyE')){switchStage(stageOrder[(stageOrder.indexOf(stageId)+(key==='KeyQ'?4:1))%5]);return}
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
setupPicker();expandPicker(false);voiceUI();
$('camText').textContent='驾驶舱';
for(const button of [$('cam'),$('liveCam')]){button.title='切回驾驶舱（C）';button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed','true')}
init().catch(fail);
