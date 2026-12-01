// 宣告 Three.js 核心變數：場景、透視攝影機、渲染器
let scene, camera, renderer;
// 宣告水面網格變數
let waterMesh;
// 宣告可點擊移動的地面／橋面網格陣列
let clickableGrounds = [];
// 宣告 5 個集章點陣列
let stampStations = [];
// 宣告目前最新蓋章或查看的集章點（用於畫面下方顯示地點說明）
let activeStationInfo = null;
// 宣告射線投射器與滑鼠標準化座標，用於點擊移動玩家角色
let raycaster, pointerNDC;
// 宣告控制攝影機縮放的 viewSize 變數（滾輪改變此值）
let viewSize = 28;
// 宣告儲存所有自動巡迴路人與騎士的陣列
let travelers = [];

// 宣告玩家角色狀態物件（位置、目標點、外觀設定與關節）
let playerState = {
  charData: null,                  // 玩家角色模型與關節群組
  targetPos: null,                 // 玩家點擊後要前往的目標座標
  speed: 0.065,                    // 玩家移動速度
  options: {                       // 玩家自訂外觀與暱稱預設值
    nickname: '小旅人',
    shirtColor: 0x29B6F6,
    hairColor: 0x3E2723,
    hasHat: true,
    hasBackpack: true,
    hasPet: true,
    petColor: 0xFFB74D
  }
};

// 宣告攝影機觀察中心點（平台群組中心）
const cameraTarget = new THREE.Vector3(0, 0, 2);
// 宣告攝影機水平方位角（初始設在右上方斜俯視方向，約 45 度）
let azimuthAngle = Math.PI / 4;
// 宣告攝影機仰角（單位：度，範圍限制在 15 度到 90 度之間）
let elevationDeg = 42;
// 宣告是否正按住滑鼠左鍵拖曳旋轉攝影機
let isLeftDragging = false;
// 宣告左鍵按下時是否發生超過門檻的拖曳（區分「旋轉攝影機」與「點擊移動角色」）
let didDragMove = false;
// 宣告按下左鍵時的起始座標與上一幀 X 座標
let pressStartX = 0;
let pressStartY = 0;
let prevMouseX = 0;

// p5.js 初始化函式
function setup() {
  // 建立 p5.js 2D 覆蓋畫布，用於繪製白色膠囊標籤、進度、說明與完成訊息
  const p5Canvas = createCanvas(windowWidth, windowHeight);
  // 將 p5.js 畫布置於 Three.js WebGL 畫布上方且背景透明
  p5Canvas.style('position', 'fixed');
  p5Canvas.style('top', '0');
  p5Canvas.style('left', '0');
  p5Canvas.style('z-index', '5');
  p5Canvas.style('pointer-events', 'none');

  // 初始化 Three.js 3D 場景
  scene = new THREE.Scene();
  // 設定場景背景為清新的淡天空藍
  scene.background = new THREE.Color(0xD6EEF8);
  // 加入柔和遠景霧氣增加空間層次感
  scene.fog = new THREE.FogExp2(0xD6EEF8, 0.008);

  // 建立透視攝影機（視角 42 度、視窗長寬比、近裁面 0.1、遠裁面 500）
  camera = new THREE.PerspectiveCamera(42, windowWidth / windowHeight, 0.1, 500);
  // 根據初始方位角、仰角與 viewSize 更新攝影機位置
  updateCameraPosition();

  // 建立 WebGL 渲染器並開啟抗鋸齒
  renderer = new THREE.WebGLRenderer({ antialias: true });
  // 設定渲染器尺寸為全視窗大小
  renderer.setSize(windowWidth, windowHeight);
  // 設定像素比以維持高解析度螢幕清晰度
  renderer.setPixelRatio(window.devicePixelRatio);
  // 開啟陰影貼圖渲染功能
  renderer.shadowMap.enabled = true;
  // 設定陰影類型為 PCFSoftShadowMap 以產生柔和陰影
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // 將渲染器的 DOM 元素加入網頁 body 中
  document.body.appendChild(renderer.domElement);

  // 初始化 Raycaster 與標準化滑鼠座標向量
  raycaster = new THREE.Raycaster();
  pointerNDC = new THREE.Vector2();

  // 設定環境光源與方向光源（產生柔和陰影）
  setupLights();

  // 建立淡藍色水面平面
  createWaterSurface();

  // 呼叫 scene.js 中的函式建立三塊方形平台與黃色欄杆橋樑
  clickableGrounds = buildPlatformsAndBridges(scene);

  // 呼叫 scene.js 中的函式建立 5 個集章點圓圈
  stampStations = createStampStations(scene);

  // 呼叫 scene.js 中的函式放置低多邊形樹、長椅與路燈
  populateProps(scene);

  // 初始化玩家角色（於前方主平台起點登場）
  initPlayerCharacter();

  // 建立玩家外觀與暱稱設定 UI 面板
  createPlayerSettingsUI();

  // 初始化多位從一點移動到另一點的走路路人與騎腳踏車路人
  initTravelers();
}

// 初始化玩家角色模型並放置於前方主平台起點
function initPlayerCharacter() {
  // 建立玩家角色模型（顯示頭頂暱稱）
  playerState.charData = createCharacterModel(scene, false, {
    ...playerState.options,
    showNickname: true
  });
  // 設定玩家初始位置在前方主平台中央
  const startPos = new THREE.Vector3(0, 0.8, 16);
  playerState.charData.mesh.position.copy(startPos);
  // 若有寵物則放在玩家側後方
  if (playerState.charData.pet) {
    playerState.charData.pet.mesh.position.copy(startPos).add(new THREE.Vector3(0.65, 0, -0.5));
  }
}

// 重新套用玩家設定（暱稱、上衣顏色、頭髮顏色、帽子、背包、寵物）
function rebuildPlayerCharacter(newOptions) {
  // 保留目前玩家所在位置與目標點
  const currentPos = playerState.charData ? playerState.charData.mesh.position.clone() : new THREE.Vector3(0, 0.8, 16);
  const currentTarget = playerState.targetPos ? playerState.targetPos.clone() : null;

  // 從場景中移除舊的玩家角色與舊的跟隨寵物
  if (playerState.charData) {
    scene.remove(playerState.charData.mesh);
    if (playerState.charData.pet) {
      scene.remove(playerState.charData.pet.mesh);
    }
  }

  // 更新玩家設定狀態
  playerState.options = { ...playerState.options, ...newOptions };
  // 建立新的玩家角色模型
  playerState.charData = createCharacterModel(scene, false, {
    ...playerState.options,
    showNickname: true
  });
  // 還原玩家位置與目標點
  playerState.charData.mesh.position.copy(currentPos);
  if (playerState.charData.pet) {
    playerState.charData.pet.mesh.position.copy(currentPos).add(new THREE.Vector3(0.65, 0, -0.5));
  }
  playerState.targetPos = currentTarget;
}

// 重置所有 5 個集章點狀態（恢復橘色圓圈與清除目前說明）
function resetAllStamps() {
  stampStations.forEach(st => {
    st.stamped = false;
    st.circleMesh.material.color.setHex(0xFF7043);
    st.circleMesh.material.emissive.setHex(0xE64A19);
    st.centerMesh.material.color.setHex(0xFF8A65);
  });
  activeStationInfo = null;
}

// 建立右上角玩家角色自訂面板 DOM
function createPlayerSettingsUI() {
  // 建立浮動面板容器
  const panel = document.createElement('div');
  panel.id = 'player-customizer';
  panel.style.cssText = `
    position: fixed;
    top: 14px;
    right: 14px;
    z-index: 20;
    width: 224px;
    padding: 12px 14px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(8px);
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.14);
    font-family: "Noto Sans TC", sans-serif;
    font-size: 12.5px;
    color: #1E293B;
  `;

  // 輔助函式：將十六進位色碼轉為 #RRGGBB 字串
  const toHexStr = c => '#' + c.toString(16).padStart(6, '0');

  // 注入面板表單 HTML 結構
  panel.innerHTML = `
    <div style="font-weight:700;font-size:13.5px;margin-bottom:8px;">玩家角色設定</div>
    <label style="display:block;margin-bottom:7px;">
      玩家暱稱：
      <input id="inp-nickname" type="text" value="${playerState.options.nickname}" maxlength="12"
        style="width:100%;box-sizing:border-box;margin-top:3px;padding:5px 8px;border:1px solid #CBD5E1;border-radius:6px;">
    </label>
    <div style="display:flex;gap:10px;margin-bottom:7px;">
      <label style="flex:1;">
        上衣顏色：
        <input id="inp-shirt" type="color" value="${toHexStr(playerState.options.shirtColor)}"
          style="width:100%;height:26px;margin-top:3px;border:none;background:none;cursor:pointer;">
      </label>
      <label style="flex:1;">
        頭髮顏色：
        <input id="inp-hair" type="color" value="${toHexStr(playerState.options.hairColor)}"
          style="width:100%;height:26px;margin-top:3px;border:none;background:none;cursor:pointer;">
      </label>
    </div>
    <label style="display:flex;align-items:center;gap:6px;margin-bottom:5px;cursor:pointer;">
      <input id="inp-hat" type="checkbox" ${playerState.options.hasHat ? 'checked' : ''}> 戴帽子
    </label>
    <label style="display:flex;align-items:center;gap:6px;margin-bottom:5px;cursor:pointer;">
      <input id="inp-backpack" type="checkbox" ${playerState.options.hasBackpack ? 'checked' : ''}> 背背包
    </label>
    <label style="display:flex;align-items:center;gap:6px;margin-bottom:10px;cursor:pointer;">
      <input id="inp-pet" type="checkbox" ${playerState.options.hasPet ? 'checked' : ''}> 帶著寵物
    </label>
    <button id="btn-apply-player" type="button"
      style="width:100%;padding:7px 0;border:none;border-radius:8px;background:#0284C7;color:#FFF;font-weight:600;cursor:pointer;margin-bottom:6px;">
      套用角色設定
    </button>
    <button id="btn-reset-stamps" type="button"
      style="width:100%;padding:6px 0;border:1px solid #CBD5E1;border-radius:8px;background:#F8FAFC;color:#334155;font-weight:600;cursor:pointer;">
      重新集章
    </button>
    <div style="margin-top:8px;font-size:11px;color:#64748B;line-height:1.4;">
      • 點白色膠囊標籤：角色走過去<br>
      • 點平台／橋面：自由移動<br>
      • 左鍵拖曳旋轉 ｜ 滑鼠上下：15°～90°
    </div>
  `;

  // 將設定面板加入網頁 body
  document.body.appendChild(panel);

  // 阻止面板上的滑鼠事件冒泡至 3D 場景
  panel.addEventListener('mousedown', e => e.stopPropagation());
  panel.addEventListener('wheel', e => e.stopPropagation());

  // 綁定「套用角色設定」按鈕點擊事件
  document.getElementById('btn-apply-player').addEventListener('click', () => {
    const nicknameVal = document.getElementById('inp-nickname').value;
    const shirtVal = parseInt(document.getElementById('inp-shirt').value.replace('#', ''), 16);
    const hairVal = parseInt(document.getElementById('inp-hair').value.replace('#', ''), 16);
    const hatVal = document.getElementById('inp-hat').checked;
    const backpackVal = document.getElementById('inp-backpack').checked;
    const petVal = document.getElementById('inp-pet').checked;

    // 重建並套用新的玩家角色外觀與暱稱
    rebuildPlayerCharacter({
      nickname: nicknameVal,
      shirtColor: shirtVal,
      hairColor: hairVal,
      hasHat: hatVal,
      hasBackpack: backpackVal,
      hasPet: petVal
    });
  });

  // 綁定「重新集章」按鈕點擊事件
  document.getElementById('btn-reset-stamps').addEventListener('click', () => {
    resetAllStamps();
  });
}

// 設定場景燈光與柔和陰影參數
function setupLights() {
  // 加入半球光模擬天空與水面的柔和漫射環境光
  const hemiLight = new THREE.HemisphereLight(0xFFFFFF, 0x90CAF9, 0.65);
  hemiLight.position.set(0, 50, 0);
  scene.add(hemiLight);

  // 加入平行方向光作為主太陽光並產生陰影
  const dirLight = new THREE.DirectionalLight(0xFFFDF5, 0.85);
  dirLight.position.set(-25, 42, 20);
  dirLight.castShadow = true;

  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  const d = 38;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  dirLight.shadow.camera.near = 5;
  dirLight.shadow.camera.far = 120;
  dirLight.shadow.bias = -0.0005;

  scene.add(dirLight);
}

// 建立淡藍色水面函式
function createWaterSurface() {
  // 建立大尺寸平面幾何體作為水面
  const waterGeo = new THREE.PlaneGeometry(400, 400);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x81D4FA,
    roughness: 0.25,
    metalness: 0.1
  });
  waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = -0.2;
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);
}

// 初始化走路路人與騎腳踏車路人
function initTravelers() {
  // 1. 騎腳踏車路人 A：從左後方平台出發，經兩座橋一路騎到前方主平台
  const cyclistPath1 = [
    new THREE.Vector3(-18, 0.8, -10),
    new THREE.Vector3(12, 0.8, -10),
    new THREE.Vector3(11, 0.8, -2),
    new THREE.Vector3(3, 0.8, 8),
    new THREE.Vector3(-2, 0.8, 17)
  ];
  travelers.push(createTraveler(scene, true, cyclistPath1, 0.08, {
    hairColor: 0x4E342E,
    hasHat: true,
    hasBackpack: true,
    hasPet: true,
    petColor: 0xFFB74D
  }));

  // 2. 騎腳踏車路人 B：在前方主平台與右後方平台之間往返騎行
  const cyclistPath2 = [
    new THREE.Vector3(6, 0.8, 18),
    new THREE.Vector3(3, 0.8, 8),
    new THREE.Vector3(11, 0.8, -2),
    new THREE.Vector3(17, 0.8, -11)
  ];
  travelers.push(createTraveler(scene, true, cyclistPath2, 0.07, {
    hairColor: 0x1A237E,
    hasHat: false,
    hasBackpack: true,
    hasPet: false
  }));

  // 3. 走路路人 A：在左後方平台與右後方平台之間散步過橋
  const walkerPath1 = [
    new THREE.Vector3(-15, 0.8, -12),
    new THREE.Vector3(-8, 0.8, -10),
    new THREE.Vector3(6, 0.8, -10),
    new THREE.Vector3(14, 0.8, -12)
  ];
  travelers.push(createTraveler(scene, false, walkerPath1, 0.035, {
    hairColor: 0x8D6E63,
    hasHat: true,
    hasBackpack: false,
    hasPet: true,
    petColor: 0xA1887F
  }));

  // 4. 走路路人 B：在前方主平台上從左側走到右側長椅區
  const walkerPath2 = [
    new THREE.Vector3(-7, 0.8, 15),
    new THREE.Vector3(0, 0.8, 14),
    new THREE.Vector3(7, 0.8, 15)
  ];
  travelers.push(createTraveler(scene, false, walkerPath2, 0.03, {
    hairColor: 0x212121,
    hasHat: false,
    hasBackpack: true,
    hasPet: false
  }));
}

// 根據 viewSize、水平方位角與仰角（15°～90°）更新攝影機位置
function updateCameraPosition() {
  const radius = viewSize * 1.45;
  const phi = radians(elevationDeg);
  const horizRadius = radius * Math.cos(phi);
  const yOffset = radius * Math.sin(phi);
  const xOffset = horizRadius * Math.sin(azimuthAngle);
  const zOffset = horizRadius * Math.cos(azimuthAngle);

  camera.position.set(
    cameraTarget.x + xOffset,
    cameraTarget.y + yOffset,
    cameraTarget.z + zOffset
  );
  camera.lookAt(cameraTarget);
}

// 檢查是否點擊到任一集章點上方的白色膠囊標籤；若是則讓玩家走過去
function checkStampLabelClick(px, py) {
  for (let i = 0; i < stampStations.length; i++) {
    const st = stampStations[i];
    const hb = st.labelHitbox;
    if (hb.visible && px >= hb.x && px <= hb.x + hb.w && py >= hb.y && py <= hb.y + hb.h) {
      // 設定玩家目標前往該集章點圓心
      playerState.targetPos = st.position.clone();
      return true;
    }
  }
  return false;
}

// 使用 Raycaster 偵測滑鼠點擊平台／橋面並設定玩家移動目標點
function handlePlayerClickMove() {
  if (windowWidth <= 0 || windowHeight <= 0 || !playerState.charData) return;

  pointerNDC.x = (mouseX / windowWidth) * 2 - 1;
  pointerNDC.y = -(mouseY / windowHeight) * 2 + 1;

  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(clickableGrounds, false);

  if (hits.length > 0) {
    const hit = hits[0];
    const groundY = hit.object.userData.surfaceY ?? 0.8;
    playerState.targetPos = new THREE.Vector3(hit.point.x, groundY, hit.point.z);
  }
}

// p5.js 滑鼠移動事件：依滑鼠上下位置在 90 度到 15 度之間調整攝影機仰角
function mouseMoved() {
  if (windowHeight <= 0) return;
  const targetElevation = map(mouseY, 0, windowHeight, 90, 15);
  elevationDeg = constrain(targetElevation, 15, 90);
  updateCameraPosition();
}

// p5.js 滑鼠按下事件：記錄起點與左鍵拖曳狀態
function mousePressed() {
  if (mouseButton === LEFT) {
    isLeftDragging = true;
    didDragMove = false;
    pressStartX = mouseX;
    pressStartY = mouseY;
    prevMouseX = mouseX;
  }
}

// p5.js 滑鼠拖曳事件：按住左鍵左右移動時旋轉攝影機水平角度
function mouseDragged() {
  if (isLeftDragging && mouseButton === LEFT) {
    if (dist(mouseX, mouseY, pressStartX, pressStartY) > 4) {
      didDragMove = true;
    }
    const dx = mouseX - prevMouseX;
    prevMouseX = mouseX;
    azimuthAngle -= dx * 0.008;
    if (windowHeight > 0) {
      elevationDeg = constrain(map(mouseY, 0, windowHeight, 90, 15), 15, 90);
    }
    updateCameraPosition();
  }
}

// p5.js 滑鼠放開事件：優先判斷是否點擊白色膠囊標籤，否則點擊地面移動角色
function mouseReleased() {
  if (mouseButton === LEFT) {
    if (!didDragMove) {
      // 若點中集章點白色膠囊標籤，讓角色走過去；否則偵測地面點擊移動
      const clickedLabel = checkStampLabelClick(mouseX, mouseY);
      if (!clickedLabel) {
        handlePlayerClickMove();
      }
    }
    isLeftDragging = false;
    didDragMove = false;
  }
}

// p5.js 滑鼠滾輪事件監聽函式：改變 viewSize 進行畫面縮放
function mouseWheel(event) {
  viewSize += event.delta * 0.02;
  viewSize = constrain(viewSize, 12, 65);
  updateCameraPosition();
  return false;
}

// 檢查玩家是否走進集章圓圈範圍內；若進入則蓋章、圓圈變綠並顯示地點說明
function checkStampProgress() {
  if (!playerState.charData) return;
  const pPos = playerState.charData.mesh.position;

  stampStations.forEach(st => {
    // 計算玩家與集章圓心在 XZ 平面上的距離
    const dx = pPos.x - st.position.x;
    const dz = pPos.z - st.position.z;
    const distXZ = Math.hypot(dx, dz);

    // 走進圓圈半徑範圍內即觸發蓋章與顯示說明
    if (distXZ <= st.radius) {
      if (!st.stamped) {
        // 標記為已蓋章
        st.stamped = true;
        // 將地面圓圈與中心印章轉為綠色
        st.circleMesh.material.color.setHex(0x2ECC71);
        st.circleMesh.material.emissive.setHex(0x27AE60);
        st.centerMesh.material.color.setHex(0x52D68A);
      }
      // 更新下方顯示的地點說明
      activeStationInfo = st;
    }
  });
}

// 更新跟隨寵物的位移與四肢關節擺動
function updatePetFollow(pet, ownerMesh, moveVec, speed) {
  if (!pet) return;
  const backOffset = new THREE.Vector3(0.6, 0, -0.55).applyQuaternion(ownerMesh.quaternion);
  const desiredPetPos = ownerMesh.position.clone().add(backOffset);
  pet.mesh.position.lerp(desiredPetPos, 0.08);
  if (moveVec && moveVec.lengthSq() > 0.00001) {
    pet.mesh.lookAt(pet.mesh.position.clone().add(moveVec));
    pet.phase += speed * 6.0;
    pet.legs.forEach((legPivot, idx) => {
      legPivot.rotation.x = Math.sin(pet.phase + idx * Math.PI * 0.5) * 0.45;
    });
  } else {
    pet.legs.forEach(legPivot => { legPivot.rotation.x *= 0.85; });
  }
}

// 更新玩家角色前往點擊目標點的位移與手腳關節擺動
function updatePlayerCharacter() {
  const charData = playerState.charData;
  if (!charData) return;

  if (charData.nameSprite) {
    charData.nameSprite.quaternion.copy(camera.quaternion);
  }

  if (playerState.targetPos) {
    const diff = new THREE.Vector3().subVectors(playerState.targetPos, charData.mesh.position);
    const distToTarget = diff.length();

    if (distToTarget < 0.2) {
      playerState.targetPos = null;
      charData.joints.leftLeg.rotation.x *= 0.8;
      charData.joints.rightLeg.rotation.x *= 0.8;
      charData.joints.leftArm.rotation.x *= 0.8;
      charData.joints.rightArm.rotation.x *= 0.8;
      updatePetFollow(charData.pet, charData.mesh, null, playerState.speed);
    } else {
      const stepVec = diff.clone().normalize().multiplyScalar(playerState.speed);
      charData.mesh.position.add(stepVec);
      charData.mesh.lookAt(playerState.targetPos);

      charData.swingPhase += playerState.speed * 5.2;
      const swingAngle = Math.sin(charData.swingPhase) * 0.55;
      charData.joints.leftLeg.rotation.x = swingAngle;
      charData.joints.rightLeg.rotation.x = -swingAngle;
      charData.joints.leftArm.rotation.x = -swingAngle * 0.85;
      charData.joints.rightArm.rotation.x = swingAngle * 0.85;

      updatePetFollow(charData.pet, charData.mesh, stepVec, playerState.speed);
    }
  } else {
    charData.joints.leftLeg.rotation.x *= 0.85;
    charData.joints.rightLeg.rotation.x *= 0.85;
    charData.joints.leftArm.rotation.x *= 0.85;
    charData.joints.rightArm.rotation.x *= 0.85;
    updatePetFollow(charData.pet, charData.mesh, null, playerState.speed);
  }
}

// 更新所有路人與騎士從一個點移動到另一個點的邏輯
function updateTravelers() {
  travelers.forEach(t => {
    const nextIdx = t.forward ? t.currentIdx + 1 : t.currentIdx - 1;
    const target = t.waypoints[nextIdx];
    const diff = new THREE.Vector3().subVectors(target, t.mesh.position);
    const dist = diff.length();

    if (dist < 0.2) {
      t.currentIdx = nextIdx;
      if (t.currentIdx >= t.waypoints.length - 1) {
        t.forward = false;
      } else if (t.currentIdx <= 0) {
        t.forward = true;
      }
    } else {
      diff.normalize().multiplyScalar(t.speed);
      t.mesh.position.add(diff);
      t.mesh.lookAt(target);

      if (t.isCyclist) {
        t.wheels.forEach(w => { w.rotation.x += t.speed * 2.5; });
        t.swingPhase += t.speed * 5.0;
        t.joints.leftLeg.rotation.x = -0.55 + Math.sin(t.swingPhase) * 0.45;
        t.joints.rightLeg.rotation.x = -0.55 - Math.sin(t.swingPhase) * 0.45;
        t.joints.leftArm.rotation.x = -0.85 + Math.cos(t.swingPhase) * 0.08;
        t.joints.rightArm.rotation.x = -0.85 - Math.cos(t.swingPhase) * 0.08;
      } else {
        t.swingPhase += t.speed * 4.8;
        const swingAngle = Math.sin(t.swingPhase) * 0.55;
        t.joints.leftLeg.rotation.x = swingAngle;
        t.joints.rightLeg.rotation.x = -swingAngle;
        t.joints.leftArm.rotation.x = -swingAngle * 0.85;
        t.joints.rightArm.rotation.x = swingAngle * 0.85;
      }

      updatePetFollow(t.pet, t.mesh, diff, t.speed);
    }
  });
}

// 使用 p5.js 繪製 5 個集章點上方的白色膠囊標籤（編號 + 名稱）
function drawStampCapsuleLabels() {
  textFont('Noto Sans TC, sans-serif');
  textAlign(CENTER, CENTER);
  textSize(13);

  stampStations.forEach(st => {
    // 將集章點上方（Y + 2.4）的 3D 世界座標投影到 2D 螢幕座標
    const worldAbove = new THREE.Vector3(st.position.x, st.position.y + 2.4, st.position.z);
    const projected = worldAbove.clone().project(camera);

    // 判斷是否位於攝影機前方
    if (projected.z > 1) {
      st.labelHitbox.visible = false;
      return;
    }

    const sx = (projected.x * 0.5 + 0.5) * width;
    const sy = (-projected.y * 0.5 + 0.5) * height;

    // 組合膠囊文字：編號 + 名稱
    const labelText = `${st.code} · ${st.name}`;
    const padX = 14;
    const pillW = Math.max(96, textWidth(labelText) + padX * 2);
    const pillH = 28;
    const pillX = sx - pillW / 2;
    const pillY = sy - pillH / 2;

    // 儲存點擊判定矩形範圍
    st.labelHitbox = { x: pillX, y: pillY, w: pillW, h: pillH, visible: true };

    push();
    // 繪製白色膠囊底框與柔和陰影
    drawingContext.shadowColor = 'rgba(15, 23, 42, 0.18)';
    drawingContext.shadowBlur = 8;
    drawingContext.shadowOffsetY = 3;
    fill(255, 255, 255, 248);
    stroke(st.stamped ? color(39, 174, 96) : color(230, 74, 25));
    strokeWeight(2);
    rect(pillX, pillY, pillW, pillH, pillH / 2);

    // 繪製膠囊文字（編號與名稱）
    drawingContext.shadowBlur = 0;
    noStroke();
    fill(st.stamped ? color(21, 128, 61) : color(30, 41, 59));
    text(labelText, sx, sy + 0.5);
    pop();
  });
}

// 使用 p5.js 在左上角顯示集章進度、下方顯示地點說明，以及集滿時的完成訊息
function drawStampHUD() {
  const stampedCount = stampStations.filter(s => s.stamped).length;
  const totalCount = stampStations.length;
  const isAllDone = stampedCount === totalCount;

  push();
  textFont('Noto Sans TC, sans-serif');

  // 1. 左上角：顯示集章進度
  const hudX = 16;
  const hudY = 16;
  const hudW = 210;
  const hudH = 68;
  drawingContext.shadowColor = 'rgba(15, 23, 42, 0.14)';
  drawingContext.shadowBlur = 10;
  fill(255, 255, 255, 238);
  noStroke();
  rect(hudX, hudY, hudW, hudH, 12);

  drawingContext.shadowBlur = 0;
  fill(30, 41, 59);
  textAlign(LEFT, TOP);
  textSize(12);
  text('集章探索進度', hudX + 14, hudY + 11);

  fill(isAllDone ? color(22, 163, 74) : color(2, 132, 199));
  textSize(20);
  textStyle(BOLD);
  text(`${stampedCount} / ${totalCount} 枚印章`, hudX + 14, hudY + 30);

  // 繪製進度條底條與填滿條
  const barX = hudX + 118;
  const barY = hudY + 38;
  const barW = 76;
  const barH = 8;
  fill(226, 232, 240);
  rect(barX, barY, barW, barH, 4);
  fill(isAllDone ? color(34, 197, 94) : color(14, 165, 233));
  rect(barX, barY, barW * (stampedCount / totalCount), barH, 4);

  // 2. 畫面下方：顯示目前地點說明
  if (activeStationInfo) {
    const cardW = min(520, width - 32);
    const cardH = 84;
    const cardX = (width - cardW) / 2;
    const cardY = height - cardH - 18;

    drawingContext.shadowColor = 'rgba(15, 23, 42, 0.16)';
    drawingContext.shadowBlur = 12;
    fill(255, 255, 255, 242);
    stroke(activeStationInfo.stamped ? color(34, 197, 94) : color(249, 115, 22));
    strokeWeight(1.5);
    rect(cardX, cardY, cardW, cardH, 14);

    drawingContext.shadowBlur = 0;
    noStroke();
    textAlign(LEFT, TOP);
    fill(activeStationInfo.stamped ? color(21, 128, 61) : color(234, 88, 12));
    textSize(14);
    textStyle(BOLD);
    text(
      `#${activeStationInfo.code} ${activeStationInfo.name} ${activeStationInfo.stamped ? '（已蓋章 ✓）' : ''}`,
      cardX + 18,
      cardY + 14
    );

    fill(51, 65, 85);
    textSize(13);
    textStyle(NORMAL);
    text(activeStationInfo.desc, cardX + 18, cardY + 38, cardW - 36, 36);
  }

  // 3. 全部集滿時：顯示完成訊息橫幅
  if (isAllDone) {
    const bannerW = min(440, width - 32);
    const bannerH = 54;
    const bannerX = (width - bannerW) / 2;
    const bannerY = 20;

    drawingContext.shadowColor = 'rgba(22, 163, 74, 0.28)';
    drawingContext.shadowBlur = 14;
    fill(22, 163, 74, 248);
    noStroke();
    rect(bannerX, bannerY, bannerW, bannerH, 27);

    drawingContext.shadowBlur = 0;
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(15);
    textStyle(BOLD);
    text('恭喜完成！5 個集章點已全數集滿！', width / 2, bannerY + bannerH / 2 + 0.5);
  }

  pop();
}

// p5.js 每一幀執行的繪圖與動畫更新迴圈
function draw() {
  // 清空上一幀 p5.js 2D 覆蓋畫布
  clear();

  // 更新玩家角色移動與關節動畫
  updatePlayerCharacter();
  // 檢查玩家是否走進集章圓圈並執行蓋章與說明更新
  checkStampProgress();
  // 更新所有走路與騎腳踏車路人的位移與動作
  updateTravelers();
  // 讓水面隨時間產生極細微的上下起伏
  if (waterMesh) {
    waterMesh.position.y = -0.2 + Math.sin(frameCount * 0.03) * 0.03;
  }
  // 使用 Three.js 渲染器繪製當前 3D 攝影機畫面
  renderer.render(scene, camera);

  // 使用 p5.js 繪製白色膠囊標籤與集章 HUD
  drawStampCapsuleLabels();
  drawStampHUD();
}

// p5.js 視窗尺寸改變事件處理函式
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  camera.aspect = windowWidth / windowHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(windowWidth, windowHeight);
}