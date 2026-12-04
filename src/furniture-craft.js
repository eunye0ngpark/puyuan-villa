import * as THREE from 'three';
import { buildObjectCraft } from './object-craft.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Close-up replacements and joinery supplement the batched Blender furniture.
// It follows the same room groups, so floor and roof controls still work.
export function buildFurnitureCraft(groups) {
  // The Blender source batches every material into one mesh. Remove only the
  // old furnishings before placing their close-up replacements;
  // otherwise two different surfaces occupy the same space and flicker.
  const beds = [
    { floor: 1, x: -10, z: -5, width: 2.0, base: .55 },
    { floor: 2, x: -10, z: -3.2, width: 2.45, base: 4.15 },
    { floor: 2, x: 10, z: -5, width: 2.0, base: 4.15 },
  ];
  const toilets = [
    { floor: 1, x: -5.15, z: -6.5, base: .55 },
    { floor: 2, x: -3.65, z: -6.5, base: 4.15 },
  ];
  const sourceZones = new Map();
  const addZone = (floor, material, bounds) => {
    const key = `Floor${floor}__${material}`;
    if (!sourceZones.has(key)) sourceZones.set(key, []);
    sourceZones.get(key).push(bounds);
  };
  for (const { floor, x, z, width, base } of beds) {
    const bedding = [x - width / 2 - .14, x + width / 2 + .14,
      base + .24, base + 1.4, z - .98, z + 1.18];
    for (const mat of ['white', 'fabric', 'fabricDark', 'fabricRust'])
      addZone(floor, mat, bedding);
  }
  for (const { floor, x, z, base } of toilets) {
    const fixture = [x - .52, x + .52, base + .05, base + 1.25,
      z - .58, z + .60];
    for (const mat of ['ceramic', 'white']) addZone(floor, mat, fixture);
  }
  const sofas = [[1,-2.2,.5,3.15,0],[1,3.6,2.4,2.7,-Math.PI/2],
    [1,-7.9,-1.7,1.8,-Math.PI/2],[2,-7.6,.1,2.2,-Math.PI/2],
    [2,12.1,-1.7,1.8,-Math.PI/2],[2,12.9,5.6,2.2,-Math.PI/2]];
  for (const [f,x,z,w,yaw] of sofas) {
    const base=f===1?.55:4.15, dx=yaw===0?w/2+.04:.53, dz=yaw===0?.53:w/2+.04;
    for (const mat of ['fabric','fabricDark','fabricRust'])
      addZone(f,mat,[x-dx,x+dx,base+.34,base+1.32,z-dz,z+dz]);
  }
  for (const [f,x,z,w,h] of [[1,-10.65,.25,6,2.75],[2,6.55,4.2,1,2.1],[2,13.45,4.2,1,2.1]]) {
    const base=f===1?.55:4.15;
    for (const mat of ['bookRed','bookGreen','bookBlue','paper'])
      addZone(f,mat,[x-w/2,x+w/2,base+.12,base+h,z-.01,z+.26]);
  }
  for (const x of [8.6,11.4]) {
    for (const mat of ['blackMetal','screen']) addZone(2,mat,[x-.4,x+.4,5.15,6.01,1.05,1.28]);
    addZone(2,'black',[x-.28,x+.28,4.98,5.04,1.54,1.76]);
  }
  for (const x of [7.65,12.35]) for (const mat of ['blackMetal','emissiveCool'])
    addZone(2,mat,[x-.24,x+.24,4.19,5.36,.86,1.57]);
  for (const mat of ['steel','bronze']) addZone(1,mat,[8.1,9.28,1.45,2.01,-7.55,-6.8]);
  addZone(1,'walnut',[6.4,13.6,1.43,1.47,-7.65,-6.85]);
  for(const mat of ['blackMetal','steel']) addZone(1,mat,[6.99,7.61,1.54,2.16,-7.4,-6.85]);
  for(const mat of ['blackMetal','steel']) addZone(1,mat,[7.77,8.28,1.55,1.91,-7.34,-6.96]);
  for(const mat of ['steel']) addZone(1,mat,[9.30,10.30,1.57,1.63,-7.35,-6.95]);
  // Replace the continuous worktop with four pieces around a genuine sink opening.
  addZone(1,'marble',[6.36,13.64,1.44,1.56,-7.67,-6.83]);
  for (const [name, zones] of sourceZones) {
    const floor = name.startsWith('Floor1') ? groups.Floor1 : groups.Floor2;
    const source = floor.getObjectByName(name);
    if (!source?.isMesh) continue;
    source.updateWorldMatrix(true, false);
    const geometry = source.geometry;
    const positions = geometry.getAttribute('position');
    const oldIndex = geometry.index?.array;
    const triangleCount = (oldIndex?.length ?? positions.count) / 3;
    const kept = [];
    const point = new THREE.Vector3();
    for (let t = 0; t < triangleCount; t++) {
      const a = oldIndex ? oldIndex[t * 3] : t * 3;
      const b = oldIndex ? oldIndex[t * 3 + 1] : t * 3 + 1;
      const c = oldIndex ? oldIndex[t * 3 + 2] : t * 3 + 2;
      point.set(
        (positions.getX(a) + positions.getX(b) + positions.getX(c)) / 3,
        (positions.getY(a) + positions.getY(b) + positions.getY(c)) / 3,
        (positions.getZ(a) + positions.getZ(b) + positions.getZ(c)) / 3,
      ).applyMatrix4(source.matrixWorld);
      const remove = zones.some(([x0, x1, y0, y1, z0, z1]) =>
        point.x >= x0 && point.x <= x1 && point.y >= y0 && point.y <= y1 &&
        point.z >= z0 && point.z <= z1);
      if (!remove) kept.push(a, b, c);
    }
    geometry.setIndex(kept);
    geometry.computeBoundingSphere();
  }
  const find = name => groups.Floor1.getObjectByName(`Floor1__${name}`)?.material;
  const fabricBase = find('fabric');
  const material = (color, roughness = .75, metalness = 0, source = null) => {
    const m = source?.clone() ?? new THREE.MeshStandardMaterial();
    m.color.set(color);
    m.roughness = roughness;
    m.metalness = metalness;
    m.side = THREE.FrontSide;
    return m;
  };
  const linen = material(0xe7e2d8, .93, 0, fabricBase);
  const duvet = material(0xc9c3b7, .96, 0, fabricBase);
  const moss = material(0x68736a, .91, 0, fabricBase);
  const warm = material(0xb99f8f, .92, 0, fabricBase);
  const darkLinen = material(0x616a64, .91, 0, fabricBase);
  const walnut = find('walnut')?.clone() ?? material(0x4b382f, .43);
  const steel = material(0xaeb8ba, .34, .78);
  const darkSteel = material(0x292e30, .42, .62);
  const rubber = material(0x242729, .94);
  const porcelain = material(0xe9e8e2, .17, 0);
  const porcelainEdge = material(0xd0d4d1, .35);
  const screen = material(0x172b32, .2, .08);
  screen.emissive = new THREE.Color(0x1c4b56);
  screen.emissiveIntensity = .45;
  const seam = material(0xa9a297, .96);

  function mesh(parent, geometry, mat, x, y, z, shadows = true) {
    const object = new THREE.Mesh(geometry, mat);
    object.position.set(x, y, z);
    object.castShadow = shadows;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  function rounded(parent, dims, radius, mat, x, y, z, shadows = true) {
    const r = Math.min(radius, ...dims.map(n => n * .46));
    return mesh(parent, new RoundedBoxGeometry(...dims, 5, r), mat, x, y, z, shadows);
  }
  function sphere(parent, dims, mat, x, y, z) {
    const object = mesh(parent, new THREE.SphereGeometry(1, 32, 20), mat, x, y, z);
    object.scale.set(...dims);
    return object;
  }
  function tube(parent, points, radius, mat, segments = 20) {
    return mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), segments, radius, 7, false), mat, 0, 0, 0, false);
  }
  function softPad(parent, dims, radius, mat, x, y, z, phase = 0) {
    const geometry = new RoundedBoxGeometry(...dims, 8, Math.min(radius, ...dims.map(n => n * .45)));
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const xx = p.getX(i), yy = p.getY(i), zz = p.getZ(i);
      const lift = .015 * Math.sin(xx * 8 + phase) * Math.sin(zz * 5 + phase * .7);
      const bulge = 1 + .025 * Math.cos(xx * 4 + zz * 3 + phase);
      const front = zz > 0 ? .025 * (1 - Math.min(1, Math.abs(xx) / (dims[0] * .5))) * (1 - Math.min(1, Math.abs(yy) / (dims[1] * .5))) : 0;
      p.setXYZ(i, xx * bulge, yy + (yy > 0 ? lift : 0), zz * bulge + front);
    }
    geometry.computeVertexNormals();
    return mesh(parent, geometry, mat, x, y, z);
  }
  function clothPillow(parent, width, height, depth, mat, x, y, z, phase) {
    const nx = 24, ny = 20;
    const vertices = [], uv = [], indices = [];
    const face = (front, u, v) => {
      const edge = Math.max(Math.abs(u), Math.abs(v));
      const body = 1 - Math.pow(edge, 5);
      const wrinkle = .004 * (Math.sin(u * 9 + v * 5 + phase) + .45 * Math.sin(v * 15 - phase)) * body;
      return (front ? depth * (.09 + .42 * body) : -depth * (.08 + .28 * body)) + wrinkle;
    };
    for (const front of [true, false]) {
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const u = i / nx * 2 - 1, v = j / ny * 2 - 1;
        const corner = Math.max(0, Math.abs(u) + Math.abs(v) - 1.64);
        vertices.push(u * width * .5 * (1 - corner * .12), v * height * .5 * (1 - corner * .12), face(front, u, v));
        uv.push(i / nx, j / ny);
      }
    }
    const n = (nx + 1) * (ny + 1);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      indices.push(a, b, c, b, d, c);
      indices.push(n + a, n + c, n + b, n + b, n + c, n + d);
    }
    const edgeIndex = [];
    for (let i = 0; i <= nx; i++) edgeIndex.push(i);
    for (let j = 1; j <= ny; j++) edgeIndex.push(j * (nx + 1) + nx);
    for (let i = nx - 1; i >= 0; i--) edgeIndex.push(ny * (nx + 1) + i);
    for (let j = ny - 1; j > 0; j--) edgeIndex.push(j * (nx + 1));
    for (let i = 0; i < edgeIndex.length; i++) {
      const a = edgeIndex[i], b = edgeIndex[(i + 1) % edgeIndex.length];
      indices.push(a, b, n + a, b, n + b, n + a);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    mesh(parent, geometry, mat, x, y, z);
    tube(parent, edgeIndex.filter((_, i) => i % 3 === 0).map(index => {
      const u = vertices[index * 3], v = vertices[index * 3 + 1];
      return [x + u, y + v, z + depth * .02];
    }).concat([[x - width * .5, y - height * .5, z + depth * .02]]), .004, seam, 50);
  }
  function localGroup(floor, x, base, z, yaw = 0, name = 'FurnitureDetail') {
    const group = new THREE.Group();
    group.name = name;
    group.position.set(x, base, z);
    group.rotation.y = yaw;
    groups[floor === 1 ? 'Floor1' : 'Floor2'].add(group);
    return group;
  }

  function duvetSurface(parent, width) {
    const nx = 30, nz = 36;
    const x0 = -(width - .07) / 2, z0 = -.32;
    const xSpan = width - .07, zSpan = 1.43;
    const vertices = [], uv = [], indices = [];
    const heightAt = (xx, zz) => {
      const tx = xx / (xSpan / 2), tz = (zz - z0) / zSpan;
      const loft = .11 * (1 - tx * tx) * (.5 + .5 * Math.sin(tz * Math.PI));
      const fold = .023 * Math.sin(zz * 13 + xx * 3) + .011 * Math.sin(xx * 22 - zz * 7);
      const edge = .04 * Math.pow(Math.abs(tx), 7) + .02 * Math.pow(tz, 7);
      return .93 + loft + fold - edge;
    };
    for (let j = 0; j <= nz; j++) {
      for (let i = 0; i <= nx; i++) {
        const xx = x0 + i / nx * xSpan, zz = z0 + j / nz * zSpan;
        vertices.push(xx, heightAt(xx, zz), zz);
        uv.push(i / nx * 2, j / nz * 2);
      }
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
    // Hanging fabric sides make the duvet read as one textile, not a top panel.
    const addSide = side => {
      const edgeX = side * xSpan / 2;
      for (let j = 0; j <= nz; j++) {
        const zz = z0 + j / nz * zSpan;
        vertices.push(edgeX, heightAt(edgeX, zz), zz);
        vertices.push(edgeX + side * .035, .57 + .018 * Math.sin(zz * 9), zz);
        uv.push(0, j / nz * 2, .2, j / nz * 2);
      }
      const first = vertices.length / 3 - (nz + 1) * 2;
      for (let j = 0; j < nz; j++) {
        const a = first + j * 2, b = a + 1, c = a + 2, d = a + 3;
        indices.push(a, b, c, c, b, d);
      }
    };
    addSide(-1); addSide(1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const cloth = duvet.clone(); cloth.side = THREE.DoubleSide;
    mesh(parent, g, cloth, 0, 0, 0);
    tube(parent, Array.from({ length: 19 }, (_, i) => {
      const xx = x0 + i / 18 * xSpan;
      return [xx, heightAt(xx, z0 + zSpan) + .008, z0 + zSpan + .006];
    }), .008, seam, 36);
  }

  function bed(floor, x, z, width) {
    const base = floor === 1 ? .55 : 4.15;
    const group = localGroup(floor, x, base, z, 0, 'SculptedBedding');
    rounded(group, [width + .075, .43, 2.22], .14, linen, 0, .61, 0);
    duvetSurface(group, width);
    for (const side of [-1, 1]) {
      const px = side * width * .245;
      const pillow = softPad(group, [width * .47, .20, .53], .09, linen, px, 1.02, -.66, side * 1.7);
      pillow.rotation.y = side * .035;
      tube(group, [
        [px - width * .225, 1.00, -.88], [px - width * .21, 1.05, -.91],
        [px, 1.13, -.92], [px + width * .21, 1.05, -.91], [px + width * .225, 1.00, -.88],
      ], .006, seam, 22);
    }
  }

  function chair(floor, x, z, yaw, dark = false) {
    const base = floor === 1 ? .55 : 4.15;
    const group = localGroup(floor, x, base, z, yaw, dark ? 'SculptedDeskChair' : 'SculptedDiningChair');
    softPad(group, [.66, .18, .63], .09, dark ? darkLinen : linen, 0, .53, .025, x + z);
    // Continuous bent shell, with a wider shoulder and a narrow waist.
    const vertices = [], uv = [], indices = [];
    const nx = 18, ny = 18;
    for (let j = 0; j <= ny; j++) {
      const t = j / ny;
      const y = .56 + t * .75;
      const half = .23 + .105 * Math.sin(t * Math.PI);
      for (let i = 0; i <= nx; i++) {
        const u = i / nx * 2 - 1;
        const xx = u * half;
        const zz = -.285 - .075 * Math.sin(t * Math.PI) + .055 * u * u;
        vertices.push(xx, y, zz);
        uv.push(i / nx, t);
      }
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      indices.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(indices); g.computeVertexNormals();
    const shellMat = walnut.clone(); shellMat.side = THREE.DoubleSide;
    mesh(group, g, shellMat, 0, 0, 0);
    softPad(group, [.56, .50, .08], .035, dark ? darkLinen : linen, 0, .94, -.19, x);
    for (const side of [-1, 1]) {
      tube(group, [[side * .30, .47, .17], [side * .32, .77, -.12], [side * .29, 1.22, -.31]], .023, walnut, 20);
    }
  }

  function sofa(floor, x, z, w, yaw, dark = false) {
    const base = floor === 1 ? .55 : 4.15;
    const group = localGroup(floor, x, base, z, yaw, 'SculptedSofa');
    const upholstery = dark ? darkLinen : linen;
    rounded(group,[w-.22,.25,.79],.10,upholstery,0,.47,.025);
    rounded(group,[w-.12,.60,.18],.075,upholstery,0,.91,-.39);
    const count = Math.max(2, Math.round(w / 1.05));
    for (let i=0;i<count;i++) {
      const cw=(w-.39)/count, cx=(i-(count-1)/2)*cw;
      softPad(group,[cw-.025,.19,.73],.085,upholstery,cx,.675,.06,i+2);
      const backGroup=new THREE.Group(); backGroup.position.set(cx,.99,-.22); backGroup.rotation.x=-.12; group.add(backGroup);
      clothPillow(backGroup,cw-.025,.55,.29,upholstery,0,0,0,i+4);
      tube(group,[[cx-cw*.44,.69,.39],[cx,.70,.425],[cx+cw*.44,.69,.39]],.0035,seam,18);
    }
    for (const side of [-1,1]) {
      rounded(group,[.18,.55,.92],.08,upholstery,side*(w/2-.09),.63,0);
      softPad(group,[.22,.15,.91],.065,upholstery,side*(w/2-.09),.92,0,side);
      const pillowGroup=new THREE.Group();
      pillowGroup.position.set(side*(w*.5-.44),.99,.10);
      pillowGroup.rotation.set(-.16,side*-.18,side*.15); group.add(pillowGroup);
      clothPillow(pillowGroup,.43,.44,.23,side<0?warm:moss,0,0,0,side*3);
    }
  }

  function toilet(floor, x, z) {
    const base = floor === 1 ? .55 : 4.15;
    const group = localGroup(floor, x, base, z, 0, 'SculptedSmartToilet');
    sphere(group, [.39, .31, .55], porcelain, 0, .44, .06);
    rounded(group, [.69, .66, .30], .12, porcelain, 0, .80, -.32);
    rounded(group, [.74, .075, .34], .035, porcelain, 0, 1.15, -.33);
    // Oval lid and distinct seat lip follow the elongated bowl.
    const lid = sphere(group, [.355, .046, .445], porcelain, 0, .72, .10);
    lid.rotation.x = -.035;
    const ring = mesh(group, new THREE.TorusGeometry(.285, .027, 10, 52), porcelainEdge, 0, .745, .10);
    ring.rotation.x = -Math.PI / 2;
    ring.scale.set(1.13, 1.48, 1);
    rounded(group, [.16, .022, .085], .01, steel, .22, 1.205, -.29, false);
  }

  function treadmill() {
    const base = .55, z = 8 - (8 - 3.2) * 2 / 3;
    const group = localGroup(1, 8.2, base, z, 0, 'SculptedTreadmill');
    rounded(group, [1.19, .22, 2.36], .09, darkSteel, 0, .23, 0);
    rounded(group, [.86, .025, 1.86], .012, rubber, 0, .40, .04, false);
    for (const side of [-1, 1]) {
      rounded(group, [.12, .08, 2.04], .035, steel, side * .52, .42, 0);
      tube(group, [[side * .47, .33, -.88], [side * .48, .78, -1.05], [side * .49, 1.20, -.98]], .047, darkSteel);
      tube(group, [[side * .49, 1.14, -.98], [side * .49, 1.14, -.45]], .038, rubber);
      sphere(group, [.105, .105, .105], darkSteel, side * .51, .23, .99);
    }
    rounded(group, [1.22, .31, .43], .13, darkSteel, 0, .38, -1.04);
    rounded(group, [.91, .46, .17], .06, darkSteel, 0, 1.31, -1.12);
    rounded(group, [.70, .31, .012], .008, screen, 0, 1.34, -1.015, false);
    tube(group, [[-.5, 1.17, -.94], [0, 1.15, -.94], [.5, 1.17, -.94]], .023, steel);
    for (let i = 0; i < 5; i++) {
      rounded(group, [.045, .006, .13], .003, darkSteel, -.2 + i * .1, .416, -.75, false);
    }
  }

  function fridge() {
    const group = localGroup(1, 12, .55, -7.1, 0, 'DetailedFrenchDoorRefrigerator');
    rounded(group, [1.29, 2.67, 1.03], .035, darkSteel, 0, 1.34, 0);
    for (const side of [-1, 1]) {
      rounded(group, [.605, 1.62, .045], .018, steel, side * .315, 1.80, .525);
      rounded(group, [.022, 1.28, .047], .008, darkSteel, side * .06, 1.78, .562, false);
      rounded(group, [.028, 1.10, .05], .009, steel, side * .055, 1.79, .593, false);
    }
    rounded(group, [1.23, .82, .05], .014, steel, 0, .55, .529);
    rounded(group, [.76, .035, .05], .01, darkSteel, 0, .88, .573, false);
    rounded(group, [.75, .024, .042], .009, steel, 0, .88, .60, false);
    rounded(group, [1.08, .045, .025], .01, rubber, 0, .11, .54, false);
    rounded(group, [.28, .042, .011], .008, darkSteel, -.27, 2.53, .559, false);
  }

  bed(1, -10, -5, 2.0);
  bed(2, -10, -3.2, 2.45);
  bed(2, 10, -5, 2.0);
  sofa(1, -2.2, .5, 3.15, 0);
  sofa(1, 3.6, 2.4, 2.7, -Math.PI / 2);
  sofa(1, -10 + 2.1, -4 + 2.3, 1.8, -Math.PI / 2);
  sofa(2, -10 + 2.4, -2.2 + 2.3, 2.2, -Math.PI / 2);
  sofa(2, 10 + 2.1, -4 + 2.3, 1.8, -Math.PI / 2);
  sofa(2, 12.9, 5.6, 2.2, -Math.PI / 2, true);
  for (const [x, z, yaw] of [[-2.8,4.9,.15],[-.9,5.1,-.12],[-10,2.65,0],[-12.2,5.8,Math.PI],[-10.7,5.8,Math.PI]]) chair(1,x,z,yaw);
  chair(1, -12.7, -.75, Math.PI);
  chair(2, -12.7, 1.05, Math.PI);
  chair(2, 7.3, -.75, Math.PI);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    chair(1, 3 + Math.sin(a) * 2.05, -5.15 + Math.cos(a) * 2.05, a + Math.PI);
  }
  for (const x of [8.6,11.4]) chair(2,x,2.45,Math.PI,true);
  for (const [floor,x,z] of [[1,-5.15,-6.5],[2,-3.65,-6.5]]) toilet(floor,x,z);
  treadmill();
  fridge();
  buildObjectCraft(groups, { rounded, mesh, sphere, tube, localGroup, material, walnut, steel, darkSteel, rubber, porcelain });
}
