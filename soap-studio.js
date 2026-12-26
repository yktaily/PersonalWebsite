// Portfolio illustration. None of the geometry is CAD, a recipe or a process model.
(() => {
  const id=s=>document.getElementById(s);
  const root=id('make'), tile=id('bar-preview'), bench=id('workbench');
  if(!root||!tile||!bench)return;
  const scents=['Vanilla','Lavender','Citrus','Cedarwood','Smoked vanilla + vintage oak'];
  const moulds=['Rectangle','Circle','Hexagon','Snowflake'];
  const palette=[['Cream','#fff0ca'],['Apricot','#f69a66'],['Rose','#ec94a1'],['Lilac','#b1a0e0'],['Lagoon','#79bfc7'],['Sage','#95b294']];
  const tau=Math.PI*2, clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const gradient=(c,x,y,a,b,...stops)=>{
    const g=c.createLinearGradient(x,y,a,b);
    stops.forEach((s,i)=>Array.isArray(s)?g.addColorStop(...s):g.addColorStop(i/(stops.length-1),s));
    return g;
  };
  function oval(c,x,y,w,h,fill,stroke,width=1){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function shadow(c,x,y,w,h,alpha=.27){
    c.save();c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba(65,36,15,'+alpha+')');g.addColorStop(1,'rgba(65,36,15,0)');
    oval(c,0,0,1,1,g);c.restore();
  }
  function outline(i){
    const points=[];
    const add=(x,y)=>points.push([x,y]);
    if(i===0){
      for(let j=0;j<4;j++)for(let k=0;k<=10;k++){
        const a=(j+k/10)*Math.PI/2;
        add((j===0||j===3?.92:-.92)+.2*Math.cos(a),(j<2?.54:-.54)+.2*Math.sin(a));
      }
    }else{
      if(i===2){
        for(let side=0;side<6;side++)for(let k=0;k<=10;k++){
          const a=tau*side/6,b=a+(k/10-.5)*tau/6;
          add(.87*Math.cos(a)+.18*Math.cos(b),.87*Math.sin(a)+.18*Math.sin(b));
        }
        return points;
      }
      const n=i===3?324:100;
      for(let k=0;k<n;k++){
        const a=tau*k/n;
        const r=i===3 ? .84+.17*Math.cos(6*a)-.034*Math.cos(12*a)+.014*Math.cos(36*a) : .94;
        add(r*Math.cos(a),r*Math.sin(a));
      }
    }
    return points;
  }
  const shapes=moulds.map((_,i)=>outline(i));
  // Silicone has a simpler six-lobed rim. The shallow fluting is on the cast.
  const cavities=shapes.slice();
  cavities[3]=Array.from({length:192},(_,i)=>{
    const a=tau*i/192,r=.865+.15*Math.cos(6*a)-.025*Math.cos(12*a);
    return [r*Math.cos(a),r*Math.sin(a)];
  });
  // Liquid fronts need samples along straight walls as well as at corners.
  const fronts=cavities.map(path=>path.flatMap(([x,y],i)=>{
    const [a,b]=path[(i+1)%path.length];
    const n=Math.ceil(Math.hypot(a-x,b-y)*30);
    return Array.from({length:n},(_,j)=>[x+(a-x)*j/n,y+(b-y)*j/n]);
  }));

  // One bounded, offscreen WebGL surface serves the tile, mould selectors and bar.
  // A software projection is immediately available while the module loads.
  let model, loading=false;
  function studio(T){
    const gl=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
    gl.setSize(720,720,false);
    gl.domElement.addEventListener('webglcontextlost',()=>{model=null;redraw()});
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.55,1.55,1.55,-1.55,.1,20);
    camera.position.z=5;
    const key=new T.DirectionalLight(0xfff9f1,2.27),rim=new T.DirectionalLight(0xfff9f3,2.55);
    key.position.set(-4,6,4);rim.position.set(2,3,-4);
    gl.shadowMap.enabled=true;
    gl.shadowMap.type=T.PCFSoftShadowMap;
    key.castShadow=true;
    Object.assign(key.shadow.camera,{left:-1.9,right:1.9,top:1.9,bottom:-1.9,near:1,far:14});
    key.shadow.mapSize.set(768,768);key.shadow.normalBias=.009;key.shadow.bias=-.0004;
    scene.add(key,rim,new T.HemisphereLight(0xffffff,0xe7d6cf,1.61));
    // Fine pores and mottled wax, generated deterministically in object coordinates.
    const grain=document.createElement('canvas');grain.width=grain.height=512;
    const ctx=grain.getContext('2d'),img=ctx.createImageData(512,512);
    let seed=43;
    for(let i=0;i<img.data.length;i+=4){
      seed=seed*16807%2147483647;
      const u=seed/2147483647;
      const x=(i/4%512)*tau/512,y=Math.floor(i/2048)*tau/512;
      const fleck=Math.sin(x*4+Math.sin(3*y)*1.8+Math.sin(y*4+x));
      const vein=Math.cos(y*5+fleck*2+Math.cos(3*x-y));
      const cloud=Math.sin(x*12+8*y+vein*3)*Math.cos(y*10-2*x+fleck);
      const noise=216+30*u+7*fleck+6*vein+6*cloud-(u<.012?92:0);
      img.data.set([noise,noise,noise,255],i);
    }
    ctx.putImageData(img,0,0);
    for(let n=0;n<1130;n++){
      seed=seed*16807%2147483647;
      const x=seed%512,y=(seed>>10)%512;
      const r=seed%7*.25+.53;
      oval(ctx,x,y,r,r,'#854a1946');
      oval(ctx,x,y+r,r,.67,'#fffb');
    }
    const map=new T.CanvasTexture(grain);
    map.repeat.set(.51,.51);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    const wax=new T.MeshStandardMaterial({roughness:.65,map,bumpMap:map,bumpScale:.012});
    const milk=new T.MeshStandardMaterial({color:0xcbbfb5,roughness:.33});
    const well=new T.MeshStandardMaterial({color:0xaa998b,roughness:.7});
    const lift=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.002,roughness:.61});
    function mesh(parent,geo,mat,x=0,y=0,z=0){
      const part=new T.Mesh(geo,mat);part.castShadow=part.receiveShadow=true;part.position.set(x,y,z);parent.add(part);return part;
    }
    const bead=new T.SphereGeometry(1,18,12);
    function relief(top,i){
      function line(x,y,r,w,a=0,z=.316,h=.025){
        const m=mesh(top,bead,lift,x,y,z);m.scale.set(r,w,h);m.rotation.z=a;
      }
      if(i===3){
        // Six radial arms, fluted sides and raised centre inferred from the team photographs.
        line(0,0,.255,.255,0,.32,.075);
        for(let j=0;j<6;j++){
          const a=j*tau/6,u=Math.cos(a),v=Math.sin(a);
          line(.51*u,.51*v,.37,.049,a,.325,.045);
          for(const s of [-1,1])for(const d of [.36,.56,.72]){
            line(d*u-.085*s*v,d*v+.085*s*u,.155,.038,a+s*.68,.32,.039);
          }
          line(.86*u,.86*v,.06,.06,a,.323,.04);
          const t=a+tau/12;line(.33*Math.cos(t),.33*Math.sin(t),.12,.056,t,.33,.043);
        }
      }else{
        // An original pressed botanical motif for the three creative moulds.
        line(0,0,.42,.014,1.12);
        for(let k=-2;k<=2;k++){
          const a=k*.135;
          line(a*.48-.094,a+.01,.142,.048,-.4);
          line(a*.48+.098,a-.009,.126,.046,.78);
        }
        line(.195,.39,.104,.043,1.15);
      }
    }
    // Sweep a rounded cross section around a contour. Shared vertices give the
    // flutes soft continuous normals without the spikes of an offset polygon.
    function rings(i,profile,points=shapes[i]){
      const vertices=[],uv=[],index=[],n=points.length;
      profile.forEach(([k,z],row)=>{
        points.forEach(([x,y],j)=>{
          const a=row*n+j,b=row*n+(j+1)%n;
          vertices.push(x*k,y*k,z);
          uv.push(x*k+z*.55,y*k+z*.51);
          if(row)index.push(a-n,b-n,b,a-n,b,a);
        });
      });
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setIndex(index);geo.computeVertexNormals();
      return geo;
    }
    function disc(i,k,z,points=shapes[i]){
      const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x*k,y*k)));
      return new T.ShapeGeometry(shape).translate(0,0,z);
    }
    const stocks=[];
    function stock(i){
      if(stocks[i])return stocks[i];
      const body=new T.Group(),tray=new T.Group();
      const side=[[.002,-.32],[.84,-.32],[.913,-.314],[.965,-.289],[.995,-.24],[1,-.17],[1,.17],[.995,.24],[.965,.289],[.913,.314],[.84,.32],[.002,.32]];
      const geo=rings(i,side);
      const pos=geo.attributes.position;
      for(let n=0;n<pos.count;n++){
        const x=pos.getX(n),y=pos.getY(n),z=pos.getZ(n);
        pos.setXYZ(n,x+.005*Math.sin(13*y+4*z),y+.003*Math.cos(20*x-6*z),z+.004*Math.sin(15*x-12*y));
      }
      mesh(body,geo,wax);mesh(body,disc(i,.012,.32),wax);
      relief(body,i);
      if(i===3)body.scale.z=.71;
      mesh(tray,rings(i,[[1,-.35],[1.13,-.35],[1.17,-.32],[1.18,-.25],[1.21,.18],[1.203,.215],[1.185,.238],[1.15,.245],[1.074,.245],[1.04,.238],[1.024,.215],[1.02,.19],[1,-.19],[.985,-.245],[.94,-.263]],cavities[i]),milk);
      mesh(tray,disc(i,1,-.262,cavities[i]),well);
      const fill=mesh(tray,disc(i,1.009,0,cavities[i]),wax);
      return stocks[i]={body,tray,fill};
    }
    const renderBar=(c,idx,colour,x,y,size,pitch,yaw,roll,tray,amount)=>{
      const parts=stock(idx),obj=tray?parts.tray:parts.body;
      wax.color.set(colour);lift.color.set(colour).multiplyScalar(1.08);
      parts.fill.visible=amount>0;parts.fill.position.z=-.25+.46*amount;
      obj.position.set(0,0,0);if(tray)obj.scale.setScalar(1);
      obj.rotation.set(pitch,yaw,roll,'XYZ');
      scene.add(obj);
      gl.render(scene,camera);
      scene.remove(obj);
      c.drawImage(gl.domElement,x-size/2,y-size/2,size,size);
    };
    // A tilted glass, a moving free surface and a curved falling jet. These
    // shapes and optical effects are art direction, not a physical solver.
    const space=new T.Scene(),world=new T.Group(),cup=new T.Group(),pivot=new T.Group();
    const lens=new T.OrthographicCamera(-2.6,2.6,2.6,-2.6,.1,24);
    lens.position.z=10;
    space.add(world);world.add(pivot);pivot.add(cup);
    const sun=key.clone();sun.position.set(-3,5,4);
    space.add(sun,rim.clone(),new T.HemisphereLight(0xfffbfa,0xe6d4c1,1.46));
    const uniforms={};
    for(const k of ['time','colour','angle','spread','mixed','energy','height','slope','empty','impact','spout','end','opening']){
      uniforms[k]={value:0};
    }
    uniforms.colour.value=new T.Color();
    const shared=`
      uniform vec3 colour;
      uniform float time,angle,spread,mixed,energy,height,slope,empty,impact,end,opening;
      uniform vec3 spout;
      varying vec3 P,N,V;
    `;
    const light=`
      float gleam(vec3 n,vec3 l,float exponent){
        return pow(max(0.,dot(n,normalize(l))),exponent);
      }
      float bell(float x){return exp(-x*x);}
      float panel(float x,float a,float w){
        return 1.-smoothstep(w*.78,w,abs(x-a));
      }
      vec3 lit(vec3 dye,vec3 n){
        vec3 l=normalize(vec3(-.68,.84,.46));
        float fres=pow(1.-abs(n.z),3.);
        float studio=gleam(n,vec3(-.38,.56,1.),85.)+.6*gleam(n,vec3(.7,.18,.65),80.);
        return dye*(.76+.26*dot(l,n))+.23*fres+.32*studio;
      }
    `;
    function material(deform,fragment,glass=false){
      return new T.ShaderMaterial({uniforms,transparent:glass,depthWrite:!glass,side:T.DoubleSide,
        vertexShader:shared+`
          void main(){
            vec3 p=position;
            ${deform}
            P=p;N=normalMatrix*normal;
            V=(modelViewMatrix*vec4(p,1.)).xyz;
            gl_Position=projectionMatrix*vec4(V,1.);
          }`,
        fragmentShader:shared+light+`
          void main(){
            vec3 n=normalize(cross(dFdx(V),dFdy(V)));
            ${fragment}
          }`
      });
    }
    const glass=material('',`
      n=normalize(N);
      vec3 r=reflect(vec3(0.,0.,-1.),n);
      float f=pow(1.-abs(n.z),2.);
      float u=atan(r.x,r.z);
      float strip=panel(u,-1.28,.18)+.54*panel(u,-.95,.036)+.82*panel(u,2.04,.08);
      strip*=smoothstep(-1.35,-.98,P.y)*(1.-smoothstep(1.02,1.31,P.y));
      float cap=smoothstep(1.295,1.37,P.y)+1.-smoothstep(-1.37,-1.19,P.y);
      float b=bell((u+1.75)*2.)+.55*bell((u-1.32)*2.5);
      float dark=panel(u,2.56,.38)+.5*panel(u,-2.35,.19);
      float bright=clamp(.56+b*.33+strip-.6*dark+.38*cos(n.y*18.+n.x*3.)*cap,0.,1.);
      vec3 rgb=mix(vec3(.24,.20,.18),vec3(1.,1.,.99),bright);
      float alpha=.035+.42*f+.51*strip+.13*b+.18*dark+.48*cap;
      gl_FragColor=vec4(rgb,clamp(alpha*(gl_FrontFacing?1.:.44),.01,.94));
    `,true);
    const profile=[[.01,-1.45],[1.24,-1.45],[1.35,-1.44],[1.41,-1.39],[1.43,-1.31],[1.54,1.31],[1.541,1.35],[1.526,1.382],[1.50,1.398],[1.472,1.388],[1.461,1.36],[1.46,1.33],[1.36,-1.15],[1.335,-1.22],[1.25,-1.26],[.01,-1.26]];
    const shell=mesh(cup,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),128),glass);
    shell.castShadow=false;
    const fluid=material(`
      float a=atan(p.z,p.x),r=length(p.xz);
      // Intersect the world-level plane with the tapered wall. In cup
      // coordinates y - tan(tilt)*x = height and x = x0*(.969+.027*y).
      float h=clamp((height+.969*slope*p.x)/(1.-.027*slope*p.x),-1.26,1.34);
      float churn=energy*(.12*r-.35*exp(-3.*r*r)+.036*r*sin(a+5.*r-angle*2.));
      float rip=.085*impact*sin(26.*r-time*17.)*exp(-1.45*r);
      float foam=.045*smoothstep(1.27,1.44,r);
      float top=h+churn+rip+foam+.014*sin(p.x*4.+time)*cos(p.z*5.-time*.65);
      if(slope>0.)top=h;
      p.y=mix(-1.26,top,position.y);
      p.xz*=.969+.027*p.y;
    `,`
      float r=length(P.xz);
      // Warp Cartesian pigment fields rather than repeating angular wedges.
      float twist=angle*(1.45-.57*r)+time*.19+2.8*spread*exp(-1.8*r*r);
      vec2 q=mat2(cos(twist),-sin(twist),sin(twist),cos(twist))*P.xz;
      q+=.15*vec2(sin(3.6*q.y+time*.31+P.y*2.),cos(4.7*q.x-time*.44));
      q+=.09*vec2(sin(7.1*q.y+q.x*2.),sin(6.8*q.x+q.y*3.));
      float wave=sin(q.x*6.8+q.y*3.7+P.y*4.+sin(q.y*7.-P.y*2.+time*.28));
      float vein=sin(q.y*16.+wave*3.+q.x*4.+P.y*3.);
      float marbling=.24+.59*smoothstep(-.72,.64,wave)+.16*vein;
      float pigment=spread*mix(marbling,1.,mixed);
      pigment*=mix(smoothstep(-.52,.12,spread*1.63-r+P.y*.63+wave*.27),1.,mixed);
      // Through the side wall fine colour variations diffuse with depth.
      float depth=clamp(-P.y*.7,0.,1.);
      vec3 d=vec3(q.x,P.y,q.y);
      float cloud=sin(2.4*d.x+sin(3.6*d.y+time*.42)+1.4*d.z);
      cloud+=.6*cos(3.85*d.z+2.8*d.y+time*.27+sin(d.x*3.));
      cloud+=.25*sin(6.8*d.x-4.8*d.z+time*.38+2.*sin(d.y*2.));
      float fog=.61+.24*cloud;
      float haze=spread*mix(fog*(1.-depth*.4),1.,mixed);
      pigment=mix(haze,pigment,smoothstep(.12,.8,abs(N.y)));
      vec3 base=mix(vec3(1.,.955,.864),colour,pigment);
      float top=smoothstep(.3,.84,abs(N.y));
      if(slope>.02 && P.y< -1.248)discard;
      vec3 norm=normalize(mix(normalize(N),n,top));
      vec3 rgb=lit(base,norm)+.036;
      rgb+=top*(.07*gleam(norm,vec3(-.2,1.,.55),36.)+.035*wave*spread*(1.-mixed));
      rgb-=.12*smoothstep(.75,1.3,-P.y);
      if(slope>.0){
        float below=(height+slope*P.x-P.y)/sqrt(1.+slope*slope);
        float shine=bell((below-.012)*58.);
        rgb=mix(colour*.84+vec3(.035),colour*.99+vec3(.105),top);
        rgb+=.16*shine-.075*smoothstep(.1,1.65,below);
      }
      gl_FragColor=vec4(rgb,1.);
    `);
    // The top has radial subdivisions to support the moving depression and ripples.
    const rings2=[[.001,0],[1.44,0],[1.44,1]];
    for(let j=63;j>=0;j--)rings2.push([Math.max(.001,1.44*j/64),1]);
    const pool=mesh(cup,new T.LatheGeometry(rings2.map(p=>new T.Vector2(...p)),100),fluid);
    pool.castShadow=false;
    const pearl=new T.MeshPhysicalMaterial({color:0xfffaf4,roughness:.1,clearcoat:1,transparent:true,opacity:.58});
    const foam=new T.InstancedMesh(new T.SphereGeometry(1,10,8),pearl,90);
    const temp=new T.Object3D();cup.add(foam);
    const dropMat=new T.MeshPhysicalMaterial({roughness:.14,clearcoat:1});
    const drops=[0,1,2].map(()=>mesh(cup,bead,dropMat));
    const jet=material(`
      float s=position.y;
      float radius=(.081+.073*pow(1.-s,5.)+.033*pow(s,8.))*opening;
      p.xz*=radius*(1.+.065*sin(time*16.-s*17.));
      p.y=mix(spout.y,end,s);
      p.x+=spout.x*(1.-s)+.195*sin(2.75*s)+.024*sin(s*6.-time*7.);
      p.z+=.036*sin(s*4.+time*5.);
    `,`
      float edge=abs(n.x);
      vec3 sheen=vec3(.37)*bell((n.x+.53)*12.)+.23*pow(edge,6.);
      gl_FragColor=vec4(lit(colour,n)+sheen+.08,1.);
    `);
    const ribbon=mesh(world,new T.CylinderGeometry(1,1,1,40,56,true).translate(0,.5,0),jet);
    ribbon.frustumCulled=false;ribbon.castShadow=false;
    const surface=material(`
      float r=length(p.xy-vec2(.047,0.));
      float impactHill=.17*exp(-27.*r*r)+.051*sin(r*22.-time*13.)*exp(-r*1.65);
      impactHill+=.021*cos(p.x*6.+p.y*9.+time*5.)*sin(p.y*11.-time*5.);
      impactHill+=.038*exp(-90.*(r-.29)*(r-.29));
      p.xy=mix(normalize(p.xy)*uv.y*.66,p.xy,1.-empty);
      p.z+=impact*impactHill+.042*smoothstep(.86,1.,uv.y)-empty*.052*smoothstep(.80,1.,uv.y);
    `,`
      float r=length(P.xy-vec2(.047,0.));
      vec3 rgb=lit(colour,n)+.035+.32*gleam(n,vec3(-.16,.81,.74),102.);
      rgb+=.22*gleam(n,vec3(.42,.41,.79),74.);
      rgb+=.17*bell((n.x-.18)*18.)*smoothstep(.15,.9,n.y);
      rgb-=.085*exp(-r*4.);
      rgb+=.055*impact*sin(r*25.-time*19.)*exp(-1.4*r);
      gl_FragColor=vec4(rgb,1.);
    `);
    // Wet surface grows from the impact point before reaching the mould walls.
    function wet(i){
      const stockData=stock(i);
      if(!stockData.wet){
        const sections=Array.from({length:62},(_,j)=>[Math.max(.0001,j/61*1.013),0]);
        const geo=rings(i,sections,fronts[i]),uv=geo.attributes.uv;
        for(let j=0;j<uv.count;j++)uv.setY(j,Math.floor(j/fronts[i].length)/61);
        stockData.wet=mesh(stockData.tray,geo,surface);
        stockData.wet.castShadow=false;
      }
      return stockData.wet;
    }
    uniforms.spout.value=new T.Vector3();
    function put(values){for(const [k,v] of Object.entries(values))uniforms[k].value=v}
    renderBar.liquid=(c,colour,reduced)=>{
      const pour=stage==='pour',t=pour?(reduced?.48:age/3.7):0;
      const turn=smooth(t/.29),finish=smooth((t-.69)/.155),fill=smooth((t-.246)/.435);
      const release=smooth((t-.76)/.24),tilt=.88*turn+.60*fill-1.31*finish;
      const stream=smooth((t-.205)/.056)*(1-smooth((t-.605)/.097));
      const speed=reduced||pour?0:state.energy;
      const dye=stage==='colour'?(selection<0?0:reduced?1:smooth((age-.32)/.83)):1;
      const hue=uniforms.colour.value.set(colour).convertLinearToSRGB();
      // An initially horizontal surface reaches the lip, then drains as
      // the tilt increases. Do not refill the beaker as it lifts away.
      const slope=pour?Math.tan(Math.min(1.48,.88*turn+.60*fill)):0;
      const h=pour?Math.min(.06,1.34-1.446*slope):.06;
      put({time:clock,angle:state.angle,spread:dye,mixed:pour?1:state.mixed,
        energy:speed,height:h,slope,opening:stream,
        impact:pour?stream:stage==='colour'&&!reduced?Math.sin(dye*Math.PI):0});
      const pitch=pour?.58:.51;
      world.rotation.x=pitch;
      pivot.scale.setScalar(pour?.49:1.025);
      // Shallow sightline for the glass, steeper view into the receiving
      // mould. The shared pivot keeps the lip registered with the jet.
      pivot.rotation.set(pour ? .085-pitch : 0,0,-tilt,'XYZ');
      pivot.position.set(pour?-.13:0,pour?.76+finish*3:0,0);
      cup.position.set(pour?-1.51:0,pour?-1.365:0,0);
      cup.visible=t<.82;pool.visible=t<.70;
      foam.visible=!pour;
      for(let i=0;i<90&&!pour;i++){
        const r=.21+((i*47+i*i*11)%137)/117,a=i*3.74+Math.sin(i*37)*1.3+state.angle*(1.65-.44*r)+clock*.15;
        const y=h+speed*(.12*r-.37*Math.exp(-3*r*r)+.036*r*Math.sin(a+5*r-state.angle*2));
        temp.position.set(r*Math.cos(a),y-.01+.012*Math.sin(i+clock*1.6),r*Math.sin(a));
        temp.scale.setScalar(.009+.032*((i*37)%20)/20);temp.updateMatrix();foam.setMatrixAt(i,temp.matrix);
      }
      foam.instanceMatrix.needsUpdate=true;
      dropMat.color.set(colour);
      drops.forEach((d,i)=>{
        const f=clamp((age-.08*i)/.445);
        d.visible=!reduced&&stage==='colour'&&selection>=0&&f<1&&f>0;
        d.position.set((i-1)*.19,2.5-2.45*f*f,.04*i);d.scale.set(.091,.14,.091);
      });
      ribbon.visible=pour&&stream>.001;
      if(pour){
        const parts=stock(state.form),tray=parts.tray,liquid=wet(state.form);
        tray.rotation.set(-Math.PI/2,0,.14);
        tray.position.set(0,-1.26-release*3.5,0);tray.scale.setScalar(1.56);
        parts.fill.visible=false;
        uniforms.empty.value=1-smooth(fill/.34);
        liquid.visible=fill>0;
        liquid.scale.setScalar(.06+.94*smooth(fill/.34));
        liquid.position.z=-.246+fill*.434;
        uniforms.spout.value.copy(pivot.position);uniforms.spout.value.y-=.018;
        uniforms.end.value=.74-(2.47-.67*fill)*smooth((t-.205)/.052);
        world.add(tray);
        shadow(c,16,211,276,69,.29*(1-release));
        shadow(c,0,191,175,50,.35*(1-release));
      }else{
        shadow(c,36,170,274,86,.23);shadow(c,0,158,193,74,.43);
      }
      gl.render(space,lens);c.drawImage(gl.domElement,-310,-310,620,620);
      if(pour){
        const parts=stock(state.form);
        world.remove(parts.tray);parts.wet.visible=false;
        if(release>0){
          shadow(c,24,219,261,52,.26*release);
          renderBar(c,state.form,colour,0,112-128*release,570+release*163,-1.01+.45*release,.16*release,.14+.2*release,false,0);
        }
      }
    };
    return renderBar;
  }
  function loadEngine(){
    if(loading||!window.WebGLRenderingContext)return;
    loading=true;
    import('../vendor/three.r160.3e690ac7d180b0aa.js').then(T=>{
      model=studio(T);redraw();
    }).catch(()=>{model=null;redraw()});
  }
  function software(c,i,colour,x,y,size,pitch,yaw,roll,tray,amount){
    const path=new Path2D();
    (tray?cavities:shapes)[i].forEach(([a,b])=>path.lineTo(a,-b));path.closePath();
    c.save();c.translate(x,y);c.scale(size/3.1,size/3.1);
    const cosine=Math.cos(yaw),sine=Math.sin(yaw),tilt=Math.sin(pitch);
    const face=(z,k,paint)=>{
      c.save();c.translate(z*sine,z*tilt*cosine);
      c.transform(cosine,-tilt*sine,0,Math.cos(pitch),0,0);c.rotate(-roll);
      c.scale(k,k);c.fillStyle=paint;c.fill(path);c.restore();
    };
    const light=gradient(c,-1,-.7,.9,.8,'#ffffff77','#ffffff08','#48290933');
    const side=gradient(c,-1,0,1,0,'#75442c66','#fff1','#60312266');
    const z=cosine>0?1:-1;
    for(let k=-18;k<=18;k++){
      face(z*k/58,tray?1.2:1,tray?'#dfd2c2':colour);face(z*k/58,tray?1.2:1,side);
    }
    face(z*.32,tray?1.2:1,light);
    if(tray){face(.32,1,amount?colour:'#a28f7a');face(.32,1,light)}
    c.restore();
  }
  function bar(c,i,colour,x,y,size,pitch,yaw,roll,tray=false,amount=0){
    (model||software)(c,i,colour,x,y,size,pitch,yaw,roll,tray,amount);
  }

  // Glass studies use layered transmission, a reflected softbox and paper labels.
  function bottle(canvas,i){
    canvas.width=420;canvas.height=648;
    const c=canvas.getContext('2d');
    c.translate(210,0);
    const [edge,core,glow]=[
      ['#6f3e12','#c78637','#ffdc80'],['#412947','#9468a7','#dac4fb'],
      ['#a03b0e','#f88b20','#ffe66b'],['#4d1809','#96472a','#f5b06b']
    ][i];
    function draw(d,fill,stroke,width=1){
      const p=new Path2D(d);
      if(fill){c.fillStyle=fill;c.fill(p)}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
    }
    const across=(width,...stops)=>gradient(c,-width,0,width,0,...stops);
    shadow(c,24,580,189,37,.29);shadow(c,0,572,148,26,.64);
    c.fillStyle=across(61,edge,core,glow,core,edge);c.fillRect(-61,182,122,90);
    const glass='M-59 219 Q-60 233 -94 243 C-137 255 -149 269 -149 315 L-149 536 Q-149 568 -125 574 Q0 596 125 574 Q149 568 149 536 V315 C149 269 137 255 94 243 Q60 233 59 219Z';
    draw(glass,across(150,edge,glow,core,glow,core,edge,glow,edge),'#643218bb',2);
    c.save();c.clip(new Path2D(glass));
    draw('M-138 308Q0 272 138 308V524Q138 548 118 549Q0 561 -118 549Q-138 548 -138 524Z',across(138,edge,core,glow,core,edge));
    oval(c,0,306,137,14,glow+'a0',edge+'8c',2);
    draw(glass,gradient(c,0,225,0,581,'#2310058a','#ffffff30','#42230000','#180a0170'));
    draw('M-146 534Q0 573 146 534L146 554Q0 600 -146 554Z',across(140,'#fff9',core,'#fff8',edge,glow,'#fff9'));
    draw('M-126 564V292Q-126 262 -84 248L-56 239Q-101 269 -101 297V570Z','#ffffff69');
    draw('M-98 322V284Q-92 264 -58 250L-32 237Q-69 268 -70 291V322Z','#ffffff38');
    draw('M113 566V296Q113 262 65 244Q135 254 135 291V561Z','#fff7f84a');
    draw('M-135 540L-135 291Q-135 268 -108 258M139 301V533',null,'#fff8',4);
    draw('M-90 253Q0 210 97 254Q0 239 -90 253','#fffa');
    const paper='M-137 331Q0 345 137 331V516Q0 537 -137 516Z';
    draw(paper,across(137,'#c8b69d','#f6eedb','#fff6e6','#f0e7d7','#b9a990'));
    c.textAlign='center';c.fillStyle='#3e2d23';c.font='19px Georgia';c.fillText('Nº  0'+(i+1),0,380);
    c.font='italic 43px Georgia, serif';c.fillText(scents[i],0,450,227);
    c.fillRect(-32,487,64,1.6);c.restore();
    const cap=across(77,'#120f0c','#464038','#262522','#090807','#201f1e','#514d46','#0a0906');
    draw('M-40 130L-36 59C-35 6 35 6 36 59L40 130Z',across(42,'#201d19','#47433e','#22201e','#090805'));
    oval(c,0,130,78,9,'#272421');
    draw('M-78 130Q0 145 78 130V209Q0 222 -78 209Z',cap);
    for(let k=-21;k<=21;k++){
      const x=76*Math.sin(k/14);
      c.fillStyle='#f9e5ca30';c.fillRect(x,140-x*x/920,1.1,66);
    }
    draw('M-78 203Q0 216 78 203V221Q0 232 -78 221Z',across(78,'#986528','#fffaca','#a07132','#502d16','#e8bf7b','#6a4626'));
  }

  function swirl(c,t,dye,spread,mix,angle){
    // Concentric curved streaks stretch and fade as the visitor stirs.
    c.save();c.scale(1,.41);
    const pool=gradient(c,-166,-30,160,40,'#fff5de','#f7e8d0','#dcc9b3');
    oval(c,0,0,164,164,pool);
    c.clip();
    c.globalAlpha=spread*(.33+.67*mix);
    oval(c,0,0,166,166,dye);
    c.globalAlpha=1;
    c.save();c.rotate(angle+t*.1);
    for(let k=0;k<6;k++){
      c.rotate(tau/6);
      const a=spread*(1-mix*.91);
      const d=22+spread*88+mix*52;
      const g=gradient(c,-14,-75,107,103,dye+'00',dye,'#fff5e899',dye);
      c.globalAlpha=clamp(a);
      c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(25,-6,d,-60,d,-7);
      c.bezierCurveTo(d,d*.67,0,d*1.15,-d*.81,d*.65);
      c.bezierCurveTo(d*.46,d*.7,d*.74,-14,0,0);
      c.fillStyle=g;c.fill();
      c.strokeStyle='#fff8';c.lineWidth=2;c.stroke();
    }
    c.restore();c.globalAlpha=1;
    for(let k=0;k<9;k++){
      c.beginPath();c.arc(0,0,28+k*16,k*1.5+angle,k*1.5+angle+.6+k*.1);
      c.strokeStyle=k%2?'#fff9':'#71492b26';c.lineWidth=k%2?3.5:2;c.stroke();
    }
    for(let i=0;i<47;i++){
      const r=42+((i*41)%116),a=angle*(2-r/121)+i*2.399+t*.18;
      const x=r*Math.cos(a),y=r*Math.sin(a),s=2+i%6;
      oval(c,x,y,s,s,'#fff3','#62351036',1.3);oval(c,x-1,y-2,s*.45,s*.32,'#fffe');
    }
    c.restore();
  }
  function vessel(c,dye,t,spread,mix,angle,tilt=0,drain=0){
    const shell='M-183 -130Q-178 142 -162 164Q-148 205 0 205Q148 205 162 164Q178 142 183 -130Z';
    const inside=new Path2D('M-174 -130L-153 142Q-147 190 0 190Q147 190 153 142L174 -130Z');
    oval(c,0,-130,183,68,'#ffffff56','#9986788c',4);
    const glass=gradient(c,-185,0,185,0,'#735b494a','#ffffff8c','#fffaee24','#fffcf937','#71533d35','#fff9');
    c.fillStyle=glass;c.fill(new Path2D(shell));
    c.save();c.clip(inside);
    const level=-15+drain*224;
    // Keep the free surface horizontal as the spout is tipped.
    c.rotate(-tilt);
    const top=tilt ? -130*Math.cos(tilt)+175*Math.sin(tilt)+Math.max(0,drain-.78)*700 : level;
    const surface=tilt ? Math.max(-15,top) : level;
    const cream=gradient(c,-190,0,188,0,'#c0a386','#fff8e5','#f6e3c4','#ceb297');
    c.fillStyle=cream;c.fillRect(-320,surface,640,380);
    c.fillStyle=dye;c.globalAlpha=spread*(.52+.48*mix);c.fillRect(-320,surface,640,380);c.globalAlpha=1;
    c.fillStyle=gradient(c,0,surface,0,210,'#fff2','#40200006','#6e3e1940');c.fillRect(-320,surface,640,380);
    if(!tilt){
      c.save();c.translate(0,surface);
      for(let i=0;i<8;i++){
        c.globalAlpha=spread*(1-mix)*.43;
        const x=Math.sin(i*8+angle)*129;
        c.fillStyle=gradient(c,x,0,x,164,dye,dye+'00');
        c.beginPath();c.moveTo(x-43,0);c.bezierCurveTo(x,200,x+102,150,x+16,0);c.fill();
      }
      c.globalAlpha=1;swirl(c,t,dye,spread,mix,angle);c.restore();
    }
    c.restore();
    c.save();c.clip(new Path2D(shell));
    c.fillStyle=gradient(c,-183,0,183,0,'#46281564',[.05,'#fff9'],[.09,'#fff1'],[.16,'#fff5'],[.24,'#ffffff08'],[.69,'#fffbf200'],[.84,'#71401924'],[.94,'#fff8'],'#5c432f66');
    c.fillRect(-190,-150,380,390);
    c.restore();
    c.strokeStyle='#8768467a';c.lineWidth=3;c.stroke(new Path2D(shell));
    for(const [x,y,x2,y2,w] of [[-144,-76,-131,143,12],[-129,-71,-124,22,3],[162,-101,149,112,4]]){
      c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle='#ffffffaf';c.lineWidth=w;c.stroke();
    }
    for(const y of [4,-6]){
      c.beginPath();c.ellipse(0,148+y,156,44,0,0,Math.PI);c.strokeStyle='#fff9';c.lineWidth=3;c.stroke();
    }
    oval(c,0,-130,183,68,null,'#fffdf5',6);
    oval(c,0,-130,177,63,null,'#937c6266',2);
  }

  const title=id('make-title'),hint=id('soap-hint'),caption=id('soap-caption'),live=id('soap-live');
  const restart=id('soap-restart'),previous=id('soap-prev'),next=id('soap-next'),demo=id('snowfall');
  const fragrance=id('fragrances'),mould=id('moulds'),pigments=id('pigments'),pause=id('soap-pause');
  const original=id('soap-original'),quiet=matchMedia('(prefers-reduced-motion: reduce)');
  const still=()=>quiet.matches||document.documentElement.classList.contains('still');
  const state={};
  let clock=0,age=0,stage='scent',spin=0,drag=null,selection=-1,paused=false;
  let visible=false,tileVisible=false,raf=0,last=0,dirty=true;
  const creative='Later portfolio extension · Not coursework or a manufacturing recipe';
  const swatch=()=>palette[state.colour][1];
  function paintTile(){
    const c=tile.getContext('2d');
    c.fillStyle=gradient(c,20,10,460,400,'#fff6e5','#ebdbca','#ceb79f');c.fillRect(0,0,560,406);
    shadow(c,301,331,216,51);shadow(c,284,323,143,29,.34);
    bar(c,3,'#fff0ca',280,194,495,-.64,still()?-.32:Math.sin(clock*.76)*.45,still()?-.11:clock*.34);
    tile.dataset.ready='yes';
  }
  function trays(){
    [...mould.children].forEach((el,i)=>{
      const c=el.querySelector('canvas').getContext('2d');
      c.clearRect(0,0,410,410);shadow(c,220,312,192,52,.32);
      bar(c,i,swatch(),205,195,407,-.66,-.14,-.18,true,0);
    });
  }
  function paint(){
    const c=bench.getContext('2d'),colour=swatch(),reduced=still();
    const frameWidth=bench.clientHeight>bench.clientWidth?620:800;
    if(bench.width!==frameWidth)bench.width=frameWidth;
    c.clearRect(0,0,800,620);c.save();c.translate(frameWidth/2,310);
    if(model && stage!=='finish'){
      model.liquid(c,colour,reduced);
    }else if(stage==='colour'||stage==='mix'){
      const drop=stage==='mix'?1:reduced?Number(selection>=0):selection<0?0:clamp(age/.48);
      const spread=stage==='mix'?1:reduced?drop:smooth((age-.35)/.85)*drop;
      shadow(c,28,211,274,55,.24);shadow(c,0,201,186,31,.37);
      vessel(c,colour,clock,spread,state.mixed,state.angle);
      if(drop>0 && drop<1){
        for(let j=0;j<3;j++){
          const f=clamp((drop*1.6-.28*j));
          if(f===1||!f)continue;
          const x=(j-1)*27,y=-282+263*f*f;
          oval(c,x,y,11,17,colour,'#44260022');oval(c,x-4,y-4,2,6,'#fff9');
        }
      }
    }
    if(!model&&stage==='pour'){
      const t=reduced?.62:age/3.7;
      const turn=smooth(t/.29),finish=smooth((t-.69)/.155),fill=smooth((t-.246)/.435);
      const release=smooth((t-.76)/.24),tilt=.96*turn+.46*fill-1.35*finish;
      const lip=-46+turn*55,lipY=-127-290*finish;
      shadow(c,10,238,244,52,.37);
      bar(c,state.form,colour,0,139+release*420,528,-.89,-.06,.1,true,fill);
      if(t<.82){
        c.save();c.translate(lip,lipY);c.rotate(tilt);c.scale(.51,.51);c.translate(-179,130);
        vessel(c,colour,clock,1,1,0,tilt,fill);c.restore();
      }
      const stream=smooth((t-.15)/.09)*(1-smooth((t-.6)/.11));
      if(stream>0){
        const end=lipY+(277-fill*43)*smooth((t-.15)/.065);
        c.beginPath();c.moveTo(lip-16*stream,lipY-3);
        c.bezierCurveTo(lip+12,lipY+39,6,end-70,5-9*stream,end);
        c.lineTo(5+9*stream,end);
        c.bezierCurveTo(26,end-70,lip+34*stream,lipY+34,lip+13*stream,lipY-5);
        c.closePath();c.fillStyle=gradient(c,-4,0,32,0,colour,'#fff4de',colour,'#ab744b');c.fill();
        if(t>.215)oval(c,5,end,stream*(18+6*Math.sin(clock*21)),7,colour,'#fff8',2);
      }
      if(release>0)bar(c,state.form,colour,0,121-137*release,528+release*170,-.89+.32*release,-.06+.38*release,.1+.24*release);
    }
    if(stage==='finish'){
      shadow(c,24,219,261,52,.26);shadow(c,6,217,163,26,.22);
      const bob=reduced||state.hand?0:Math.sin(age*1.1)*6;
      bar(c,state.form,colour,0,-16+bob,733,state.pitch,state.yaw,.34+spin);
    }
    c.restore();
    bench.dataset.renderer=model?'webgl':'software';
  }
  function redraw(){
    dirty=true;
    if(stage==='mould')trays();
    request();
  }
  function request(){
    if(!raf&&(visible||tileVisible)&&!document.hidden)raf=requestAnimationFrame(frame);
  }
  function frame(now){
    raf=0;
    if(!visible&&!tileVisible||document.hidden)return;
    const reduced=still(),moving=!reduced&&!paused;
    const dt=last?Math.min(.095,(now-last)/1000):0;
    // Keep animation work local to visible stages and cap GPU traffic.
    if(!dirty&&last&&now-last<31){request();return}
    last=now;
    if(moving)clock+=dt;
    if(tileVisible&&(moving||dirty))paintTile();
    if(visible){
      const timed=selection>=0||state.auto||stage==='pour'||(state.demo&&stage!=='finish');
      if(!paused){
        age+=dt;
        if(stage==='scent'&&selection>=0&&age>(state.demo?2.1:reduced?.06:.46))enter('colour');
        else if(stage==='colour'&&selection>=0&&age>(state.demo?1.9:reduced?.1:1.3))enter('mix');
        else if(stage==='mix'){
          if(state.auto){
            state.mixed=clamp(state.mixed+dt/(reduced?.2:2.65));
            state.angle+=dt*4.3;state.energy=1;
          }
          if(!state.auto)state.energy*=Math.exp(-dt*1.6);
          next.style.setProperty('--stir',100*state.mixed+'%');
          if(state.mixed>=1)enter('mould');
        }else if(stage==='mould'&&selection>=0&&age>(state.demo?2.1:reduced?.06:.44))enter('pour');
        else if(stage==='pour'&&age>(reduced?.4:3.7))enter('finish');
        else if(stage==='finish'&&moving&&!state.hand){
          state.yaw=.16+.39*Math.sin(age*.72);spin=age*.195;
        }
      }
      if(!bench.hidden&&(dirty||moving||timed))paint();
      if((timed&&!paused)||(moving&&!bench.hidden&&!(stage==='finish'&&state.hand)))request();
    }
    dirty=false;
    if(tileVisible&&moving)request();
  }
  function choose(container,i){
    selection=i;age=0;
    [...container.children].forEach((b,j)=>{
      b.classList.toggle('chosen',i===j);
      if(container===pigments)b.setAttribute('aria-pressed',String(i===j));
    });
    dirty=true;request();
  }
  function pick(group,i){
    if(state.demo)return;
    // A focused control can be centred by the browser during its entrance.
    // Only align on explicit input, never while the visitor scrolls away.
    const {top,height}=root.getBoundingClientRect();
    if(Math.abs(top)>1&&Math.abs(top)<innerHeight*.48&&height<=innerHeight+1){
      root.scrollIntoView({block:'start',behavior:'instant'});
    }
    if(paused){paused=false;motionLabel()}
    if(group===fragrance)state.scent=i;
    if(group===mould)state.form=i;
    if(group===pigments){
      state.colour=i;
      hint.textContent=scents[state.scent]+' · '+palette[i][0];
      root.style.setProperty('--tint',swatch());
    }
    choose(group,i);
  }
  function option(group,i,label){
    const button=document.createElement('button');
    button.type='button';button.onclick=()=>pick(group,i);
    if(group===pigments){
      button.setAttribute('aria-label',label);button.title=label;
      button.innerHTML='<i style="--pigment:'+palette[i][1]+'"></i>';
    }else{
      button.innerHTML='<canvas aria-hidden="true" width="410" height="410"></canvas><span>'+label+'</span>';
      if(group===fragrance)bottle(button.firstChild,i);
    }
    group.append(button);
  }
  scents.slice(0,4).forEach((n,i)=>option(fragrance,i,n));
  moulds.forEach((n,i)=>option(mould,i,n));
  palette.forEach(([n],i)=>option(pigments,i,n));
  function motionLabel(){
    pause.hidden=still()||stage==='scent'&&!state.demo||stage==='mould'&&!state.demo;
    pause.textContent=stage==='finish'&&state.hand?'Spin':paused?'Resume':'Pause';
  }
  function enter(to,focus=true){
    const owned=root.contains(document.activeElement);
    stage=to;root.dataset.step=to;
    age=0;spin=0;drag=null;selection=-1;paused=false;
    const {demo:recreate,form,scent,colour}=state;
    const blend=scents[scent]+' · '+palette[colour][0];
    const snow=form===3;
    const step={
      scent:['Choose a <em>scent</em>','Select a fragrance to begin.'],
      colour:['Add a little <em>colour</em>',recreate?blend:scents[scent]+' · Choose a shade.'],
      mix:['Give it a <em>swirl</em>',recreate?'Blending the cream shade.':'Stir in circles or let it mix for you.'],
      mould:['Choose a <em>mould</em>',recreate?'Six arms, fluted edges and a raised centre.':blend],
      pour:['The <em>pour</em>',blend+' · '+moulds[form]],
      finish:[recreate?'Vanilla Snowfall':'Your <em>'+scents[scent].toLowerCase()+' bar</em>',blend+' · '+moulds[form]]
    }[to];
    title.innerHTML=step[0];hint.textContent=step[1];
    if(recreate&&to==='scent'){title.textContent='Vanilla Snowfall';hint.textContent=scents[4]}
    if(recreate&&to==='colour')title.textContent='A creamy shade';
    if(recreate&&to==='mould')title.textContent='The snowflake';
    id('soap-kicker').textContent=recreate?'Vanilla Snowfall · Photo study':'Make Your Own Soap';
    caption.textContent=to==='finish'?
      (snow?'Photo-based shape · Drag or use arrow keys to rotate':'Drag or use arrow keys to rotate'):
      recreate?'Photo-based portfolio extension · Not coursework or a recipe':creative;
    original.hidden=!(snow&&to==='finish');
    demo.hidden=to!=='scent'||recreate;
    restart.hidden=to==='scent'&&!recreate;
    previous.hidden=to==='scent'||recreate;
    next.hidden=to!=='mix'||recreate;
    next.textContent='Mix automatically';next.style.setProperty('--stir','0%');
    next.removeAttribute('aria-disabled');
    fragrance.hidden=to!=='scent'||recreate;
    id('snowfall-photo').hidden=!(to==='scent'&&recreate);
    mould.hidden=to!=='mould';
    pigments.hidden=to!=='colour';
    bench.hidden=!['colour','mix','pour','finish'].includes(to);
    bench.removeAttribute('tabindex');bench.setAttribute('role','img');
    bench.setAttribute('aria-label',hint.textContent);
    if(to==='finish'||to==='mix'&&!recreate){
      bench.tabIndex=0;bench.setAttribute('role','group');
      bench.setAttribute('aria-label',to==='finish'?blend+'. Rotate the bar with the arrow keys.':'Stir in circles or press Enter to mix automatically.');
    }
    root.style.setProperty('--tint',to==='scent'||to==='colour'&&!recreate?'#e5d8c8':swatch());
    for(const g of [fragrance,mould,pigments]){
      g.inert=recreate;
      for(const b of g.children){b.classList.remove('chosen');if(g===pigments)b.setAttribute('aria-pressed','false')}
    }
    state.auto=recreate&&to==='mix';
    if(to==='colour'||to==='mix'){state.mixed=0;state.angle=0;state.energy=0}
    if(to==='finish'){state.yaw=.16;state.pitch=-.56;state.hand=false}
    if(recreate){
      if(to==='scent')selection=0;
      if(to==='colour')choose(pigments,0);
      if(to==='mould')choose(mould,3);
    }
    motionLabel();
    live.textContent=title.textContent+'. '+hint.textContent;
    if(focus&&owned&&visible&&(document.activeElement!==pause||pause.hidden))title.focus({preventScroll:true});
    if(!still()&&to!=='finish'){
      const panel=to==='scent'?fragrance:to==='mould'?mould:bench;
      if(to!=='mix')panel.animate([{opacity:.14,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:370,easing:'ease-out'});
    }
    redraw();
  }
  function reset(recreate=false,focus=true){
    Object.assign(state,{scent:recreate?4:0,colour:0,form:recreate?3:0,demo:recreate,mixed:0,angle:0,auto:false});
    enter('scent',focus);
  }
  function autoMix(){
    if(stage!=='mix'||state.auto)return;
    state.auto=true;paused=false;motionLabel();
    next.textContent='Mixing…';next.setAttribute('aria-disabled','true');request();
  }
  demo.onclick=()=>reset(true);
  restart.onclick=()=>reset();
  previous.onclick=()=>enter(({colour:'scent',mix:'colour',mould:'mix',pour:'mould',finish:'mould'})[stage]);
  next.onclick=autoMix;
  pause.onclick=()=>{
    if(stage==='finish'&&state.hand){
      state.hand=false;paused=false;age=0;spin=0;state.pitch=-.56;
    }else paused=!paused;
    motionLabel();redraw();
  };
  const point=e=>{
    const r=bench.getBoundingClientRect();
    return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2};
  };
  bench.onpointerdown=e=>{
    if(!bench.hasAttribute('tabindex')||!e.isPrimary||e.button!==0)return;
    drag=point(e);bench.setPointerCapture(e.pointerId);
    if(stage==='finish'){state.hand=true;motionLabel()}
  };
  bench.onpointermove=e=>{
    if(!drag||!bench.hasPointerCapture(e.pointerId))return;
    const p=point(e);
    if(stage==='mix'&&!state.auto&&!paused&&Math.hypot(p.x,p.y)>10){
      const delta=Math.atan2(drag.x*p.y-drag.y*p.x,drag.x*p.x+drag.y*p.y);
      if(Math.abs(delta)<1.5){
        state.mixed=clamp(state.mixed+Math.abs(delta)/(tau*1.65));
        state.angle+=delta;state.energy=Math.min(1,state.energy+Math.abs(delta)*.88);
      }
    }
    if(stage==='finish'){state.yaw+=(p.x-drag.x)*.015;state.pitch+=(p.y-drag.y)*.015}
    drag=p;redraw();
  };
  bench.onlostpointercapture=()=>{drag=null};
  bench.onkeydown=e=>{
    if(stage==='mix'&&['Enter',' '].includes(e.key)){e.preventDefault();autoMix()}
    if(stage!=='finish'||!e.key.startsWith('Arrow'))return;
    e.preventDefault();state.hand=true;motionLabel();
    state.yaw+=e.key==='ArrowRight'?.22:e.key==='ArrowLeft'?-.22:0;
    state.pitch+=e.key==='ArrowDown'?.22:e.key==='ArrowUp'?-.22:0;
    redraw();
  };
  for(const target of [quiet,window,document]){
    target.addEventListener(target===quiet?'change':target===window?'blueprintstate':'visibilitychange',()=>{
      last=0;if(still())paused=false;motionLabel();redraw();
    });
  }
  window.addEventListener('resize',redraw);
  id('soap-unavailable').hidden=true;
  reset(false,false);
  if(window.IntersectionObserver){
    const watch=new IntersectionObserver(entries=>{
      for(const e of entries){
        if(e.target===tile)tileVisible=e.isIntersecting;
        else visible=e.isIntersecting;
      }
      last=0;redraw();
    });
    watch.observe(tile);watch.observe(root);
    const warm=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){loadEngine();warm.disconnect()}
    },{rootMargin:'600px'});
    warm.observe(tile);warm.observe(root);
  }else{visible=tileVisible=true;loadEngine();redraw()}
})();
