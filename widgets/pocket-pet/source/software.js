/* CPU fallback for this preview's Three.js scene. No changes to the meshes or controls. */
const pocketPreviewPalette = new Map([
 [0xe39eab,[255,222,233]], [0xa6586b,[235,165,186]], [0xcf7c8e,[250,186,205]],
 [0xd98a9b,[255,211,226]], [0xbd687b,[249,176,200]], [0xebe0cd,[255,253,242]],
 [0xc9b9a3,[255,232,216]], [0xd66b83,[253,182,204]], [0x99495c,[226,149,174]],
 [0xc97b8e,[223,172,191]], [0xd9c5ac,[230,214,193]], [0xf78da9,[255,223,240]], [0xfac86b,[255,253,188]],
 [0xe6a1b2,[254,213,230]], [0xe8a8b6,[252,185,210]], [0xe8a5b5,[250,195,216]]
]);
class PocketSoftwareRenderer {
  constructor(canvas) {
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d',{alpha:false});
    if(!this.ctx) throw Error('No 2D canvas available');
    this.textures=new WeakMap();
  }
  setPixelRatio(){}
  setSize(w,h){
    const fit=Math.min(1.65,1570/w,1100/h);
    this.w=this.canvas.width=Math.max(1,Math.round(w*fit));
    this.h=this.canvas.height=Math.max(1,Math.round(h*fit));
    this.image=this.ctx.createImageData(this.w,this.h);
    this.image.data.fill(255);this.z=new Float32Array(this.w*this.h);
  }
  tex(map){
    if(!map?.image) return null;
    const old=this.textures.get(map);if(old?.version===map.version)return old;
    const im=map.image;
    const next={data:im.getContext('2d').getImageData(0,0,im.width,im.height).data,w:im.width,h:im.height,version:map.version};
    this.textures.set(map,next);return next;
  }
  render(scene,camera){
    const now=performance.now();if(this.next&&now<this.next)return;this.next=now+33;
    scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    const z=this.z,w=this.w,h=this.h,data=this.image.data;
    new Uint32Array(data.buffer).fill(0xff000000);z.fill(0);
    const vp=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const mvp=new THREE.Matrix4(),nm=new THREE.Matrix3(),shade=new THREE.Vector3();
    const lights=[[new THREE.Vector3(-2.6,5,8).normalize(),.19],[new THREE.Vector3(3.8,-3.2,5).normalize(),.11],[new THREE.Vector3(0,2.5,-5).normalize(),.13]];
    const softbox=new THREE.Vector3(-.29,.46,1).normalize();
    const secondary=new THREE.Vector3(.39,-.14,1).normalize();
    const overlays=[];
    const self=this;
    scene.traverseVisible(o=>{
      if(o.isMesh&&o.material?.visible!==false){if(o.material.transparent)overlays.push(o);else draw(o);}
    });
    overlays.sort((a,b)=>a.matrixWorld.elements[14]-b.matrixWorld.elements[14]).forEach(draw);
    this.ctx.putImageData(this.image,0,0);
    this.canvas.dataset.renderSize=this.w+'×'+this.h;
    function draw(o){
      const g=o.geometry,m=o.material;
      if(!g||!m)return;
      const pos=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,index=g.index?.array,nv=pos.count;
      mvp.multiplyMatrices(vp,o.matrixWorld);const a=mvp.elements;
      nm.getNormalMatrix(o.matrixWorld);
      const shine=new Float32Array(nv),pts=new Float32Array(nv*4), pal=pocketPreviewPalette.get(m.color.getHex()), br=pal?pal[0]/255:m.color.r,bg=pal?pal[1]/255:m.color.g,bb=pal?pal[2]/255:m.color.b;
      const tex=m.map?selfTex(m.map):null;
      for(let k=0;k<nv;k++){
        const x=pos.getX(k),y=pos.getY(k),zz=pos.getZ(k);
        const q=1/(a[3]*x+a[7]*y+a[11]*zz+a[15]),j=k*4;
        pts[j]=(1+(a[0]*x+a[4]*y+a[8]*zz+a[12])*q)*w*.5;
        pts[j+1]=(1-(a[1]*x+a[5]*y+a[9]*zz+a[13])*q)*h*.5;pts[j+2]=q;
        let s=1;
        if(!m.isMeshBasicMaterial&&n){shade.set(n.getX(k),n.getY(k),n.getZ(k)).applyNormalMatrix(nm);s=.79;
          for(const [v,f] of lights)s+=Math.max(0,shade.dot(v))*f*.80;
          s+=Math.max(0,shade.z)*.04;
          if(!tex){
            const facing=Math.max(0,shade.z);
            const rim=1-facing;
            const isPlastic=!!pal&&!m.emissiveIntensity;
            shine[k]=(isPlastic||pal ? .25 : .12) * (Math.max(0,shade.dot(softbox))**22)
              + .065*(Math.max(0,shade.dot(secondary))**14)
              + .055*(rim**4)*Math.max(0,shade.y+.2);
            s+=.018*y-.009*x;
          }}
        pts[j+3]=s;
      }
      const range=index||pos.array;
      const count=index?range.length:nv;
      for(let i=0;i<count;i+=3){
        const u0=index?index[i]:i,u1=index?index[i+1]:i+1,u2=index?index[i+2]:i+2,j=u0*4,k=u1*4,l=u2*4;
        const x0=pts[j],y0=pts[j+1],x1=pts[k],y1=pts[k+1],x2=pts[l],y2=pts[l+1];
        const den=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);
        if((den>=0&&m.side!==THREE.DoubleSide)||Math.abs(den)<.001)continue;
        const xmin=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),xmax=Math.min(w-1,Math.floor(Math.max(x0,x1,x2)-.5));
        const ymin=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),ymax=Math.min(h-1,Math.floor(Math.max(y0,y1,y2)-.5));
        if(xmin>xmax||ymin>ymax)continue;
        const q0=pts[j+2],q1=pts[k+2],q2=pts[l+2],s0=pts[j+3],s1=pts[k+3],s2=pts[l+3];
        const uc0=tex?uv.getX(u0)*q0:0,uc1=tex?uv.getX(u1)*q1:0,uc2=tex?uv.getX(u2)*q2:0;
        const vc0=tex?(1-uv.getY(u0))*q0:0,vc1=tex?(1-uv.getY(u1))*q1:0,vc2=tex?(1-uv.getY(u2))*q2:0;
        const denInv=1/den,da=(y2-y0)*denInv,db=-(y1-y0)*denInv;
        for(let y=ymin;y<=ymax;y++){
          let a=((xmin+.5-x0)*(y2-y0)-(y+.5-y0)*(x2-x0))*denInv;
          let b=((y+.5-y0)*(x1-x0)-(xmin+.5-x0)*(y1-y0))*denInv;
          for(let x=xmin,p=y*w+x;x<=xmax;x++,p++,a+=da,b+=db){
            const c=1-a-b;if(a<-.000001||b<-.000001||c<-.000001)continue;
            const depth=c*q0+a*q1+b*q2;if(depth<=z[p])continue;
            const s=s0*c+s1*a+s2*b;
            const highlight=shine[u0]*c+shine[u1]*a+shine[u2]*b;
            let r=255*(br*s+(1-br*s)*highlight),g=255*(bg*s+(1-bg*s)*highlight),bv=255*(bb*s+(1-bb*s)*highlight),alpha=m.opacity;
            if(tex){
              const u=(uc0*c+uc1*a+uc2*b)/depth,v=(vc0*c+vc1*a+vc2*b)/depth;
              const ti=(Math.max(0,Math.min(tex.h-1,Math.floor(v*tex.h)))*tex.w+Math.max(0,Math.min(tex.w-1,Math.floor(u*tex.w))))*4;
              r=tex.data[ti]*br*s;g=tex.data[ti+1]*bg*s;bv=tex.data[ti+2]*bb*s;alpha*=tex.data[ti+3]/255;
            }
            if(alpha<=0||alpha<m.alphaTest)continue;
            if(tex&&!m.isMeshBasicMaterial){r+=(255-r)*.32;g+=(232-g)*.35;bv+=(240-bv)*.37;}
            if(m.emissive){const e=(m.emissiveIntensity||0)*45;r+=m.emissive.r*e;g+=m.emissive.g*e;bv+=m.emissive.b*e;}
            const at=p*4, aa=1-alpha;
            data[at]=r*alpha+data[at]*aa;data[at+1]=g*alpha+data[at+1]*aa;data[at+2]=bv*alpha+data[at+2]*aa;
            if(m.depthWrite!==false)z[p]=depth;
          }
        }
      }
    }
    function selfTex(map){return self.tex(map)}
  }
}
