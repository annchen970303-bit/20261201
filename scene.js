// 建立動態生成的黃黑斜條紋 Canvas 貼圖函式
function createHazardTexture() {
  // 建立一個離屏 Canvas 元素
  const canvas = document.createElement('canvas');
  // 設定貼圖寬度為 128 像素
  canvas.width = 128;
  // 設定貼圖高度為 128 像素
  canvas.height = 128;
  // 取得 2D 繪圖上下文
  const ctx = canvas.getContext('2d');

  // 將背景填滿亮黃色
  ctx.fillStyle = '#FFD100';
  // 繪製填滿整個 Canvas 的矩形
  ctx.fillRect(0, 0, 128, 128);

  // 設定斜條紋顏色為深黑色
  ctx.fillStyle = '#222222';
  // 使用迴圈繪製多條斜向平行四邊形
  for (let i = -128; i < 256; i += 32) {
    // 開始新路徑
    ctx.beginPath();
    // 移動到左上起點
    ctx.moveTo(i, 0);
    // 畫線到右上點
    ctx.lineTo(i + 16, 0);
    // 畫線到右下點（產生 45 度傾斜）
    ctx.lineTo(i - 16, 128);
    // 畫線到左下點
    ctx.lineTo(i - 32, 128);
    // 封閉路徑
    ctx.closePath();
    // 填滿黑色條紋
    ctx.fill();
  }

  // 將 Canvas 轉換為 Three.js 的貼圖物件
  const texture = new THREE.CanvasTexture(canvas);
  // 設定水平方向重複平鋪貼圖
  texture.wrapS = THREE.RepeatWrapping;
  // 設定垂直方向重複平鋪貼圖
  texture.wrapT = THREE.RepeatWrapping;
  // 設定貼圖重複次數以維持條紋比例
  texture.repeat.set(6, 1);
  // 回傳建立好的貼圖
  return texture;
}

// 建立相容 Three.js r128 的膠囊幾何體（上下半球 + 圓柱身體，並直接套用指定材質）
function createCapsuleGeometry(radius, length, material, capSegs = 8, radialSegs = 12) {
  // 建立合併用的膠囊群組
  const capsuleGroup = new THREE.Group();
  // 建立圓柱主體幾何體
  const cylGeo = new THREE.CylinderGeometry(radius, radius, length, radialSegs, 1);
  // 建立圓柱主體網格並套用指定材質
  const cylMesh = new THREE.Mesh(cylGeo, material);
  // 將圓柱加入群組
  capsuleGroup.add(cylMesh);

  // 建立頂部半球幾何體
  const topCapGeo = new THREE.SphereGeometry(radius, radialSegs, capSegs, 0, Math.PI * 2, 0, Math.PI / 2);
  // 建立頂部半球網格並套用指定材質
  const topCapMesh = new THREE.Mesh(topCapGeo, material);
  // 將頂部半球移至圓柱上緣
  topCapMesh.position.y = length / 2;
  // 將頂部半球加入群組
  capsuleGroup.add(topCapMesh);

  // 建立底部半球幾何體
  const botCapGeo = new THREE.SphereGeometry(radius, radialSegs, capSegs, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  // 建立底部半球網格並套用指定材質
  const botCapMesh = new THREE.Mesh(botCapGeo, material);
  // 將底部半球移至圓柱下緣
  botCapMesh.position.y = -length / 2;
  // 將底部半球加入群組
  capsuleGroup.add(botCapMesh);

  // 回傳套好材質的膠囊群組
  return capsuleGroup;
}

// 建立玩家暱稱頭頂浮動標籤（使用 CanvasTexture + Sprite 實現）
function createNicknameSprite(nickname) {
  // 建立離屏 Canvas 繪製暱稱文字
  const canvas = document.createElement('canvas');
  // 設定 Canvas 寬度
  canvas.width = 256;
  // 設定 Canvas 高度
  canvas.height = 64;
  // 取得 2D 繪圖上下文
  const ctx = canvas.getContext('2d');
  // 清空畫布
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 繪製圓角半透明背景框
  ctx.fillStyle = 'rgba(20, 33, 61, 0.78)';
  ctx.beginPath();
  ctx.roundRect(16, 10, 224, 44, 14);
  ctx.fill();

  // 設定暱稱文字樣式
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // 繪製暱稱文字（若空白則顯示預設名稱）
  const displayName = (nickname && nickname.trim().length > 0) ? nickname.trim() : '玩家';
  ctx.fillText(displayName, canvas.width / 2, canvas.height / 2 + 1);

  // 建立 Three.js 貼圖
  const tex = new THREE.CanvasTexture(canvas);
  // 建立 Sprite 材質
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  // 建立 Sprite 物件
  const sprite = new THREE.Sprite(mat);
  // 設定 Sprite 縮放比例
  sprite.scale.set(1.8, 0.45, 1);
  // 回傳暱稱標籤精靈
  return sprite;
}

// 隨機產生好看且協調的上衣顏色函式
function getRandomShirtColor() {
  // 定義一組柔和且鮮明的低多邊形衣物色票
  const palette = [
    0xFF7043, // 珊瑚橘
    0x29B6F6, // 天空藍
    0xFFEE58, // 檸檬黃
    0xAB47BC, // 紫羅蘭
    0x66BB6A, // 青草綠
    0xEC407A, // 玫瑰粉
    0x26A69A, // 湖水綠
    0xFFA726, // 暖陽橙
    0x5C6BC0, // 靛青藍
    0xEF5350  // 莓果紅
  ];
  // 隨機從色票中挑選一個顏色回傳
  return palette[Math.floor(Math.random() * palette.length)];
}

// 建立三個浮動方形平台與連接橋樑的函式（回傳可點擊的地面網格陣列）
function buildPlatformsAndBridges(scene) {
  // 儲存可供點擊移動的地面網格清單
  const clickableGrounds = [];
  // 取得黃黑斜條紋貼圖
  const hazardTex = createHazardTexture();
  // 建立平台頂部與底部的淺灰色材質
  const topMat = new THREE.MeshStandardMaterial({ color: 0xECEFF1, roughness: 0.8 });
  // 建立平台側面的黃黑斜條紋材質
  const sideMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.6 });
  // 依序定義長方體六個面的材質陣列（右、左、上、下、前、後）
  const platformMaterials = [sideMat, sideMat, topMat, topMat, sideMat, sideMat];

  // 定義三塊方形平台的尺寸與中心座標
  const platforms = [
    { x: -16, z: -10, w: 18, d: 18 }, // 左後方平台
    { x: 14, z: -10, w: 18, d: 18 },  // 右後方平台
    { x: 0, z: 16, w: 20, d: 18 }     // 前方主平台
  ];

  // 透過迴圈將三塊平台加入場景
  platforms.forEach(p => {
    // 建立平台幾何體（寬、高 1.6、深）
    const geo = new THREE.BoxGeometry(p.w, 1.6, p.d);
    // 結合幾何體與六面材質建立網格
    const mesh = new THREE.Mesh(geo, platformMaterials);
    // 設定平台位置（Y 設為 0 使上半部浮於水面）
    mesh.position.set(p.x, 0, p.z);
    // 標記表面高度供點擊落點計算使用
    mesh.userData.surfaceY = 0.8;
    // 開啟接收陰影功能
    mesh.receiveShadow = true;
    // 開啟投射陰影功能
    mesh.castShadow = true;
    // 將平台加入 3D 場景
    scene.add(mesh);
    // 加入可點擊地面陣列
    clickableGrounds.push(mesh);
  });

  // 建立連接平台之間的兩座黃色欄杆橋樑
  // 第一座橋：連接左後方平台 (-16, -10) 與右後方平台 (14, -10)
  const bridge1Deck = createBridge(scene, new THREE.Vector3(-7, 0.8, -10), new THREE.Vector3(5, 0.8, -10), 4.2);
  // 第二座橋：連接右後方平台 (14, -10) 與前方主平台 (0, 16)
  const bridge2Deck = createBridge(scene, new THREE.Vector3(10, 0.8, -1), new THREE.Vector3(4, 0.8, 7), 4.2);

  // 將橋面加入可點擊地面陣列
  if (bridge1Deck) clickableGrounds.push(bridge1Deck);
  if (bridge2Deck) clickableGrounds.push(bridge2Deck);

  // 回傳可點擊的地面網格清單
  return clickableGrounds;
}

// 建立單座帶有黃色欄杆的橋樑函式（回傳橋面網格供點擊使用）
function createBridge(scene, startVec, endVec, width) {
  // 建立橋樑群組
  const bridgeGroup = new THREE.Group();
  // 計算起點到終點的距離作為橋樑長度
  const length = startVec.distanceTo(endVec);
  // 計算兩點的中點座標
  const midPoint = new THREE.Vector3().addVectors(startVec, endVec).multiplyScalar(0.5);

  // 建立木質感橋面幾何體
  const deckGeo = new THREE.BoxGeometry(width, 0.3, length);
  // 建立橋面材質
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xD7CCC8, roughness: 0.8 });
  // 建立橋面網格
  const deck = new THREE.Mesh(deckGeo, deckMat);
  // 標記橋面表面高度
  deck.userData.surfaceY = startVec.y + 0.15;
  // 設定橋面接收與投射陰影
  deck.receiveShadow = true;
  deck.castShadow = true;
  // 將橋面加入橋樑群組
  bridgeGroup.add(deck);

  // 建立欄杆的亮黃色材質
  const railMat = new THREE.MeshStandardMaterial({ color: 0xFFC107, roughness: 0.4 });
  // 建立左右兩側頂部橫桿幾何體
  const topRailGeo = new THREE.BoxGeometry(0.2, 0.2, length);
  // 迴圈建立左右兩側欄杆
  [-width / 2 + 0.2, width / 2 - 0.2].forEach(offsetX => {
    // 建立頂部橫桿網格
    const topRail = new THREE.Mesh(topRailGeo, railMat);
    // 設定橫桿高度與左右偏移
    topRail.position.set(offsetX, 1.0, 0);
    // 開啟橫桿陰影
    topRail.castShadow = true;
    // 加入橋樑群組
    bridgeGroup.add(topRail);

    // 沿著橋樑長度每隔一段距離放置垂直立柱
    const postCount = Math.floor(length / 2);
    for (let i = 0; i <= postCount; i++) {
      // 計算立柱在 Z 軸上的位置
      const posZ = -length / 2 + (length / postCount) * i;
      // 建立立柱幾何體
      const postGeo = new THREE.BoxGeometry(0.18, 1.0, 0.18);
      // 建立立柱網格
      const post = new THREE.Mesh(postGeo, railMat);
      // 設定立柱位置
      post.position.set(offsetX, 0.5, posZ);
      // 開啟立柱陰影
      post.castShadow = true;
      // 加入橋樑群組
      bridgeGroup.add(post);
    }
  });

  // 將橋樑群組移至中點座標
  bridgeGroup.position.copy(midPoint);
  // 讓橋樑群組朝向終點方向旋轉對齊
  bridgeGroup.lookAt(endVec);
  // 將橋樑群組加入主場景
  scene.add(bridgeGroup);
  // 回傳橋面網格
  return deck;
}

// 建立 5 個集章點（地面橘色圓圈，蓋章後變綠）
function createStampStations(scene) {
  // 定義 5 個集章點的編號、名稱、座標與地點說明
  const configs = [
    {
      code: '01',
      name: '南岸迎賓廣場',
      x: -5,
      z: 14,
      radius: 1.8,
      desc: '位於前方主平台西側的迎賓起點，可眺望淡藍色水面與連接橋樑。'
    },
    {
      code: '02',
      name: '紫樹觀景角',
      x: 5,
      z: 13,
      radius: 1.8,
      desc: '鄰近紫色低多邊形樹與跨海長橋的轉角處，微風輕拂十分惬意。'
    },
    {
      code: '03',
      name: '東島夕照長椅',
      x: 15,
      z: -12,
      radius: 1.8,
      desc: '右後方平台上的休憩角落，設有木製長椅與路燈，適合停下腳步賞景。'
    },
    {
      code: '04',
      name: '西島林蔭小徑',
      x: -16,
      z: -8,
      radius: 1.8,
      desc: '左後方平台中央的林蔭區域，綠樹與紫樹交錯，是通往橫橋的必經之地。'
    },
    {
      code: '05',
      name: '北岸燈塔展望點',
      x: -13,
      z: -15,
      radius: 1.8,
      desc: '左後方平台北側邊緣的制高展望點，集滿五枚印章即可完成整趟探索！'
    }
  ];

  // 儲存已建立的集章點物件陣列
  const stations = [];

  // 逐一建立地面圓圈網格與狀態資料
  configs.forEach((cfg, idx) => {
    // 建立圓盤幾何體（內半徑 0、外半徑 cfg.radius、32 邊形）
    const discGeo = new THREE.RingGeometry(0.15, cfg.radius, 32);
    // 旋轉圓盤使其平躺於地面
    discGeo.rotateX(-Math.PI / 2);
    // 建立初始橘色圓圈材質
    const orangeMat = new THREE.MeshStandardMaterial({
      color: 0xFF7043,
      emissive: 0xE64A19,
      emissiveIntensity: 0.25,
      roughness: 0.5,
      side: THREE.DoubleSide
    });
    // 建立圓圈網格
    const circleMesh = new THREE.Mesh(discGeo, orangeMat);
    // 略高於平台頂面（0.8）以避免 Z-fighting 閃爍
    circleMesh.position.set(cfg.x, 0.82, cfg.z);
    circleMesh.receiveShadow = true;
    scene.add(circleMesh);

    // 建立中心印章地標小柱（視覺提示圓心位置）
    const centerGeo = new THREE.CylinderGeometry(0.22, 0.28, 0.14, 12);
    const centerMat = new THREE.MeshStandardMaterial({
      color: 0xFF8A65,
      flatShading: true
    });
    const centerMesh = new THREE.Mesh(centerGeo, centerMat);
    centerMesh.position.set(cfg.x, 0.87, cfg.z);
    centerMesh.castShadow = true;
    scene.add(centerMesh);

    // 將集章點完整資料存入陣列
    stations.push({
      id: idx,
      code: cfg.code,
      name: cfg.name,
      desc: cfg.desc,
      position: new THREE.Vector3(cfg.x, 0.8, cfg.z),
      radius: cfg.radius,
      stamped: false,
      circleMesh: circleMesh,
      centerMesh: centerMesh,
      orangeMat: orangeMat,
      centerMat: centerMat,
      // 記錄上方白色膠囊標籤在 2D 畫面上的點擊範圍（由 sketch.js 每幀更新）
      labelHitbox: { x: 0, y: 0, w: 0, h: 0, visible: false }
    });
  });

  // 回傳 5 個集章點陣列
  return stations;
}

// 建立低多邊形樹（圓柱樹幹 + 三顆大小不同的綠色或紫色多面體球）
function createLowPolyTree(x, z, isPurple = false) {
  // 建立樹的群組
  const tree = new THREE.Group();

  // 建立圓柱樹幹幾何體（頂半徑、底半徑、高度、8邊形低多邊形）
  const trunkGeo = new THREE.CylinderGeometry(0.25, 0.4, 2.2, 8);
  // 建立樹幹棕色材質
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6D4C41, flatShading: true });
  // 建立樹幹網格
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  // 將樹幹底部對齊平台表面（平台高度頂面為 0.8）
  trunk.position.y = 1.1;
  // 開啟樹幹投射與接收陰影
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  // 加入樹群組
  tree.add(trunk);

  // 依據參數決定樹葉為紫色系或綠色系
  const colors = isPurple
    ? [0x9C27B0, 0xAB47BC, 0x7B1FA2] // 三種深淺紫色
    : [0x4CAF50, 0x66BB6A, 0x388E3C]; // 三種深淺綠色

  // 定義三顆大小不同的多面體球配置（半徑、相對 X/Y/Z 位置、顏色索引）
  const spheres = [
    { r: 1.35, x: 0, y: 2.6, z: 0, c: 0 },      // 底部主樹冠球
    { r: 1.05, x: 0.65, y: 3.1, z: 0.4, c: 1 }, // 右側次樹冠球
    { r: 0.85, x: -0.55, y: 3.4, z: -0.3, c: 2 } // 頂部小樹冠球
  ];

  // 透過迴圈生成三顆多面體球樹冠
  spheres.forEach(s => {
    // 使用 IcosahedronGeometry（二十面體，細節層級 0）呈現低多邊形球體
    const leafGeo = new THREE.IcosahedronGeometry(s.r, 0);
    // 建立平面著色（flatShading）材質以突顯多面體稜角
    const leafMat = new THREE.MeshStandardMaterial({ color: colors[s.c], flatShading: true });
    // 建立樹葉球網格
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    // 設定樹葉球相對位置
    leaf.position.set(s.x, s.y, s.z);
    // 隨機微調旋轉角度增加自然感
    leaf.rotation.set(Math.random(), Math.random(), Math.random());
    // 開啟陰影投射與接收
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    // 加入樹群組
    tree.add(leaf);
  });

  // 設定整棵樹在平台頂面（Y = 0.8）上的世界座標
  tree.position.set(x, 0.8, z);
  // 回傳樹群組
  return tree;
}

// 建立低多邊形長椅（由多個方塊拼接而成）
function createBench(x, z, rotY = 0) {
  // 建立長椅群組
  const bench = new THREE.Group();
  // 建立木頭座椅材質
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xD88C51, flatShading: true });
  // 建立深灰色金屬椅腳材質
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x37474F, flatShading: true });

  // 建立椅面方塊幾何體
  const seatGeo = new THREE.BoxGeometry(2.4, 0.15, 0.8);
  // 建立椅面網格
  const seat = new THREE.Mesh(seatGeo, woodMat);
  // 設定椅面高度
  seat.position.y = 0.55;
  // 開啟陰影
  seat.castShadow = true;
  seat.receiveShadow = true;
  // 加入長椅群組
  bench.add(seat);

  // 建立椅背方塊幾何體
  const backGeo = new THREE.BoxGeometry(2.4, 0.5, 0.12);
  // 建立椅背網格
  const back = new THREE.Mesh(backGeo, woodMat);
  // 設定椅背位置與微傾角度
  back.position.set(0, 0.9, -0.35);
  back.rotation.x = -0.15;
  // 開啟陰影
  back.castShadow = true;
  // 加入長椅群組
  bench.add(back);

  // 建立左右兩側椅腳方塊幾何體
  const legGeo = new THREE.BoxGeometry(0.15, 0.55, 0.7);
  // 迴圈放置左右椅腳
  [-0.95, 0.95].forEach(lx => {
    // 建立椅腳網格
    const leg = new THREE.Mesh(legGeo, metalMat);
    // 設定椅腳位置
    leg.position.set(lx, 0.275, 0);
    // 開啟陰影
    leg.castShadow = true;
    // 加入長椅群組
    bench.add(leg);
  });

  // 設定長椅位置與朝向角度
  bench.position.set(x, 0.8, z);
  bench.rotation.y = rotY;
  // 回傳長椅群組
  return bench;
}

// 建立低多邊形路燈（圓柱燈桿 + 球形發光燈罩）
function createStreetLamp(x, z) {
  // 建立路燈群組
  const lamp = new THREE.Group();
  // 建立深鐵灰色燈桿材質
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x263238, flatShading: true });
  // 建立暖黃色發光燈泡材質
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xFFF59D,
    emissive: 0xFFCA28,
    emissiveIntensity: 0.8,
    flatShading: true
  });

  // 建立圓柱底座幾何體
  const baseGeo = new THREE.CylinderGeometry(0.3, 0.4, 0.3, 8);
  // 建立底座網格
  const base = new THREE.Mesh(baseGeo, poleMat);
  base.position.y = 0.15;
  base.castShadow = true;
  lamp.add(base);

  // 建立細長圓柱燈桿幾何體
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 3.6, 8);
  // 建立燈桿網格
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.y = 1.8;
  pole.castShadow = true;
  lamp.add(pole);

  // 建立低多邊形球形燈罩幾何體
  const bulbGeo = new THREE.IcosahedronGeometry(0.42, 1);
  // 建立燈罩網格
  const bulb = new THREE.Mesh(bulbGeo, bulbMat);
  bulb.position.y = 3.75;
  lamp.add(bulb);

  // 設定路燈在平台上的世界座標
  lamp.position.set(x, 0.8, z);
  // 回傳路燈群組
  return lamp;
}

// 佈置三塊平台上的所有低多邊形樹、長椅與路燈
function populateProps(scene) {
  // 定義樹木清單（座標 X, Z 與是否為紫色樹）
  const treeList = [
    { x: -21, z: -15, purple: false }, // 左後平台綠樹 1
    { x: -19, z: -5, purple: true },   // 左後平台紫樹
    { x: -11, z: -15, purple: false }, // 左後平台綠樹 2
    { x: 19, z: -15, purple: true },   // 右後平台紫樹 1
    { x: 11, z: -15, purple: false },  // 右後平台綠樹
    { x: 20, z: -6, purple: false },   // 右後平台綠樹 2
    { x: -8, z: 21, purple: false },   // 前方平台綠樹 1
    { x: -7, z: 10, purple: true },    // 前方平台紫樹
    { x: 8, z: 20, purple: false }     // 前方平台綠樹 2
  ];
  // 逐一生成並加入場景
  treeList.forEach(t => scene.add(createLowPolyTree(t.x, t.z, t.purple)));

  // 放置長椅於各平台合適位置
  scene.add(createBench(-16, -15, 0));           // 左後平台長椅
  scene.add(createBench(16, -14, -Math.PI / 4)); // 右後平台長椅
  scene.add(createBench(-1, 21, 0));             // 前方平台長椅

  // 放置路燈於平台邊緣與橋口旁
  scene.add(createStreetLamp(-9, -7));  // 左橋口旁路燈
  scene.add(createStreetLamp(7, -7));   // 右橋口旁路燈
  scene.add(createStreetLamp(12, -2));  // 縱向橋北口路燈
  scene.add(createStreetLamp(2, 9));    // 縱向橋南口路燈
  scene.add(createStreetLamp(-8, 17));  // 前方平台左側路燈
}

// 建立低多邊形角色模型（球頭 + 膠囊身體與手腳 + 1:1.5 頭身比例 + 可自訂外觀、暱稱與關節群組）
function createCharacterModel(scene, isCyclist, options = {}) {
  // 讀取自訂設定參數並提供預設值
  const shirtColor = options.shirtColor ?? getRandomShirtColor(); // 上衣顏色
  const hairColor = options.hairColor ?? 0x3E2723;   // 頭髮顏色
  const hasHat = options.hasHat ?? false;            // 是否戴帽子
  const hasBackpack = options.hasBackpack ?? false;  // 是否背背包
  const hasPet = options.hasPet ?? false;            // 是否帶寵物
  const petColor = options.petColor ?? 0xF5B041;     // 寵物顏色
  const nickname = options.nickname ?? '';           // 玩家暱稱

  // 定義 1:1.5 頭身比例基準尺寸（頭部總高 H_head，身體高度 H_body = 1.5 * H_head）
  const headRadius = 0.22;                     // 頭部球半徑（頭高 = 0.44）
  const headHeight = headRadius * 2;           // 頭部高度 = 0.44
  const bodyTotalHeight = headHeight * 1.5;    // 1:1.5 頭身比例：身體總高 = 0.66
  const bodyRadius = 0.17;                     // 膠囊身體半徑
  const bodyCylLength = Math.max(0.12, bodyTotalHeight - bodyRadius * 2); // 膠囊身體圓柱段長度

  // 建立移動角色主群組
  const group = new THREE.Group();
  // 建立身體角色群組（方便騎車時整體抬升與微傾）
  const riderGroup = new THREE.Group();
  // 若騎腳踏車則稍微抬高身體位置
  riderGroup.position.y = isCyclist ? 0.48 : 0;
  // 加入主群組
  group.add(riderGroup);

  // 建立共用材質
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, flatShading: true }); // 上衣材質
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, flatShading: true });   // 頭髮材質
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xFFCCBC, flatShading: true });   // 膚色材質
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x37474F, flatShading: true });  // 褲子材質

  // 計算各部位高度基準（腿高、身體中心、頭部中心）
  const legLength = 0.42;                                   // 腿部總長
  const hipY = legLength + 0.08;                            // 髖關節高度
  const bodyCenterY = hipY + bodyTotalHeight / 2 - 0.04;    // 膠囊身體中心高度
  const headCenterY = bodyCenterY + bodyTotalHeight / 2 + headRadius + 0.04; // 頭部球中心高度

  // 1. 建立膠囊身體（1:1.5 頭身比例）
  const torso = createCapsuleGeometry(bodyRadius, bodyCylLength, shirtMat, 6, 10);
  torso.position.set(0, bodyCenterY, 0);
  torso.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; obj.receiveShadow = true; } });
  riderGroup.add(torso);

  // 2. 建立球形頭部
  const head = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 12, 10), skinMat);
  head.position.set(0, headCenterY, 0);
  head.castShadow = true;
  riderGroup.add(head);

  // 3. 建立頭髮（包覆頭部上方與後側的球冠）
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(headRadius * 1.06, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hair.position.set(0, headCenterY + 0.01, -0.01);
  hair.rotation.x = -0.15;
  hair.castShadow = true;
  riderGroup.add(hair);

  // 4. 若設定戴帽子，建立帽子
  if (hasHat) {
    const hatGroup = new THREE.Group();
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(headRadius * 1.35, headRadius * 1.35, 0.04, 12), hairMat);
    brim.position.y = 0;
    brim.castShadow = true;
    hatGroup.add(brim);

    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(headRadius * 0.95, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xEF5350, flatShading: true })
    );
    crown.position.y = 0.01;
    crown.castShadow = true;
    hatGroup.add(crown);

    hatGroup.position.set(0, headCenterY + headRadius * 0.78, 0);
    riderGroup.add(hatGroup);
  }

  // 5. 若設定背背包，在身體後方加上背包
  if (hasBackpack) {
    const packGroup = new THREE.Group();
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(bodyRadius * 1.65, bodyTotalHeight * 0.72, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x5C6BC0, flatShading: true })
    );
    bag.position.set(0, bodyCenterY + 0.03, -bodyRadius - 0.08);
    bag.castShadow = true;
    packGroup.add(bag);
    riderGroup.add(packGroup);
  }

  // 6. 建立左右手臂關節群組（膠囊手臂，pivot 設在肩膀關節處）
  const armRadius = 0.055;
  const armCylLen = 0.24;
  const shoulderY = bodyCenterY + bodyTotalHeight * 0.32;

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-(bodyRadius + armRadius + 0.01), shoulderY, 0);
  const leftArmMesh = createCapsuleGeometry(armRadius, armCylLen, shirtMat, 5, 8);
  leftArmMesh.position.y = -(armCylLen / 2 + armRadius);
  leftArmMesh.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; } });
  leftArmPivot.add(leftArmMesh);
  riderGroup.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(bodyRadius + armRadius + 0.01, shoulderY, 0);
  const rightArmMesh = createCapsuleGeometry(armRadius, armCylLen, shirtMat, 5, 8);
  rightArmMesh.position.y = -(armCylLen / 2 + armRadius);
  rightArmMesh.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; } });
  rightArmPivot.add(rightArmMesh);
  riderGroup.add(rightArmPivot);

  // 7. 建立左右腿關節群組（膠囊腿部，pivot 設在髖關節處）
  const legRadius = 0.068;
  const legCylLen = 0.26;

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.11, hipY, 0);
  const leftLegMesh = createCapsuleGeometry(legRadius, legCylLen, pantsMat, 5, 8);
  leftLegMesh.position.y = -(legCylLen / 2 + legRadius);
  leftLegMesh.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; } });
  leftLegPivot.add(leftLegMesh);
  riderGroup.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.11, hipY, 0);
  const rightLegMesh = createCapsuleGeometry(legRadius, legCylLen, pantsMat, 5, 8);
  rightLegMesh.position.y = -(legCylLen / 2 + legRadius);
  rightLegMesh.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; } });
  rightLegPivot.add(rightLegMesh);
  riderGroup.add(rightLegPivot);

  // 若騎腳踏車，調整姿勢並建立腳踏車
  let wheels = [];
  if (isCyclist) {
    riderGroup.rotation.x = 0.22;
    leftArmPivot.rotation.x = -0.85;
    rightArmPivot.rotation.x = -0.85;

    const frameMat = new THREE.MeshStandardMaterial({ color: 0xE53935, flatShading: true });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x212121, flatShading: true });

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.25), frameMat);
    frame.position.set(0, 0.62, 0);
    frame.castShadow = true;
    group.add(frame);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.08), frameMat);
    handle.position.set(0, 1.02, 0.45);
    group.add(handle);

    [-0.52, 0.52].forEach(wz => {
      const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.1, 10);
      wheelGeo.rotateZ(Math.PI / 2);
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(0, 0.34, wz);
      wheel.castShadow = true;
      group.add(wheel);
      wheels.push(wheel);
    });
  }

  // 8. 若設定帶寵物，建立一隻跟隨的小低多邊形寵物
  let petData = null;
  if (hasPet) {
    const petGroup = new THREE.Group();
    const petMat = new THREE.MeshStandardMaterial({ color: petColor, flatShading: true });
    const petBody = createCapsuleGeometry(0.11, 0.24, petMat, 5, 8);
    petBody.rotation.x = Math.PI / 2;
    petBody.position.set(0, 0.24, 0);
    petBody.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; } });
    petGroup.add(petBody);

    const petHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), petMat);
    petHead.position.set(0, 0.36, 0.16);
    petHead.castShadow = true;
    petGroup.add(petHead);

    const petLegs = [];
    [-0.07, 0.07].forEach(lx => {
      [-0.08, 0.08].forEach(lz => {
        const legPivot = new THREE.Group();
        legPivot.position.set(lx, 0.16, lz);
        const legMesh = createCapsuleGeometry(0.035, 0.1, petMat, 4, 6);
        legMesh.position.y = -0.07;
        legMesh.traverse(obj => { if (obj.isMesh) { obj.castShadow = true; } });
        legPivot.add(legMesh);
        petGroup.add(legPivot);
        petLegs.push(legPivot);
      });
    });

    petGroup.position.copy(group.position).add(new THREE.Vector3(0.65, 0, -0.5));
    scene.add(petGroup);
    petData = { mesh: petGroup, legs: petLegs, phase: Math.random() * Math.PI * 2 };
  }

  // 9. 若提供暱稱，建立頭頂浮動標籤
  let nameSprite = null;
  if (options.showNickname) {
    nameSprite = createNicknameSprite(nickname);
    nameSprite.position.set(0, headCenterY + headRadius + (hasHat ? 0.45 : 0.32), 0);
    group.add(nameSprite);
  }

  // 將角色加入主場景
  scene.add(group);

  // 回傳角色物件與關節資料
  return {
    mesh: group,
    isCyclist: isCyclist,
    wheels: wheels,
    joints: {
      leftArm: leftArmPivot,
      rightArm: rightArmPivot,
      leftLeg: leftLegPivot,
      rightLeg: rightLegPivot
    },
    pet: petData,
    nameSprite: nameSprite,
    swingPhase: Math.random() * Math.PI * 2
  };
}

// 建立自動巡迴的路人／騎士資料結構
function createTraveler(scene, isCyclist, waypoints, speed, options = {}) {
  // 建立角色模型
  const charData = createCharacterModel(scene, isCyclist, { ...options, showNickname: false });
  // 設定初始位置為第一個路徑點
  charData.mesh.position.copy(waypoints[0]);
  // 若有寵物則同步初始位置
  if (charData.pet) {
    charData.pet.mesh.position.copy(waypoints[0]).add(new THREE.Vector3(0.65, 0, -0.5));
  }
  // 回傳路徑移動狀態物件
  return {
    ...charData,
    waypoints: waypoints,
    currentIdx: 0,
    forward: true,
    speed: speed
  };
}