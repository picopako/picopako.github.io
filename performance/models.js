// Repair coarse LODs that drop architectural supports or table food,
// fix over-stretched farming villager arms/elbows, sculpt detailed roast
// chicken on the banquet platter, and smooth quantized organic normals.

function smoothNormals(o, material, minDot, onlySkin) {
  if (o.morph || !o.vertices || !o.indices) return;
  const r = o.ranges[0];
  const Index = o.long ? Uint32Array : Uint16Array;
  const idx = new Index(o.indices.buffer, o.indices.byteOffset + r.at, r.len);
  const dv = new DataView(o.vertices.buffer, o.vertices.byteOffset, o.vertices.byteLength);
  const n = o.n;
  const [ox, oy, oz] = o.offset;
  const [ex, ey, ez] = o.extent;
  const px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n);
  const onx = new Float32Array(n), ony = new Float32Array(n), onz = new Float32Array(n);
  const eligible = new Uint8Array(n);
  const groups = new Map();
  for (let i = 0; i < n; i++) {
    const p = i * 20;
    const ux = dv.getUint16(p, true), uy = dv.getUint16(p + 2, true), uz = dv.getUint16(p + 4, true);
    const mat = dv.getUint16(p + 6, true);
    if (onlySkin && Math.round(material[mat * 4 + 2]) !== 5) continue;
    eligible[i] = 1;
    px[i] = ox + ux * ex; py[i] = oy + uy * ey; pz[i] = oz + uz * ez;
    let nx = dv.getInt8(p + 8), ny = dv.getInt8(p + 9), nz = dv.getInt8(p + 10);
    const len = Math.hypot(nx, ny, nz) || 1;
    onx[i] = nx / len; ony[i] = ny / len; onz[i] = nz / len;
    const key = ((ux * 65536 + uy) * 65536 + uz) * 1024 + (mat & 1023);
    let list = groups.get(key);
    if (!list) { list = []; groups.set(key, list); }
    list.push(i);
  }
  const ax = new Float32Array(n), ay = new Float32Array(n), az = new Float32Array(n);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    if (!eligible[a] || !eligible[b] || !eligible[c]) continue;
    const abx = px[b] - px[a], aby = py[b] - py[a], abz = pz[b] - pz[a];
    const acx = px[c] - px[a], acy = py[c] - py[a], acz = pz[c] - pz[a];
    const fx = aby * acz - abz * acy;
    const fy = abz * acx - abx * acz;
    const fz = abx * acy - aby * acx;
    const fl = Math.hypot(fx, fy, fz);
    if (fl < 1e-12) continue;
    const fnx = fx / fl, fny = fy / fl, fnz = fz / fl;
    for (const v of [a, b, c]) {
      const dot = fnx * onx[v] + fny * ony[v] + fnz * onz[v];
      if (dot >= minDot) {
        ax[v] += fx; ay[v] += fy; az[v] += fz;
      } else if (-dot >= minDot) {
        ax[v] -= fx; ay[v] -= fy; az[v] -= fz;
      }
    }
  }
  const outX = new Float32Array(n), outY = new Float32Array(n), outZ = new Float32Array(n);
  for (const list of groups.values()) {
    if (list.length === 1) {
      const v = list[0];
      outX[v] = ax[v]; outY[v] = ay[v]; outZ[v] = az[v];
      continue;
    }
    for (let i = 0; i < list.length; i++) {
      const vi = list[i];
      let sx = ax[vi], sy = ay[vi], sz = az[vi];
      for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        const vj = list[j];
        if (onx[vi] * onx[vj] + ony[vi] * ony[vj] + onz[vi] * onz[vj] >= minDot) {
          sx += ax[vj]; sy += ay[vj]; sz += az[vj];
        }
      }
      outX[vi] = sx; outY[vi] = sy; outZ[vi] = sz;
    }
  }
  for (let i = 0; i < n; i++) {
    if (!eligible[i]) continue;
    const len = Math.hypot(outX[i], outY[i], outZ[i]);
    if (len < 1e-12) continue;
    const p = i * 20;
    dv.setInt8(p + 8, Math.max(-127, Math.min(127, Math.round(outX[i] / len * 127))));
    dv.setInt8(p + 9, Math.max(-127, Math.min(127, Math.round(outY[i] / len * 127))));
    dv.setInt8(p + 10, Math.max(-127, Math.min(127, Math.round(outZ[i] / len * 127))));
  }
}

// Connected components by quantized vertex position.
function meshComponents(o) {
  const Index = o.long ? Uint32Array : Uint16Array;
  const idx = new Index(o.indices.buffer, o.indices.byteOffset + o.ranges[0].at, o.ranges[0].len);
  const dv = new DataView(o.vertices.buffer, o.vertices.byteOffset, o.vertices.byteLength);
  const posId = new Map(), vPos = new Int32Array(o.n);
  let pCount = 0;
  for (let i = 0; i < o.n; i++) {
    const p = i * 20;
    const key = ((dv.getUint16(p, true) * 65536 + dv.getUint16(p + 2, true)) * 65536) + dv.getUint16(p + 4, true);
    let pid = posId.get(key);
    if (pid === undefined) { pid = pCount++; posId.set(key, pid); }
    vPos[i] = pid;
  }
  const par = new Int32Array(pCount);
  for (let i = 0; i < pCount; i++) par[i] = i;
  const find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let i = 0; i < idx.length; i += 3) {
    const a = find(vPos[idx[i]]), b = find(vPos[idx[i + 1]]), c = find(vPos[idx[i + 2]]);
    if (a !== b) par[a] = b;
    if (b !== c) par[b] = c;
  }
  const map = new Map();
  for (let i = 0; i < o.n; i++) {
    const r = find(vPos[i]);
    let arr = map.get(r);
    if (!arr) { arr = []; map.set(r, arr); }
    arr.push(i);
  }
  return [...map.values()].sort((a, b) => b.length - a.length);
}

// 2-bone analytical IK for an arm from shoulder S to wrist W with upper/forearm lengths uL, fL.
function solveElbow(S, W, uL, fL, pole) {
  let dx = W[0] - S[0], dy = W[1] - S[1], dz = W[2] - S[2];
  let d = Math.hypot(dx, dy, dz) || 1e-6;
  const maxD = (uL + fL) * 0.96;
  const minD = Math.abs(uL - fL) + 0.05;
  const clamped = Math.max(minD, Math.min(maxD, d));
  const ux = dx / d, uy = dy / d, uz = dz / d;
  // Pull wrist in if over-extended
  const W2 = [S[0] + ux * clamped, S[1] + uy * clamped, S[2] + uz * clamped];
  const a = (uL * uL - fL * fL + clamped * clamped) / (2 * clamped);
  const h = Math.sqrt(Math.max(0, uL * uL - a * a));
  // Orthogonalize pole against axis u
  const pd = pole[0] * ux + pole[1] * uy + pole[2] * uz;
  let bx = pole[0] - pd * ux, by = pole[1] - pd * uy, bz = pole[2] - pd * uz;
  const bl = Math.hypot(bx, by, bz) || 1;
  bx /= bl; by /= bl; bz /= bl;
  const E = [
    S[0] + ux * a + bx * h,
    S[1] + uy * a + by * h,
    S[2] + uz * a + bz * h
  ];
  return { E, W: W2 };
}

// Fix the four plowing/hoeing villagers (794, 800, 806, 807) whose arms are
// stretched to 0.75-0.96 m with unnatural rubber-hose elbows. Shorten the hoe
// reach toward the torso, rebuild each arm's 10 morph keyframes with true
// 2-bone anatomical elbow bends, and store per-villager wrist offsets so their
// paired hand instances stay locked to the cuffs and hoe handle.
function fixFarmingArms(scene) {
  const farmerIds = [794, 800, 806, 807];
  const handShifts = []; // { farmerInst, handInst, localDelta: [dx,dy,dz] }
  for (const id of farmerIds) {
    const o = scene.items.find(x => x.id === id);
    const sh = scene.tracks?.shapes?.get(id);
    if (!o || !sh || sh.rank !== 0) continue;
    const comps = meshComponents(o);
    if (comps.length < 18) continue;
    // Identify arms (2 largest comps, 1440 verts each), cuffs (132 verts each), and hoe (mats 295/296/299 at y < -0.25)
    const arms = comps.filter(c => c.length === 1440);
    const cuffs = comps.filter(c => c.length === 132);
    if (arms.length !== 2 || cuffs.length !== 2) continue;
    // Map vertex index -> canonical row in shape.points (shape.order[row] === vertex)
    const rowOf = new Int32Array(o.n).fill(-1);
    for (let r = 0; r < sh.order.length; r++) rowOf[sh.order[r]] = r;
    const { points, origin, scale, size } = sh;
    const nFrames = points.length / size;
    const [ox, oy, oz] = origin;
    const [sx, sy, sz] = scale;
    const getP = (f, row) => {
      const u = f * size + row * 3;
      return [ox + sx * points[u], oy + sy * points[u + 1], oz + sz * points[u + 2]];
    };
    const setP = (f, row, x, y, z) => {
      const u = f * size + row * 3;
      points[u] = Math.max(0, Math.min(65535, Math.round((x - ox) / sx)));
      points[u + 1] = Math.max(0, Math.min(65535, Math.round((y - oy) / sy)));
      points[u + 2] = Math.max(0, Math.min(65535, Math.round((z - oz) / sz)));
    };
    // Identify left arm (x < -0.1, higher wrist) vs right arm (x > -0.05, lower wrist)
    const armMeanX = c => {
      let s = 0; for (const v of c) s += getP(0, rowOf[v])[0]; return s / c.length;
    };
    arms.sort((a, b) => armMeanX(a) - armMeanX(b)); // arms[0] = left (x<0), arms[1] = right (x>0)
    cuffs.sort((a, b) => armMeanX(a) - armMeanX(b));
    // Hoe components: small comps (<= 60 verts) with mean y < -0.25
    const hoeVerts = [];
    for (const c of comps) {
      if (c.length > 60) continue;
      let my = 0; for (const v of c) my += getP(0, rowOf[v])[1]; my /= c.length;
      if (my < -0.25) for (const v of c) hoeVerts.push(v);
    }
    // Pull hoe & wrists naturally closer to the torso (reduces arm reach from ~0.85m to ~0.56m)
    const hoeShift = [0.03, 0.17, 0.08];
    const armShift = [
      [0.05, 0.15, 0.06], // left cuff/wrist: tuck slightly inward & closer
      [0.01, 0.19, 0.10]  // right cuff/wrist: shorten over-extended lower arm
    ];
    // Pre-compute per-vertex parameter t along each arm (0 = shoulder, 1 = wrist) on frame 0
    const armParams = arms.map((verts, ai) => {
      const zs = verts.map(v => getP(0, rowOf[v])[2]);
      const zMin = Math.min(...zs), zMax = Math.max(...zs);
      const span = Math.max(0.1, zMax - zMin);
      const tArr = new Float32Array(verts.length);
      for (let i = 0; i < verts.length; i++) {
        tArr[i] = Math.max(0, Math.min(1, (zMax - zs[i]) / span));
      }
      return { verts, tArr, ai };
    });
    // Process every stored keyframe in the shape tape
    for (let f = 0; f < nFrames; f++) {
      // Shift hoe vertices
      for (const v of hoeVerts) {
        const r = rowOf[v];
        const p = getP(f, r);
        setP(f, r, p[0] + hoeShift[0], p[1] + hoeShift[1], p[2] + hoeShift[2]);
      }
      // Shift cuffs
      for (let ai = 0; ai < 2; ai++) {
        const d = armShift[ai];
        for (const v of cuffs[ai]) {
          const r = rowOf[v];
          const p = getP(f, r);
          setP(f, r, p[0] + d[0], p[1] + d[1], p[2] + d[2]);
        }
      }
      // Rebuild each arm with smooth 2-bone anatomical IK
      for (const { verts, tArr, ai } of armParams) {
        // Compute original shoulder S (t < 0.12), original mid M (0.44 < t < 0.56), original wrist W (t > 0.88)
        const S = [0, 0, 0], M = [0, 0, 0], W = [0, 0, 0];
        let cS = 0, cM = 0, cW = 0;
        const origP = new Float32Array(verts.length * 3);
        for (let i = 0; i < verts.length; i++) {
          const p = getP(f, rowOf[verts[i]]);
          origP[i * 3] = p[0]; origP[i * 3 + 1] = p[1]; origP[i * 3 + 2] = p[2];
          const t = tArr[i];
          if (t < 0.12) { S[0] += p[0]; S[1] += p[1]; S[2] += p[2]; cS++; }
          else if (t > 0.44 && t < 0.56) { M[0] += p[0]; M[1] += p[1]; M[2] += p[2]; cM++; }
          else if (t > 0.88) { W[0] += p[0]; W[1] += p[1]; W[2] += p[2]; cW++; }
        }
        if (!cS || !cM || !cW) continue;
        for (let k = 0; k < 3; k++) { S[k] /= cS; M[k] /= cM; W[k] /= cW; }
        const d = armShift[ai];
        const targetW = [W[0] + d[0], W[1] + d[1], W[2] + d[2]];
        // Natural human upper arm (0.29 m) and forearm (0.27 m) with backward/outward elbow pole
        const pole = ai === 0 ? [-0.55, 0.72, -0.35] : [0.55, 0.72, -0.35];
        const { E, W: Wnew } = solveElbow(S, targetW, 0.295, 0.275, pole);
        // Sample original & new smooth quadratic-blended 2-bone centerline at parameter t
        const evalChain = (A, B, C, t) => {
          // Slight smoothing around the elbow joint (t=0.5) so sleeve drapes naturally without pinching
          const s = t < 0.5 ? t * 2 : (t - 0.5) * 2;
          const lin = t < 0.5
            ? [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s, A[2] + (B[2] - A[2]) * s]
            : [B[0] + (C[0] - B[0]) * s, B[1] + (C[1] - B[1]) * s, B[2] + (C[2] - B[2]) * s];
          const u = 1 - t;
          const bez = [
            u * u * A[0] + 2 * u * t * B[0] + t * t * C[0],
            u * u * A[1] + 2 * u * t * B[1] + t * t * C[1],
            u * u * A[2] + 2 * u * t * B[2] + t * t * C[2]
          ];
          // Blend 72% crisp 2-bone + 28% smooth curve at elbow
          return [lin[0] * 0.72 + bez[0] * 0.28, lin[1] * 0.72 + bez[1] * 0.28, lin[2] * 0.72 + bez[2] * 0.28];
        };
        for (let i = 0; i < verts.length; i++) {
          const t = tArr[i];
          const oldC = evalChain(S, M, W, t);
          const newC = evalChain(S, E, Wnew, t);
          // Fade displacement smoothly to 0 at shoulder (t < 0.08) so torso seam never opens
          const w = t < 0.08 ? t / 0.08 : 1;
          const rx = origP[i * 3] - oldC[0], ry = origP[i * 3 + 1] - oldC[1], rz = origP[i * 3 + 2] - oldC[2];
          setP(f, rowOf[verts[i]],
            origP[i * 3] + (newC[0] - oldC[0]) * w,
            origP[i * 3 + 1] + (newC[1] - oldC[1]) * w,
            origP[i * 3 + 2] + (newC[2] - oldC[2]) * w);
        }
      }
    }
    // Pair the two hand instances (always inst+1 = left hand, inst+2 = right hand)
    const fInst = o.ids[0];
    handShifts.push(
      { farmerInst: fInst, handInst: fInst + 1, delta: armShift[0] },
      { farmerInst: fInst, handInst: fInst + 2, delta: armShift[1] }
    );
  }
  scene._handShifts = handShifts;
  if (handShifts.length) scene.tracks?.keepLive?.(new Set(handShifts.map(s => s.handInst)));
}

// Apply the villager-local wrist shifts to paired hand matrices right after tracks.animate().
function syncFarmingHands(scene) {
  const shifts = scene._handShifts;
  if (!shifts?.length) return;
  const m = scene.m;
  for (let i = 0; i < shifts.length; i++) {
    const { farmerInst, handInst, delta } = shifts[i];
    const fk = farmerInst * 12, hk = handInst * 12;
    if (m[fk + 11] < -200 || m[hk + 11] < -200) continue;
    const dx = delta[0], dy = delta[1], dz = delta[2];
    m[hk + 9] += m[fk] * dx + m[fk + 3] * dy + m[fk + 6] * dz;
    m[hk + 10] += m[fk + 1] * dx + m[fk + 4] * dy + m[fk + 7] * dz;
    m[hk + 11] += m[fk + 2] * dx + m[fk + 5] * dy + m[fk + 8] * dz;
  }
}

// Procedurally sculpt a detailed Chinese roast chicken (烧鸡) with plump breast,
// keel ridge, tucked drumsticks with exposed ivory bone tips, folded wings,
// and scallion/ginger garnish on the center red lacquer platter (z = 0.422).
function sculptRoastChicken(o, isCarved) {
  if (!o || o.morph || !o.vertices || !o.indices) return;
  const dv = new DataView(o.vertices.buffer, o.vertices.byteOffset, o.vertices.byteLength);
  const [ox, oy, oz] = o.offset;
  const [ex, ey, ez] = o.extent;
  const Index = o.long ? Uint32Array : Uint16Array;

  // 1. Identify crude original chicken triangles on the center platter (mats 190/191, r < 0.165, z > 0.422)
  // In id=588 (carved), keep the carved meat slices at x > 0.065 (mats 198/200/190).
  const isOldChickenVert = new Uint8Array(o.n);
  for (let i = 0; i < o.n; i++) {
    const p = i * 20;
    const mat = dv.getUint16(p + 6, true);
    if (mat !== 190 && mat !== 191) continue;
    const x = ox + dv.getUint16(p, true) * ex;
    const y = oy + dv.getUint16(p + 2, true) * ey;
    const z = oz + dv.getUint16(p + 4, true) * ez;
    if (Math.hypot(x, y) < 0.165 && z > 0.421) {
      if (isCarved && x > 0.062 && z < 0.460) continue; // keep carved slices in id=588
      isOldChickenVert[i] = 1;
    }
  }

  // 2. Build procedural high-detail roast chicken geometry in local platter coordinates
  const newVerts = []; // { x, y, z, nx, ny, nz, r, g, b, mat }
  const newTris = [];

  const addSurface = (nu, nv, mat, evalFn) => {
    const base = newVerts.length;
    const grid = [];
    for (let iu = 0; iu <= nu; iu++) {
      const u = iu / nu;
      const row = [];
      for (let iv = 0; iv <= nv; iv++) {
        const v = iv / nv;
        const pt = evalFn(u, v);
        row.push(newVerts.length);
        newVerts.push({ x: pt.x, y: pt.y, z: pt.z, nx: 0, ny: 0, nz: 1, r: pt.r, g: pt.g, b: pt.b, mat });
      }
      grid.push(row);
    }
    for (let iu = 0; iu < nu; iu++) {
      for (let iv = 0; iv < nv; iv++) {
        const a = grid[iu][iv], b = grid[iu + 1][iv], c = grid[iu + 1][iv + 1], d = grid[iu][iv + 1];
        newTris.push(a, b, c, a, c, d);
      }
    }
  };

  // Golden-brown roast glaze coloring: darker caramelized on top/ridges, warm amber on flanks
  const roastColor = (z, x, y, extraDark = 0) => {
    const h = Math.max(0, Math.min(1, (z - 0.43) / 0.13));
    const speck = 0.06 * Math.sin(x * 165 + y * 131) * Math.cos(y * 147 - z * 190);
    const brown = Math.min(1, h * 0.72 + extraDark + speck);
    // Warm honey-gold (192,118,56) -> rich roasted mahogany (102,44,18)
    const r = Math.round(196 - 94 * brown);
    const g = Math.round(122 - 78 * brown);
    const b = Math.round(56 - 38 * brown);
    return [Math.max(45, Math.min(230, r)), Math.max(22, Math.min(180, g)), Math.max(10, Math.min(120, b))];
  };

  // Orient chicken along X (id=587) or rotated ~75 deg (id=588) to match the platter layout
  const yaw = isCarved ? 1.32 : 0.05;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cx0 = isCarved ? -0.022 : -0.008;
  const cy0 = isCarved ? 0.002 : 0.0;
  const rot = (x, y, z) => ({
    x: cx0 + x * cy - y * sy,
    y: cy0 + x * sy + y * cy,
    z
  });

  // A. Sculpted Chicken Body (plump breast, keel ridge, tapered tail, neck cavity)
  addSurface(28, 22, 190, (u, v) => {
    const phi = u * Math.PI; // 0 = neck/front (-x), PI = tail/rear (+x)
    const th = v * Math.PI * 2;
    const sp = Math.sin(phi), cp = Math.cos(phi);
    // Asymmetric pear-shaped poultry body
    const lx = -0.118 * cp * (cp < 0 ? 1.04 : 0.94);
    const breast = Math.exp(-Math.pow((u - 0.42) / 0.24, 2));
    const width = (0.068 + 0.016 * breast) * Math.pow(sp, 0.85);
    const height = (0.058 + 0.024 * breast) * Math.pow(sp, 0.82);
    const ly = width * Math.sin(th);
    let lz = height * Math.cos(th);
    // Flatten underside resting on platter + add pronounced breast keel ridge on top
    if (lz < 0) lz *= 0.62;
    const keel = Math.max(0, Math.cos(th)) ** 5 * 0.014 * breast;
    // Subtle skin dimpling / plump lobes
    const lobe = 0.003 * Math.sin(th * 2) * sp;
    const pz = 0.478 + lz + keel + lobe;
    const p = rot(lx, ly, pz);
    const [r, g, b] = roastColor(p.z, p.x, p.y, keel * 14);
    return { ...p, r, g, b };
  });

  // B. Two Plump Drumsticks (thigh + tapered lower leg + exposed ivory bone knuckle!)
  for (const side of [-1, 1]) {
    if (isCarved && side < 0) continue; // one leg already carved in id=588!
    // Thigh + drumstick flesh
    addSurface(20, 14, 190, (u, v) => {
      const th = v * Math.PI * 2;
      // Spine curves from hip (rear-side) forward & upward to drumstick tip
      const sx = 0.025 + 0.095 * u - 0.015 * u * u;
      const sy = side * (0.068 + 0.018 * Math.sin(u * Math.PI) - 0.024 * u);
      const sz = 0.464 + 0.034 * Math.sin(u * Math.PI * 0.85) + 0.026 * u;
      // Plump drumstick profile: fat at thigh/mid-leg (u~0.35), tapers sharply at knuckle (u=1)
      const rad = 0.037 * Math.sin(Math.pow(u, 0.65) * Math.PI * 0.92) + 0.008 * (1 - u);
      const lx = sx + rad * 0.45 * Math.cos(th);
      const ly = sy + rad * 0.95 * Math.sin(th);
      const lz = sz + rad * 0.92 * Math.cos(th);
      const p = rot(lx, ly, lz);
      const [r, g, b] = roastColor(p.z, p.x, p.y, u > 0.72 ? 0.25 : 0.08);
      return { ...p, r, g, b };
    });
    // Exposed drumstick bone & knuckle tip (ivory-cream, unmistakably roast chicken!)
    addSurface(10, 10, 191, (u, v) => {
      const th = v * Math.PI * 2;
      const sx = 0.108 + 0.036 * u;
      const sy = side * (0.046 - 0.014 * u);
      const sz = 0.494 + 0.022 * u;
      // Narrow shaft flaring into double-condyle bone knuckle at u=0.85
      const knob = Math.exp(-Math.pow((u - 0.84) / 0.18, 2));
      const rad = (0.007 + 0.007 * knob) * Math.sin(Math.max(0.05, Math.min(0.98, u)) * Math.PI * 0.96 + 0.1);
      const lx = sx + rad * 0.5 * Math.cos(th);
      const ly = sy + rad * (1 + 0.35 * knob * Math.abs(Math.sin(th))) * Math.sin(th);
      const lz = sz + rad * Math.cos(th);
      const p = rot(lx, ly, lz);
      return { ...p, r: 222, g: 204, b: 172 };
    });
  }

  // C. Two Folded Wings tucked neatly along the front flanks
  for (const side of [-1, 1]) {
    addSurface(16, 12, 190, (u, v) => {
      const th = v * Math.PI * 2;
      // Folded V-wing hugging the chest
      const sx = -0.072 + 0.092 * u;
      const sy = side * (0.066 + 0.014 * Math.sin(u * Math.PI));
      const sz = 0.470 + 0.018 * Math.sin(u * Math.PI * 0.9);
      const radY = 0.017 * Math.sin(u * Math.PI * 0.94 + 0.08);
      const radZ = 0.024 * Math.sin(u * Math.PI * 0.94 + 0.08);
      const p = rot(sx, sy + radY * Math.sin(th), sz + radZ * Math.cos(th));
      const [r, g, b] = roastColor(p.z, p.x, p.y, 0.22);
      return { ...p, r, g, b };
    });
  }

  // D. Fresh green scallion/cilantro leaves & golden ginger slices around the base on the platter
  for (let g = 0; g < 8; g++) {
    const ang = g * 0.785 + 0.3;
    const gx = Math.cos(ang) * 0.135, gy = Math.sin(ang) * 0.118;
    const isGinger = g % 3 === 0;
    addSurface(6, 4, 188, (u, v) => {
      const a = ang + (u - 0.5) * 0.7;
      const len = isGinger ? 0.022 : 0.036;
      const wid = isGinger ? 0.016 : 0.010;
      const lx = gx + Math.cos(a) * (u - 0.5) * len - Math.sin(a) * (v - 0.5) * wid;
      const ly = gy + Math.sin(a) * (u - 0.5) * len + Math.cos(a) * (v - 0.5) * wid;
      const lz = 0.427 + 0.007 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
      const p = rot(lx, ly, lz);
      return isGinger
        ? { ...p, r: 205, g: 168, b: 84 }
        : { ...p, r: 62, g: 118, b: 48 };
    });
  }

  // 3. Compute smooth area-weighted vertex normals for the sculpted chicken
  for (let i = 0; i < newTris.length; i += 3) {
    const a = newVerts[newTris[i]], b = newVerts[newTris[i + 1]], c = newVerts[newTris[i + 2]];
    const fx = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y);
    const fy = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z);
    const fz = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    a.nx += fx; a.ny += fy; a.nz += fz;
    b.nx += fx; b.ny += fy; b.nz += fz;
    c.nx += fx; c.ny += fy; c.nz += fz;
  }

  // 4. Append new vertices & rebuild filtered LOD index ranges
  const baseV = o.n;
  const totalV = baseV + newVerts.length;
  const outLong = o.long || totalV > 65535;
  const OutIndex = outLong ? Uint32Array : Uint16Array;

  const vertsOut = new Uint8Array(totalV * 20);
  vertsOut.set(o.vertices);
  const outDV = new DataView(vertsOut.buffer);
  for (let i = 0; i < newVerts.length; i++) {
    const v = newVerts[i];
    const p = (baseV + i) * 20;
    const ux = Math.max(0, Math.min(65535, Math.round((v.x - ox) / ex)));
    const uy = Math.max(0, Math.min(65535, Math.round((v.y - oy) / ey)));
    const uz = Math.max(0, Math.min(65535, Math.round((v.z - oz) / ez)));
    outDV.setUint16(p, ux, true);
    outDV.setUint16(p + 2, uy, true);
    outDV.setUint16(p + 4, uz, true);
    outDV.setUint16(p + 6, v.mat, true);
    const nl = Math.hypot(v.nx, v.ny, v.nz) || 1;
    outDV.setInt8(p + 8, Math.max(-127, Math.min(127, Math.round(v.nx / nl * 127))));
    outDV.setInt8(p + 9, Math.max(-127, Math.min(127, Math.round(v.ny / nl * 127))));
    outDV.setInt8(p + 10, Math.max(-127, Math.min(127, Math.round(v.nz / nl * 127))));
    vertsOut[p + 12] = v.r; vertsOut[p + 13] = v.g; vertsOut[p + 14] = v.b; vertsOut[p + 15] = 255;
  }

  const keptLists = [0, 1].map(li => {
    const r = o.ranges[li];
    const src = new Index(o.indices.buffer, o.indices.byteOffset + r.at, r.len);
    const out = [];
    for (let i = 0; i < src.length; i += 3) {
      const a = src[i], b = src[i + 1], c = src[i + 2];
      if (isOldChickenVert[a] || isOldChickenVert[b] || isOldChickenVert[c]) continue;
      out.push(a, b, c);
    }
    for (let i = 0; i < newTris.length; i++) out.push(baseV + newTris[i]);
    return out;
  });

  const pad = len => outLong ? len : len + (len & 1);
  const len0 = keptLists[0].length, len1 = keptLists[1].length;
  const totalIdx = pad(len0) + pad(len1);
  const idxBuf = new OutIndex(totalIdx);
  idxBuf.set(keptLists[0], 0);
  idxBuf.set(keptLists[1], pad(len0));
  const bpe = OutIndex.BYTES_PER_ELEMENT;
  const r0 = { at: 0, len: len0 };
  const r1 = { at: pad(len0) * bpe, len: len1 };

  o.vertices = vertsOut;
  o.indices = new Uint8Array(idxBuf.buffer);
  o.n = totalV;
  o.long = outLong;
  o.ranges = [r0, r1, r1];
}

function refineModels(scene) {
  const material = scene.raw.material;
  // Lakeside pavilion (1121-1125): LOD2 drops up to 59% of pillars/brackets/platform.
  // Village house timber frames (518, 530, 542, 550): LOD2 drops 69-87% of posts.
  const keepMid = new Set([1121, 1122, 1123, 1125, 518, 530, 542, 550]);
  // Village house lower walls (515, 528, 539, 547): both LOD1 & LOD2 drop lower half of walls (47-54% shrink).
  const keepFull = new Set([515, 528, 539, 547]);
  const landmarks = new Set([1121, 1122, 1123, 1124, 1125]);
  const foodSmooth = new Set([587, 588, 589]);
  for (const o of scene.items) {
    if (keepFull.has(o.id) && o.ranges[0]) {
      o.ranges[1] = o.ranges[0];
      o.ranges[2] = o.ranges[0];
    } else if (keepMid.has(o.id) && o.ranges[1] && o.ranges[2] !== o.ranges[1]) {
      o.ranges[2] = o.ranges[1];
    }
    if (landmarks.has(o.id)) o.landmark = true;
    if (o.id === 587) sculptRoastChicken(o, false);
    else if (o.id === 588) sculptRoastChicken(o, true);
    if (foodSmooth.has(o.id)) smoothNormals(o, material, 0.64, false);
    else if (o.kind === 5 && !o.morph) smoothNormals(o, material, o.n >= 8000 ? 0.57 : 0.50, o.n >= 8000);
  }
  fixFarmingArms(scene);
}
