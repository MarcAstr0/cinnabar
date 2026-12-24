export const HEAD = `precision highp float;precision highp int;precision highp sampler2D;
uniform vec3 uPal[15];uniform vec3 uSun;uniform vec3 uCam;uniform float uT;uniform float uPx;uniform sampler2D uNoise;
#define TOP uPal[0]
#define MID uPal[1]
#define LOW uPal[2]
#define HAZE uPal[3]
#define LILAC uPal[4]
#define CREAM uPal[5]
#define LITA uPal[6]
#define LITB uPal[7]
#define SHA uPal[8]
#define SHB uPal[9]
#define MOSA uPal[10]
#define MOSB uPal[11]
#define MOSC uPal[12]
#define LEAF uPal[13]
#define INK uPal[14]
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
// pen lines a constant distance apart on the page, whatever the distance to the rock; w = half width in pixels
float pen(float u,float fw,float px,float w){float t=log2(max(fw,1e-6)*px*uPx),k=floor(t),f=t-k,s=exp2(k),i=floor(u/s+.5),d=abs(u/s-i)*s/fw;float o=mod(i,2.);w*=uPx*mix(1.,1.-smoothstep(.35,.95,f),o);return (1.-smoothstep(w-.55,w+.55,d))*step(.02,w);}
`;
const OUT = `layout(location=0) out vec4 oC;layout(location=1) out vec4 oG;
void put(vec3 c,vec3 n,float id,float d){oC=vec4(c,1.);oG=vec4(n.xy*.5+.5,id+n.z*.1,d);}
`;
const INST = `in vec4 iPos;in vec4 iRot;
vec3 rot(vec3 p){float c=iRot.x,s=iRot.y;return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);}
`;
export const ROCK_V = HEAD + INST + `in vec3 position;in vec4 nor;in vec4 sh;uniform mat4 viewMatrix,projectionMatrix;out vec3 vW,vN;out vec3 vS;out float vD;
void main(){vec3 w=rot(position)*iPos.w+iPos.xyz;vW=w;vN=rot(nor.xyz);float q=iRot.z;vS=vec3(nor.w,q<.5?sh.x:q<1.5?sh.y:q<2.5?sh.z:sh.w,iRot.w);vec4 v=viewMatrix*vec4(w,1.);vD=length(v.xyz);gl_Position=projectionMatrix*v;}`;
export const ROCK_F = HEAD + OUT + `in vec3 vW,vN,vS;in float vD;uniform float uMoss;
void main(){
 vec3 N=normalize(vN),W=vW,dx=dFdx(W),dy=dFdy(W);float ao=vS.x*2.,sd=vS.y,seed=floor(vS.z);
 vec3 A=abs(N);vec2 p,px,py;if(A.y>.74){p=W.xz;px=dx.xz;py=dy.xz;}else if(A.x>A.z){p=W.zy;px=dx.zy;py=dy.zy;}else{p=W.xy;px=dx.xy;py=dy.xy;}
 p+=seed*17.3;float fu=length(vec2(px.x,py.x)),fv=length(vec2(px.y,py.y));
 vec4 a=textureGrad(uNoise,p*.0045,px*.0045,py*.0045),b=textureGrad(uNoise,p*.021+.37,px*.021,py*.021),c=textureGrad(uNoise,p*.11,px*.11,py*.11);
 float L=dot(N,uSun),g=(b.x-.5)*.55+(c.x-.5)*.35;
 float lit=smoothstep(-.02,.07,L-.10+g*.42)*smoothstep(.36,.50,sd+g*.35);
 // gouache: a few flat mixes that break up dry at the edges
 float m1=smoothstep(.46,.56,a.x+g*.30),m2=smoothstep(.60,.68,b.y+(c.y-.5)*.4);
 vec3 cl=mix(LITA,LITB,m1*.85);cl=mix(cl,LITA*1.16+.03,m2*.55);cl*=mix(.78,1.07,smoothstep(.0,.75,L+g*.3));cl=mix(cl,SHA*1.15,smoothstep(.62,.70,a.y+g*.35)*.38);
 vec3 cs=mix(SHB,SHA,smoothstep(.35,.62,a.y+g*.25+N.y*.15));cs=mix(cs,LITB*.62,smoothstep(.55,.66,b.y+(a.w-.5)*.9)*.34);cs=mix(cs,HAZE,.10+.16*smoothstep(.0,1.,-N.x*.5+N.y*.5));cs*=mix(.72,1.,smoothstep(.1,.8,ao));
 float side=1.-smoothstep(.62,.80,N.y+g*.25),top=smoothstep(.56,.70,N.y+g*.4)*min(uMoss*1.6,1.);
 // pen work
 float wob=(textureGrad(uNoise,p*vec2(.02,.006),px*vec2(.02,.006),py*vec2(.02,.006)).y-.5)*3.2+(b.x-.5)*.8;
 float dark=clamp(1.-ao*1.15+g*.5,0.,1.),brk=smoothstep(.25,.36,c.y+.12+dark*.3);
 float hs=pen(p.x+wob,fu,6.6,.62+1.5*dark)*brk*side;
 float hx=pen(p.y+p.x*.35+wob,length(vec2(px.y+px.x*.35,py.y+py.x*.35)),8.,.75)*smoothstep(.42,.62,dark+(a.z-.5)*.5)*side;
 float hl=pen(p.x*.9+p.y*.2+wob,length(vec2(px.x*.9+px.y*.2,py.x*.9+py.y*.2)),9.,.55)*smoothstep(.36,.12,L+g*.5)*smoothstep(.52,.60,b.w)*side;
 // cracks: contour lines of a stretched noise, so they wander like a nib and never close into rings
 vec2 q1=p*vec2(.0105,.0046),q2=p*vec2(.0042,.0125)+.6;float n1=textureGrad(uNoise,q1,px*vec2(.0105,.0046),py*vec2(.0105,.0046)).y,n2=textureGrad(uNoise,q2,px*vec2(.0042,.0125),py*vec2(.0042,.0125)).x;
 float w1=max(fwidth(n1),1e-5),w2=max(fwidth(n2),1e-5),k1=(1.-smoothstep(.5,1.5,abs(n1-.5)/w1/uPx))*smoothstep(.12,.04,w1)*smoothstep(.44,.54,a.w),k2=(1.-smoothstep(.4,1.3,abs(n2-.53)/w2/uPx))*smoothstep(.12,.04,w2)*smoothstep(.50,.58,b.w);
 float crack=max(k1,k2*.9);
 float ink=max(crack*.9,mix(max(hs*.82,hx*.8),hl*.75,lit));
 ink=max(ink,smoothstep(.72,.84,dark+(c.x-.5)*.5));
 vec3 col=mix(cs,cl,lit);
 // ledges and meadows
 vec3 mo=mix(MOSA,MOSB,smoothstep(.46,.56,a.w+g*.4));mo=mix(mo,MOSC,smoothstep(.54,.62,b.w+(a.x-.5)*.9));mo*=mix(.62,1.08,smoothstep(-.1,.7,L*sd+g*.4+.05));mo=mix(mo,SHA,(1.-lit)*.42);
 float tuft=pen(p.x*.4+p.y+(b.x-.5)*14.,length(vec2(px.x*.4+px.y,py.x*.4+py.y)),7.5,.6)*smoothstep(.50,.62,c.y+.1*(1.-lit));
 col=mix(col,mo,top);ink=mix(ink,max(tuft*.8,smoothstep(.80,.9,dark)),top);
 col*=.965+.07*c.z;
 put(mix(col,INK,ink*smoothstep(4200.,900.,vD)),N,.0,vD);}`;
export const FLORA_V = HEAD + INST + `in vec3 position;in vec4 cor;uniform mat4 viewMatrix,projectionMatrix;uniform vec3 uRight,uUp;out vec2 vU;out vec3 vK;out vec3 vN;out float vD;out float vH;
void main(){vec3 w=rot(position)*iPos.w+iPos.xyz;float b=floor(cor.z*.5);vU=vec2(mod(b,2.)*2.-1.,b>1.5?1.15:-.55);vK=vec3(cor.w,cor.z-2.*b,iRot.w);vN=vec3(0,1,0);vH=w.y;
 if(cor.w>=0.){float sw=sin(uT*1.6+w.x*.05+w.z*.07+cor.z*3.)*.10;w+=(uRight*(cor.x+sw*cor.y)+uUp*cor.y)*iPos.w;}else vN=rot(vec3(cor.x,.1,cor.y));
 vec4 v=viewMatrix*vec4(w,1.);vD=length(v.xyz);gl_Position=projectionMatrix*v;}`;
export const FLORA_F = HEAD + OUT + `in vec2 vU;in vec3 vK,vN;in float vD,vH;uniform vec3 uRight,uUp;
void main(){if(vK.x<0.){float l=smoothstep(-.1,.2,dot(normalize(vN),uSun));put(mix(INK,LITB*.75,l*.6),normalize(vN),.6,vD);return;}
 vec2 q=vU+vec2(0.,.42);float sd=vK.y*97.+vK.z*13.,r=length(q),a=atan(q.x,q.y),K=11.;float i=floor(a*K),f=fract(a*K)-.5;
 float R=1.02+.42*h11(i+sd)-abs(a)*.16-abs(f)*.30;if(r>R||abs(a)>2.05)discard;
 vec2 s=vec2(dot(uRight,uSun),dot(uUp,uSun));float l=dot(normalize(q+vec2(0,.01)),normalize(s))*.5+.5;l*=smoothstep(.15,1.1,r);
 float aa=fwidth(a*K);float st=(1.-smoothstep(.10,.10+max(aa,.12),abs(f)))*smoothstep(.22,.5,r)*smoothstep(1.2,.45,aa);
 float bush=step(.24,vK.x);vec3 tint=bush>.5?(vK.x<.5?MOSA:vK.x<.74?MOSB:MOSC):LEAF;
 vec3 base=mix(INK*1.15,tint*mix(.35,.62,bush),.30+.35*bush);float far=smoothstep(250.,900.,vD);
 vec3 c=mix(base,tint*1.08+.03,st*(.30+.65*l));c=mix(c,mix(base,tint,.35+.3*l),far*.7);
 put(c,vec3(0,1,0),.6,vD);}`;
export const FALL_V = HEAD + INST + `in vec3 position;in vec2 uv;uniform mat4 viewMatrix,projectionMatrix;out vec2 vU;out float vD;out float vS;
void main(){vec3 w=rot(position)*iPos.w+iPos.xyz;vU=vec2(uv.x,uv.y);w.x+=sin(uv.y*7.+uT*.6)*uv.y*3.;vS=iRot.w;vec4 v=viewMatrix*vec4(w,1.);vD=length(v.xyz);gl_Position=projectionMatrix*v;}`;
export const FALL_F = HEAD + OUT + `in vec2 vU;in float vD,vS;void main(){float x=vU.x*2.-1.,y=vU.y;float n=texture(uNoise,vec2(vU.x*.5+vS,y*.8-uT*.16)).x,k=texture(uNoise,vec2(vU.x*1.6,y*.35-uT*.22+vS)).y;
 float w=mix(.34,1.05,sqrt(y));if(abs(x)>w-(n-.4)*.9||n+.22*k<y*1.02-.10)discard;float st=1.-smoothstep(.05,.09,abs(k-.5));put(mix(mix(vec3(.98,.97,.92),mix(CREAM,HAZE,.45),step(.54,n)*.75),SHA,st*.5*(1.-y*.8)),vec3(0,1,0),1.3,vD);}`;
// ---- the creature ----
export const BIRD_V = HEAD + `in vec3 position;in vec4 aF;in vec3 aN;uniform mat4 viewMatrix,projectionMatrix,modelMatrix;uniform vec3 uP[12],uS[12],uC[12];uniform float uSide,uKind,uLag;uniform vec4 uTail;out vec3 vN;out vec3 vU;out float vD;
// wings: position = (along span, along chord, height) in the frame of the bone at aF.w. aF = across, along, tone, attach
void main(){vec3 p,n;
 if(uKind>.5){float s=clamp(aF.w,0.,.9999)*11.;int i=int(s);float f=s-float(i);vec3 P=mix(uP[i],uP[i+1],f),S=normalize(mix(uS[i],uS[i+1],f)),C=normalize(mix(uC[i],uC[i+1],f)),N=normalize(cross(C,S));float l=position.x*position.x*.045+position.y*position.y*.03;
  p=P+S*position.x+C*position.y+N*(position.z+uLag*l);n=S*aN.x+C*aN.y+N*aN.z;p.x*=uSide;n.x*=uSide;}
 else{p=position;n=aN;float t=max(p.z-aF.w,0.);if(aF.w<50.){float k=t*.16;p.x+=p.x*uTail.z*min(t*.25,1.);p.y+=uTail.x*t*.35+uTail.x*t*t*.05+sin(uT*3.-t*.8)*.02*t;p.x+=uTail.y*t*t*.05;n.z-=uTail.x*k;}}
 vN=mat3(modelMatrix)*n;vU=aF.xyz;vec4 v=viewMatrix*modelMatrix*vec4(p,1.);vD=length(v.xyz);gl_Position=projectionMatrix*v;}`;
export const BIRD_F = HEAD + OUT + `in vec3 vN,vU;in float vD;uniform float uGlow;
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float tone=vU.z,L=dot(N,uSun);vec3 red=vec3(.80,.17,.17),dk=vec3(.27,.10,.15),hot=vec3(.95,.36,.22);
 if(tone>8.5){put(vec3(.98,.95,.86),N,.8,vD);return;}
 float feather=step(tone,4.5),ac=abs(vU.x),fw=fwidth(vU.x),n=texture(uNoise,vU.xy*vec2(.13,.4)+tone).x;
 float l=smoothstep(-.12,.10,L+(n-.5)*.35);vec3 c=mix(mix(dk*1.2,SHB,.30),mix(red,hot,smoothstep(.45,1.,L+(n-.5)*.4)*.6),l);c=mix(c,dk,feather*smoothstep(.45,1.05,vU.y+(n-.5)*.4)*.60);
 float e=fwidth(ac);float edge=smoothstep(1.-2.2*e*uPx-.10,1.-.4*e*uPx,ac),shaft=1.-smoothstep(.02,.02+1.3*fw,ac);float b=vU.y*17.+ac*1.6,bf=fwidth(b);float barb=(1.-smoothstep(.13,.13+bf*1.3,abs(fract(b)-.5)))*smoothstep(.8,.3,bf)*(1.-l*.45);
 float ink=feather*max(max(edge*.85,shaft*.5),barb*.55);
 if(tone>5.8&&tone<6.5){vec2 sc=vec2(vU.x*3.2,vU.y*5.2);float row=floor(sc.y);sc.x+=mod(row,2.)*.5;vec2 sf=vec2(fract(sc.x)-.5,fract(sc.y));float dd=length(vec2(sf.x*1.15,sf.y*.75))-.62,sw=fwidth(sc.y);ink=(1.-smoothstep(.03,.05+sw*1.4,abs(dd)))*smoothstep(.75,.3,sw)*mix(.95,.6,l);c=mix(c,dk,smoothstep(.1,-.5,dd)*.25);}
 else if(feather<.5){float h=vU.y*13.+vU.x*.8,hf=fwidth(h);ink=(1.-smoothstep(.10,.10+hf*1.3,abs(fract(h)-.5)))*smoothstep(.8,.35,hf)*mix(.8,.12,l);}
 c=mix(c,INK,ink);c+=uGlow*vec3(.25,.12,.02)*l;put(c,N,.8,vD);}`;
export const LINE_V = HEAD + `in vec3 position;in vec2 uv;uniform mat4 viewMatrix,projectionMatrix;out vec2 vU;out float vD;void main(){vU=uv;vec4 v=viewMatrix*vec4(position,1.);vD=length(v.xyz);gl_Position=projectionMatrix*v;}`;
export const LINE_F = HEAD + OUT + `in vec2 vU;in float vD;void main(){float n=texture(uNoise,vec2(vU.y*.9,vU.x*.1)).x;if(vU.x<=0.||abs(vU.y*0.)>1.||n>vU.x*1.5+.1)discard;put(mix(CREAM,vec3(1.),.4),vec3(0,1,0),1.3,vD);}`;
export const FLOCK_V = HEAD + `in vec3 position;in vec4 iPos;in vec4 iRot;uniform mat4 viewMatrix,projectionMatrix;out float vD;out float vK;
void main(){float a=uT*iRot.x+iRot.y,R=iRot.z;vec3 o=iPos.xyz+vec3(cos(a)*R,sin(a*1.7+iRot.y*3.)*9.,sin(a)*R);vec2 f=vec2(-sin(a),cos(a))*sign(iRot.x);float fl=sin(uT*7.+iRot.y*31.)*.6*smoothstep(-.3,.5,sin(uT*.7+iRot.y*9.))+.15;vec3 p=position*iPos.w;p.y+=abs(p.x)*fl;vec3 w=o+vec3(f.x,0,f.y)*-p.z+vec3(-f.y,0,f.x)*p.x+vec3(0,p.y,0);vK=abs(position.x);vec4 v=viewMatrix*vec4(w,1.);vD=length(v.xyz);gl_Position=projectionMatrix*v;}`;
export const FLOCK_F = HEAD + OUT + `in float vD,vK;void main(){put(mix(mix(INK,MOSA,.45),CREAM,step(.62,vK)*.7),vec3(0,1,0),.9,vD);}`;
// ---- the page: contour lines, air, sky, paper ----
export const FULL_V = `out vec2 vUv;in vec3 position;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
export const AIR = `uniform float uMoon;uniform vec3 uFlash;
float mistH(vec3 W){vec4 a=texture(uNoise,W.xz*.0011+uT*vec2(.0009,.0004)),b=texture(uNoise,W.xz*.006+vec2(W.y*.004,0.)-uT*vec2(.0021,.0));return (a.x-.5)*62.+(b.x-.5)*34.;}
vec3 mistCol(float y){return mix(CREAM,LILAC,smoothstep(8.,86.,y));}
vec3 air(vec3 c,vec3 W,float d,vec2 fc,vec3 bg){float g=(texture(uNoise,fc*.0052/uPx).z-.5);float h=mistH(W);
 float far=1.-exp(-max(d-90.,0.)/1050.);far=clamp(far+g*.10*far,0.,1.);vec3 hz=mix(mix(LILAC,HAZE,smoothstep(30.,260.,W.y)),mix(MID,LOW,.4),smoothstep(700.,2600.,d));c=mix(c,mix(hz,bg,smoothstep(.55,1.,far)),far*.95);
 float m=smoothstep(92.,6.,W.y+h+g*26.)*smoothstep(10.,190.,d);c=mix(c,mix(mistCol(W.y+h*.6),bg,smoothstep(.45,1.,m)),m);float in_=smoothstep(34.,8.,uCam.y)*smoothstep(8.,220.,d);return mix(c,CREAM,in_*.75);}
vec3 sky(vec3 d,vec2 fc){float g=texture(uNoise,fc*.0052/uPx).z-.5;vec2 q=d.xz/(abs(d.y)+.32);vec4 a=texture(uNoise,q*.085+uT*.0004),b=texture(uNoise,q*.31+a.xy*.12);float n=(a.x-.5)+(b.x-.5)*.5;float h=d.y+n*.16+g*.05;
 vec3 c=mix(LOW,MID,smoothstep(.02,.24,h));c=mix(c,TOP,smoothstep(.22,.72,h));float cl=smoothstep(.54,.70,a.y+(b.y-.5)*.55+g*.35-abs(d.y-.16)*.55);c=mix(c,mix(LOW,CREAM,.35),cl*.55);c=mix(c,mix(LILAC,CREAM,.3),smoothstep(.13,-.03,h)*.75);
 if(uMoon>.01){vec3 M=normalize(vec3(.52,.30,-.80)),X=normalize(cross(vec3(0,1,0),M)),Y=cross(M,X);vec2 u=vec2(dot(d,X),dot(d,Y))/ .155;float r=length(u);if(dot(d,M)>0.&&r<2.1){vec4 t=texture(uNoise,u*.21+.3);float li=dot(vec3(u,sqrt(max(0.,1.-r*r))),normalize(vec3(-.75,.45,.5)));float e=smoothstep(1.,.985,r);float st=pen(u.x+u.y*.35+(t.x-.5)*.08,fwidth(u.x+u.y*.35),6.5,.8);vec3 mc=mix(mix(TOP,LILAC,.45),mix(CREAM,LOW,step(.55,t.y)*.45),smoothstep(.02,.12,li+(t.x-.5)*.5));mc=mix(mc,TOP*.6,st*smoothstep(.45,.05,li)*.55);
   c=mix(c,mc,e*min(uMoon,1.)*smoothstep(.0,.16,h+.02));float rr=length(vec2(u.x*.9+u.y*.42,(u.y*.9-u.x*.42)*4.6));float ring=smoothstep(.05,.02,abs(rr-1.62)-.12)*step(1.02,max(r,step(0.,-(u.y*.9-u.x*.42))*2.))*smoothstep(2.05,1.6,r);c=mix(c,mix(CREAM,LILAC,.3),ring*max(uMoon-1.,0.)*.8);}}
 if(uMoon>1.01){vec2 s=q*46.;vec2 i=floor(s);float k=h11(dot(i,vec2(127.1,311.7)));vec2 o=fract(s)-.5-(vec2(h11(k*91.),h11(k*37.))-.5)*.6;c+=(uMoon-1.)*step(.93,k)*smoothstep(.13,.04,length(o))*smoothstep(.12,.4,d.y)*(1.-cl)*.7*CREAM;}
 return c;}
vec3 sea(vec3 d,vec2 fc){float t=max(uCam.y-6.,3.)/max(-d.y,1e-4);t=min(t,9000.);vec3 W=uCam+d*t;float h=mistH(W);vec4 b=texture(uNoise,W.xz*.0032+uT*.0006);float g=texture(uNoise,fc*.0052/uPx).z-.5;vec3 c=mix(CREAM,LILAC,clamp(smoothstep(-6.,34.,h+(b.y-.5)*36.+g*18.)*.62,0.,1.));c=mix(c,LOW,smoothstep(.52,.66,b.w+g*.2)*.22);
 return mix(c,mix(mix(LILAC,CREAM,.3),LOW,.25),smoothstep(500.,4500.,t)*.8);}
`;
export const COMP_F = HEAD + AIR + `in vec2 vUv;uniform sampler2D tC,tG;uniform mat4 uInv;uniform vec2 uRes;uniform vec4 uFx;layout(location=0) out vec4 oC;
void main(){vec2 fc=vUv*uRes,px=1./uRes;vec4 w=textureLod(uNoise,fc*.0021/uPx,2.5);vec2 uv=vUv+(w.xy-.5)*px*2.4*uPx;
 vec4 q=uInv*vec4(vUv*2.-1.,1.,1.);vec3 dir=normalize(q.xyz/q.w-uCam);
 vec4 g0=texture(tG,uv);vec4 cc=texture(tC,uv);float wd=(1.05+(w.z-.5)*1.1)*uPx;
 vec4 ga=texture(tG,uv+px*vec2(wd,0)),gb=texture(tG,uv-px*vec2(wd,0)),gc=texture(tG,uv+px*vec2(0,wd)),gd=texture(tG,uv-px*vec2(0,wd));
 float D=g0.w,mn=min(D,min(min(ga.w,gb.w),min(gc.w,gd.w)));
 float lap=max(abs(ga.w+gb.w-2.*D),abs(gc.w+gd.w-2.*D))/mn;float e=smoothstep(.030,.075,lap);
 float rock=1.-smoothstep(.2,.4,max(max(ga.z,gb.z),max(gc.z,gd.z)));
 float ne=max(distance(ga.xy,gb.xy),distance(gc.xy,gd.xy));e=max(e,rock*smoothstep(.30,.52,ne+(w.w-.5)*.22)*smoothstep(900.,200.,mn)*.9);e*=1.-step(1.05,max(g0.z,max(max(ga.z,gb.z),max(gc.z,gd.z))));
 vec3 bg=dir.y>0.?sky(dir,fc):mix(sea(dir,fc),sky(dir,fc),smoothstep(-.035,0.,dir.y));
 vec3 c;float cover=1.-smoothstep(15000.,30000.,D);
 if(mn>30000.)c=bg;else{float dd=D<mn*1.25?D:mn;vec3 W=uCam+dir*dd;c=mix(bg,cc.rgb/max(cc.a,.02),clamp(cc.a,0.,1.));c=mix(c,INK,e*smoothstep(4200.,1500.,mn));c=air(c,W,dd,fc,bg);vec3 k=c;if(cc.a<.99&&e<.01)k=bg;c=mix(k,c,max(cc.a,e));}
 // paper, pigment, border of the page
 float pg=texture(uNoise,fc*.0098/uPx+.21).z,pf=texture(uNoise,fc*.031/uPx).z;c*=.945+.11*(pg*.55+pf*.45);c=mix(c,c*c*(3.-2.*c),.16);
 vec2 v=vUv-.5;c*=1.-dot(v,v)*.22;c=mix(c,CREAM,uFlash.x);oC=vec4(c,1.);}`;
export const CLOUD_V = HEAD + `in vec3 position;in vec4 iPos;in vec4 iRot;uniform mat4 viewMatrix,projectionMatrix;uniform vec3 uRight;out vec2 vU;out vec3 vW;out vec3 vS;void main(){vU=position.xy;vS=iRot.xyz;vec3 w=iPos.xyz+(uRight*position.x*iRot.w+vec3(0,1,0)*position.y)*iPos.w;vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
export const CLOUD_F = HEAD + AIR + `in vec2 vU;in vec3 vW,vS;uniform sampler2D tG;uniform vec2 uRes;layout(location=0) out vec4 oC;
void main(){vec2 fc=gl_FragCoord.xy;float d=distance(vW,uCam);float s=texture(tG,fc/uRes).w;float near=smoothstep(60.,240.,d)*smoothstep(0.,60.,s-d)*smoothstep(3000.,2000.,d);if(near<.01)discard;
 vec2 u=vU*vec2(.22,.15)+vS.xy+uT*vec2(.0012,0.);vec4 a=texture(uNoise,u),b=texture(uNoise,u*3.7+.4);float g=texture(uNoise,fc*.0052/uPx).z-.5;float r=length(vU*vec2(1.,1.15)+vec2(0.,.12));float n=a.x+(b.x-.5)*.42+g*.22;float al=smoothstep(.02,.34,n-.22-r*r*.72);if(al<.01)discard;
 vec3 c=mix(LILAC,CREAM,smoothstep(-.35,.45,vU.y+(n-.5)*1.3));c=mix(c,CREAM,smoothstep(60.,10.,vW.y)*.6);c=mix(c,mix(HAZE,LOW,.4),smoothstep(900.,2800.,d)*.55);float pg=texture(uNoise,fc*.0098/uPx+.21).z;oC=vec4(c*(.945+.11*pg),al*near*.82);}`;
