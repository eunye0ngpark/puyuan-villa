import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Small repeated details are merged by material within each object, keeping
// hundreds of pages, keycaps and vent slots inexpensive to draw.
export function buildObjectCraft(groups, h) {
  const {mesh,sphere,tube,localGroup,material,walnut,steel,darkSteel,rubber,porcelain}=h;
  function rounded(parent,dims,radius,mat,x,y,z,shadows=true) {
    const geometry=radius<=.003 ? new THREE.BoxGeometry(...dims) : new RoundedBoxGeometry(...dims,2,Math.min(radius,...dims.map(n=>n*.46)));
    return mesh(parent,geometry,mat,x,y,z,shadows);
  }
  const ink=material(0x252b29,.88), paper=material(0xe2d9c5,.96);
  const covers=[0x626b5b,0x9b7660,0x526470,0xb4a181,0x333c3b,0xd0c5ad].map(c=>material(c,.83));
  const brass=material(0xbaa278,.43,.65);
  function batch(group) {
    group.updateMatrixWorld(true);
    const bins=new Map(), meshes=[];
    group.traverse(o=>{if(o.isMesh && !Array.isArray(o.material)){meshes.push(o);if(!bins.has(o.material))bins.set(o.material,[]); const g=o.geometry.clone();g.applyMatrix4(new THREE.Matrix4().copy(group.matrixWorld).invert().multiply(o.matrixWorld));bins.get(o.material).push(g);}});
    for(const o of meshes){o.removeFromParent();o.geometry.dispose();}
    for(const [mat,geos] of bins){const merged=mergeGeometries(geos.map(g=>g.index?g.toNonIndexed():g)); const m=new THREE.Mesh(merged,mat);m.castShadow=m.receiveShadow=true;group.add(m);for(const g of geos)g.dispose();}
  }
  function book(parent,x,y,z,w,height,depth,id,lean=0) {
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.z=lean;parent.add(g);
    const cover=covers[id%covers.length];
    rounded(g,[w-.009,height-.014,depth-.012],.002,paper,0,height/2,0);
    for(const side of [-1,1]) rounded(g,[.004,height,depth],.0015,cover,side*(w/2-.002),height/2,0);
    rounded(g,[w,height,.012],.005,cover,0,height/2,depth/2);
    // Paper folios at the exposed top and fore-edge, binding bands on the spine.
    for(let i=1;i<9;i++) rounded(g,[.0008,.001,depth-.025],.0003,brass,-w/2+w*i/9,height/2*2-.006,-.002,false);
    for(const t of [.14,.83]) rounded(g,[w*.79,.003,.0018],.0005,brass,0,height*t,depth/2+.0065,false);
    for(let i=0;i<3;i++) rounded(g,[w*(.45+.1*(i%2)),.002,.002],.0005,paper,0,height*(.58-i*.045),depth/2+.0065,false);
  }
  for(const [f,x,z,w,height,rows] of [[1,-10.65,.25,6,2.75,5],[2,6.55,4.2,1,2.1,3],[2,13.45,4.2,1,2.1,3]]) {
    const g=localGroup(f,x,f===1?.55:4.15,z,0,'BoundBooksWithPages');
    for(let row=0;row<rows;row++) {
      let xx=-w/2+.13, i=0; const y=.1325+row*(height-.2)/rows;
      while(xx<w/2-.16) {
        const id=i+row*7, bw=.032+(id*13%7)*.008, ht=.25+(id*17%9)*.014;
        if(i%17===12 && xx+.28<w/2-.15) {
          for(let k=0;k<3;k++) {const pile=new THREE.Group();pile.position.set(xx+.11,y+k*.046+.025,.10);pile.rotation.z=-Math.PI/2;g.add(pile);book(pile,0,-.12,0,.043,.26,.21,id+k);}
          xx+=.32;
        } else { book(g,xx+bw/2,y,.115+(id%3)*.009,bw,ht,.20+(id%4)*.009,id,i%11===8?-.08:0);xx+=bw+.006; }
        if(i%11===10)xx+=.10;
        i++;
      }
    }
    batch(g);
  }
  function displayTexture() {
    const c=document.createElement('canvas');c.width=1024;c.height=640;const ctx=c.getContext('2d');
    const bg=ctx.createLinearGradient(0,0,1024,640);bg.addColorStop(0,'#142933');bg.addColorStop(.5,'#39585d');bg.addColorStop(1,'#a18570');ctx.fillStyle=bg;ctx.fillRect(0,0,1024,640);
    for(let k=0;k<5;k++){ctx.fillStyle=['#192c32','#20383b','#2c4548','#355052','#416064'][k];ctx.beginPath();ctx.moveTo(0,640);for(let x=0;x<=1024;x+=16)ctx.lineTo(x,330+k*45+Math.sin(x*.006+k)*68+Math.sin(x*.015+k)*18);ctx.lineTo(1024,640);ctx.fill();}
    ctx.fillStyle='rgba(15,22,28,.8)';ctx.fillRect(0,608,1024,32);for(let i=0;i<7;i++){ctx.fillStyle=['#d8cab1','#8ca8ab','#b6a488'][i%3];ctx.fillRect(419+i*27,617,16,16);}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
  }
  const screen=new THREE.MeshStandardMaterial({map:displayTexture(),roughness:.27,emissive:0xffffff,emissiveMap:null,emissiveIntensity:.12});screen.emissiveMap=screen.map;
  for(const x of [8.6,11.4]) {
    const g=localGroup(2,x,4.15,1.15,0,'DetailedGamingWorkstation');
    rounded(g,[.79,.465,.036],.013,rubber,0,1.55,0);
    mesh(g,new THREE.PlaneGeometry(.755,.425),screen,0,1.556,.019);
    rounded(g,[.76,.018,.008],.004,darkSteel,0,1.327,.022);
    tube(g,[[0,1.48,-.05],[0,.93,-.09],[0,.855,.04]],.024,darkSteel);
    for(const side of [-1,1])tube(g,[[0,.855,.04],[side*.22,.846,.19]],.016,darkSteel);
    for(let i=0;i<16;i++)rounded(g,[.018,.003,.002],.001,ink,-.23+i*.03,1.71,-.019,false);
    rounded(g,[.54,.028,.19],.012,darkSteel,0,.86,.5);
    for(let row=0;row<5;row++)for(let col=0;col<15;col++) {
      if(row===4 && col>3 && col<10)continue;
      rounded(g,[.029,.013,.026],.003,col%7===0?covers[2]:rubber,-.246+col*.035,.881,.427+row*.034,false);
      if(row<4)rounded(g,[.008,.001,.002],.0004,paper,-.246+col*.035,.888,.427+row*.034,false);
    }
    rounded(g,[.202,.013,.026],.003,rubber,-.019,.881,.563,false);
    tube(g,[[0,.85,.39],[.18,.83,.23],[.27,.86,.02],[.17,1.3,-.06]],.004,rubber,24);
    batch(g);
  }
  const led=material(0x85a8a1,.35);led.emissive.set(0x5d9e9c);led.emissiveIntensity=.45;
  for(const x of [6.95,13.05]) {
    const g=localGroup(2,x,4.15,1.2,0,'VentilatedComputerTower');
    rounded(g,[.45,1.15,.65],.023,darkSteel,0,.62,0);
    rounded(g,[.39,1.03,.015],.008,ink,0,.64,.334);
    for(const y of [.34,.65,.96]) {
      const ring=mesh(g,new THREE.TorusGeometry(.123,.005,6,40),led,0,y,.348,false);
      sphere(g,[.026,.026,.012],rubber,0,y,.355);
      for(let k=0;k<7;k++){const a=k*Math.PI*2/7;const blade=rounded(g,[.036,.095,.009],.008,darkSteel,Math.sin(a)*.069,y+Math.cos(a)*.069,.351,false);blade.rotation.z=-a+.5;}
    }
    for(let i=0;i<25;i++)rounded(g,[.36,.003,.008],.001,rubber,0,.17+i*.038,.367,false);
    for(const side of [-1,1])for(const z of [-.23,.23])rounded(g,[.06,.04,.09],.01,rubber,side*.15,.03,z);
    rounded(g,[.018,.008,.042],.003,steel,.10,1.199,.20,false);
    for(const x1 of [-.09,-.04])rounded(g,[.026,.005,.012],.002,rubber,x1,1.199,.20,false);
    batch(g);
  }
  const kitchen=localGroup(1,0,.55,0,0,'KitchenJoineryAndFixtures');
  const marble=groups.Floor1.getObjectByName('Floor1__marble').material;
  // Real aperture leaves a visible inner bowl below the worktop.
  for(const [x,w] of [[7.265,1.78],[11.485,4.28]])rounded(kitchen,[w,.10,.82],.012,marble,x,.95,-7.25);
  for(const [z,d] of [[-7.575,.17],[-6.94,.20]])rounded(kitchen,[1.19,.10,d],.008,marble,8.75,.95,z);
  rounded(kitchen,[1.14,.05,.43],.025,steel,8.75,.76,-7.255);
  for(const side of [-1,1])rounded(kitchen,[.028,.20,.43],.012,steel,8.75+side*.557,.855,-7.255);
  for(const z of [-7.46,-7.05])rounded(kitchen,[1.14,.20,.028],.012,steel,8.75,.855,z);
  const drain=mesh(kitchen,new THREE.CylinderGeometry(.047,.047,.006,28),darkSteel,8.75,.789,-7.25,false);
  tube(kitchen,[[8.75,1,-7.51],[8.75,1.37,-7.51],[8.75,1.46,-7.41],[8.75,1.43,-7.24],[8.75,1.33,-7.24]],.021,steel,30);
  tube(kitchen,[[8.82,1.02,-7.51],[8.88,1.10,-7.51]],.012,steel);
  // Separate door fronts, recessed plinths and fine handles.
  for(let i=0;i<8;i++) {
    const x=6.55+i*.59;
    if(x>10.25)continue;
    rounded(kitchen,[.571,.77,.026],.006,walnut,x,.49,-6.876);
    rounded(kitchen,[.30,.014,.035],.005,steel,x,.80,-6.843,false);
  }
  rounded(kitchen,[4.1,.09,.025],.005,rubber,8.27,.10,-6.89);
  for(let i=0;i<6;i++) {
    const x=7.59+i*.724;
    rounded(kitchen,[.70,.76,.025],.005,walnut,x,.50,-2.111);
    rounded(kitchen,[.38,.013,.024],.004,brass,x,.82,-2.088,false);
  }
  rounded(kitchen,[4.25,.075,.025],.004,rubber,9.4,.10,-2.12);
  rounded(kitchen,[.62,.024,.04],.008,steel,10.7,.77,-6.735);
  for(const x of [10.43,10.97]){const dial=mesh(kitchen,new THREE.CylinderGeometry(.032,.032,.025,24),steel,x,.81,-6.78,false);dial.rotation.x=Math.PI/2;}
  for(let i=0;i<7;i++)rounded(kitchen,[.59,.003,.003],.001,darkSteel,10.7,.36+i*.035,-6.776,false);
  for(const x of [9.5,10.1])for(const radius of [.12,.145]) {
    const ring=mesh(kitchen,new THREE.TorusGeometry(radius,.0025,5,48),steel,x,1.041,-7.15,false);ring.rotation.x=-Math.PI/2;
  }
  rounded(kitchen,[.54,.56,.43],.055,darkSteel,7.3,1.30,-7.15);
  rounded(kitchen,[.42,.30,.025],.012,steel,7.3,1.34,-6.925);
  rounded(kitchen,[.47,.025,.30],.01,darkSteel,7.3,1.025,-7.02);
  mesh(kitchen,new THREE.LatheGeometry([new THREE.Vector2(.10,0),new THREE.Vector2(.145,.025),new THREE.Vector2(.15,.12),new THREE.Vector2(.13,.23),new THREE.Vector2(.08,.28)],40),steel,7.95,1.03,-7.15);
  rounded(kitchen,[.15,.025,.15],.012,rubber,7.95,1.32,-7.15);
  tube(kitchen,[[8.04,1.30,-7.15],[8.15,1.28,-7.15],[8.15,1.10,-7.15],[8.07,1.08,-7.15]],.017,rubber);
  tube(kitchen,[[7.83,1.14,-7.15],[7.77,1.24,-7.15],[7.75,1.28,-7.15]],.026,steel);
  // Coffee group head, portafilter, cup and a ribbed drip tray.
  for(const x of [7.18,7.42]){sphere(kitchen,[.047,.047,.018],darkSteel,x,1.47,-6.913);tube(kitchen,[[x,1.28,-6.88],[x,1.23,-6.79],[x+.12,1.23,-6.79]],.016,darkSteel);}
  for(let i=0;i<10;i++)rounded(kitchen,[.008,.012,.15],.003,steel,7.10+i*.044,1.035,-6.94,false);
  const cup=mesh(kitchen,new THREE.LatheGeometry([new THREE.Vector2(.033,0),new THREE.Vector2(.045,.008),new THREE.Vector2(.052,.09),new THREE.Vector2(.046,.095),new THREE.Vector2(.039,.018)],32),porcelain,7.28,1.047,-6.91);
  tube(kitchen,[[7.32,1.07,-6.91],[7.355,1.085,-6.91],[7.35,1.12,-6.91],[7.33,1.13,-6.91]],.006,porcelain,16);
  batch(kitchen);
}
