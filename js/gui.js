import { scene } from "./scene-setup.js";
import { GameState } from "./state.js";

export function setupRecipePanel() {
    // 1. BUAT PLANE (PAPAN) UNTUK TEMPAT GUI
    const panelPlane = BABYLON.MeshBuilder.CreatePlane("recipePanelPlane", {
        width: 1.5,
        height: 1.0
    }, scene);

    // Posisikan di atas meja (sekitar x=0.5, y=1.25, z=1.7)
    // Geser ke kanan sedikit (x=2), naik ke y=1.7, z=0.5
    panelPlane.position = new BABYLON.Vector3(0.5, 1.7, -0.5);
    // Sedikit miring ke arah user/pusat lab
    panelPlane.rotation.y = Math.PI / 90 + Math.PI;
    panelPlane.rotation.x = 0;

    // Pastikan plane tidak memblokir pick untuk objek lain
    panelPlane.isPickable = false;

    // 2. BUAT ADVANCED DYNAMIC TEXTURE (GUI)
    const advancedTexture = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(
        panelPlane,
        panelPlane.width,
        panelPlane.height
    );

    // 3. BUAT CONTAINER UTAMA UNTUK LATAR BELAKANG
    const panelContainer = new BABYLON.GUI.Rectangle("panelContainer");
    panelContainer.width = 1.0;
    panelContainer.height = 1.0;
    panelContainer.cornerRadius = 15;
    panelContainer.color = "white";
    panelContainer.thickness = 6;
    panelContainer.background = "rgba(96, 175, 255, 0.85)"; // Warna biru gelap transparan
    advancedTexture.addControl(panelContainer);

    // 4. JUDUL
    const title = new BABYLON.GUI.TextBlock("recipeTitle");
    title.text = `APOTEK SIMPUYER 
    _________________________________________________________________`;
    title.color = "white";
    title.fontSize = 70;
    title.fontFamily = "'Bebas Neue', sans-serif";
    title.top = "-35%"; // Mengatur posisi teks di 10% dari tinggi panel
    title.left = "0%"; // Mengatur posisi teks di 5% dari lebar panel

    // Jika ingin aligntment lebih manual
    title.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
    title.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
    title.paddingTop = 0.1;
    panelContainer.addControl(title);

    // 5. ISI RESEP
    const recipeText = new BABYLON.GUI.TextBlock("recipeBody");
    const proName = GameState.playerUsername || "Alexa";
    recipeText.text =
        `
Nomor			: 1
Dari dokter		: dr. Rike Erlina
Ditulis tanggal		: 14 Mei 2025
Pro			: ${proName}
Usia 			: 10 th
Keluhan		: Demam 2 hari, sakit kepala, dan badan terasa nyeri.
Dilayani tanggal 14  Mei 2025
R/	Paracetamol	¼ tab
    Codein HCl	½ tab
    SL	         100 mg
`;
    recipeText.color = "white";
    recipeText.fontSize = 45;
    recipeText.fontFamily = "'Bebas Neue', sans-serif";
    recipeText.top = "10%"
    recipeText.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
    recipeText.textVerticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
    recipeText.paddingTop = "15%";
    recipeText.paddingLeft = "5%";
    recipeText.lineSpacing = 0.15;
    panelContainer.addControl(recipeText);

    // Simpan referensi teks resep agar bisa diupdate saat username berubah
    GameState.recipeBodyText = recipeText;

    console.log("Panel Resep Obat dipasang.");

    GameState.recipePanel = panelPlane; // Simpan referensi jika diperlukan
}


export function setupRecipePanel1() {
    // 1. BUAT PLANE (PAPAN) UNTUK TEMPAT GUI
    const recipePanelMesh = BABYLON.MeshBuilder.CreatePlane("recipePanelMesh1", {
        width: 1.5,
        height: 1.0
    }, scene);

    // Posisikan di lokasi tetap (di samping kiri area kerja utama)
    recipePanelMesh.position = new BABYLON.Vector3(-1.5, 1.7, 2.0);

    // Panel selalu menghadap kamera mengikuti arah kepala
    recipePanelMesh.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;

    // Pastikan plane tidak memblokir pick untuk objek lain
    recipePanelMesh.isPickable = false;

    // 2. BUAT ADVANCED DYNAMIC TEXTURE (GUI)
    const recipeTexture = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(
        recipePanelMesh,
        recipePanelMesh.width,
        recipePanelMesh.height
    );

    // 3. BUAT CONTAINER UTAMA UNTUK LATAR BELAKANG
    const recipeContainer = new BABYLON.GUI.Rectangle("recipeContainer1");
    recipeContainer.width = 1.0;
    recipeContainer.height = 1.0;
    recipeContainer.cornerRadius = 40;
    recipeContainer.color = "white";
    recipeContainer.thickness = 3;
    recipeContainer.background = "rgba(80, 40, 120, 0.85)"; // Warna ungu gelap transparan
    recipeTexture.addControl(recipeContainer);

    // 4. JUDUL
    const recipeTitle = new BABYLON.GUI.TextBlock("recipeTitle1");
    recipeTitle.text = `Cara bermain
    `;
    recipeTitle.color = "cyan";
    recipeTitle.fontSize = 65;
    recipeTitle.fontFamily = "'Bebas Neue', sans-serif";
    recipeTitle.textVerticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
    recipeTitle.paddingTop = 0.08;
    recipeContainer.addControl(recipeTitle);

    // 5. ISI RESEP
    const recipeContent = new BABYLON.GUI.TextBlock("recipeContent1");
    recipeContent.text =
        `
1. CARA BERGERAK (TELEPORTASI)
• Tangan Kiri (VR): Lakukan gerakan "Pinch" (Jepit telunjuk & jempol) untuk memunculkan laser, arahkan, lalu lepas untuk pindah.

2. CARA BERINTERAKSI (HAND TRACKING)
• Tangan Kanan (VR): Gunakan gerakan "Pinch" untuk mengambil pil, memegang ulekan, atau menekan tombol alat.
• Pastikan telapak tangan (Wrist) kiri dihadapkan ke atas untuk melihat daftar tugas!

3. INFORMASI OBAT
• Paracetamol = KUNING | Codein = PINK | SL = PUTIH

`;
    recipeContent.color = "white";
    recipeContent.fontSize = 40;
    recipeContent.fontFamily = "'Bebas Neue', sans-serif";
    recipeContent.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
    recipeContent.textVerticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
    recipeContent.paddingTop = "15%";
    recipeContent.paddingLeft = "4%";
    recipeContent.paddingRight = "4%"; // Tambahkan margin kanan agar teks tidak mentok
    recipeContent.textWrapping = true; // Otomatis turun ke baris baru (Word Wrap)
    recipeContent.lineSpacing = 0.1;
    recipeContainer.addControl(recipeContent);

    console.log("Panel Resep Obat 1 dipasang (dinamis mengikuti kamera).");

    GameState.recipePanel1 = recipePanelMesh; // Simpan referensi dengan nama berbeda
}


// Variabel status kamera untuk menghitung pergerakan
let lastCameraPosition = new BABYLON.Vector3(0, 1.6, 4.56);
let lastCameraRotation = BABYLON.Vector3.Zero();

function getHeadMovement(camera) {
    if (!camera) return { positionDelta: BABYLON.Vector3.Zero(), rotationDelta: BABYLON.Vector3.Zero() };

    const positionDelta = camera.position.subtract(lastCameraPosition);
    const rotationDelta = camera.rotation.subtract(lastCameraRotation);

    lastCameraPosition.copyFrom(camera.position);
    lastCameraRotation.copyFrom(camera.rotation);

    return { positionDelta, rotationDelta };
}

//=========== MOVING PANEL =========//
export function setupHintPanelWithBounds() {

    if (!GameState.playerUsername) {
        const name = GameState.prompt("Masukkan username:", "Guest") || "Guest";
        GameState.playerUsername = name;
    }

    // 1. Buat Plane (Papan) untuk tempat GUI - PERSEGI PANJANG
    const hintPanelPlane = BABYLON.MeshBuilder.CreatePlane("hintPanelPlane", {
        width: 2.5,
        height: 0.4  // DITINGGIKAN sedikit untuk button
    }, scene);

    hintPanelPlane.position = new BABYLON.Vector3(0, 0, 0);
    hintPanelPlane.isPickable = true;

    // 2. Buat Advanced Dynamic Texture untuk GUI
    const advancedTexture = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(
        hintPanelPlane,
        1000,
        160  // DITINGGIKAN untuk button
    );

    advancedTexture.rootContainer.isPointerBlocker = true;

    // 3. Buat Panel Kontainer untuk latar belakang
    const hintPanelContainer = new BABYLON.GUI.Rectangle("hintPanelContainer");
    hintPanelContainer.width = 1.0;
    hintPanelContainer.height = 1.0;
    hintPanelContainer.cornerRadius = 6;
    hintPanelContainer.color = "white";
    hintPanelContainer.thickness = 1;
    hintPanelContainer.background = "rgba(96, 175, 255, 0.5)";
    hintPanelContainer.isPointerBlocker = true;
    advancedTexture.addControl(hintPanelContainer);

    // ════════════════════════════════════════
    // KIRI: USERNAME
    // ════════════════════════════════════════
    const usernameText = new BABYLON.GUI.TextBlock("usernameText");
    usernameText.text = "User: " + (GameState.playerUsername || "Guest");
    usernameText.color = "white";
    usernameText.fontSize = 24;
    usernameText.fontFamily = "'Bebas Neue', sans-serif";
    usernameText.top = "0%";
    usernameText.left = "5%";
    usernameText.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
    usernameText.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_CENTER;
    usernameText.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
    hintPanelContainer.addControl(usernameText);

    // ════════════════════════════════════════
    // TENGAH: TIME STAMP
    // ════════════════════════════════════════
    const timeText = new BABYLON.GUI.TextBlock("timeText");
    timeText.text = getCurrentTime();
    timeText.color = "white";
    timeText.fontSize = 24;
    timeText.fontFamily = "'Bebas Neue', sans-serif";
    timeText.top = "0%";
    timeText.left = "0%";
    timeText.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
    timeText.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_CENTER;
    timeText.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
    hintPanelContainer.addControl(timeText);

    // ════════════════════════════════════════
    // KANAN: NAMA GAME DI ATAS, BUTTON DI BAWAH
    // ════════════════════════════════════════
    const rightContainer = new BABYLON.GUI.StackPanel("rightContainer");
    rightContainer.width = "150px";
    rightContainer.height = "80px";
    rightContainer.top = "0%";
    rightContainer.left = "-5%";
    rightContainer.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_RIGHT;
    rightContainer.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_CENTER;
    rightContainer.isVertical = true; // VERTICAL STACK
    rightContainer.isPointerBlocker = true;
    hintPanelContainer.addControl(rightContainer);

    // Nama Game - DI ATAS
    const gameText = new BABYLON.GUI.TextBlock("gameText");
    gameText.text = "SimPuyer";
    gameText.color = "white";
    gameText.fontSize = 30;
    gameText.fontFamily = "'Bebas Neue', sans-serif";
    gameText.height = "30px";
    gameText.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
    rightContainer.addControl(gameText);

    // Container untuk Button - DI BAWAH
    const buttonContainer = new BABYLON.GUI.StackPanel("buttonContainer");
    buttonContainer.width = "150px";
    buttonContainer.height = "30px";
    buttonContainer.isVertical = false; // HORIZONTAL STACK
    buttonContainer.isPointerBlocker = true;
    rightContainer.addControl(buttonContainer);

    // Button 1: Hide/Unhide RecipePanel1
    const toggleRecipe1Button = new BABYLON.GUI.Button("toggleRecipe1Button");
    toggleRecipe1Button.width = "70px";
    toggleRecipe1Button.height = "20px";
    toggleRecipe1Button.color = "white";
    toggleRecipe1Button.background = "rgba(255, 100, 100, 0.8)";
    toggleRecipe1Button.cornerRadius = 3;
    toggleRecipe1Button.thickness = 1;
    toggleRecipe1Button.isPointerBlocker = true;

    const toggleRecipe1Text = new BABYLON.GUI.TextBlock();
    toggleRecipe1Text.text = "Hint";
    toggleRecipe1Text.color = "white";
    toggleRecipe1Text.fontSize = 10;
    toggleRecipe1Text.fontFamily = "'Bebas Neue', sans-serif";
    toggleRecipe1Button.addControl(toggleRecipe1Text);

    toggleRecipe1Button.onPointerClickObservable.add(function () {
        console.log("Button Resep1 diklik");
        if (GameState.recipePanel1) {
            if (GameState.recipePanel1.isVisible) {
                GameState.recipePanel1.isVisible = false;
                toggleRecipe1Text.text = "Hint";
                toggleRecipe1Button.background = "rgba(100, 255, 100, 0.8)";
                console.log("Hint disembunyikan");
            } else {
                GameState.recipePanel1.isVisible = true;
                toggleRecipe1Text.text = "Hint";
                toggleRecipe1Button.background = "rgba(255, 100, 100, 0.8)";
                console.log("Hint ditampilkan");
            }
        } else {
            console.log("recipePanel1 tidak ditemukan");
        }
    });
    buttonContainer.addControl(toggleRecipe1Button);

    // Button 2: Hide/Unhide RecipePanel (yang asli)
    const toggleRecipeButton = new BABYLON.GUI.Button("toggleRecipeButton");
    toggleRecipeButton.width = "70px";
    toggleRecipeButton.height = "20px";
    toggleRecipeButton.color = "white";
    toggleRecipeButton.background = "rgba(255, 150, 50, 0.8)";
    toggleRecipeButton.cornerRadius = 3;
    toggleRecipeButton.thickness = 1;
    toggleRecipeButton.isPointerBlocker = true;

    const toggleRecipeText = new BABYLON.GUI.TextBlock();
    toggleRecipeText.text = "Resep";
    toggleRecipeText.color = "white";
    toggleRecipeText.fontSize = 10;
    toggleRecipeText.fontFamily = "'Bebas Neue', sans-serif";
    toggleRecipeButton.addControl(toggleRecipeText);

    toggleRecipeButton.onPointerClickObservable.add(function () {
        console.log("Button Resep diklik");
        if (GameState.recipePanel) {
            if (GameState.recipePanel.isVisible) {
                GameState.recipePanel.isVisible = false;
                toggleRecipeText.text = "Resep";
                toggleRecipeButton.background = "rgba(100, 255, 100, 0.8)";
                console.log("Resep disembunyikan");
            } else {
                GameState.recipePanel.isVisible = true;
                toggleRecipeText.text = "Resep";
                toggleRecipeButton.background = "rgba(255, 150, 50, 0.8)";
                console.log("Resep ditampilkan");
            }
        } else {
            console.log("recipePanel tidak ditemukan");
        }
    });
    buttonContainer.addControl(toggleRecipeButton);

    GameState.hintPanel = hintPanelPlane;
    GameState.timeText = timeText;
    GameState.usernameText = usernameText;
    GameState.toggleRecipe1Button = toggleRecipe1Button;
    GameState.toggleRecipeButton = toggleRecipeButton;
    console.log("Panel Info berhasil dipasang dengan button di bawah SimPuyer.");
}

// Logika posisi updateRecipePanel1Position telah dihapus agar lokasinya tetap

// Fungsi untuk mendapatkan waktu sekarang
function getCurrentTime() {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const seconds = now.getSeconds().toString().padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
}

// Fungsi untuk update waktu setiap detik
function updateTime() {
    if (GameState.timeText) {
        GameState.timeText.text = getCurrentTime();
    }
}


// Fungsi untuk memperbarui posisi panel
function updatePanelPosition() {
    if (!GameState.hintPanel || !scene.activeCamera) return;

    const { positionDelta } = getHeadMovement(scene.activeCamera);

    const localOffset = new BABYLON.Vector3(0, 0.2, 2);  // ATAS TENGAH

    const worldPosition = BABYLON.Vector3.TransformCoordinates(
        localOffset,
        scene.activeCamera.getWorldMatrix()
    );

    GameState.hintPanel.position.copyFrom(worldPosition);

    GameState.hintPanel.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
    // GameState.hintPanel.lookAt(scene.activeCamera.position); // DIHAPUS

    // Smooth movement
    if (Math.abs(positionDelta.x) > 0.01 || Math.abs(positionDelta.y) > 0.01 || Math.abs(positionDelta.z) > 0.01) {
        GameState.hintPanel.position.addInPlace(positionDelta.scale(0.1));
    }

    // Selalu visible
    GameState.hintPanel.isVisible = true;
}

// Panggil fungsi untuk update posisi panel setiap frame
scene.registerBeforeRender(function () {
    updatePanelPosition();
});

// Update waktu setiap detik
setInterval(updateTime, 1000);

export function setupUsernameInput() {
    // Buat form input username
    const inputHTML = `
        <div id="usernameModal" style="
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.8);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000;
        ">
            <div style="
                background: white;
                padding: 30px;
                border-radius: 10px;
                text-align: center;
                min-width: 300px;
            ">
                <h2>Masukkan Username</h2>
                <input type="text" id="usernameInput" placeholder="Nama Anda" style="
                    padding: 10px;
                    margin: 15px 0;
                    width: 80%;
                    font-size: 16px;
                    border: 2px solid #ccc;
                    border-radius: 5px;
                ">
                <button onclick="setUsername()" style="
                    padding: 10px 20px;
                    background: #4CAF50;
                    color: white;
                    border: none;
                    border-radius: 5px;
                    cursor: pointer;
                    font-size: 16px;
                ">Mulai Game</button>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', inputHTML);

    // Focus ke input
    setTimeout(() => {
        const input = document.getElementById('usernameInput');
        if (input) input.focus();
    }, 100);
}

// Fungsi untuk menyimpan username
function setUsername() {
    const input = document.getElementById('usernameInput');
    const username = input.value.trim() || 'Guest';

    // Simpan username ke window
    GameState.playerUsername = username;

    // Update teks username di panel jika sudah ada
    if (GameState.usernameText) {
        GameState.usernameText.text = "User: " + username;
    }

    // Update nama "Pro" di panel resep obat
    if (GameState.recipeBodyText) {
        GameState.recipeBodyText.text =
            `
Nomor\t\t\t: 1
Dari dokter\t\t: dr. Rike Erlina
Ditulis tanggal\t\t: 14 Mei 2025
Pro\t\t\t: ${username}
Usia \t\t\t: 10 th
Keluhan\t\t: Demam 2 hari, sakit kepala, dan badan terasa nyeri.
Dilayani tanggal 14  Mei 2025
R/\tParacetamol\t¼ tab
    Codein HCl\t½ tab
    SL\t         100 mg
`;
    }

    // Hapus modal
    const modal = document.getElementById('usernameModal');
    if (modal) modal.remove();

    console.log("Username disimpan:", username);
}

GameState.setUsername = setUsername;
window.setUsername = setUsername;

// Support Enter key untuk submit
document.addEventListener('keypress', function (e) {
    if (e.key === 'Enter' && document.getElementById('usernameModal')) {
        setUsername();
    }
});

export function creditPanel() {
    // 1. BUAT PLANE (PAPAN) UNTUK TEMPAT GUI
    const creditPlane = BABYLON.MeshBuilder.CreatePlane("creditPanelPlane", {
        width: 1,
        height: 0.5
    }, scene);

    // Posisikan di atas meja (sekitar x=0.5, y=1.25, z=1.7)
    // Geser ke kanan sedikit (x=2), naik ke y=1.7, z=0.5
    creditPlane.position = new BABYLON.Vector3(-5.6, 1.7, -4);
    // Sedikit miring ke arah user/pusat lab
    creditPlane.rotation.y = Math.PI / -2;
    creditPlane.rotation.x = 0;

    // Pastikan plane tidak memblokir pick untuk objek lain
    creditPlane.isPickable = false;

    // 2. BUAT ADVANCED DYNAMIC TEXTURE (GUI)
    const creditTexture = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(
        creditPlane,
        creditPlane.width,
        creditPlane.height
    );

    // 3. BUAT CONTAINER UTAMA UNTUK LATAR BELAKANG
    const creditContainer = new BABYLON.GUI.Rectangle("creditContainer");
    creditContainer.width = 1.0;
    creditContainer.height = 1.0;
    creditContainer.cornerRadius = 15;
    creditContainer.color = "white";
    creditContainer.thickness = 6;
    creditContainer.background = "rgba(96, 175, 255, 0.85)"; // Warna biru gelap transparan
    creditTexture.addControl(creditContainer);

    // 4. JUDUL
    const creditTitle = new BABYLON.GUI.TextBlock("creditTitle");
    creditTitle.text = `CREDIT
    _________________________________________________________________`;
    creditTitle.color = "white";
    creditTitle.fontSize = 70;
    creditTitle.fontFamily = "'Bebas Neue', sans-serif";
    creditTitle.top = "-35%";
    creditTitle.left = "0%";
    creditTitle.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
    creditTitle.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
    creditTitle.paddingTop = 0.1;
    creditContainer.addControl(creditTitle);

    // 5. ISI CREDIT
    const creditText = new BABYLON.GUI.TextBlock("creditBody");
    creditText.text = `
Dibuat oleh: 
Marwah Mahayaidha | Farrel Dio Imansyah | Putra Satrio Situmeang
Syaila Almira | Raphael Pramudya | Amalia 

Pembimbing
Sritrusta Sukaridhoto, S.T., Ph.D | Faris  Saifullah
`;
    creditText.color = "white";
    creditText.fontSize = 40;
    creditText.fontFamily = "'Bebas Neue', sans-serif";
    creditText.top = "10%";
    creditText.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
    creditText.textVerticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
    creditText.paddingTop = "15%";
    creditText.paddingLeft = "0%";
    creditText.lineSpacing = 0.15;
    creditContainer.addControl(creditText);

    console.log("Panel Credit dipasang.");

    GameState.creditPanel = creditPlane;
}

// ==========================================
// WRIST CHECKLIST PADA TANGAN KIRI
// ==========================================
export function setupWristChecklist(xrHelperInstance) {
    if (!xrHelperInstance || !xrHelperInstance.input) return;

    xrHelperInstance.input.onControllerAddedObservable.add((controller) => {
        // Hanya tambahkan pada tangan kiri
        if (controller.inputSource && controller.inputSource.handedness === "left") {

            const setupWristMenu = () => {
                const gripNode = controller.grip || controller.pointer;
                if (!gripNode) return;

                // 1. Buat Plane untuk Wrist Menu
                const wristPlane = BABYLON.MeshBuilder.CreatePlane("wristPlane", {
                    width: 0.25,
                    height: 0.3
                }, scene);

                wristPlane.parent = gripNode;
                // Posisikan di atas telapak tangan (digeser sedikit ke kanan agar pas di tengah)
                wristPlane.position = new BABYLON.Vector3(0.08, 0.06, 0);

                // Rotasi presisi menggunakan sumbu relatif lengan
                // Mengatur agar teks lurus menghadap Anda (tidak mirror)
                wristPlane.rotation = BABYLON.Vector3.RotationFromAxis(
                    new BABYLON.Vector3(0, 0, -1), // Kanan Teks = Jari (-Z)
                    new BABYLON.Vector3(1, 0, 0),  // Atas Teks = Jempol (+X)
                    new BABYLON.Vector3(0, -1, 0)  // Depan Panel = Punggung Tangan (-Y)
                );


                wristPlane.isPickable = false; // tidak menutupi interaksi lain

                // Logika deteksi Palm Up / Palm Down
                scene.onBeforeRenderObservable.add(() => {
                    if (!scene.activeCamera || !wristPlane) return;

                    // Hitung vektor arah dari pergelangan tangan ke kamera (mata user)
                    const toCamera = scene.activeCamera.position.subtract(wristPlane.getAbsolutePosition()).normalize();

                    // Arah muka depan panel (di Babylon.js muka depan plane adalah -Z)
                    const planeNormal = wristPlane.getDirection(new BABYLON.Vector3(0, 0, -1));

                    // Arah Atas teks (lokal +Y, yang kita petakan ke Jempol)
                    const textUp = wristPlane.getDirection(new BABYLON.Vector3(0, 1, 0));

                    // Dot product 1: Seberapa sejajar panel menghadap kamera
                    const facingCamera = BABYLON.Vector3.Dot(toCamera, planeNormal);

                    // Dot product 2: Seberapa tegak teks berdiri (relatif terhadap gravitasi / Y global)
                    const isUpright = BABYLON.Vector3.Dot(textUp, new BABYLON.Vector3(0, 1, 0));

                    // Tampilkan hanya jika panel menghadap muka AND teks berdiri tegak (Jempol menunjuk ke atas)
                    // (Gambar 2 disembunyikan karena Jempol menunjuk ke samping, Gambar 3 ditampilkan karena Jempol ke atas)
                    if (facingCamera > 0.4 && isUpright > 0.3) {
                        wristPlane.isVisible = true;
                    } else {
                        wristPlane.isVisible = false;
                    }
                });

                // 2. GUI Texture
                const advancedTexture = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(
                    wristPlane,
                    400,
                    500
                );



                // 3. Container utama
                const container = new BABYLON.GUI.Rectangle();
                container.width = 1.0;
                container.height = 1.0;
                container.cornerRadius = 20;
                container.color = "#4CAF50";
                container.thickness = 4;
                container.background = "rgba(20, 20, 30, 0.85)";
                advancedTexture.addControl(container);

                // 4. Judul
                const title = new BABYLON.GUI.TextBlock();
                title.text = "TUTORIAL MEMBUAT PUYER";
                title.color = "cyan";
                title.fontSize = 28;
                title.fontFamily = "'Bebas Neue', sans-serif";
                title.textVerticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
                title.paddingTop = "5%";
                container.addControl(title);

                // 5. Isi Checklist
                const content = new BABYLON.GUI.TextBlock();
                GameState.wristContentText = content; // Simpan referensi

                content.color = "white";
                content.fontSize = 20;
                content.fontFamily = "sans-serif";
                content.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
                content.textVerticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
                content.paddingTop = "25%";
                content.paddingLeft = "5%";
                content.lineSpacing = 0.1;
                container.addControl(content);

                // Buat fungsi global untuk update teks checklist
                GameState.updateWristChecklist = function () {
                    if (!GameState.wristContentText) return;

                    let c1 = GameState.hasWashedHands ? "✔️" : "⬜";
                    let c2 = GameState.memakaiSarungTangan ? "✔️" : "⬜";
                    let c3 = (GameState.mortarState && GameState.mortarState.type === "Paracetamol") || GameState.hasMadeParacetamol || GameState.hasMadeCodein ? "✔️" : "⬜";
                    let c4 = GameState.hasMadeParacetamol || GameState.hasMadeCodein ? "✔️" : "⬜";
                    let c5 = (GameState.mortarState && GameState.mortarState.type === "Codein") || GameState.hasMadeCodein ? "✔️" : "⬜";
                    let c6 = GameState.hasMadeCodein ? "✔️" : "⬜";
                    let c7 = (GameState.mortarState && GameState.mortarState.type === "Mixing" && GameState.mortarState.contents && GameState.mortarState.contents.length >= 3) ? "✔️" : "⬜";
                    let c8 = GameState.hasPutPuyerOnPlate2 ? "✔️" : "⬜";
                    let c9 = GameState.hasWrappedPuyer ? "✔️" : "⬜";

                    GameState.wristContentText.text =
                        `${c1} 1. Cuci tangan di wastafel.
${c2} 2. Pakai sarung tangan medis.
${c3} 3. Masukkan pil Paracetamol ke Mortar.
${c4} 4. Tumbuk Paracetamol jadi serbuk.
${c5} 5. Masukkan pil Codein ke Mortar.
${c6} 6. Tumbuk Codein jadi serbuk.
${c7} 7. Timbang semua & campur di Mortar.
${c8} 8. Pindahkan hasil puyer ke piring 2.
${c9} 9. Bungkus puyer ke kertas (10x).`;
                };

                // Panggil sekali untuk inisialisasi awal
                GameState.updateWristChecklist();

                console.log("Wrist Checklist berhasil dipasang di tangan kiri.");
            };

            // Tunggu sampai grip controller benar-benar siap
            if (controller.grip) {
                setupWristMenu();
            } else {
                controller.onMotionControllerInitObservable.add(setupWristMenu);
            }
        }
    });
}