import * as THREE from "three";
import { kujiAudio } from "/audio.js";

const TICKET_W = 3.2;
const TICKET_H = 1.9;
const CURL_RADIUS = 0.26;

function getRankPalette(rank) {
  const r = (rank || "").toUpperCase();
  if (r.includes("LAST") || r.includes("最後") || r.startsWith("A") || r.startsWith("SP")) {
    return {
      bg1: "#ffcf4a",
      bg2: "#d97706",
      accent: "#fff4c2",
      text: "#221500",
      particleColors: [0xf6c445, 0xfff3b0, 0xff7b00, 0xffffff],
      tierLevel: "top",
    };
  }
  if (r.startsWith("B") || r.startsWith("C")) {
    return {
      bg1: "#f43f5e",
      bg2: "#9f1239",
      accent: "#ffe4e6",
      text: "#ffffff",
      particleColors: [0xf43f5e, 0xf6c445, 0xfb7185, 0xffffff],
      tierLevel: "high",
    };
  }
  if (r.startsWith("D") || r.startsWith("E")) {
    return {
      bg1: "#8b5cf6",
      bg2: "#5b21b6",
      accent: "#ede9fe",
      text: "#ffffff",
      particleColors: [0xa78bfa, 0x38bdf8, 0xffffff],
      tierLevel: "mid",
    };
  }
  return {
    bg1: "#14b8a6",
    bg2: "#0f766e",
    accent: "#ccfbf1",
    text: "#ffffff",
    particleColors: [0x2dd4bf, 0x94a3b8, 0xffffff],
    tierLevel: "normal",
  };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const chars = Array.from(text || "");
  let line = "";
  let lineCount = 0;
  for (let i = 0; i < chars.length; i++) {
    const testLine = line + chars[i];
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      lineCount++;
      if (lineCount >= maxLines) {
        ctx.fillText(line.slice(0, -1) + "…", x, y);
        return;
      }
      ctx.fillText(line, x, y);
      line = chars[i];
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) ctx.fillText(line, x, y);
}

function createBoxFaceTexture(label = "一番くじ") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, "#d91f43");
  grad.addColorStop(1, "#8c0e29");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Decorative diagonal stripes
  ctx.strokeStyle = "rgba(255, 215, 110, 0.14)";
  ctx.lineWidth = 18;
  for (let i = -512; i < 1024; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();
  }

  // Gold frame
  ctx.strokeStyle = "#f6c445";
  ctx.lineWidth = 16;
  ctx.strokeRect(24, 24, 464, 464);

  // Center emblem
  ctx.fillStyle = "#fff8e7";
  drawRoundedRect(ctx, 86, 176, 340, 160, 24);
  ctx.fill();
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = "#b91c1c";
  ctx.font = "900 72px 'Noto Sans TC', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 242);

  ctx.fillStyle = "#92400e";
  ctx.font = "700 22px system-ui, sans-serif";
  ctx.fillText("ICHIBAN KUJI BOX", 256, 304);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSmallTicketTexture(ticketNumber) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");

  // Crisp ivory lottery ticket paper
  ctx.fillStyle = "#faf6ea";
  ctx.fillRect(0, 0, 256, 160);

  // Left red tear strip accent
  ctx.fillStyle = "#e63956";
  ctx.fillRect(0, 0, 34, 160);

  ctx.save();
  ctx.translate(17, 80);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 13px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PEEL ▶", 0, 0);
  ctx.restore();

  // Perforation dashed line
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(36, 4);
  ctx.lineTo(36, 156);
  ctx.stroke();
  ctx.setLineDash([]);

  // Gold border
  ctx.strokeStyle = "#e2b842";
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 10, 204, 140);

  ctx.fillStyle = "#b91c1c";
  ctx.font = "900 20px 'Noto Sans TC', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("一番くじ", 144, 46);

  ctx.fillStyle = "#1e293b";
  ctx.font = "900 38px monospace";
  ctx.fillText(`#${String(ticketNumber).padStart(2, "0")}`, 144, 96);

  ctx.fillStyle = "#64748b";
  ctx.font = "600 12px sans-serif";
  ctx.fillText("CLICK TO DRAW", 144, 130);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHeroCoverTexture(ticketNumber) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 608;
  const ctx = canvas.getContext("2d");

  // Paper base
  const paperGrad = ctx.createLinearGradient(0, 0, 1024, 608);
  paperGrad.addColorStop(0, "#fffdf7");
  paperGrad.addColorStop(1, "#f3ebd8");
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, 1024, 608);

  // Left pull tab ("ここからめくる")
  const tabGrad = ctx.createLinearGradient(0, 0, 148, 608);
  tabGrad.addColorStop(0, "#e63956");
  tabGrad.addColorStop(1, "#be123c");
  ctx.fillStyle = tabGrad;
  ctx.fillRect(0, 0, 148, 608);

  // Pull arrows
  ctx.fillStyle = "#fff7ed";
  ctx.font = "900 32px 'Noto Sans TC', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("▶▶", 74, 150);
  ctx.font = "800 26px 'Noto Sans TC', sans-serif";
  ctx.fillText("撕", 74, 240);
  ctx.fillText("開", 74, 280);
  ctx.fillText("處", 74, 320);
  ctx.font = "900 22px sans-serif";
  ctx.fillText("PEEL", 74, 385);
  ctx.font = "900 32px sans-serif";
  ctx.fillText("▶▶", 74, 455);

  // Perforation line
  ctx.setLineDash([16, 12]);
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(156, 12);
  ctx.lineTo(156, 596);
  ctx.stroke();
  ctx.setLineDash([]);

  // Outer gold seal frame
  ctx.strokeStyle = "#d99b26";
  ctx.lineWidth = 10;
  drawRoundedRect(ctx, 184, 34, 804, 540, 24);
  ctx.stroke();

  // Subtle decorative pattern
  ctx.fillStyle = "rgba(217, 155, 38, 0.08)";
  ctx.beginPath();
  ctx.arc(586, 304, 210, 0, Math.PI * 2);
  ctx.fill();

  // Header badge
  ctx.fillStyle = "#dc2626";
  drawRoundedRect(ctx, 416, 74, 340, 74, 16);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 42px 'Noto Sans TC', sans-serif";
  ctx.fillText("一番くじ", 586, 125);

  // Ticket Number
  ctx.fillStyle = "#1e293b";
  ctx.font = "900 108px monospace";
  ctx.fillText(`NO.${String(ticketNumber).padStart(2, "0")}`, 586, 290);

  // Subtext
  ctx.fillStyle = "#78350f";
  ctx.font = "700 30px 'Noto Sans TC', sans-serif";
  ctx.fillText("向右拖曳封條，揭曉獎項！", 586, 405);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 22px sans-serif";
  ctx.fillText("DRAG RIGHT TO PEEL OPEN", 586, 460);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHeroInsideTexture(ticketNumber, prize, loadedImg = null) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 608;
  const ctx = canvas.getContext("2d");
  const pal = getRankPalette(prize.rank);

  // Background
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 1024, 608);

  // Radial spotlight glow
  const rad = ctx.createRadialGradient(512, 304, 40, 512, 304, 520);
  rad.addColorStop(0, "rgba(255,255,255,0.16)");
  rad.addColorStop(1, "rgba(15,23,42,0)");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 1024, 608);

  // Metallic border
  const borderGrad = ctx.createLinearGradient(0, 0, 1024, 608);
  borderGrad.addColorStop(0, pal.bg1);
  borderGrad.addColorStop(1, pal.bg2);
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 18;
  drawRoundedRect(ctx, 22, 22, 980, 564, 24);
  ctx.stroke();

  // Left artwork frame
  ctx.fillStyle = "#1e293b";
  drawRoundedRect(ctx, 64, 86, 360, 436, 20);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 4;
  ctx.stroke();

  if (loadedImg) {
    ctx.save();
    drawRoundedRect(ctx, 72, 94, 344, 420, 16);
    ctx.clip();
    const scale = Math.max(344 / loadedImg.width, 420 / loadedImg.height);
    const dw = loadedImg.width * scale;
    const dh = loadedImg.height * scale;
    ctx.drawImage(loadedImg, 72 + (344 - dw) / 2, 94 + (420 - dh) / 2, dw, dh);
    ctx.restore();
  } else {
    // Stylish emblem fallback
    const badgeGrad = ctx.createLinearGradient(72, 94, 416, 514);
    badgeGrad.addColorStop(0, pal.bg1);
    badgeGrad.addColorStop(1, pal.bg2);
    ctx.fillStyle = badgeGrad;
    drawRoundedRect(ctx, 96, 150, 296, 296, 36);
    ctx.fill();
    ctx.fillStyle = pal.text;
    ctx.font = "900 110px 'Noto Sans TC', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const shortRank = prize.rank.replace("賞", "").replace("獎", "");
    ctx.fillText(shortRank.length > 4 ? "★" : shortRank, 244, 298);
  }

  // Right side text details
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 26px monospace";
  ctx.fillText(`TICKET #${String(ticketNumber).padStart(2, "0")}`, 464, 128);

  // Rank pill
  const rankGrad = ctx.createLinearGradient(464, 156, 760, 236);
  rankGrad.addColorStop(0, pal.bg1);
  rankGrad.addColorStop(1, pal.bg2);
  ctx.fillStyle = rankGrad;
  drawRoundedRect(ctx, 464, 156, 320, 88, 18);
  ctx.fill();

  ctx.fillStyle = pal.text;
  ctx.font = "900 50px 'Noto Sans TC', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(prize.rank, 624, 202);

  // Prize Name
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 38px 'Noto Sans TC', sans-serif";
  wrapText(ctx, prize.name, 464, 316, 500, 52, 4);

  // Footer mark
  ctx.fillStyle = pal.bg1;
  ctx.font = "700 24px sans-serif";
  ctx.fillText("★ ICHIBAN KUJI OFFICIAL SIMULATOR", 464, 526);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Kuji3DStage {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.onTicketPick = callbacks.onTicketPick || (() => {});
    this.onTearStarted = callbacks.onTearStarted || (() => {});
    this.onTearProgress = callbacks.onTearProgress || (() => {});
    this.onTearComplete = callbacks.onTearComplete || (() => {});

    this.mode = "idle"; // 'idle' | 'tearing' | 'revealed'
    this.cameraPreset = "overview";
    this.ticketMeshes = [];
    this.hoveredTicket = null;
    this.tearProgress = 0;
    this.hasStartedTearing = false;
    this.isDraggingTear = false;
    this.dragStartX = 0;
    this.dragStartProgress = 0;
    this.autoTearing = false;
    this.flapDetached = false;
    this.flapVel = new THREE.Vector3();
    this.flapRotVel = new THREE.Vector3();
    this.particles = [];
    this.imageCache = new Map();

    this._initScene();
    this._initLights();
    this._initEnvironment();
    this._initHeroTicket();
    this._bindEvents();

    this.clock = new THREE.Clock();
    this._animate();
  }

  _initScene() {
    const w = this.container.clientWidth || 800;
    const h = this.container.clientHeight || 600;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0b0e17, 0.032);

    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    this.camera.position.set(0, 6.4, 10.6);
    this.cameraTargetPos = new THREE.Vector3(0, 6.4, 10.6);
    this.cameraLookAt = new THREE.Vector3(0, 0.6, 0.6);
    this.cameraTargetLookAt = new THREE.Vector3(0, 0.6, 0.6);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.container.appendChild(this.renderer.domElement);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
  }

  _initLights() {
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.95);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7ed, 2.0);
    key.position.set(5, 10, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 28;
    key.shadow.camera.left = -8;
    key.shadow.camera.right = 8;
    key.shadow.camera.top = 8;
    key.shadow.camera.bottom = -8;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x60a5fa, 0.9);
    rim.position.set(-7, 5, -5);
    this.scene.add(rim);

    this.heroSpot = new THREE.PointLight(0xf6c445, 0, 14);
    this.heroSpot.position.set(0, 3.6, 7.5);
    this.scene.add(this.heroSpot);
  }

  _initEnvironment() {
    // Counter tabletop
    const tableGeo = new THREE.CylinderGeometry(11, 11.4, 0.5, 48);
    const tableMat = new THREE.MeshStandardMaterial({
      color: 0x171d2f,
      roughness: 0.45,
      metalness: 0.15,
    });
    const table = new THREE.Mesh(tableGeo, tableMat);
    table.position.y = -0.26;
    table.receiveShadow = true;
    this.scene.add(table);

    // Subtle glowing ring on counter
    const ringGeo = new THREE.RingGeometry(4.8, 4.92, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf6c445,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.01;
    this.scene.add(ring);

    // 3D Ichiban Kuji Lottery Box
    this.kujiBoxGroup = new THREE.Group();
    this.kujiBoxGroup.position.set(0, 1.35, -3.4);

    const faceTex = createBoxFaceTexture("一番くじ");
    const sideMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.35, metalness: 0.1 });
    const topMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 });
    const boxGeo = new THREE.BoxGeometry(2.7, 2.7, 2.7);
    const boxMesh = new THREE.Mesh(boxGeo, [
      sideMat, sideMat, topMat, topMat, sideMat, sideMat,
    ]);
    boxMesh.castShadow = true;
    boxMesh.receiveShadow = true;
    this.kujiBoxGroup.add(boxMesh);

    // Top hand-reach circular hole
    const holeRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.06, 16, 40),
      new THREE.MeshStandardMaterial({ color: 0xf6c445, metalness: 0.7, roughness: 0.25 })
    );
    holeRim.rotation.x = Math.PI / 2;
    holeRim.position.y = 1.36;
    this.kujiBoxGroup.add(holeRim);

    const holeInner = new THREE.Mesh(
      new THREE.CircleGeometry(0.58, 32),
      new THREE.MeshBasicMaterial({ color: 0x05070c })
    );
    holeInner.rotation.x = -Math.PI / 2;
    holeInner.position.y = 1.355;
    this.kujiBoxGroup.add(holeInner);

    this.scene.add(this.kujiBoxGroup);

    // Group holding selectable tickets on counter
    this.ticketBoardGroup = new THREE.Group();
    this.scene.add(this.ticketBoardGroup);

    // Particle burst container
    this.particleGroup = new THREE.Group();
    this.scene.add(this.particleGroup);
  }

  _initHeroTicket() {
    this.heroGroup = new THREE.Group();
    this.heroGroup.visible = false;
    this.heroGroup.position.set(0, 3.1, 5.2);

    // Base card (revealed inside)
    const baseGeo = new THREE.PlaneGeometry(TICKET_W, TICKET_H);
    this.heroBaseMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.35,
      metalness: 0.08,
    });
    this.heroBaseMesh = new THREE.Mesh(baseGeo, this.heroBaseMat);
    this.heroBaseMesh.castShadow = true;
    this.heroGroup.add(this.heroBaseMesh);

    // Card back plate so there is thickness
    const backGeo = new THREE.PlaneGeometry(TICKET_W, TICKET_H);
    const backMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const backMesh = new THREE.Mesh(backGeo, backMat);
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -0.01;
    this.heroGroup.add(backMesh);

    // Peelable cover flap (high subdivision for smooth curl)
    this.flapSegX = 44;
    this.flapSegY = 14;
    const flapGeo = new THREE.PlaneGeometry(TICKET_W, TICKET_H, this.flapSegX, this.flapSegY);
    this.flapBasePositions = Float32Array.from(flapGeo.attributes.position.array);

    this.heroFlapMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    this.heroFlapMesh = new THREE.Mesh(flapGeo, this.heroFlapMat);
    this.heroFlapMesh.position.z = 0.018;
    this.heroFlapMesh.castShadow = true;
    this.heroGroup.add(this.heroFlapMesh);

    this.scene.add(this.heroGroup);
  }

  setCameraPreset(preset) {
    this.cameraPreset = preset;
    if (this.mode !== "idle") return;
    if (preset === "box") {
      this.cameraTargetPos.set(2.4, 4.4, 3.8);
      this.cameraTargetLookAt.set(0, 1.3, -2.5);
    } else {
      this.cameraTargetPos.set(0, 6.4, 10.6);
      this.cameraTargetLookAt.set(0, 0.5, 0.7);
    }
  }

  rebuildTickets(tickets) {
    // Clear existing ticket meshes
    for (const m of this.ticketMeshes) {
      if (m.material.map) m.material.map.dispose();
      m.material.dispose();
      m.geometry.dispose();
      this.ticketBoardGroup.remove(m);
    }
    this.ticketMeshes = [];
    this.hoveredTicket = null;

    const remaining = tickets.filter((t) => !t.drawn);
    const cols = 10;
    const rows = Math.ceil(remaining.length / cols);
    const spacingX = 0.96;
    const spacingZ = 0.78;
    const startZ = -0.5;

    const geo = new THREE.BoxGeometry(0.84, 0.04, 0.54);

    remaining.forEach((ticket, i) => {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const rowCount = row === rows - 1 ? remaining.length - row * cols : cols;
      const x = (col - (rowCount - 1) / 2) * spacingX;
      const z = startZ + row * spacingZ;
      const archY = 0.05 + Math.max(0, 1 - Math.abs(x) / 6) * 0.06;

      const tex = createSmallTicketTexture(ticket.number);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.45,
        metalness: 0.05,
        emissive: new THREE.Color(0x000000),
      });

      const mesh = new THREE.Mesh(geo.clone(), mat);
      mesh.position.set(x, archY, z);
      mesh.rotation.x = 0.14;
      mesh.rotation.y = -x * 0.025;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = {
        ticket,
        basePos: mesh.position.clone(),
        baseRotX: mesh.rotation.x,
      };
      this.ticketBoardGroup.add(mesh);
      this.ticketMeshes.push(mesh);
    });
    geo.dispose();
  }

  _loadPrizeImage(imageUrl) {
    if (!imageUrl) return Promise.resolve(null);
    if (this.imageCache.has(imageUrl)) {
      return Promise.resolve(this.imageCache.get(imageUrl));
    }
    const src = imageUrl.startsWith("/") || imageUrl.startsWith("data:")
      ? imageUrl
      : `/api/proxy-image?url=${encodeURIComponent(imageUrl)}`;

    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        this.imageCache.set(imageUrl, img);
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async openTicketForTear(ticket, prize) {
    this.mode = "tearing";
    this.tearProgress = 0;
    this.hasStartedTearing = false;
    this.autoTearing = false;
    this.flapDetached = false;
    this.isDraggingTear = false;
    this.onTearProgress(0);

    // Bounce the Kuji box lightly
    this._boxBounce = 1.0;

    // Reset hero ticket transforms & textures
    if (this.heroBaseMat.map) this.heroBaseMat.map.dispose();
    if (this.heroFlapMat.map) this.heroFlapMat.map.dispose();

    this.heroBaseMat.map = createHeroInsideTexture(ticket.number, prize, null);
    this.heroBaseMat.needsUpdate = true;

    this.heroFlapMat.map = createHeroCoverTexture(ticket.number);
    this.heroFlapMat.needsUpdate = true;
    this.heroFlapMesh.visible = true;
    this.heroFlapMesh.position.set(0, 0, 0.018);
    this.heroFlapMesh.rotation.set(0, 0, 0);
    this._applyTearDeformation(0);

    this.heroGroup.visible = true;
    this.heroGroup.position.set(0, 0.6, -2.5);
    this.heroGroup.scale.set(0.25, 0.25, 0.25);
    this.heroGroup.rotation.set(0.35, 0, 0);

    // Move camera to close-up inspect frame
    this.cameraTargetPos.set(0, 3.0, 9.2);
    this.cameraTargetLookAt.set(0, 2.95, 5.2);
    this.heroSpot.intensity = 1.5;

    const seq = (this._openSeq = (this._openSeq || 0) + 1);
    this._currentPrize = prize;

    // Async update inside artwork once loaded
    const img = await this._loadPrizeImage(prize.image);
    if (img && this.mode !== "idle" && this._openSeq === seq) {
      if (this.heroBaseMat.map) this.heroBaseMat.map.dispose();
      this.heroBaseMat.map = createHeroInsideTexture(ticket.number, prize, img);
      this.heroBaseMat.needsUpdate = true;
    }
  }

  _markTearStarted() {
    if (!this.hasStartedTearing) {
      this.hasStartedTearing = true;
      this.onTearStarted();
    }
  }

  triggerAutoTear() {
    if (this.mode !== "tearing") return;
    this._markTearStarted();
    this.autoTearing = true;
  }

  closeHeroTicket() {
    this.mode = "idle";
    this.isDraggingTear = false;
    this.autoTearing = false;
    this.tearProgress = 0;
    this.hasStartedTearing = false;
    this.flapDetached = false;
    this.heroGroup.visible = false;
    this.heroSpot.intensity = 0;
    this.setCameraPreset(this.cameraPreset);
    this.container.classList.remove("tearing");
  }

  _applyTearDeformation(progress) {
    const geo = this.heroFlapMesh.geometry;
    const pos = geo.attributes.position;
    const base = this.flapBasePositions;

    // Peel from left (-TICKET_W/2) to right (+TICKET_W/2)
    const peelX = -TICKET_W / 2 + progress * (TICKET_W + 0.72);
    const R = CURL_RADIUS;

    for (let i = 0; i < pos.count; i++) {
      const ix = i * 3;
      const x0 = base[ix];
      const y0 = base[ix + 1];

      // Slight corner slant so the peel feels hand-lifted
      const slant = (y0 / TICKET_H) * 0.26 * Math.min(1, progress * 2.5);
      const localPeelX = peelX + slant;

      if (x0 >= localPeelX) {
        pos.array[ix] = x0;
        pos.array[ix + 1] = y0;
        pos.array[ix + 2] = 0;
      } else {
        const d = localPeelX - x0;
        const theta = d / R;
        if (theta <= Math.PI) {
          pos.array[ix] = localPeelX - R * Math.sin(theta);
          pos.array[ix + 1] = y0;
          pos.array[ix + 2] = R * (1 - Math.cos(theta));
        } else {
          const extra = d - Math.PI * R;
          pos.array[ix] = localPeelX + extra * 0.9;
          pos.array[ix + 1] = y0 + extra * 0.08;
          pos.array[ix + 2] = 2 * R + extra * 0.22;
        }
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }

  _completeTear() {
    if (this.mode !== "tearing") return;
    this.mode = "revealed";
    this.autoTearing = false;
    this.isDraggingTear = false;
    this.tearProgress = 1;
    this.onTearProgress(1);
    this.container.classList.remove("tearing");

    // Fling the torn strip away
    this.flapDetached = true;
    this.flapVel.set(4.5, 2.2, 1.8);
    this.flapRotVel.set(2.4, -4.5, -3.2);

    kujiAudio.playRipComplete();
    this._spawnRevealParticles(this._currentPrize);
    this.heroSpot.intensity = 3.2;

    this.onTearComplete();
  }

  _spawnRevealParticles(prize) {
    const pal = getRankPalette(prize?.rank || "C賞");
    const count = pal.tierLevel === "top" ? 130 : pal.tierLevel === "high" ? 90 : 45;
    const geo = new THREE.PlaneGeometry(0.11, 0.06);

    for (let i = 0; i < count; i++) {
      const color = pal.particleColors[i % pal.particleColors.length];
      const mat = new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 2.2,
        2.9 + (Math.random() - 0.5) * 1.2,
        5.35
      );
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.0 + Math.random() * 4.5;
      mesh.userData = {
        vel: new THREE.Vector3(
          Math.cos(angle) * speed,
          Math.sin(angle) * speed * 0.8 + 2.2,
          (Math.random() - 0.3) * 3.0
        ),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10
        ),
        life: 1.8 + Math.random() * 1.0,
      };
      this.particleGroup.add(mesh);
      this.particles.push(mesh);
    }
  }

  _updatePointer(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    dom.addEventListener("pointerdown", (e) => {
      this._updatePointer(e.clientX, e.clientY);

      if (this.mode === "tearing") {
        this.isDraggingTear = true;
        this.autoTearing = false;
        this.dragStartX = e.clientX;
        this.dragStartProgress = this.tearProgress;
        this.container.classList.add("tearing");
        dom.setPointerCapture?.(e.pointerId);
        return;
      }

      if (this.mode === "idle") {
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObjects(this.ticketMeshes, false);
        if (hits.length > 0) {
          const picked = hits[0].object.userData.ticket;
          kujiAudio.playPick();
          this.onTicketPick(picked);
        }
      }
    });

    dom.addEventListener("pointermove", (e) => {
      this._updatePointer(e.clientX, e.clientY);

      if (this.mode === "tearing" && this.isDraggingTear) {
        const dx = e.clientX - this.dragStartX;
        const dragSpan = Math.max(180, this.container.clientWidth * 0.28);
        const nextProgress = THREE.MathUtils.clamp(
          this.dragStartProgress + dx / dragSpan,
          0,
          1
        );
        if (Math.abs(nextProgress - this.tearProgress) > 0.012) {
          kujiAudio.playTearStep(nextProgress);
        }
        this.tearProgress = nextProgress;
        if (this.tearProgress > 0.015) {
          this._markTearStarted();
        }
        this._applyTearDeformation(this.tearProgress);
        this.onTearProgress(this.tearProgress);

        if (this.tearProgress >= 0.88) {
          this._completeTear();
        }
        return;
      }

      if (this.mode === "idle") {
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObjects(this.ticketMeshes, false);
        const nextHover = hits.length > 0 ? hits[0].object : null;
        if (this.hoveredTicket !== nextHover) {
          this.hoveredTicket = nextHover;
          this.container.classList.toggle("can-pick", Boolean(nextHover));
        }
      }
    });

    const stopDrag = () => {
      if (!this.isDraggingTear) return;
      this.isDraggingTear = false;
      this.container.classList.remove("tearing");
      if (this.mode === "tearing" && this.tearProgress >= 0.52) {
        this.autoTearing = true;
      }
    };
    dom.addEventListener("pointerup", stopDrag);
    dom.addEventListener("pointercancel", stopDrag);

    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    // Smooth camera
    this.camera.position.lerp(this.cameraTargetPos, 1 - Math.exp(-7 * dt));
    this.cameraLookAt.lerp(this.cameraTargetLookAt, 1 - Math.exp(-7 * dt));
    this.camera.lookAt(this.cameraLookAt);

    // Subtle Kuji box breathing / bounce
    if (this._boxBounce > 0) {
      this._boxBounce = Math.max(0, this._boxBounce - dt * 2.5);
      this.kujiBoxGroup.position.y = 1.35 + Math.sin(this._boxBounce * Math.PI * 2) * 0.16 * this._boxBounce;
      this.kujiBoxGroup.rotation.z = Math.sin(this._boxBounce * Math.PI * 3) * 0.08 * this._boxBounce;
    } else {
      this.kujiBoxGroup.rotation.y = Math.sin(elapsed * 0.5) * 0.06;
    }

    // Hover lift on idle tickets
    for (const mesh of this.ticketMeshes) {
      const isHover = mesh === this.hoveredTicket && this.mode === "idle";
      const base = mesh.userData.basePos;
      const targetY = base.y + (isHover ? 0.24 : 0);
      const targetRotX = mesh.userData.baseRotX + (isHover ? 0.35 : 0);
      mesh.position.y = THREE.MathUtils.lerp(mesh.position.y, targetY, 1 - Math.exp(-14 * dt));
      mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, targetRotX, 1 - Math.exp(-14 * dt));
      mesh.material.emissive.setHex(isHover ? 0x553b05 : 0x000000);
    }

    // Hero ticket arrival & tear physics
    if (this.heroGroup.visible) {
      this.heroGroup.position.lerp(new THREE.Vector3(0, 3.0, 5.2), 1 - Math.exp(-9 * dt));
      this.heroGroup.scale.lerp(new THREE.Vector3(1, 1, 1), 1 - Math.exp(-9 * dt));
      const targetTiltY = this.mode === "revealed" ? Math.sin(elapsed * 1.8) * 0.06 : 0;
      const targetTiltX = this.mode === "tearing" ? -0.04 : 0;
      this.heroGroup.rotation.x = THREE.MathUtils.lerp(this.heroGroup.rotation.x, targetTiltX, 1 - Math.exp(-9 * dt));
      this.heroGroup.rotation.y = THREE.MathUtils.lerp(this.heroGroup.rotation.y, targetTiltY, 1 - Math.exp(-6 * dt));

      if (this.mode === "tearing") {
        if (this.autoTearing) {
          this.tearProgress = Math.min(1, this.tearProgress + dt * 1.85);
          kujiAudio.playTearStep(this.tearProgress);
          this._applyTearDeformation(this.tearProgress);
          this.onTearProgress(this.tearProgress);
          if (this.tearProgress >= 0.92) {
            this._completeTear();
          }
        } else if (!this.isDraggingTear && this.tearProgress > 0 && this.tearProgress < 0.52) {
          // Spring back slightly if released too early
          this.tearProgress = Math.max(0, this.tearProgress - dt * 1.4);
          this._applyTearDeformation(this.tearProgress);
          this.onTearProgress(this.tearProgress);
        }
      }

      if (this.flapDetached && this.heroFlapMesh.visible) {
        this.flapVel.y -= 9.8 * dt;
        this.heroFlapMesh.position.addScaledVector(this.flapVel, dt);
        this.heroFlapMesh.rotation.x += this.flapRotVel.x * dt;
        this.heroFlapMesh.rotation.y += this.flapRotVel.y * dt;
        this.heroFlapMesh.rotation.z += this.flapRotVel.z * dt;
        if (this.heroFlapMesh.position.y < -6) {
          this.heroFlapMesh.visible = false;
        }
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      const ud = p.userData;
      ud.life -= dt;
      if (ud.life <= 0) {
        this.particleGroup.remove(p);
        p.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      ud.vel.y -= 4.8 * dt;
      p.position.addScaledVector(ud.vel, dt);
      p.rotation.x += ud.rotVel.x * dt;
      p.rotation.y += ud.rotVel.y * dt;
      p.rotation.z += ud.rotVel.z * dt;
      p.material.opacity = Math.min(1, ud.life * 1.2);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
