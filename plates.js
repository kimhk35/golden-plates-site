// Gold leaf geometry and a small studio-light shader. No network dependencies.
const vertex = `
attribute vec3 pos, normal;
attribute float part;
uniform vec2 angle, projection;
varying vec3 world, n, object;
varying float material;
vec3 rotate(vec3 p){
  vec2 c=cos(angle), s=sin(angle);
  vec3 q=vec3(c.x*p.x+s.x*p.z, p.y, c.x*p.z-s.x*p.x);
  return vec3(q.x,c.y*q.y-s.y*q.z,s.y*q.y+c.y*q.z);
}
void main(){
  object=pos;
  world=rotate(pos);
  n=rotate(normal);
  material=part;
  float w=8.0-world.z;
  gl_Position=vec4(world.xy*projection, -world.z*1.5,w);
}`;
const fragment = `
precision highp float;
uniform sampler2D carving;
uniform vec2 angle;
varying vec3 world, n, object;
varying float material;
float softbox(vec3 r, vec3 axis, float power) {
  return pow(max(0.,dot(r, normalize(axis))),power);
}
void main(){
  vec3 N=normalize(n);
  vec3 V=normalize(vec3(0.,0.,8.)-world);
  if(material>2.5){gl_FragColor=vec4(.18,.095,.03,1.);return;}
  float ao=1., etch=0., grain=0.;
  if (material < 1.5) {
    vec2 d=vec2(object.x+0.88,abs(mod(object.z+0.525,1.05)-0.525));
    float dist=length(d);
    if(dist<.085 && abs(object.z)<1.3) discard;
    ao=mix(.28,1.,smoothstep(.078,.19,dist));
    if(material>.5){
      vec2 uv=object.xz/vec2(2.56,3.16)+.5;
      vec4 pat=texture2D(carving,uv);
      vec2 bump=pat.gb*2.-1.;
      vec2 c=cos(angle), s=sin(angle);
      vec3 t=vec3(c.x,s.x*s.y,-s.x*c.y);
      vec3 b=vec3(s.x,-c.x*s.y,c.x*c.y);
      N=normalize(N+(t*bump.x+b*bump.y)*.47);
      etch=1.-pat.r;
      grain=pat.a-.5;
      ao*=.82+.18*smoothstep(-1.18,-.6,object.x);
    } else {
      ao*=.60+.19*sin(object.y*105.0)+.15*smoothstep(-.25,.32,object.y);
    }
  } else ao=.78+.22*smoothstep(.26,.46,abs(object.y));
  vec3 r=reflect(-V,N);
  float face=max(dot(V,N),0.);
  float f=pow(1.-face,4.);
  float band=sin(r.x*7.+r.y*4.+r.z*2.5)*.5+.5;
  float gloss=.42*band*band+.18*smoothstep(-.2,.9,r.y);
  float warm=softbox(r, vec3(.32,.87,-.38),12.)*1.7
    +softbox(r, vec3(-.75,.46,.39),30.)*2.1
    +softbox(r, vec3(.6,-.53,.6),38.)*1.45;
  float cool=softbox(r, vec3(-.68,.12,-.72),18.)
    +softbox(r, vec3(.9,.26,.41),45.);
  float strip=pow(max(0.,1.-abs(r.y+.24*r.x-.47)),26.)*.88;
  float key=max(0.,dot(N,normalize(vec3(-.6,.85,.5))));
  vec3 gold=vec3(1.,.60,.17);
  vec3 light=gold*(.15+key*.28+gloss+grain*.22);
  light+=vec3(1.,.76,.37)*(warm+strip);
  light+=vec3(.84,.88,.94)*cool*.82 + vec3(.62,.4,.23)*f;
  light*=ao*mix(1.,.17,etch);
  gl_FragColor=vec4(pow(1.-exp(-light*1.5),vec3(.71)),1.);
}`;

// Decorative impressions. Red stores depth. Green and blue encode the two surface slopes.
function engravedSurface(){
  const size=1024, surface=document.createElement('canvas');
  surface.width=surface.height=size;
  const g=surface.getContext('2d',{willReadFrequently:true});
  g.fillStyle='white';g.fillRect(0,0,size,size);
  let seed=312;
  function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
  g.strokeStyle='#393939'; g.lineWidth=2.2;g.lineCap='round';g.lineJoin='round';
  for(const k of [28,34,54,62]) g.strokeRect(78+k,k,868-2*k,1024-2*k);
  function line(points){
    g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.stroke();
  }
  for(let i=0;i<42;i++){
    const x=142+17.6*i;
    for (const y of [44,980]) line([[x,y],[x+8,y-5],[x+17,y],[x+8,y+5],[x,y]]);
  }
  for(let i=0;i<52;i++){
    const y=62+i*17.3;
    for(const x of [122,902])line([[x,y],[x-5,y+8],[x,y+17],[x+5,y+8],[x,y]]);
  }
  g.translate(512,512);
  function circle(r){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}
  g.save();g.scale(1,.81);
  for(const r of [126,132,160,164]) circle(r);
  for(let i=0;i<32;i++){
    line([[-11,135],[0,155],[11,135]]);
    g.rotate(Math.PI/16);
  }
  for(let i=0;i<8;i++){
    line([[-17,17],[0,i%2?66:107],[17,17],[0,42],[-17,17]]);
    g.rotate(Math.PI/4);
  }
  circle(18);circle(11);g.restore();
  const marks=[
    [[0,3],[7,0],[1,11],[11,17],[14,8]],[[2,1],[2,17],[12,4],[14,16]],
    [[0,8],[7,0],[14,8],[7,14],[2,7]],[[0,0],[14,4],[5,8],[8,17],[1,14]],
    [[2,16],[6,2],[12,11],[0,9]],[[0,0],[4,7],[13,0],[10,12],[1,17]],
    [[0,8],[6,1],[6,17],[13,6]],[[0,4],[8,8],[14,1],[7,16],[2,12]]
  ];
  g.lineWidth=2.8;
  for(let row=0;row<26;row++){
    const y=row*33-421;
    for(let x=-332;x<326;x+=24+Math.floor(random()*5)){
      if(Math.hypot(x+8,(y+10)*1.24)<188 || random()>.95)continue;
      g.save();g.translate(x,y+random()*2);
      g.scale(1.06,1.18);line(marks[Math.floor(random()*marks.length)]);
      if(random()>.64)line([[4,20],[13,19]]);
      g.restore();
    }
  }
  const src=g.getImageData(0,0,size,size).data;
  const buf=new Uint8Array(src.length);
  for(let i=0;i<src.length;i+=4){
    const a=src[i], rough=random()-.5;
    buf[i]=a;
    buf[i+1]=128+((src[i-4]??a)-(src[i+4]??a))*.48+rough*7;
    buf[i+2]=128+((src[i-4*size]??a)-(src[i+4*size]??a))*.48+rough*13;
    buf[i+3]=128+rough*190;
  }
  return buf;
}

function modelData(){
  const data=[];
  function quad(a,b,c,d){data.push(...a,...b,...c,...a,...c,...d)}
  const pi=Math.PI;
  function leaf(y,top,base,j){
    const w=1.28+Math.sin(j*12)*.006, l=1.58+Math.sin(j*5)*.008;
    const half=(top || base) ? .038 : .021;
    const bevel=(top || base) ? .018 : .011;
    const profiles=[];
    for(const offset of [half-bevel,-half+bevel]){
      const sign=Math.sign(offset);
      const seg=[];
      for(let a=0;a<=3;a++){
        const r=a*pi/6;
        seg.push([offset+sign*bevel*Math.sin(r),bevel*(1-Math.cos(r)),Math.cos(r),sign*Math.sin(r)]);
      }
      profiles.push(...(sign>0?seg.reverse():seg));
    }
    const loops=profiles.map(([h,inset,horiz,vert])=>{
      const points=[];
      for(let k=0;k<4;k++){
        const cx=(k===0||k===3?1:-1)*(w-.081),cz=(k<2?1:-1)*(l-.081);
        for(let m=0;m<=7;m++){
          const a=(k+m/7)*pi/2,u=Math.cos(a),v=Math.sin(a);
          points.push([cx+u*(.081-inset),y+h,cz+v*(.081-inset),u*horiz,vert,v*horiz,0]);
        }
      }
      return points;
    });
    loops.forEach((p,k)=>{
      const last=k===loops.length-1;
      for(let i=0;i<p.length;i++){
        const next=(i+1)%p.length;
        if(!last)quad(p[i],p[next],loops[k+1][next],loops[k+1][i]);
        if((!k&&top)||(last&&base)){
          const mat=1;
          data.push(0,p[i][1],0,0,last?-1:1,0,mat,...p[i].slice(0,6),mat,...p[next].slice(0,6),mat);
        }
      }
    });
  }
  for(let j=0;j<13;j++){
    leaf((j-6)*.053+(j===12 ? .016 : j===0 ? -.016 : 0),j===12,j===0,j);
  }
  // A dark inner block fills the gaps between beveled leaves.
  const row=[[-1.254,-1.554],[-1.254,1.554],[1.254,1.554],[1.254,-1.554]];
  row.forEach(([x,z],i)=>{
    const [u,v]=row[(i+1)%4];
    const point=(a,b,y)=>[a,y,b,(x+u)/2.508,0,(z+v)/3.108,3];
    quad(point(x,z,-.332),point(u,v,-.332),point(u,v,.332),point(x,z,.332));
  });
  // Elliptical binding rings pass through the holes in all leaves.
  for(const z of [-1.05,0,1.05]){
    function point(i,j){
      const a=2*pi*i/96,b=2*pi*j/20;
      const x=Math.cos(a), y=Math.sin(a), u=Math.cos(b),v=Math.sin(b);
      return [-1.26+(.462+.052*u)*x,(.628+.052*u)*y,z+.052*v,x*u,y*u,v,2];
    }
    for(let i=0;i<96;i++)for(let j=0;j<20;j++)
      quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1));
  }
  return new Float32Array(data);
}

// A software rasterizer for browsers without WebGL. The geometry, engraving,
// camera, projection and controls are shared with the GPU version.
function softwareSurface(canvas) {
  const ctx=canvas.getContext('2d');
  if(!ctx) throw new Error('Canvas unavailable');
  const mesh=modelData(), relief=engravedSurface();
  const projected=new Float32Array(mesh.length);
  let image, depth;
  function resize(){
    image=ctx.createImageData(canvas.width,canvas.height);
    depth=new Float32Array(canvas.width*canvas.height);
  }
  function render(yaw,pitch,scale){
    const w=image.width,h=image.height,pixels=image.data;
    depth.fill(0);pixels.fill(0);
    const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch);
    const f=scale*h*.5, v=projected;
    // Project vertices and light the bevels in world space.
    for(let i=0;i<mesh.length;i+=7){
      const x=mesh[i], y=mesh[i+1], z=mesh[i+2];
      const u=c*x+s*z, r=c*z-s*x;
      const down=b*r-a*y, inv=1/(8-b*y-a*r);
      v[i]=w*.5+u*f*inv;
      v[i+1]=h*.5+down*f*inv;
      v[i+2]=inv;
      const nx=c*mesh[i+3]+s*mesh[i+5], nz0=c*mesh[i+5]-s*mesh[i+3];
      const ny=a*mesh[i+4]-b*nz0, nz=b*mesh[i+4]+a*nz0;
      const dot=(nz+inv*(ny*down-nx*u))/Math.sqrt(1+inv*inv*(u*u+down*down));
      const rx=2*dot*nx+u*inv, ry=2*dot*ny-down*inv;
      const band=Math.max(0,1-Math.abs(.43-rx*.35-ry)*2.5);
      const key=Math.max(0,ny*.68+nz*.53-nx*.52);
      let light=.22+key*.31+.29*(.5+.5*Math.sin(rx*7+ry*3))+.23*band+band**7*.52;
      if(mesh[i+6]===0)light*=.58+.25*Math.cos(y*122);
      if(mesh[i+6]===3)light=.07;
      v[i+3]=light;
      v[i+4]=(x/2.56+.5)*1023*inv;
      v[i+5]=(z/3.16+.5)*1023*inv;
      v[i+6]=mesh[i+6];
    }
    // Rasterize with an inverse-depth buffer and perspective-correct UVs.
    for(let i=0;i<v.length;i+=21){
      const j=i+7,k=i+14;
      const ax=v[i],ay=v[i+1],bx=v[j],by=v[j+1],cx=v[k],cy=v[k+1];
      const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
      if(Math.abs(det)<.005)continue;
      const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx)));
      const x1=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)));
      const y0=Math.max(0,Math.floor(Math.min(ay,by,cy)));
      const y1=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));
      const dx=(by-cy)/det,dy=(cx-bx)/det,ex=(cy-ay)/det,ey=(ax-cx)/det;
      const cover=v[i+6]===1;
      for(let y=y0;y<=y1;y++){
        let q=(x0+.5-cx)*dx+(y+.5-cy)*dy, t=(x0+.5-cx)*ex+(y+.5-cy)*ey;
        for(let x=x0;x<=x1;x++,q+=dx,t+=ex){
          if(q<-.00001||t<-.00001||q+t>1.00001)continue;
          const m=1-q-t,p=y*w+x;
          const d=q*v[i+2]+t*v[j+2]+m*v[k+2];
          if(d<=depth[p])continue;
          let l=q*v[i+3]+t*v[j+3]+m*v[k+3];
          if(cover){
            const u=(q*v[i+4]+t*v[j+4]+m*v[k+4])/d;
            const r=(q*v[i+5]+t*v[j+5]+m*v[k+5])/d;
            if(u<200){
              const tx=u-160,ty=r%340-171.5;
              const radius=tx*tx+ty*ty;
              if(radius<850)continue;
              if(radius<2750)l*=.4+.6*(radius-850)/1900;
            }
            const sample=((r|0)*1024+(u|0))*4;
            const grain=(relief[sample+3]-128)*.00023;
            const detail=(relief[sample]+relief[sample+4]+relief[sample+4096]+relief[sample+4100])*0.25;
            l=(l+grain)*(.42+.58*detail/255)+(relief[sample+2]-128)*.00085;
          }
          depth[p]=d;
          const offset=p*4;
          pixels[offset]=Math.min(255,48+245*l);
          pixels[offset+1]=Math.min(250,20+202*l);
          pixels[offset+2]=13+99*l+Math.max(0,l-.86)*143;
          pixels[offset+3]=255;
        }
      }
    }
    ctx.putImageData(image,0,0);
  }
  return {resize,render,maxSide:980};
}

function hardwareSurface(gl){
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const data=modelData(), count=data.length/7;
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  for(const [name,len,offset] of [['pos',3,0],['normal',3,12],['part',1,24]]){
    const p=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p,len,gl.FLOAT,false,28,offset);
  }
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1024,1024,0,gl.RGBA,gl.UNSIGNED_BYTE,engravedSurface());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.enable(gl.DEPTH_TEST);
  const angle=gl.getUniformLocation(program,'angle'), projection=gl.getUniformLocation(program,'projection');
  return {
    maxSide:1440,
    resize(){gl.viewport(0,0,gl.canvas.width,gl.canvas.height)},
    render(yaw,pitch,s){
      const ratio=gl.canvas.width/gl.canvas.height;
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(angle,yaw,pitch);
      gl.uniform2f(projection,s/ratio,s);
      gl.drawArrays(gl.TRIANGLES,0,count);
    }
  };
}

export function createViewer(canvas,dialog,onLost) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,powerPreference:'low-power'});
  const surface=gl ? hardwareSurface(gl) : softwareSurface(canvas);
  const get=id=>dialog.querySelector('#'+id);
  const touches=new Map();
  let yaw,pitch,scale,spin=false,id=0,stamp=0,active=false;
  function schedule(){if(!id&&active&&!document.hidden)id=requestAnimationFrame(draw)}
  function auto(value){spin=value;get('turn').setAttribute('aria-pressed',String(value));stamp=0;schedule()}
  function reset(){yaw=-.54;pitch=.77;scale=1;auto(false)}
  function resize(){
    if(!active)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const d=Math.min(gl?devicePixelRatio:Math.max(1.5,devicePixelRatio),2,surface.maxSide/Math.max(w,h,1));
    canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));
    surface.resize();schedule();
  }
  function draw(time){
    id=0;
    if(!active)return;
    if(spin){
      if(stamp)yaw+=Math.min(time-stamp,50)*.00044;
      stamp=time;schedule();
    }
    const ratio=canvas.width/canvas.height;
    const s=3.32*scale*Math.min(1,ratio);
    surface.render(yaw,pitch,s);
  }
  function zoom(factor){
    scale=Math.min(2.45,Math.max(.68,scale*factor));
    get('less').disabled=scale<=.68;get('more').disabled=scale>=2.45;schedule();
  }
  function distance(){
    const [p,q]=touches.values();return Math.max(1,Math.hypot(p.x-q.x,p.y-q.y));
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||touches.size>=2)return;
    canvas.setPointerCapture(e.pointerId);auto(false);
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  };
  canvas.onpointermove=e=>{
    const old=touches.get(e.pointerId);
    if(!old)return;
    const dist=touches.size>1?distance():0;
    touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(dist)zoom(distance()/dist);
    else {yaw+=(e.clientX-old.x)*.012;pitch+=(e.clientY-old.y)*.012;schedule()}
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>touches.delete(e.pointerId);
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*.1))};
  dialog.addEventListener('keydown',e=>{
    if(!active||!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp','+','=','-','Home'].includes(e.key))return;
    e.preventDefault();auto(false);
    if(e.key==='Home')get('reset').click();
    else if(e.key.length===1)zoom(e.key==='-'?.85:1.18);
    else if(e.key==='ArrowRight'||e.key==='ArrowLeft')yaw+=e.key==='ArrowRight'?.18:-.18;
    else pitch+=e.key==='ArrowUp'?-.18:.18;
  });
  get('reset').onclick=()=>{reset();zoom(1)};
  get('flip').onclick=()=>{auto(false);pitch+=Math.PI};
  get('more').onclick=()=>zoom(1.2);
  get('less').onclick=()=>zoom(1/1.2);
  get('turn').onclick=()=>auto(!spin);
  new ResizeObserver(resize).observe(canvas);
  document.addEventListener('visibilitychange',()=>{stamp=0;schedule()});
  function stop(){active=false;spin=false;touches.clear();cancelAnimationFrame(id);id=0}
  canvas.addEventListener('webglcontextlost',()=>{stop();onLost()});
  return {stop,open(){
    if(gl?.isContextLost())return onLost();
    active=true;reset();resize();zoom(1);
  }};
}
