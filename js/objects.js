import { GameState } from "./state.js";
import * as GUI from "./gui.js";
import { scene } from "./scene-setup.js";
import { addColliderBox, colliders, collMat } from "./colliders.js";
import { tryImportMesh } from "./loader.js";

// Inisialisasi variabel global
if (typeof GameState.waterOn === 'undefined') {
    GameState.waterOn = false;
}
if (typeof GameState.isWashing === 'undefined') {
    GameState.isWashing = false;
}
if (typeof GameState.washProgress === 'undefined') {
    GameState.washProgress = 0;
}
if (typeof GameState.handsInWashArea === 'undefined') {
    GameState.handsInWashArea = 0;
}

function safeDispose(mesh, collider) {
    try {
        if (mesh) {
            mesh.isPickable = false;
            mesh.visibility = 0;
            if (mesh.material) mesh.material.alpha = 0;
        }
        if (collider) {
            collider.isPickable = false;
            collider.visibility = 0;
            // Dihapus: collider.material.alpha = 0; -> Karena collMat bersifat global!
        }

        setTimeout(() => {
            try { if (mesh && !mesh.isDisposed()) mesh.dispose(); } catch { }
            try { if (collider && !collider.isDisposed()) collider.dispose(); } catch { }
        }, 30);

    } catch (e) {
        console.warn("safeDispose error:", e);
    }
}

//hitung obat di mortar
GameState.mortarCount = 0;
GameState.scaleText = null;
GameState.pillsOnScaleCount = 0;
GameState.crushCount = 0;
GameState.airStreamMeshes = [];
GameState.bubuk2InMortar = false;
GameState.bubuk2IsWeighed = false;
GameState.bubuk2OnScale = false; // BARU: Status Bubuk2 di atas timbangan
GameState.bubuk2Weight = 1.0;

/* === FUNGSI UNIVERSAL UNTUK GRAB DENGAN FISIKA HALUS === */
export function enableGrab(mesh) {

    const drag = new BABYLON.SixDofDragBehavior();
    drag.dragDeltaRatio = 0.15;
    drag.dragDeltaMaxDistance = 5;

    // --- Saat mulai memegang ---
    drag.onDragStartObservable.add(() => {

        if (mesh.physicsImpostor) {
            mesh.physicsImpostor.sleep();
        }

        if (GameState.mortarCollider && GameState.mortarCollider.material) {
            GameState.mortarCollider.visibility = .3; // tampilkan
            GameState.mortarCollider.material.diffuseColor = new BABYLON.Color3(1, 1, 0); // kuning
        }
    });

    // --- Saat dilepas ---
    drag.onDragEndObservable.add(() => {

        if (mesh.physicsImpostor) {
            mesh.physicsImpostor.wakeUp();
        }

        if (GameState.mortarCollider && GameState.mortarCollider.material) {
            GameState.mortarCollider.visibility = 0; // sembunyikan lagi
        }
    });

    mesh.addBehavior(drag);
    mesh.isPickable = true;
}

/* ============================================================
   GROUND & WALLS & LAB SETUP
============================================================ */
export const ground = BABYLON.MeshBuilder.CreateGround("g", { width: 30, height: 30 }, scene);
ground.checkCollisions = true;
ground.isPickable = true;
ground.material = new BABYLON.GridMaterial("grid", scene);
ground.material.mainColor = new BABYLON.Color3(0.8, 0.85, 0.9);
ground.material.lineColor = new BABYLON.Color3(0.6, 0.7, 0.8);

if (scene.isPhysicsEnabled()) {
    ground.physicsImpostor = new BABYLON.PhysicsImpostor(
        ground, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0 }, scene);
}

function createWallBox(name, pos, w, h, rotY = 0) {
    const wall = BABYLON.MeshBuilder.CreateBox(name, {
        width: w,
        height: h,
        depth: 0.1
    }, scene);
    wall.position = pos;
    wall.rotation.y = rotY;
    const m = new BABYLON.StandardMaterial(name + "_m", scene);
    m.diffuseColor = new BABYLON.Color3(0.5, 0.8, 0.8);
    wall.material = m;
    wall.checkCollisions = true;
    return wall;
}

createWallBox("w_back", new BABYLON.Vector3(0, 2.5, -5.8), 30, 5, 0);
createWallBox("w_front", new BABYLON.Vector3(0, 2.5, 5.7), 30, 5, Math.PI);
createWallBox("w_left", new BABYLON.Vector3(-5.7, 2.5, 0), 30, 5, Math.PI / 2);
createWallBox("w_right", new BABYLON.Vector3(5.7, 2.5, 0), 30, 5, -Math.PI / 2);

// ============================================================
// ATAP (BARU)
// ============================================================
const roof = BABYLON.MeshBuilder.CreatePlane("roof", {
    width: 30,  // Lebar (sama dengan ground)
    height: 30  // Kedalaman (sama dengan ground)
}, scene);

// 1. Posisikan di ketinggian (misalnya, Y=3.0, jika tinggi tembok 3)
//    Pilih posisi Y yang sedikit di atas tinggi tembok maksimum.
roof.position = new BABYLON.Vector3(0, 5.0, 0);

// 2. Rotasi 90 derajat (Math.PI / 2) agar bidangnya horizontal
roof.rotation.x = Math.PI / 2;

// 3. Beri material dan nyalakan checkCollisions
const roofMat = new BABYLON.StandardMaterial("roofMat", scene);
roofMat.diffuseColor = new BABYLON.Color3(0.3, 0.3, 0.3); // Warna abu-abu gelap
roofMat.backFaceCulling = false; // <--- TAMBAHKAN BARIS INI
roof.material = roofMat;// Agar pemain tidak bisa menembus atap

// 4. (Opsional) Tambahkan impostor fisika jika fisika diaktifkan
if (scene.isPhysicsEnabled()) {
    roof.physicsImpostor = new BABYLON.PhysicsImpostor(
        roof, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0 }, scene
    );
}

await tryImportMesh("./Asset/3DAset/", "MainLab.glb", (res) => {
    const root = res.meshes[0];
    root.scaling = new BABYLON.Vector3(0.15, 0.15, 0.15);
    GameState.mainLab = root;
});

await tryImportMesh("./Asset/3DAset/", "Meja2.glb", (res) => {
    const meja = res.meshes[0];
    meja.scaling = new BABYLON.Vector3(0.3, 0.15, 0.15);
    meja.position = new BABYLON.Vector3(-2, 0.7, 1);
});

const mejaCollider = BABYLON.MeshBuilder.CreateBox("mejaCollider", { width: 2.5, height: 0.9, depth: 1.7 }, scene);
mejaCollider.position = new BABYLON.Vector3(0.5, .365, 1.75);
mejaCollider.material = collMat;
mejaCollider.checkCollisions = true;

if (scene.isPhysicsEnabled()) {
    mejaCollider.physicsImpostor = new BABYLON.PhysicsImpostor(
        mejaCollider, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0 }, scene
    );
}

await tryImportMesh("./Asset/3DAset/", "mortar.glb", (res) => {
    const mortar = res.meshes[0];
    mortar.scaling = new BABYLON.Vector3(0.2, 0.15, 0.15);
    mortar.position = new BABYLON.Vector3(-0.5, 0.9, 2);

    const mortarCollider = BABYLON.MeshBuilder.CreateBox("mortarCollider", { width: 0.25, height: 0.25, depth: 0.25 }, scene);
    mortarCollider.position = new BABYLON.Vector3(-0.5, .9, 2);
    mortar.setParent(mortarCollider);
    const mat = new BABYLON.StandardMaterial("mortarMat", scene);
    mat.diffuseColor = new BABYLON.Color3(0.8, 0.8, 0.8);
    mortarCollider.material = mat;
    mortarCollider.visibility = 0;   // Sembunyikan collider mortar

    if (scene.isPhysicsEnabled()) {
        mortarCollider.physicsImpostor = new BABYLON.PhysicsImpostor(
            mortarCollider, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0, friction: 1, restitution: 0 }, scene
        );
    }
    GameState.mortarCollider = mortarCollider;

    // --- TOMBOL RESET MORTAR ---
    const resetPlane = BABYLON.MeshBuilder.CreatePlane("resetPlane", { width: 0.8, height: 0.25 }, scene);
    resetPlane.position = new BABYLON.Vector3(-1.3, 0.9, 2.0);
    resetPlane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;

    const resetUI = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(resetPlane, 400, 120);
    const btnReset = BABYLON.GUI.Button.CreateSimpleButton("btnReset", "Kosongkan Mortar");
    btnReset.width = 1;
    btnReset.height = 1;
    btnReset.color = "white";
    btnReset.background = "red";
    btnReset.fontSize = 35;
    btnReset.cornerRadius = 10;

    btnReset.onPointerUpObservable.add(() => {
        if (!GameState.mortarState || (GameState.mortarState.type === null && GameState.mortarState.count === 0)) {
            showWarningPanel("Mortar sudah kosong!", "mortar");
            return;
        }

        // Cek isi mortar, jika ada powder codein/paracetamol, reset flagnya
        if (GameState.mortarState.type === "Codein" || (GameState.mortarState.contents && GameState.mortarState.contents.includes("Codein"))) {
            GameState.hasMadeCodein = false;
        }
        if (GameState.mortarState.type === "Paracetamol" || (GameState.mortarState.contents && GameState.mortarState.contents.includes("Paracetamol"))) {
            GameState.hasMadeParacetamol = false;
        }

        GameState.mortarState = { type: null, count: 0, contents: [] };
        if (GameState.updateWristChecklist) GameState.updateWristChecklist();
        showWarningPanel("Mortar dikosongkan!", "mortar");

        // Reset Ulekan jika sedang dipakai
        if (GameState.ulekan) {
            GameState.ulekan._grindingStarted = false;
        }
    });

    resetUI.addControl(btnReset);
});

/* ============================================================
   OBJEK TAMBAHAN LAB (KURSI, KULKAS, POSTER)  <-- BARU
============================================================ */
export async function spawnAssetLab() {
    const assetPath = "./Asset/3DAset/";

    // 1. KURSI.glb
    await tryImportMesh(assetPath, "KURSI.glb", (res) => {
        const kursi = res.meshes[0];
        // Menggunakan scaling asli dari respons sebelumnya
        kursi.scaling = new BABYLON.Vector3(0.8, 0.8, 0.8); // Revert scaling ke 0.15, 0.15, 0.15
        kursi.position = new BABYLON.Vector3(4, 1, -4);
        kursi.rotation.y = Math.PI / 2;
        createInteriorCollider("colKursi",
            new BABYLON.Vector3(4, 1, -4),
            new BABYLON.Vector3(0.6, 2.8, 0.6)
        );
    });

    // 2. Kulkas.glb
    await tryImportMesh(assetPath, "Kulkas.glb", (res) => {
        const kulkas = res.meshes[0];
        kulkas.scaling = new BABYLON.Vector3(0.3, 0.3, 0.3);
        kulkas.position = new BABYLON.Vector3(5.5, 1.5, 1); // Pindahkan ke dekat dinding kanan (X=5.7)
        // KOREKSI: Rotation.y 90 derajat (Math.PI / 2) atau 270 (-Math.PI / 2)
        kulkas.rotation.y = Math.PI; // Menghadap ke depan (Z-positif)
        // Tambahkan collider dasar
        createInteriorCollider("colKulkas",
            new BABYLON.Vector3(5.5, 1.5, 1),
            new BABYLON.Vector3(1.3, 2.8, 1.3)
        );
    });

    await tryImportMesh(assetPath, "LEMARI.glb", (res) => {
        const kulkas = res.meshes[0];
        kulkas.scaling = new BABYLON.Vector3(0.3, 0.3, 0.3);
        kulkas.position = new BABYLON.Vector3(-5.3, 1, -2); // Pindahkan ke dekat dinding kanan (X=5.7)
        // KOREKSI: Rotation.y 90 derajat (Math.PI / 2) atau 270 (-Math.PI / 2)
        kulkas.rotation.y = Math.PI; // Menghadap ke depan (Z-positif)
        // Tambahkan collider dasar
        createInteriorCollider("colLemari",
            new BABYLON.Vector3(-5.3, 1, -2),
            new BABYLON.Vector3(1.3, 2.8, 1.3)
        );
    });

    // 3 tongsampah (Di ruangan jauh)
    await tryImportMesh(assetPath, "TONGSAMPAH.glb", (res) => {
        const kulkas = res.meshes[0];
        kulkas.scaling = new BABYLON.Vector3(0.15, 0.15, 0.15);
        kulkas.position = new BABYLON.Vector3(-3.2, 0.4, -5.2); // Pindahkan ke dekat dinding kanan (X=5.7)
        // KOREKSI: Rotation.y 90 derajat (Math.PI / 2) atau 270 (-Math.PI / 2)
        kulkas.rotation.y = Math.PI; // Menghadap ke depan (Z-positif)
        // Tambahkan collider dasar
        createInteriorCollider("colTongsampah",
            new BABYLON.Vector3(-3.2, 0.4, -5.2),
            new BABYLON.Vector3(0.6, 2.8, 0.6)
        );
    });

    // TEMPAT SAMPAH UTAMA UNTUK BUANG OBAT (Dekat Meja)
    await tryImportMesh(assetPath, "TONGSAMPAH.glb", (res) => {
        const trash = res.meshes[0];
        trash.scaling = new BABYLON.Vector3(0.15, 0.15, 0.15);
        trash.position = new BABYLON.Vector3(2.0, 0.25, 2.3); // Di lantai sebelah kanan meja
        trash.rotation.y = Math.PI;

        GameState.trashCollider = createInteriorCollider("colMainTrash",
            new BABYLON.Vector3(2.0, 0.2, 2.3),
            new BABYLON.Vector3(0.6, 0.8, 0.6)
        );

        // Buat label UI melayang di atas tempat sampah
        const trashPlane = BABYLON.MeshBuilder.CreatePlane("trashPlane", { width: 1.0, height: 0.3 }, scene);
        trashPlane.position = new BABYLON.Vector3(2.0, 1.0, 2.3);
        trashPlane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
        const trashUI = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(trashPlane, 400, 120);
        const trashText = new BABYLON.GUI.TextBlock();
        trashText.text = "Tempat Sampah";
        trashText.color = "red";
        trashText.fontSize = 40;
        trashText.fontWeight = "bold";
        trashUI.addControl(trashText);
    });

    await tryImportMesh(assetPath, "RAK.glb", (res) => {
        const kulkas = res.meshes[0];
        kulkas.scaling = new BABYLON.Vector3(0.2, 0.2, 0.2);
        kulkas.position = new BABYLON.Vector3(5.5, 2.5, -4); // Pindahkan ke dekat dinding kanan (X=5.7)
        // KOREKSI: Rotation.y 90 derajat (Math.PI / 2) atau 270 (-Math.PI / 2)
        kulkas.rotation.y = Math.PI; // Menghadap ke depan (Z-positif)
        // Tambahkan collider dasar
        createInteriorCollider("colRak",
            new BABYLON.Vector3(5.5, 2.5, -4),
            new BABYLON.Vector3(0.6, 2.8, 0.6)
        );
    });

    //tongsampah2
    await tryImportMesh(assetPath, "TONGSAMPAH.glb", (res) => {
        const kulkas = res.meshes[0];
        kulkas.scaling = new BABYLON.Vector3(0.15, 0.15, 0.15);
        kulkas.position = new BABYLON.Vector3(-5.3, 0.4, 1.8); // Pindahkan ke dekat dinding kanan (X=5.7)
        // KOREKSI: Rotation.y 90 derajat (Math.PI / 2) atau 270 (-Math.PI / 2)
        kulkas.rotation.y = Math.PI; // Menghadap ke depan (Z-positif)
        // Tambahkan collider dasar
        createInteriorCollider("colTongsampah2",
            new BABYLON.Vector3(-5.3, 0.4, 1.8),
            new BABYLON.Vector3(0.6, 2.8, 0.6)
        );
    });

    //POSTER
    const babylonPoster = BABYLON.MeshBuilder.CreatePlane("babylonPoster", {
        width: 0.9,  // Lebar poster
        height: 1.1  // Tinggi poster
    }, scene);
    babylonPoster.position = new BABYLON.Vector3(2.5, 2.0, -5.7);
    babylonPoster.rotation.y = 0;
    const posterMat = new BABYLON.StandardMaterial("babylonPosterMat", scene);
    posterMat.diffuseTexture = new BABYLON.Texture("./Asset/2DAset/PARACETAMOL.jpg", scene);
    posterMat.diffuseTexture.vScale = 1;
    posterMat.diffuseTexture.uScale = -1; // <--- TAMBAHKAN BARIS INI
    posterMat.diffuseTexture.has = true;
    posterMat.backFaceCulling = false;
    babylonPoster.material = posterMat;

    //Poster
    const newPoster = BABYLON.MeshBuilder.CreatePlane("newPoster", {
        width: 0.9,  // Sesuaikan lebar
        height: 1.1 // Sesuaikan tinggi
    }, scene);
    newPoster.position = new BABYLON.Vector3(-5.6, 2.0, 0);
    newPoster.rotation.y = Math.PI / 2;
    const newPosterMat = new BABYLON.StandardMaterial("newPosterMat", scene);
    newPosterMat.diffuseTexture = new BABYLON.Texture("./Asset/2DAset/CODEIN.jpg", scene);
    newPosterMat.diffuseTexture.uScale = -1;
    newPosterMat.backFaceCulling = false;
    newPoster.material = newPosterMat;

    //poster
    const poster3 = BABYLON.MeshBuilder.CreateBox("poster3", {
        width: 0.9,  // Lebar poster
        height: 1.1,
        depth: 0.05  // Tinggi poster
    }, scene);

    poster3.position = new BABYLON.Vector3(-2.5, 2.0, -5.6);
    poster3.rotation.y = 0;
    const posterMat2 = new BABYLON.StandardMaterial("posterMat3", scene); // Ubah nama material menjadi unik
    posterMat2.diffuseTexture = new BABYLON.Texture("./Asset/2DAset/SL.jpg", scene);
    posterMat2.diffuseTexture.vScale = -1; // Mengatasi terbalik atas-bawah
    posterMat2.diffuseTexture.uScale = -1; // Mengatasi mirror
    posterMat2.backFaceCulling = false;
    poster3.material = posterMat2;
}

// Panggil fungsi ini agar objek-objek muncul setelah setup lab dasar
spawnAssetLab();

/* ============================================================
   TIMBANGAN
============================================================ */
await tryImportMesh("./Asset/3DAset/", "Timbangan.glb", (res) => {
    const timbangan = res.meshes[0];
    timbangan.scaling = new BABYLON.Vector3(0.2, 0.2, 0.2);

    // KRUSIAL: Set posisi mesh ke (0,0,0) agar posisinya relatif terhadap collider
    timbangan.position = new BABYLON.Vector3(1.3, 0.85, 2);
    timbangan.rotation.y = Math.PI / 2; // Opsi: rotasi agar menghadap ke depan

    // Buat collider untuk timbangan
    const timbanganCollider = BABYLON.MeshBuilder.CreateBox("timbanganCollider", {
        width: 0.6,
        height: 0.06,
        depth: 0.6
    }, scene);
    // Atur posisi GLOBAL pada collider
    timbanganCollider.position = new BABYLON.Vector3(1.3, 0.85, 2);
    timbanganCollider.material = collMat;
    timbangan.setParent(timbanganCollider);

    if (scene.isPhysicsEnabled()) {
        // Buat collider fisik yang tebal agar serbuk tidak tembus
        const timbanganPhysCol = BABYLON.MeshBuilder.CreateBox("timbanganPhysCol", {
            width: 0.6,
            height: 0.5,
            depth: 0.6
        }, scene);
        // Top collider asli ada di 0.85 + 0.03 = 0.88. Center timbanganPhysCol harus di 0.88 - 0.25 = 0.63
        timbanganPhysCol.position = new BABYLON.Vector3(1.3, 0.63, 2);
        if(typeof collMat !== 'undefined') timbanganPhysCol.material = collMat;

        timbanganPhysCol.physicsImpostor = new BABYLON.PhysicsImpostor(
            timbanganPhysCol,
            BABYLON.PhysicsImpostor.BoxImpostor,
            { mass: 0, friction: 1, restitution: 0 },
            scene
        );
    }

    // --- SETUP GUI UNTUK DISPLAY TIMBANGAN ---
    const displayPlane = BABYLON.MeshBuilder.CreatePlane("displayPlane", { width: 0.8, height: 0.6 }, scene);
    displayPlane.position = new BABYLON.Vector3(1.5, 1.4, 2);
    displayPlane.rotation.y = Math.PI;

    const advancedTexture = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(displayPlane);

    // Panel Utama
    const panel = new BABYLON.GUI.StackPanel();
    advancedTexture.addControl(panel);

    const bgRect = new BABYLON.GUI.Rectangle("bgRect");
    bgRect.width = 1; bgRect.height = "120px";
    bgRect.background = "#222";
    panel.addControl(bgRect);

    const textBlock = new BABYLON.GUI.TextBlock();
    textBlock.text = "0 mg";
    textBlock.color = "white";
    textBlock.fontSize = 80;
    bgRect.addControl(textBlock);

    GameState.scaleText = textBlock;


    const btnDone = BABYLON.GUI.Button.CreateSimpleButton("btnDone", "Selesai");
    btnDone.width = "80%"; btnDone.height = "80px"; btnDone.color = "white"; btnDone.background = "green"; btnDone.fontSize = 50;
    btnDone.onPointerUpObservable.add(() => {
        if (GameState.activePowderScale && !GameState.activePowderScale._isWeighed) {
            let type = GameState.activePowderScale._medicineType;

            // Mengikuti keinginan user: "ga ada yg namannya kurang beban"
            // Timbangan langsung meng-accept berapapun berat serbuk saat ini.

            GameState.activePowderScale._isWeighed = true;
            GameState.scaleText.text = "BERAT PAS";
            showWarningPanel(type + " tertimbang pas!", "scale");
        }
    });
    panel.addControl(btnDone);

    GameState.timbangan = timbanganCollider;

    console.log("Timbangan berhasil dimuat dan diposisikan.");
});

/* ============================================================
   COLLIDER MEJA SAMPING
============================================================ */
function createInteriorCollider(name, pos, size) {

    const col = BABYLON.MeshBuilder.CreateBox(name, {
        width: size.x,
        height: size.y,
        depth: size.z
    }, scene);

    col.position = pos;
    col.material = collMat; // warna abu transparan collider
    col.checkCollisions = true;

    if (scene.isPhysicsEnabled()) {
        col.physicsImpostor = new BABYLON.PhysicsImpostor(
            col,
            BABYLON.PhysicsImpostor.BoxImpostor,
            { mass: 0, friction: 1, restitution: 0 },
            scene
        );
    }

    return col;
}

/* ============================================================
   Panggil Col Meja
============================================================ */
createInteriorCollider("ColMeja1",
    new BABYLON.Vector3(4.3, 0.3, 5),
    new BABYLON.Vector3(3.5, 1, 0.7)
);

createInteriorCollider("ColMeja2",
    new BABYLON.Vector3(-5.5, 0.6, -5.3),
    new BABYLON.Vector3(3.5, 0, 0.7)
);

createInteriorCollider("ColMeja3",
    new BABYLON.Vector3(5.3, 1.5, -4.5),
    new BABYLON.Vector3(0.7, 2.8, 3.5)
);

createInteriorCollider("ColMeja4",
    new BABYLON.Vector3(-4.5, 0.6, 5.3),
    new BABYLON.Vector3(3.5, 0, 0.7)
);

createInteriorCollider("ColMeja5",
    new BABYLON.Vector3(-4.7, 0.4, 3.9),
    new BABYLON.Vector3(0.7, 0, 3.5)
);

createInteriorCollider("Lantai",
    new BABYLON.Vector3(6.7, -0.05, 3.9),
    new BABYLON.Vector3(30, 0.1, 30)
);

// Auto-spawn obat dummy dihapus karena hanya menggunakan spawn manual dari tombol

// spawnBubuk2() dihapus agar tidak muncul otomatis di awal

/* ============================================================
   AIR KERAN & TOMBOL & COLLIDER CUCI TANGAN
============================================================ */
// Objek 3D air keran dihapus sesuai permintaan, sekarang menggunakan partikel.

// Buat collider untuk area cuci tangan
export const washCollider = BABYLON.MeshBuilder.CreateBox("washCollider", {
    width: 0.5,
    height: 0.6,
    depth: 0.6
}, scene);
washCollider.position = new BABYLON.Vector3(-5, 1.19, 3.12); // Posisi di depan keran

// Material khusus agar collider mudah dilihat (Warna Magenta transparan)
const debugWashMat = new BABYLON.StandardMaterial("debugWashMat", scene);
debugWashMat.diffuseColor = new BABYLON.Color3(1, 0, 1); // Pink/Magenta
debugWashMat.alpha = 0.0;

washCollider.material = debugWashMat;
washCollider.isVisible = true; // Tampilkan collider
washCollider.isPickable = false;

// Simpan referensi global
GameState.washCollider = washCollider;

// HANYA SATU DEKLARASI tapButton DI SINI:
export const tapButton = BABYLON.MeshBuilder.CreateBox("tapButton", { width: 0.06, height: 0.06, depth: 0.06 }, scene);
tapButton.position = new BABYLON.Vector3(-5.3, 1, 3.);
tapButton.material = new BABYLON.StandardMaterial("btnMat", scene);
tapButton.material.diffuseColor = new BABYLON.Color3(1, 0, 0);
tapButton.isPickable = true; // BISA DIKLIK

// Tambahkan Collider untuk Button Keran
const tapButtonCol = BABYLON.MeshBuilder.CreateBox("tapButtonCol", { width: 0.1, height: 0.1, depth: 0.1 }, scene);
tapButtonCol.position = new BABYLON.Vector3(-5.3, 1, 3.);
tapButtonCol.material = collMat;
tapButton.setParent(tapButtonCol);
tapButtonCol.isPickable = true; // BISA DIKLIK
GameState.tapButtonCol = tapButtonCol; // Simpan referensi collider keran
GameState.tapButton = tapButton;

// ============================================================
// KOTAK SARUNG TANGAN (DEKAT AREA CUCI)
// ============================================================
// Ini adalah kotak yang bisa diklik user untuk memakai sarung tangan
export const kotakSarungTangan = BABYLON.MeshBuilder.CreateBox("kotakSarungTangan", { width: 0.2, height: 0.1, depth: 0.15 }, scene);

// >>> POSISI KOTAK SARUNG TANGAN ADA DI SINI <<<
// Silakan ubah angka Vector3 ini untuk mengganti lokasinya (x, y, z)
kotakSarungTangan.position = new BABYLON.Vector3(-4.9, 1.06, 3.8);

const kotakMat = new BABYLON.StandardMaterial("kotakMat", scene);
kotakMat.diffuseColor = new BABYLON.Color3(0.2, 0.5, 0.8); // Biru khas kotak medis
kotakSarungTangan.material = kotakMat;
kotakSarungTangan.isPickable = true;

// Label teks di atas kotak
const kotakPlane = BABYLON.MeshBuilder.CreatePlane("kotakPlane", { width: 0.18, height: 0.08 }, scene);
kotakPlane.parent = kotakSarungTangan;
kotakPlane.position.y = 0.051; // Sedikit di atas permukaan atas kotak
kotakPlane.rotation.x = -Math.PI / 2;

const kotakGUI = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(kotakPlane);
const textKotak = new BABYLON.GUI.TextBlock();
textKotak.text = "GLOVES\n(Click)";
textKotak.color = "white";
textKotak.fontSize = 80;
textKotak.background = "black";
kotakGUI.addControl(textKotak);

// Logika ketika kotak diklik
GameState.memakaiSarungTangan = false;
kotakSarungTangan.actionManager = new BABYLON.ActionManager(scene);
kotakSarungTangan.actionManager.registerAction(
    new BABYLON.ExecuteCodeAction(BABYLON.ActionManager.OnPickTrigger, () => {
        if (GameState.memakaiSarungTangan) return; // Kalau sudah pakai, abaikan

        GameState.memakaiSarungTangan = true;
        if (GameState.updateWristChecklist) GameState.updateWristChecklist();

        // Buat Material Sarung Tangan Biru Medis / Lateks
        const gloveMaterial = new BABYLON.StandardMaterial("gloveMat", scene);
        gloveMaterial.diffuseColor = new BABYLON.Color3(0.1, 0.5, 0.8); // Warna biru
        gloveMaterial.specularColor = new BABYLON.Color3(0.3, 0.3, 0.3); // Karet mengkilap

        // Fungsi untuk mengganti material mesh yang berhubungan dengan tangan
        const applyGloveToMeshes = () => {
            scene.meshes.forEach(mesh => {
                // Tangan default WebXR biasanya mengandung string "hand"
                if (mesh.name.toLowerCase().includes("hand")) {
                    mesh.material = gloveMaterial;
                }
            });
        };

        applyGloveToMeshes();

        // Mendaftar event di WebXR Hand Tracking (jika xrHelper aktif)
        if (GameState.xrHelper && GameState.xrHelper.baseExperience) {
            try {
                const handTracking = GameState.xrHelper.baseExperience.featuresManager.getEnabledFeature(BABYLON.WebXRFeatureName.HAND_TRACKING);
                if (handTracking) {
                    handTracking.onHandAddedObservable.add((hand) => {
                        hand.onHandMeshReadyObservable.add((handMesh) => {
                            if (GameState.memakaiSarungTangan) {
                                handMesh.material = gloveMaterial;
                            }
                        });
                    });
                }
            } catch (e) {
                console.log("Hand tracking belum siap:", e);
            }
        }

        // Ubah tampilan kotak sebagai indikator sukses
        textKotak.text = "EQUIPPED";
        textKotak.color = "green";
        console.log("Sarung tangan dipakai!");
    })
);

// ============================================================
// TOPLES OBAT (PENGGANTI TOMBOL HIJAU)
// ============================================================
// --- Toples 1: Paracetamol ---
export const toplesParacetamol = BABYLON.MeshBuilder.CreateCylinder("toplesParacetamol", { height: 0.25, diameter: 0.15 }, scene);
toplesParacetamol.position = new BABYLON.Vector3(0.9, 0.9, 2.0); // Di atas meja
const toplesMat = new BABYLON.StandardMaterial("toplesMat", scene);
toplesMat.diffuseColor = new BABYLON.Color3(0.9, 0.9, 0.9);
toplesMat.alpha = 0.6; // Transparan seperti botol plastik/kaca
toplesParacetamol.material = toplesMat;

const tutupToples = BABYLON.MeshBuilder.CreateCylinder("tutupToples", { height: 0.05, diameter: 0.16 }, scene);
tutupToples.parent = toplesParacetamol;
tutupToples.position.y = 0.125;
const tutupMat = new BABYLON.StandardMaterial("tutupMat", scene);
tutupMat.diffuseColor = new BABYLON.Color3(0.9, 0.8, 0.1); // Tutup warna kuning (Paracetamol)
tutupToples.material = tutupMat;

const labelPlane = BABYLON.MeshBuilder.CreatePlane("labelPlane", { width: 0.12, height: 0.06 }, scene);
labelPlane.parent = toplesParacetamol;
labelPlane.position = new BABYLON.Vector3(0, 0, 0.076);
labelPlane.rotation.y = Math.PI; // Menghadap player
const labelGUI = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(labelPlane);
const textLabel = new BABYLON.GUI.TextBlock();
textLabel.text = "PARACETAMOL\n(Tap)";
textLabel.color = "black";
textLabel.fontSize = 80;
textLabel.background = "white";
labelGUI.addControl(textLabel);

const toplesCollider = BABYLON.MeshBuilder.CreateCylinder("toplesCollider", { height: 0.3, diameter: 0.2 }, scene);
toplesCollider.position = new BABYLON.Vector3(0.9, 0.9, 2.0);
toplesCollider.material = collMat;
toplesParacetamol.setParent(toplesCollider);
toplesCollider.isPickable = true;

toplesCollider.actionManager = new BABYLON.ActionManager(scene);
toplesCollider.actionManager.registerAction(
    new BABYLON.ExecuteCodeAction(BABYLON.ActionManager.OnPickTrigger, () => {
        tutupToples.position.y = 0.18;
        setTimeout(() => { tutupToples.position.y = 0.125; }, 150);
        GameState.spawnObat("obat2.glb"); // Spawn Paracetamol
    })
);

// --- Toples 2: Codein ---
export const toplesCodein = BABYLON.MeshBuilder.CreateCylinder("toplesCodein", { height: 0.25, diameter: 0.15 }, scene);
toplesCodein.position = new BABYLON.Vector3(0.7, 0.9, 2.0); // Di sebelah toples pertama
toplesCodein.material = toplesMat; // Sama-sama transparan

const tutupToples2 = BABYLON.MeshBuilder.CreateCylinder("tutupToples2", { height: 0.05, diameter: 0.16 }, scene);
tutupToples2.parent = toplesCodein;
tutupToples2.position.y = 0.125;
const tutupMat2 = new BABYLON.StandardMaterial("tutupMat2", scene);
tutupMat2.diffuseColor = new BABYLON.Color3(0.9, 0.4, 0.6); // Tutup warna pink (Codein)
tutupToples2.material = tutupMat2;

const labelPlane2 = BABYLON.MeshBuilder.CreatePlane("labelPlane2", { width: 0.12, height: 0.06 }, scene);
labelPlane2.parent = toplesCodein;
labelPlane2.position = new BABYLON.Vector3(0, 0, 0.076);
labelPlane2.rotation.y = Math.PI;
const labelGUI2 = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(labelPlane2);
const textLabel2 = new BABYLON.GUI.TextBlock();
textLabel2.text = "CODEIN\n(Tap)";
textLabel2.color = "black";
textLabel2.fontSize = 80;
textLabel2.background = "white";
labelGUI2.addControl(textLabel2);

const toplesCollider2 = BABYLON.MeshBuilder.CreateCylinder("toplesCollider2", { height: 0.3, diameter: 0.2 }, scene);
toplesCollider2.position = new BABYLON.Vector3(0.7, 0.9, 2.0);
toplesCollider2.material = collMat;
toplesCodein.setParent(toplesCollider2);
toplesCollider2.isPickable = true;

toplesCollider2.actionManager = new BABYLON.ActionManager(scene);
toplesCollider2.actionManager.registerAction(
    new BABYLON.ExecuteCodeAction(BABYLON.ActionManager.OnPickTrigger, () => {
        tutupToples2.position.y = 0.18;
        setTimeout(() => { tutupToples2.position.y = 0.125; }, 150);
        GameState.spawnObat("obat3.glb"); // Spawn Codein
    })
);

// --- Toples 3: Serbuk (Bubuk) ---
export const toplesBubuk = BABYLON.MeshBuilder.CreateCylinder("toplesBubuk", { height: 0.25, diameter: 0.15 }, scene);
toplesBubuk.position = new BABYLON.Vector3(0.5, 0.9, 2.0); // Di sebelah toples Codein
toplesBubuk.material = toplesMat;

const tutupToples3 = BABYLON.MeshBuilder.CreateCylinder("tutupToples3", { height: 0.05, diameter: 0.16 }, scene);
tutupToples3.parent = toplesBubuk;
tutupToples3.position.y = 0.125;
const tutupMat3 = new BABYLON.StandardMaterial("tutupMat3", scene);
tutupMat3.diffuseColor = new BABYLON.Color3(0.9, 0.9, 0.9); // Tutup warna putih (SL)
tutupToples3.material = tutupMat3;

const labelPlane3 = BABYLON.MeshBuilder.CreatePlane("labelPlane3", { width: 0.12, height: 0.06 }, scene);
labelPlane3.parent = toplesBubuk;
labelPlane3.position = new BABYLON.Vector3(0, 0, 0.076);
labelPlane3.rotation.y = Math.PI;
const labelGUI3 = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(labelPlane3);
const textLabel3 = new BABYLON.GUI.TextBlock();
textLabel3.text = "BUBUK\n(Tap)";
textLabel3.color = "black";
textLabel3.fontSize = 80;
textLabel3.background = "white";
labelGUI3.addControl(textLabel3);

const toplesCollider3 = BABYLON.MeshBuilder.CreateCylinder("toplesCollider3", { height: 0.3, diameter: 0.2 }, scene);
toplesCollider3.position = new BABYLON.Vector3(0.5, 0.9, 2.0);
toplesCollider3.material = collMat;
toplesBubuk.setParent(toplesCollider3);
toplesCollider3.isPickable = true;

toplesCollider3.actionManager = new BABYLON.ActionManager(scene);
toplesCollider3.actionManager.registerAction(
    new BABYLON.ExecuteCodeAction(BABYLON.ActionManager.OnPickTrigger, () => {
        tutupToples3.position.y = 0.18;
        setTimeout(() => { tutupToples3.position.y = 0.125; }, 150);
        // Memanggil fungsi spawnBubuk2 yang sudah ada di bawah
        spawnBubuk2();
    })
);

GameState.toplesCollider = toplesCollider;
GameState.toplesCollider2 = toplesCollider2;
GameState.toplesCollider3 = toplesCollider3;

/* === DISPENSER KERTAS (KOTAK UNTUK SPAWN KERTAS) === */
const dispenserKertas = BABYLON.MeshBuilder.CreateBox("dispenserKertas", { width: 0.3, height: 0.1, depth: 0.3 }, scene);
dispenserKertas.position = new BABYLON.Vector3(-0.4, 0.85, 1.15); // Geser ke kanan dari toples
const dispenserMat = new BABYLON.StandardMaterial("dispenserMat", scene);
dispenserMat.diffuseColor = new BABYLON.Color3(0.9, 0.9, 0.9); // Warna putih keabuan
dispenserKertas.material = dispenserMat;

const labelDispenser = BABYLON.MeshBuilder.CreatePlane("labelDispenser", { width: 0.25, height: 0.1 }, scene);
labelDispenser.parent = dispenserKertas;
labelDispenser.position = new BABYLON.Vector3(0, 0.051, 0); // Di atas dispenser
labelDispenser.rotation.x = Math.PI / 2; // Rebahkan menghadap atas
labelDispenser.rotation.z = -Math.PI / 2; // -90 derajat (atau 270 derajat) agar tegak lurus ke pemain
const labelGUIDispenser = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(labelDispenser);
const textLabelDispenser = new BABYLON.GUI.TextBlock();
textLabelDispenser.text = "KERTAS\n(Tap)";
textLabelDispenser.color = "black";
textLabelDispenser.fontSize = 80;
textLabelDispenser.background = "white";
labelGUIDispenser.addControl(textLabelDispenser);

dispenserKertas.isPickable = true;
dispenserKertas.actionManager = new BABYLON.ActionManager(scene);
dispenserKertas.actionManager.registerAction(
    new BABYLON.ExecuteCodeAction(BABYLON.ActionManager.OnPickTrigger, () => {
        // Cek jika sudah ada kertas di meja agar tidak spam
        if (GameState.kertasMesh || scene.getMeshByName("kertasBox")) return;
        spawnKertas();
    })
);

/* === PIRING (ALAS SERBUK SEMENTARA) === */
export const piring = BABYLON.MeshBuilder.CreateCylinder("piring", { height: 0.02, diameter: 0.4 }, scene);
piring.position = new BABYLON.Vector3(0, 0.825, 2); // Depan kanan meja
const piringMat = new BABYLON.StandardMaterial("piringMat", scene);
piringMat.diffuseColor = new BABYLON.Color3(0.7, 0.7, 0.7); // Abu-abu muda
piringMat.specularColor = new BABYLON.Color3(0.2, 0.2, 0.2); // Sedikit mengkilap
piring.material = piringMat;

/* === PIRING 2 (ALAS HASIL PUYER) === */
export const piring2 = BABYLON.MeshBuilder.CreateCylinder("piring2", { height: 0.02, diameter: 0.4 }, scene);
piring2.position = new BABYLON.Vector3(0, 0.825, 1.6); // Dekat dispenser kertas
piring2.material = piringMat;

/* === KOTAK HASIL KERTAS LIPAT === */
export const kotakHasil = BABYLON.MeshBuilder.CreateBox("kotakBase", { width: 0.4, height: 0.05, depth: 0.4 }, scene);
kotakHasil.position = new BABYLON.Vector3(0.3, 0.85, 1);
const kotakHasilMat = new BABYLON.StandardMaterial("kotakHasilMat", scene);
kotakHasilMat.diffuseColor = new BABYLON.Color3(0.6, 0.4, 0.2); // Coklat
kotakHasil.material = kotakHasilMat;

const wall1 = BABYLON.MeshBuilder.CreateBox("kotakWall1", { width: 0.4, height: 0.1, depth: 0.05 }, scene);
wall1.position = new BABYLON.Vector3(0.3, 0.9, 1.175);
wall1.material = kotakHasilMat;

const wall2 = BABYLON.MeshBuilder.CreateBox("kotakWall2", { width: 0.4, height: 0.1, depth: 0.05 }, scene);
wall2.position = new BABYLON.Vector3(0.3, 0.9, 0.825);
wall2.material = kotakHasilMat;

const wall3 = BABYLON.MeshBuilder.CreateBox("kotakWall3", { width: 0.05, height: 0.1, depth: 0.3 }, scene);
wall3.position = new BABYLON.Vector3(0.475, 0.9, 1.0);
wall3.material = kotakHasilMat;

const wall4 = BABYLON.MeshBuilder.CreateBox("kotakWall4", { width: 0.05, height: 0.1, depth: 0.3 }, scene);
wall4.position = new BABYLON.Vector3(0.125, 0.9, 1.0);
wall4.material = kotakHasilMat;

if (scene.isPhysicsEnabled()) {
    // Buat collider piring yang tebal ke bawah meja agar obat tidak tembus (tunneling)
    const piringCol = BABYLON.MeshBuilder.CreateCylinder("piringCol", { height: 0.5, diameter: 0.4 }, scene);
    // Top piring asli ada di 0.835. Center piringCol (height 0.5) harus di 0.835 - 0.25 = 0.585
    piringCol.position = new BABYLON.Vector3(0, 0.585, 2);
    piringCol.material = collMat; // Harus import collMat atau buat transparan
    if(typeof collMat !== 'undefined') piringCol.material = collMat;

    piringCol.physicsImpostor = new BABYLON.PhysicsImpostor(
        piringCol,
        BABYLON.PhysicsImpostor.CylinderImpostor,
        { mass: 0, friction: 1, restitution: 0 },
        scene
    );

    const piring2Col = BABYLON.MeshBuilder.CreateCylinder("piring2Col", { height: 0.5, diameter: 0.4 }, scene);
    piring2Col.position = new BABYLON.Vector3(0, 0.585, 1.6);
    if(typeof collMat !== 'undefined') piring2Col.material = collMat;

    piring2Col.physicsImpostor = new BABYLON.PhysicsImpostor(
        piring2Col,
        BABYLON.PhysicsImpostor.CylinderImpostor,
        { mass: 0, friction: 1, restitution: 0 },
        scene
    );
    kotakHasil.physicsImpostor = new BABYLON.PhysicsImpostor(kotakHasil, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0 }, scene);
    wall1.physicsImpostor = new BABYLON.PhysicsImpostor(wall1, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0 }, scene);
    wall2.physicsImpostor = new BABYLON.PhysicsImpostor(wall2, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0 }, scene);
    wall3.physicsImpostor = new BABYLON.PhysicsImpostor(wall3, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0 }, scene);
    wall4.physicsImpostor = new BABYLON.PhysicsImpostor(wall4, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0 }, scene);
}


let warningPlane;
let warningUI;
let warningPanelRect;
let warningTextBlock;

function showWarningPanel(message, targetType = "mortar") {
    // Mencegah lag parah jika dipanggil setiap frame untuk pesan yang sama
    if (warningPlane && warningPlane.visibility === 1 && warningTextBlock && warningTextBlock.text === message) {
        // Jika posisinya berubah, biarkan berlanjut untuk memindahkan panelnya
        // tapi jika targetType tetap sama, maka return
        if (warningPlane._currentTargetType === targetType) return;
    }

    if (warningPlane) warningPlane._currentTargetType = targetType;

    if (!warningPlane) {
        warningPlane = BABYLON.MeshBuilder.CreatePlane("warningPlane", { width: 1.5, height: 0.4 }, scene);
        warningPlane.rotation = new BABYLON.Vector3(0, Math.PI, 0);
        warningPlane.isPickable = false;
        warningUI = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(warningPlane, 600, 160);

        warningPanelRect = new BABYLON.GUI.Rectangle();
        warningPanelRect.width = 1;
        warningPanelRect.height = 1;
        warningPanelRect.cornerRadius = 20;
        warningPanelRect.color = "Red";
        warningPanelRect.thickness = 10;
        warningPanelRect.background = "rgba(0, 0, 0, 0.8)";
        warningUI.addControl(warningPanelRect);

        warningTextBlock = new BABYLON.GUI.TextBlock();
        warningTextBlock.color = "white";
        warningTextBlock.fontSize = 45;
        warningTextBlock.textWrapping = true;
        warningTextBlock.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
        warningTextBlock.textVerticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_CENTER;
        warningPanelRect.addControl(warningTextBlock);
    }

    // Update teks dan tampilkan ulang
    warningTextBlock.text = message;
    warningPlane.visibility = 1;
    warningPanelRect.alpha = 1;

    // Posisikan sesuai target
    if (targetType === "scale" && GameState.timbangan) {
        warningPlane.position = GameState.timbangan.getAbsolutePosition().clone();
        warningPlane.position.y += 0.8;
    } else if (targetType === "mortar" && GameState.mortarCollider) {
        warningPlane.position = GameState.mortarCollider.getAbsolutePosition().clone();
        warningPlane.position.y += 0.5; // Melayang di atas mortar
    } else if (targetType === "trash" && GameState.trashCollider) {
        warningPlane.position = GameState.trashCollider.getAbsolutePosition().clone();
        warningPlane.position.y += 0.8; // Melayang di atas tempat sampah
    } else if (targetType === "kertas") {
        warningPlane.position = new BABYLON.Vector3(-0.4, 1.3, 1.6); // Melayang di atas area meja tempat kertas diletakkan
    } else {
        warningPlane.position = new BABYLON.Vector3(0, 2.5, 2);
    }

    // Reset dan mulai animasi fade out
    if (warningPlane._fadeOutObserver) {
        scene.onBeforeRenderObservable.remove(warningPlane._fadeOutObserver);
    }

    let alpha = 1;
    warningPlane._fadeOutObserver = scene.onBeforeRenderObservable.add(() => {
        alpha -= 0.01;
        warningPanelRect.alpha = alpha;
        if (alpha <= 0) {
            scene.onBeforeRenderObservable.remove(warningPlane._fadeOutObserver);
            warningPlane.visibility = 0;
            warningPlane._fadeOutObserver = null;
        }
    });
}

/* ============================================================
   FUNGSI SPAWN OBAT (DIPANGGIL TOMBOL)
============================================================ */
GameState.spawnObat = async function (modelName = "obat2.glb") {
    // --- CEK JIKA SERBUK SUDAH ADA ---
    if (modelName === "obat3.glb" && GameState.hasMadeCodein) {
        showWarningPanel("Serbuk Codein sudah dibuat, tidak perlu mengambil pil lagi!");
        return;
    }
    if (modelName === "obat2.glb" && GameState.hasMadeParacetamol) {
        showWarningPanel("Serbuk Paracetamol sudah dibuat, tidak perlu mengambil pil lagi!");
        return;
    }

    // Cek jumlah obat yang belum ditumbuk (maksimal 5 di meja)
    let obatCount = scene.meshes.filter(m => m.name && m.name.startsWith("obatMini_")).length;
    if (obatCount >= 5) {
        showWarningPanel("Meja penuh dengan pil utuh!");
        return;
    }

    await tryImportMesh("./Asset/3DAset/", modelName, (res) => {

        const obat = res.meshes[0];
        obat.scaling = new BABYLON.Vector3(0.055, 0.055, 0.055);

        obat.position = BABYLON.Vector3.Zero();
        obat.computeWorldMatrix(true);
        const tempBounds = obat.getHierarchyBoundingVectors();
        const sizeX = Math.max(0.04, tempBounds.max.x - tempBounds.min.x);
        // Pertajam ketebalan minimum agar collider tidak tembus saat jatuh (tunneling)
        const sizeY = Math.max(0.08, tempBounds.max.y - tempBounds.min.y);
        const sizeZ = Math.max(0.04, tempBounds.max.z - tempBounds.min.z);

        let uniqueName = "obatMini_" + Math.floor(Math.random() * 10000);
        const obatCollider = BABYLON.MeshBuilder.CreateBox(uniqueName, { width: sizeX, height: sizeY, depth: sizeZ }, scene);
        // Turunkan titik jatuhnya dari 2.35 jadi 1.3 agar kecepatan jatuhnya berkurang
        obatCollider.position = new BABYLON.Vector3(0, 1.3, 2);
        obatCollider.material = collMat;
        obat.setParent(obatCollider);
        obatCollider.isPickable = true;

        // --- BARIS TAMBAHAN: AUTO-CENTERING MESH YANG NYASAR (Titik Origin Blender Tidak Di Tengah) ---
        obat.computeWorldMatrix(true);
        const bounds = obat.getHierarchyBoundingVectors();
        const centerWorld = bounds.max.add(bounds.min).scale(0.5);
        const offset = centerWorld.subtract(obatCollider.getAbsolutePosition());
        obat.position.subtractInPlace(offset);
        // ---------------------------------------------------------------------------------------------

        // --- BARIS TAMBAHAN: INISIALISASI STATUS TIMBANG ---
        obatCollider._isWeighed = false;
        // --------------------------------------------------

        if (scene.isPhysicsEnabled()) {
            obatCollider.physicsImpostor = new BABYLON.PhysicsImpostor(
                obatCollider, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0.1, friction: 1, restitution: 0 }, scene
            );
        }

        /* === DESPAWN + HITUNG + SPAWN ULEKAN (MORTAR) - KOREKSI LOGIKA MORTAR === */
        const observer = obatCollider.onBeforeRenderObservable.add(() => {
            // --- CEK TEMPAT SAMPAH ---
            const trash = GameState.trashCollider;
            if (trash) {
                const trashDist = BABYLON.Vector3.Distance(
                    new BABYLON.Vector3(obatCollider.position.x, 0, obatCollider.position.z),
                    new BABYLON.Vector3(trash.position.x, 0, trash.position.z)
                );
                const trashHeightOK = Math.abs(obatCollider.position.y - trash.position.y) < 0.5;
                if (trashDist < 0.4 && trashHeightOK) {
                    if (obatCollider._used) return;
                    obatCollider._used = true;
                    showWarningPanel(`Pil dibuang ke tempat sampah!`, "trash");
                    safeDispose(obat, obatCollider);
                    obatCollider.onBeforeRenderObservable.remove(observer);
                    return;
                }
            }

            const mortar = GameState.mortarCollider;
            if (!mortar) return;
            const dist = BABYLON.Vector3.Distance(
                new BABYLON.Vector3(obatCollider.position.x, 0, obatCollider.position.z),
                new BABYLON.Vector3(mortar.position.x, 0, mortar.position.z)
            );
            const heightOK = Math.abs(obatCollider.position.y - mortar.position.y) < 0.3;

            if (dist < 0.25 && heightOK) {
                if (obatCollider._used) return;

                // --- CHECK TIMBANGAN (DIHAPUS KARENA HARUS DIGERUS DULU) ---
                // Obat utuh tidak perlu ditimbang lagi sebelum masuk mortar.

                // --- LOGIKA SUKSES MORTAR (LANGSUNG DIGERUS) ---
                if (!GameState.mortarState) GameState.mortarState = { type: null, count: 0 };

                const typeName = (modelName === "obat2.glb") ? "Paracetamol" : "Codein";

                // --- CEK JIKA SERBUK SUDAH ADA ---
                if (typeName === "Codein" && GameState.hasMadeCodein) {
                    showWarningPanel("Serbuk Codein sudah dibuat, tidak perlu memasukkan pil lagi!");
                    return;
                }
                if (typeName === "Paracetamol" && GameState.hasMadeParacetamol) {
                    showWarningPanel("Serbuk Paracetamol sudah dibuat, tidak perlu memasukkan pil lagi!");
                    return;
                }

                if (GameState.mortarState.type === "Mixing") {
                    showWarningPanel("Mortar sedang berisi serbuk campuran! Pil utuh tidak bisa masuk.");
                    return;
                }

                if (GameState.mortarState.type !== null && GameState.mortarState.type !== typeName) {
                    showWarningPanel(`Kosongkan mortar dari ${GameState.mortarState.type} terlebih dahulu!`);
                    return;
                }

                obatCollider._used = true;
                safeDispose(obat, obatCollider);

                GameState.mortarState.type = typeName;
                GameState.mortarState.count++;
                if (GameState.updateWristChecklist) GameState.updateWristChecklist();

                console.log(`Ditelan mortar. Tipe: ${GameState.mortarState.type}, Jumlah: ${GameState.mortarState.count}`);

                // Munculkan ulekan JIKA JUMLAH PIL SUDAH SESUAI
                let targetCount = (typeName === "Paracetamol") ? 3 : 5;
                if (GameState.mortarState.count >= targetCount) {
                    spawnUlekan();
                    showWarningPanel(`${typeName} siap digerus!`);
                } else {
                    showWarningPanel(`${typeName} masuk: ${GameState.mortarState.count} / ${targetCount}`);
                }

                obatCollider.onBeforeRenderObservable.remove(observer); // Hapus observer pil ini
            }
        });


        /* === LOGIKA SENTUHAN TIMBANGAN BARU (KOREKSI LOGIKA TIMBANGAN) === */
        // Variabel status untuk mencegah penghitungan berulang
        obatCollider._onScale = false;

        const timbanganObserver = obatCollider.onBeforeRenderObservable.add(() => {
            const timbanganCol = GameState.timbangan;
            if (!timbanganCol || !GameState.scaleText || obatCollider._used || obatCollider._usedKertas) return;

            // Hitung jarak horizontal antara obat dan timbangan
            const dist = BABYLON.Vector3.Distance(
                new BABYLON.Vector3(obatCollider.position.x, 0, obatCollider.position.z),
                new BABYLON.Vector3(timbanganCol.position.x, 0, timbanganCol.position.z)
            );
            // Cek apakah ketinggian obat berada di area timbangan
            const heightOK = Math.abs(obatCollider.position.y - timbanganCol.position.y) < 0.2;

            if (dist < 0.25 && heightOK) { // Obat diletakkan di atas timbangan
                if (!obatCollider._onScale) {
                    // Pil baru ditambahkan ke timbangan
                    obatCollider._onScale = true;
                    GameState.pillsOnScaleCount++;
                }
            } else { // Obat keluar dari area timbangan
                if (obatCollider._onScale) {
                    // Pil dikeluarkan dari timbangan
                    obatCollider._onScale = false;
                    GameState.pillsOnScaleCount--;

                    // --- LOGIKA KRUSIAL: Pil dianggap sudah ditimbang saat dikeluarkan dari timbangan
                    obatCollider._isWeighed = true;
                    console.log("Pil telah diukur/ditimbang.");
                }
            }

            // --- GANTI LOGIKA DISPLAY LAMA DENGAN PANGGILAN FUNGSI BARU ---
            updateScaleDisplay();
        });

        enableGrab(obatCollider);
        const drag = new BABYLON.SixDofDragBehavior();
        obatCollider.addBehavior(drag);
        GameState.obatMini = obatCollider;
    });
};

/* ============================================================
   FUNGSI SPAWN ULEKAN
============================================================ */
export async function spawnUlekan() {
    if (GameState.ulekan) return; // JIKA ULEKAN SUDAH ADA, JANGAN SPAWN BARU

    await tryImportMesh("./Asset/3DAset/", "Ulekan.glb", (res) => {

        const ulek = res.meshes[0];
        ulek.scaling = new BABYLON.Vector3(0.2, 0.2, 0.2);
        ulek.position = new BABYLON.Vector3(0.3, 1.3, 1.7);
        const ulekCol = BABYLON.MeshBuilder.CreateBox("ulekanCol", { width: 0.12, height: 0.18, depth: 0.12 }, scene);
        ulekCol.position = new BABYLON.Vector3(0.3, 1.3, 1.7);
        ulekCol.material = collMat;
        ulek.setParent(ulekCol);

        if (scene.isPhysicsEnabled()) {
            ulekCol.physicsImpostor = new BABYLON.PhysicsImpostor(
                ulekCol, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0.2, friction: 1, restitution: 0 }, scene
            );
        }

        enableGrab(ulekCol);

        // Inisialisasi hitungan tumbukan
        let crushSessionCount = 0;
        const MAX_CRUSH = 3;

        // --- FLOATING COUNTER PANEL ---
        const counterPlane = BABYLON.MeshBuilder.CreatePlane("crushCounterPlane", {
            width: 0.7,
            height: 0.22
        }, scene);
        counterPlane.position = new BABYLON.Vector3(0, 1.6, 2.0);
        counterPlane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;

        const counterTexture = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(counterPlane, 400, 120);
        const counterBg = new BABYLON.GUI.Rectangle("counterBg");
        counterBg.width = 1.0;
        counterBg.height = 1.0;
        counterBg.background = "rgba(0,0,0,0.75)";
        counterBg.cornerRadius = 10;
        counterBg.color = "white";
        counterBg.thickness = 2;
        counterTexture.addControl(counterBg);

        const counterText = new BABYLON.GUI.TextBlock("counterText");
        counterText.text = `Tumbuk: 0 / ${MAX_CRUSH}`;
        counterText.color = "white";
        counterText.fontSize = 26;
        counterText.fontFamily = "'Bebas Neue', sans-serif";
        counterBg.addControl(counterText);

        const check = ulekCol.onBeforeRenderObservable.add(() => {
            const mortar = GameState.mortarCollider;
            if (!mortar) return;

            // CEK APAKAH MORTAR SIAP DITUMBUK
            let isReady = false;
            if (GameState.mortarState) {
                if (GameState.mortarState.type === "Mixing") {
                    if (GameState.mortarState.contents && GameState.mortarState.contents.length === 3) isReady = true;
                } else if (GameState.mortarState.type !== null) {
                    let tCount = (GameState.mortarState.type === "Paracetamol") ? 3 : 5;
                    if (GameState.mortarState.count >= tCount) isReady = true;
                }
            }

            const dist = BABYLON.Vector3.Distance(
                new BABYLON.Vector3(ulekCol.position.x, 0, ulekCol.position.z),
                new BABYLON.Vector3(mortar.position.x, 0, mortar.position.z)
            );
            const heightOK = Math.abs(ulekCol.position.y - mortar.position.y) < 0.3;

            if (!isReady) {
                // Beritahu pemain KENAPA ulekannya tidak berfungsi jika dia mencoba menumbuk
                if (dist < 0.25 && heightOK) {
                    if (GameState.mortarState && GameState.mortarState.type === "Mixing") {
                        showWarningPanel("Masukkan ke-3 serbuk (Paracetamol, Codein, SL) untuk mencampur!");
                    } else if (GameState.mortarState && GameState.mortarState.type !== null) {
                        let tCount = (GameState.mortarState.type === "Paracetamol") ? 3 : 5;
                        showWarningPanel(`Kurang pil! ${GameState.mortarState.type} baru ${GameState.mortarState.count} / ${tCount}`);
                    } else {
                        showWarningPanel("Mortar masih kosong!");
                    }
                }
                return;
            }

            // Cek tumbukan ulekan dengan mortar
            if (dist < 0.25 && heightOK) {
                if (ulekCol._grindingStarted) return; // Mencegah pemicuan ganda saat proses sedang berlangsung
                ulekCol._grindingStarted = true;

                console.log("Mulai sesi tumbukan ke-" + (crushSessionCount + 1) + "...");

                // 1. BUAT FLOATING TIMER INDICATOR DI ATAS MORTAR
                const timerPlane = BABYLON.MeshBuilder.CreatePlane("grindingTimerPlane", {
                    width: 0.8,
                    height: 0.3
                }, scene);
                timerPlane.position = mortar.getAbsolutePosition().clone();
                timerPlane.position.y += 0.5; // Di atas mortar
                timerPlane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;

                const timerTexture = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(
                    timerPlane,
                    400,
                    150
                );

                const timerBg = new BABYLON.GUI.Rectangle("timerBg");
                timerBg.width = 1.0;
                timerBg.height = 1.0;
                timerBg.background = "rgba(0, 0, 0, 0.8)";
                timerBg.cornerRadius = 10;
                timerBg.color = "cyan";
                timerBg.thickness = 2;
                timerTexture.addControl(timerBg);

                const timerText = new BABYLON.GUI.TextBlock("timerText");
                timerText.text = "Menggerus: 2.0s";
                timerText.color = "white";
                timerText.fontSize = 24;
                timerText.fontFamily = "'Bebas Neue', sans-serif";
                timerBg.addControl(timerText);

                // 2. BUAT EFEK ASAP PARTIKEL
                const smokeSystem = new BABYLON.ParticleSystem("grindingSmoke", 150, scene);

                // Tekstur flare BabylonJS - lingkaran putih lembut (bukan base64 gelap)
                smokeSystem.particleTexture = new BABYLON.Texture(
                    "https://assets.babylonjs.com/textures/flare.png",
                    scene
                );

                // Konfigurasi pelepasan debu dari atas mortar
                const smokePos = mortar.getAbsolutePosition().clone();
                smokePos.y += 0.2; // Sedikit di atas lubang mortar
                smokeSystem.emitter = smokePos;
                smokeSystem.minEmitBox = new BABYLON.Vector3(-0.05, 0, -0.05);
                smokeSystem.maxEmitBox = new BABYLON.Vector3(0.05, 0.05, 0.05);

                // Warna putih bersih (asap putih)
                smokeSystem.color1 = new BABYLON.Color4(1.0, 1.0, 1.0, 0.6); // Putih penuh
                smokeSystem.color2 = new BABYLON.Color4(0.95, 0.95, 0.95, 0.4); // Putih sedikit redup
                smokeSystem.colorDead = new BABYLON.Color4(1.0, 1.0, 1.0, 0.0); // Transparan putih

                smokeSystem.minSize = 0.08;
                smokeSystem.maxSize = 0.22;
                smokeSystem.minLifeTime = 0.6;
                smokeSystem.maxLifeTime = 1.3;
                smokeSystem.emitRate = 70;
                smokeSystem.blendMode = BABYLON.ParticleSystem.BLENDMODE_ADD; // Additive = partikel terang bersinar putih
                smokeSystem.gravity = new BABYLON.Vector3(0, 0.4, 0); // Asap naik ke atas

                smokeSystem.direction1 = new BABYLON.Vector3(-0.1, 0.5, -0.1);
                smokeSystem.direction2 = new BABYLON.Vector3(0.1, 1.0, 0.1);
                smokeSystem.minAngularSpeed = 0;
                smokeSystem.maxAngularSpeed = Math.PI;
                smokeSystem.minEmitPower = 0.3;
                smokeSystem.maxEmitPower = 0.6;
                smokeSystem.updateSpeed = 0.012;

                smokeSystem.start();

                // 3. LOGIKA HITUNG MUNDUR TIMER SELAMA 2 DETIK
                let timeLeft = 2.0;
                const countdown = setInterval(() => {
                    timeLeft -= 0.1;
                    if (timeLeft <= 0) {
                        timeLeft = 0;
                        clearInterval(countdown);
                    }
                    timerText.text = `Menggerus: ${timeLeft.toFixed(1)}s`;
                }, 100);

                // 4. SETELAH 2 DETIK: SELESAI SATU TUMBUKAN
                setTimeout(() => {
                    // Hentikan pelepasan asap dan hapus sistem partikel
                    smokeSystem.stop();
                    setTimeout(() => {
                        smokeSystem.dispose();
                    }, 1200); // Tunggu sisa asap memudar sebelum dispose

                    // Hapus indikator timer
                    timerPlane.dispose();
                    timerTexture.dispose();

                    // Naikkan hitungan tumbukan
                    crushSessionCount++;
                    console.log(`Tumbukan ke-${crushSessionCount} / ${MAX_CRUSH} selesai.`);

                    // Update counter panel
                    counterText.text = `Tumbuk: ${crushSessionCount} / ${MAX_CRUSH}`;

                    if (crushSessionCount >= MAX_CRUSH) {
                        // Semua tumbukan selesai → spawn hasil
                        // counterPlane.dispose();
                        // counterTexture.dispose();

                        let finishedType = GameState.mortarState ? GameState.mortarState.type : "Campuran";
                        const finishedCount = GameState.mortarState ? GameState.mortarState.count : 1;

                        if (finishedType === "Mixing") finishedType = "Campuran";

                        console.log(`Gerusan Selesai! Spawn pil serbuk tipe: ${finishedType}`);
                        showWarningPanel(`Gerusan Selesai! Serbuk ${finishedType} berhasil dibuat.`, "mortar");
                        spawnPil(finishedType, finishedCount);

                        // Reset status mortar karena sudah kosong menjadi bubuk
                        GameState.mortarState = { type: null, count: 0 };

                        // JANGAN NONAKTIFKAN ULEKAN, CUKUP RESET COUNTER AGAR BISA DIPAKAI LAGI
                        crushSessionCount = 0;
                        counterText.text = `Tumbuk: 0 / ${MAX_CRUSH}`;
                        ulekCol._grindingStarted = false;
                    } else {
                        // Masih perlu tumbukan lagi → biarkan user tumbuk lagi
                        ulekCol._grindingStarted = false;
                    }
                }, 2000);
            }
        });

        GameState.ulekan = ulekCol;
    });
}

/* ============================================================
   FUNGSI SPAWN Serbuk
============================================================ */
export async function spawnPil(type = "Campuran", sourceCount = 1) {
    if (type === "Codein") GameState.hasMadeCodein = true;
    if (type === "Paracetamol") GameState.hasMadeParacetamol = true;
    if (GameState.updateWristChecklist) GameState.updateWristChecklist();

    await tryImportMesh("./Asset/3DAset/", "Serbuk.glb", (res) => {

        const pil = res.meshes[0];
        if (type === "Campuran") {
            pil.scaling = new BABYLON.Vector3(-0.35, 0.35, 0.35);
        } else {
            pil.scaling = new BABYLON.Vector3(-0.1, 0.1, 0.1);
        }
        pil.position = new BABYLON.Vector3(0, 1.4, 2);

        // --- WARNA BERDASARKAN TIPE ---
        let mat = new BABYLON.StandardMaterial("serbukMat", scene);
        if (type === "Paracetamol") {
            mat.diffuseColor = new BABYLON.Color3(1, 1, 0); // Kuning
        } else if (type === "Codein") {
            mat.diffuseColor = new BABYLON.Color3(1, 0.5, 0.5); // Pink
        } else if (type === "SL") {
            mat.diffuseColor = new BABYLON.Color3(1, 1, 1); // Putih
        } else {
            mat.diffuseColor = new BABYLON.Color3(0.9, 0.9, 0.9); // Campuran/Homogen
        }

        pil.getChildMeshes().forEach(m => m.material = mat);

        let colWidth = type === "Campuran" ? 0.25 : 0.1;
        let colHeight = type === "Campuran" ? 0.1 : 0.05;
        let colDepth = type === "Campuran" ? 0.25 : 0.1;
        const pilCol = BABYLON.MeshBuilder.CreateBox("pilCol", { width: colWidth, height: colHeight, depth: colDepth }, scene);
        pilCol.position = new BABYLON.Vector3(0, 1.4, 2);
        pilCol.material = collMat;
        pil.setParent(pilCol);

        // Beri tanda bahwa ini adalah serbuk tipe X
        pilCol._medicineType = type;
        pilCol._isPowder = true;
        pilCol._isWeighed = (type === "Campuran"); // Campuran otomatis dianggap sudah ditimbang
        pilCol._weight = sourceCount * 500;
        pilCol._onScale = false;
        pilCol._remainingUses = (type === "Campuran") ? 10 : 1; // Puyer bisa 10x bungkus

        if (scene.isPhysicsEnabled()) {
            pilCol.physicsImpostor = new BABYLON.PhysicsImpostor(
                pilCol, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0.15, friction: 1, restitution: 0 }, scene
            );
        }

        enableGrab(pilCol);

        // === LOGIKA SENTUHAN TIMBANGAN UNTUK SERBUK ===
        const scaleObserver = pilCol.onBeforeRenderObservable.add(() => {
            if (type === "Campuran" || pilCol._used) return; // Campuran ga ditimbang lagi
            const scale = GameState.timbangan;
            if (!scale) return;

            const dist = BABYLON.Vector3.Distance(
                new BABYLON.Vector3(pilCol.position.x, 0, pilCol.position.z),
                new BABYLON.Vector3(scale.position.x, 0, scale.position.z)
            );
            const heightOK = Math.abs(pilCol.position.y - scale.position.y) < 0.3;

            if (dist < 0.25 && heightOK) {
                if (!pilCol._onScale) {
                    pilCol._onScale = true;
                    GameState.activePowderScale = pilCol;
                    updateScaleDisplay();
                }
            } else {
                if (pilCol._onScale) {
                    pilCol._onScale = false;
                    if (GameState.activePowderScale === pilCol) {
                        GameState.activePowderScale = null;
                        updateScaleDisplay();
                    }
                }
            }
        });

        // === LOGIKA MASUK MORTAR KEMBALI (PENCAMPURAN) ===
        const powderMortarObserver = pilCol.onBeforeRenderObservable.add(() => {
            if (type === "Campuran" || pilCol._used) return;

            // --- CEK TEMPAT SAMPAH ---
            const trash = GameState.trashCollider;
            if (trash) {
                const trashDist = BABYLON.Vector3.Distance(
                    new BABYLON.Vector3(pilCol.position.x, 0, pilCol.position.z),
                    new BABYLON.Vector3(trash.position.x, 0, trash.position.z)
                );
                const trashHeightOK = Math.abs(pilCol.position.y - trash.position.y) < 0.5;
                if (trashDist < 0.4 && trashHeightOK) {
                    pilCol._used = true;

                    if (type === "Codein") GameState.hasMadeCodein = false;
                    if (type === "Paracetamol") GameState.hasMadeParacetamol = false;

                    showWarningPanel(`Serbuk ${type} dibuang ke tempat sampah!`, "trash");
                    safeDispose(pil, pilCol);
                    pilCol.onBeforeRenderObservable.remove(powderMortarObserver);
                    if (pilCol._serbukCheck) pilCol.onBeforeRenderObservable.remove(pilCol._serbukCheck);
                    return;
                }
            }

            const mortar = GameState.mortarCollider;
            if (!mortar) return;

            const dist = BABYLON.Vector3.Distance(
                new BABYLON.Vector3(pilCol.position.x, 0, pilCol.position.z),
                new BABYLON.Vector3(mortar.position.x, 0, mortar.position.z)
            );
            const heightOK = Math.abs(pilCol.position.y - mortar.position.y) < 0.3;

            if (dist < 0.25 && heightOK) {
                if (!pilCol._isWeighed) {
                    showWarningPanel(`Timbang serbuk ${type} terlebih dahulu!`);
                    if (mortar.material) mortar.material.diffuseColor = new BABYLON.Color3(1, 0, 0);
                    return;
                }

                if (!GameState.mortarState) GameState.mortarState = { type: null, count: 0, contents: [] };

                if (GameState.mortarState.type !== null && GameState.mortarState.type !== "Mixing") {
                    showWarningPanel("Kosongkan mortar dari pil utuh sebelum mencampur bubuk!");
                    return;
                }

                GameState.mortarState.type = "Mixing";
                if (!GameState.mortarState.contents) GameState.mortarState.contents = [];

                if (GameState.mortarState.contents.includes(type)) {
                    showWarningPanel(`Serbuk ${type} sudah ada di dalam mortar!`);
                    return;
                }

                GameState.mortarState.contents.push(type);
                if (GameState.updateWristChecklist) GameState.updateWristChecklist();

                pilCol._used = true;
                safeDispose(pil, pilCol);

                console.log(`Pencampuran: ${type} masuk. Isi: ${GameState.mortarState.contents.join(", ")}`);

                if (GameState.mortarState.contents.includes("Paracetamol") &&
                    GameState.mortarState.contents.includes("Codein") &&
                    GameState.mortarState.contents.includes("SL")) {
                    console.log("Semua serbuk terkumpul! Memulai Ulekan Campuran.");
                    spawnUlekan();
                }
                pilCol.onBeforeRenderObservable.remove(powderMortarObserver);
            }
        });

        // === LOGIKA TABRAKAN SERBUK DENGAN KERTAS ===
        const serbukCheck = pilCol.onBeforeRenderObservable.add(() => {
            if (type !== "Campuran") return; // Hanya campuran homogen yang bisa dilipat

            const kertasCol = GameState.kertasCollider;
            if (!kertasCol) return;

            const dist = BABYLON.Vector3.Distance(
                new BABYLON.Vector3(pilCol.position.x, 0, pilCol.position.z),
                new BABYLON.Vector3(kertasCol.position.x, 0, kertasCol.position.z)
            );
            const heightOK = Math.abs(pilCol.position.y - kertasCol.position.y) < 0.4;

            // CEK PIRING 2 (ALAS SEMENTARA)
            if (piring2) {
                const distP = BABYLON.Vector3.Distance(
                    new BABYLON.Vector3(pilCol.position.x, 0, pilCol.position.z),
                    new BABYLON.Vector3(piring2.position.x, 0, piring2.position.z)
                );
                const heightP = Math.abs(pilCol.position.y - piring2.position.y) < 0.4;
                if (distP < 0.3 && heightP && !GameState.hasPutPuyerOnPlate2) {
                    GameState.hasPutPuyerOnPlate2 = true;
                    if (GameState.updateWristChecklist) GameState.updateWristChecklist();
                }
            }

            if (dist < 0.25 && heightOK) {

                // HILANGKAN KERTAS
                safeDispose(GameState.kertasMesh, GameState.kertasCollider);
                GameState.kertasMesh = null;
                GameState.kertasCollider = null;

                // MUNCULKAN OBAT LIPAT
                spawnObatLipat();

                GameState.hasWrappedPuyer = true;
                if (GameState.updateWristChecklist) GameState.updateWristChecklist();

                // KURANGI SISA PENGGUNAAN
                pilCol._remainingUses--;
                if (pilCol._remainingUses > 0) {
                    showWarningPanel(`Puyer dibungkus! Sisa: ${pilCol._remainingUses} bungkus.`, "kertas");

                    // --- EFEK MENGECIL ---
                    let ratio = pilCol._remainingUses / 10;
                    // Jangan sampai 0 (minimal 0.1 agar masih terlihat dan bisa dipegang)
                    let scaleVal = Math.max(0.1, ratio);
                    pilCol.scaling = new BABYLON.Vector3(scaleVal, scaleVal, scaleVal);

                } else {
                    showWarningPanel(`Semua puyer selesai dibungkus!`, "kertas");
                    safeDispose(pil, pilCol);
                    pilCol.onBeforeRenderObservable.remove(serbukCheck);
                }
            }
        });

        console.log("PIL muncul!");
    });
}

/* ============================================================
   FUNGSI BARU: Spawn Kertas (Belum Terlipat)
============================================================ */
export async function spawnKertas() {
    // Membuat kertas menggunakan Box bawaan BabylonJS (tanpa 3D model .glb)
    const kertasBox = BABYLON.MeshBuilder.CreateBox("kertasBox", {
        width: 0.25,
        height: 0.01,
        depth: 0.25
    }, scene);

    // Beri warna putih agar terlihat seperti kertas perkamen
    const kertasMat = new BABYLON.StandardMaterial("kertasMat", scene);
    kertasMat.diffuseColor = new BABYLON.Color3(1, 1, 1); // Putih bersih
    kertasBox.material = kertasMat;

    // Posisi di atas meja
    kertasBox.position = new BABYLON.Vector3(-0.4, 0.85, 1.60);

    if (scene.isPhysicsEnabled()) {
        kertasBox.physicsImpostor = new BABYLON.PhysicsImpostor(
            kertasBox,
            BABYLON.PhysicsImpostor.BoxImpostor,
            { mass: 0, friction: 1, restitution: 0 },
            scene
        );
    }

    // Karena tidak ada mesh GLB terpisah, kertasBox berfungsi sebagai Collider dan Mesh sekaligus
    GameState.kertasCollider = kertasBox;
    GameState.kertasMesh = kertasBox;

    enableGrab(kertasBox);

    console.log("Kertas (kotak putih) muncul di meja!");
}

/* ============================================================
   FUNGSI BARU: Spawn Kertas Terlipat
============================================================ */
export async function spawnObatLipat() {
    await tryImportMesh("./Asset/3DAset/", "obatLipat.glb", (res) => {

        const lipat = res.meshes[0];
        lipat.scaling = new BABYLON.Vector3(0.15, 0.15, 0.15);
        lipat.position = new BABYLON.Vector3(-0.4, 1.0, 1.60);

        const lipatCol = BABYLON.MeshBuilder.CreateBox("obatLipatCol", {
            width: 0.15,
            height: 0.05,
            depth: 0.15
        }, scene);

        lipatCol.position = new BABYLON.Vector3(-0.4, 1.0, 1.60);
        lipatCol.material = collMat;
        lipat.setParent(lipatCol);

        if (scene.isPhysicsEnabled()) {
            lipatCol.physicsImpostor = new BABYLON.PhysicsImpostor(
                lipatCol,
                BABYLON.PhysicsImpostor.BoxImpostor,
                { mass: 0.2, friction: 1, restitution: 0 },
                scene
            );
        }

        enableGrab(lipatCol);

        console.log("Obat Lipat muncul!");
    });
}

/* ============================================================
   FUNGSI BARU: Update Display Timbangan
============================================================ */
export function updateScaleDisplay() {
    if (!GameState.scaleText) return;
    if (GameState.activePowderScale) {
        if (GameState.activePowderScale._isWeighed) {
            GameState.scaleText.text = "BERAT PAS";
        } else {
            let w = GameState.activePowderScale._weight;
            GameState.scaleText.text = `${w} mg`;
        }
    } else {
        GameState.scaleText.text = "0 mg";
    }
}

export async function spawnBubuk2() {
    // Cek apakah bubuk masih ada di meja/scene untuk mencegah spam spawn
    if (scene.getMeshByName("pilCol") && scene.getMeshByName("pilCol")._medicineType === "SL") {
        return;
    }
    // Langsung spawn Serbuk tipe SL dengan default berat 1500mg
    spawnPil("SL", 3);
}


///-----------------------------------------------------------
// AREA AIR (untuk deteksi tangan)
//-----------------------------------------------------------
//-----------------------------------------------------------
// WASH TIMER (Timer Cuci Tangan)
//-----------------------------------------------------------
const washPlane = BABYLON.MeshBuilder.CreatePlane("washPlane", {
    width: 0.8,
    height: 0.3
}, scene);

// BERADA DI ATAS KERAN
washPlane.position = new BABYLON.Vector3(-5.3, 1.8, 3.3);
washPlane.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL; // Selalu menghadap player

const washGUI = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(washPlane, 400, 150);

const timerBg = new BABYLON.GUI.Rectangle("timerBg");
timerBg.width = 1.0;
timerBg.height = 1.0;
timerBg.background = "rgba(0, 0, 0, 0.8)";
timerBg.cornerRadius = 10;
timerBg.color = "cyan";
timerBg.thickness = 2;
washGUI.addControl(timerBg);

const washLabel = new BABYLON.GUI.TextBlock();
washLabel.text = "Mencuci: 3.0s";
washLabel.color = "white";
washLabel.fontSize = 24;
washLabel.fontFamily = "'Bebas Neue', sans-serif";
timerBg.addControl(washLabel);

// Sembunyikan secara default
washPlane.isVisible = false;

// DISIMPAN GLOBAL
GameState.washLabel = washLabel;
GameState.washPanel = washPlane;
GameState.isWashing = false;
GameState.washTimeLeft = 3.0;

//UI


// Initialize GUI
GUI.setupRecipePanel();
GUI.setupRecipePanel1();
GUI.setupHintPanelWithBounds();
GUI.setupUsernameInput();
GUI.creditPanel();
