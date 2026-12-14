/* Rasterize the approved Pocket Pet front view and LCD sprites for Rainmeter. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {createCanvas,GlobalFonts}=require('@napi-rs/canvas');
const root=path.resolve(process.argv[2]||'../pocket-pet-original/dist');
const out=path.resolve('PocketPet/@Resources/Art');
const win={innerWidth:640,innerHeight:600,devicePixelRatio:1,addEventListener(){}};
const makeCanvas=()=>{let c=createCanvas(1,1);c.addEventListener=()=>{};c.style={};c.dataset={};return c};
const c=makeCanvas(),dummy={addEventListener(){},setAttribute(){},dataset:{}};
const doc={createElement:makeCanvas,getElementById:id=>id==='three-canvas'?c:dummy};
for(const file of fs.readdirSync(root).filter(x=>x.endsWith('.woff2')))GlobalFonts.registerFromPath(path.join(root,file));
const THREE=require(path.join(root,'three.min.js'));
const context=vm.createContext({THREE,console,document:doc,window:win,performance,requestAnimationFrame(){},fs,out});
vm.runInContext(fs.readFileSync(path.join(root,'software.js'),'utf8').replace('Math.min(1.65,1570/w,1100/h)','2'),context);
let s=fs.readFileSync(path.join(root,'pet.js'),'utf8').replace(/if \(nativeCanvas.getContext\('webgl2'\) \|\| nativeCanvas.getContext\('webgl'\)\) \{/,'if (false) {').replace("getContext('2d', { alpha: false })","getContext('2d')");
s=s.replace("drawPixelText(petState.timeText, PX_W-4-petState.timeText.length*6, 3, '#fff9fb', 1);",'if(!globalThis.assetMode) $&').replace('drawPixelText(`Lv. ${petState.level}`,','if(!globalThis.assetMode)drawPixelText(`Lv. ${petState.level}`,').replace("drawPixelText(statusStr, PX_W - 8 - statusStr.length * 6, cardY + 8, '#6e3648', 1);",'if(!globalThis.assetMode)$&').replace('for (let i = 0; i < 3; i++) {\n          drawPixelHeart','for (let i = 0; i < 3 && !globalThis.assetMode; i++) {\n          drawPixelHeart').replace('        const dx=petState.x;','        if(globalThis.assetMode)return;\n        const dx=petState.x;');
// Render the header stars as paths so fallback fonts cannot substitute square glyphs.
s=s.replace(/hCtx\.fillText\('★ POCKET PET ★', 320, ([0-9.]+)\);/g,(_,y)=>`
  hCtx.fillText('POCKET PET',320,${y});
  for(const cx of [209,431]){
    hCtx.beginPath();
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5-Math.PI/2,r=j%2?5:11;
      const x=cx+Math.cos(a)*r, yy=${y}+Math.sin(a)*r;
      if(j===0)hCtx.moveTo(x,yy);else hCtx.lineTo(x,yy);
    }
    hCtx.closePath();hCtx.fill();
  }`);
const insert=`
      globalThis.assetMode=true;
      function save(img,name,clearBlack=false){
        if(clearBlack){
          const ctx=img.getContext('2d'), pix=ctx.getImageData(0,0,img.width,img.height);
          for(let k=0;k<pix.data.length;k+=4)if(pix.data[k]===0&&pix.data[k+1]===0&&pix.data[k+2]===0)pix.data[k+3]=0;
          ctx.putImageData(pix,0,0);
        }
        fs.writeFileSync(out+'/'+name+'.png',img.toBuffer('image/png'));
      }
      screenMesh.visible=glareMesh.visible=false;
      consoleGroup.rotation.set(0,0,0);
      butterflyPendant.rotation.y=.13;
      for(const [name,mat] of [['shell',indicatorRestMaterial],['shell-lit',indicatorMaterial]]){
        leftLed.material=rightLed.material=mat;
        renderer.next=0;
        renderer.render(scene,camera);
        const shell=document.createElement('canvas');shell.width=canvasEl.width;shell.height=canvasEl.height;
        shell.getContext('2d').drawImage(canvasEl,0,0);
        save(shell,name,true);
      }
      const map=(o,p=new THREE.Vector3())=>{
        return p.applyMatrix4(o.matrixWorld).project(camera).toArray().slice(0,2)
          .map((v,i)=>i?(1-v)*window.innerHeight/2:(v+1)*window.innerWidth/2);
      };
      let controls={UP:map(dpadGroup,new THREE.Vector3(0,.29,.10)),DOWN:map(dpadGroup,new THREE.Vector3(0,-.29,.10)),LEFT:map(dpadGroup,new THREE.Vector3(-.29,0,.10)),RIGHT:map(dpadGroup,new THREE.Vector3(.29,0,.10))};
      for(const mesh of interactiveMeshes){
        const id=mesh.userData.buttonName;
        if(!controls[id])controls[id]=map(mesh);
      }
      fs.writeFileSync(out+'/layout.json',JSON.stringify({
        screen:[map(screenMesh,new THREE.Vector3(-screenW/2,screenH/2,0)),map(screenMesh,new THREE.Vector3(screenW/2,-screenH/2,0))],
        buttons:controls
      }));
      for(let sky=0;sky<3;sky++){petState.moodShift=sky;renderPixelScreen(0);save(pixelCanvas,'meadow-'+sky);}
      function sprite(name,x,y,w,h,paint){
        pCtx.clearRect(0,0,PX_W,PX_H);paint();
        const target=document.createElement('canvas');target.width=w;target.height=h;
        const ctx=target.getContext('2d');ctx.imageSmoothingEnabled=false;
        ctx.drawImage(pixelCanvas,x,y,w,h,0,0,w,h);
        save(target,name);
      }
      for(let i=0;i<4;i++)sprite('bunny-'+i,56,65,48,42,()=>drawWingedBunny(80,92,i*.25));
      sprite('heart',5,5,9,9,()=>drawPixelHeart(5,5,true));
      petState.drops=[{x:20,y:20,phase:0,heart:false}];
      sprite('coin',17,17,7,7,drawCollectibles);
`;
s=s.replace('      requestAnimationFrame(animate);\n    })();',insert+'\n    })();');
vm.runInContext(s,context,{filename:'asset-render.js'});
