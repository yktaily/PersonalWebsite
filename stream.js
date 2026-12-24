// The drawing runs off the UI thread. Readouts and input stay in the document.
self.onmessage = ({data:{canvas}}) => {
  const gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false});
  if (!gl) return;
  // A trefoil centreline with a moving bundle of extruded, fluted streams.
  const vertex = `
  precision highp float;
  attribute vec2 uv;
  uniform vec4 turn;
  uniform float time;
  varying vec3 normal;
  varying vec3 pos;
  varying vec2 st;
  mat2 rotate(float angle){
    float c=cos(angle),s=sin(angle);return mat2(c,s,-s,c);
  }
  vec3 path(float u){
    return vec3(sin(u)+2.*sin(2.*u),cos(u)-2.*cos(2.*u),1.14*sin(3.*u));
  }
  vec3 orient(vec3 q){
    q.xy=rotate(turn.x)*q.xy;
    q.yz=rotate(turn.y)*q.yz;
    q.xz=rotate(turn.z)*q.xz;
    return q;
  }
  void main(){
    float u=uv.x,v=uv.y;
    vec3 tangent=normalize(path(u+.002)-path(u-.002));
    vec3 side=normalize(cross(tangent,vec3(0.,0.,1.)));
    vec3 axis=cross(side,tangent);
    float a=v+u*2.+.17*sin(u*3.+time);
    vec3 n=side*cos(a)+axis*sin(a);
    float r=.69+.10*cos(u*3.-time)+.035*sin(28.*v);
    vec3 p=path(u)+n*(r+turn.w*(.5+.46*cos(v*11.+u*2.)));
    normal=orient(n);
    pos=orient(p);
    st=uv;
    gl_Position=vec4(pos.xy/3.98,-pos.z*.15,1.);
  }`;
  const fragment=`
  precision highp float;
  varying vec3 normal;
  varying vec3 pos;
  varying vec2 st;
  uniform float time;
  uniform vec4 turn;
  void main(){
    float f=st.y*28.;
    if(turn.w>.03 && sin(f)<min(.34,turn.w*2.-1.)) discard;
    vec3 n=normalize(normal);
    vec3 side=normalize(cross(n,vec3(.11,.01,1.)));
    n=normalize(n+side*cos(f)*.205);
    vec3 eye=vec3(0.,0.,1.);
    vec3 ref=reflect(-eye,n);
    float facing=abs(n.z);
    float rim=pow(1.-facing,2.);
    float diffuse=.5+.5*dot(n,normalize(vec3(-.55,.96,.35)));
    vec3 c=mix(vec3(.008,.025,.21), vec3(.045,.245,1.),diffuse);
    float line=pow(max(0.,sin(f)*.5+.5),3.);
    c*=.74+.35*line;
    c+=vec3(.025,.14,.32)*smoothstep(.1,.9,ref.y);
    float sky=exp(-pow(abs(ref.y-.52)*5.,2.));
    float lamp=exp(-pow(abs(ref.x+.45)*9.,2.));
    float strip=exp(-pow(abs(ref.y+.63)*14.,2.));
    float gloss=pow(max(0.,dot(n,normalize(vec3(-.37,.7,.61)))),12.);
    float flow=pow(.5+.5*cos(st.x*3.+st.y*.0-time*1.75),5.);
    c+=vec3(.5,.7,1.)*(sky*.63+lamp*.32+strip*.48+gloss*.84+rim*.62);
    c=mix(c,vec3(.08,.89,.85),.76*flow*line*smoothstep(-.2,.9,ref.x));
    c+=flow*vec3(.08,.14,.18);
    c*=.82+.18*smoothstep(-1.,.7,pos.z);
    gl_FragColor=vec4(c,1.);
  }`;
  const program=gl.createProgram();
  function attach(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) return false;
    gl.attachShader(program,shader);return true;
  }
  if(!attach(gl.VERTEX_SHADER,vertex)||!attach(gl.FRAGMENT_SHADER,fragment)) return;
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const points=[],indices=[],U=196,V=168;
  for(let i=0;i<=U;i++){
    for(let j=0;j<=V;j++){
      points.push(i/U*2*Math.PI,j/V*2*Math.PI);
      const k=i*(V+1)+j;
      if(i<U&&j<V)indices.push(k,k+1,k+V+1,k+1,k+V+2,k+V+1);
    }
  }
  function upload(type,data){
    gl.bindBuffer(type,gl.createBuffer());gl.bufferData(type,data,gl.STATIC_DRAW);
  }
  upload(gl.ARRAY_BUFFER,new Float32Array(points));
  upload(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices));
  const uv=gl.getAttribLocation(program,'uv');
  gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,0,0);
  gl.enable(gl.DEPTH_TEST);
  const turn=gl.getUniformLocation(program,'turn'),time=gl.getUniformLocation(program,'time');
  let elapsed=0, x=0, y=0;
  canvas.addEventListener('webglcontextlost',()=>postMessage('fallback'));
  self.onmessage=({data:{size,scroll,dx,dy,dt,reduced}})=>{
    elapsed+=dt;
    if(canvas.width!==size)canvas.width=canvas.height=size;
    gl.viewport(0,0,size,size);

    const intro=reduced?0:Math.max(0,1-elapsed/1.65)**3;
    x+=.09*(dx-x);y+=.09*(dy-y);
    gl.uniform4f(turn,.31+.15*Math.sin(elapsed*.52)+scroll*1.27-intro*.35,
      -.3+.24*Math.sin(elapsed*.65)+y*.71+scroll*.72,
      .19+.32*Math.sin(elapsed*.4)+x*.86, .47*intro+.55*scroll);
    gl.uniform1f(time,elapsed);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    postMessage('frame');
  };
  postMessage('ready');
};
