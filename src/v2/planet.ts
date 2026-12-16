import {
  Color,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
} from 'three';

import type {
  Body,
} from './space.ts';
// Layered, continuous 3D noise keeps terrain stable as the globe rotates.
export function planet(body: Body) {
  const rock = body.name.includes('volcanic')
    ? 0xad5835
    : body.name.includes('desert')
      ? 0xbb9573
      : 0x7c9aa7;
  const material = new ShaderMaterial({
    uniforms: { tint: { value: new Color(rock) }, seed: { value: (body.x % 571) * 0.031 } },
    vertexShader: `
 varying vec3 land,normalV,eye;
 void main(){
 land=position;
 normalV=normalMatrix*normal;
 vec4 p=modelViewMatrix*vec4(position,1.);
 eye=-p.xyz;
 gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `
 varying vec3 land,normalV,eye;
 uniform vec3 tint;
 uniform float seed;
 float hash(vec3 p){
 p=fract(p*vec3(.1031,.11369,.13787));
 p+=dot(p,p.yzx+19.19);
 return fract((p.x+p.y)*p.z);
 }
 float noise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec3 x=vec3(1,0,0),y=x.yxz,z=x.yzx;
 return mix(mix(mix(hash(i),hash(i+x),f.x),mix(hash(i+y),hash(i+x+y),f.x),f.y),mix(mix(hash(i+z),hash(i+x+z),f.x),mix(hash(i+y+z),hash(i+x+y+z),f.x),f.y),f.z);
 }
 float fbm(vec3 p){
 float v=0.,amp=.49;
 for(int i=0;i<8;i++){v+=noise(p)*amp; p=p.yzx*2.16+vec3(3.1,4.3,8.6);amp*=.52;}
 return v;
 }
 void main(){
 vec3 p=normalize(land)*4.7+seed;
 vec3 n=normalize(normalV),v=normalize(eye);
 float a=fbm(p),h=fbm(p*1.87+a*3.6),cloud=fbm(p*2.8+h*2.);
 float daylight=dot(n,normalize(vec3(.44,.83,-.24)));
 float rim=pow(1.-max(0.,dot(n,v)),3.2);
 float shade=smoothstep(-.08,.64,daylight);
 float crags=smoothstep(.41,.64,h)*(.43+.76*cloud);
 vec3 base=tint*(.046+crags*crags)+vec3(.18,.21,.22)*smoothstep(.52,.7,cloud);
 vec3 haze=tint*(rim*1.42+.04)*smoothstep(-.38,.86,daylight);
 vec3 c=base*(.007+0.78*shade)+haze;
 float lights=smoothstep(.90,.997,noise(p*73.))*smoothstep(.35,.51,h)*(1.-smoothstep(.5,.56,h));
 c+=vec3(1.,.37,.095)*lights*(1.-shade)*.52;
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  return new Mesh(new SphereGeometry(1, 96, 64), material);
}
