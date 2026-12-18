import { GameState } from "./state.js";
import { engine, scene } from "./scene-setup.js";
import { setupPlayer, enterVR } from "./player.js";
import { setupDesktopMovement, setupVRMovement } from "./walk.js";
import { tapButton } from "./objects.js";
import { setupWristChecklist } from "./gui.js";
const bgAudioUrl = "./Asset/Audio/Welcome.mp3";
const waterAudioUrl = "./Asset/Audio/Water.mp3";

engine.runRenderLoop(() => scene.render());
window.addEventListener("resize", () => engine.resize());

// ------------------------------------------------------------
// SIAPKAN PLAYER & OBJECTS (Async)
// ------------------------------------------------------------
const { camera, xrHelper } = await setupPlayer(); // Setup kamera dan XR Helper
setupDesktopMovement(); // Setup WASD dan Shift untuk desktop
setupVRMovement(xrHelper); // Setup teleportation dan thumbstick untuk VR
setupWristChecklist(xrHelper); // Setup checklist panel di tangan (wrist)

// ------------------------------------------------------------
// WELCOME AUDIO (Sambutan, hanya diputar sekali)
// ------------------------------------------------------------
let welcomePlayed = false;
const welcomeAudio = new Audio(bgAudioUrl);
welcomeAudio.volume = 0.5;
// Sengaja tidak memakai loop karena ini hanya sambutan awal

welcomeAudio.addEventListener("canplaythrough", () => {
    console.log("HTML5 AUDIO READY: Audio sambutan siap diputar!");
});

// ------------------------------------------------------------
// TOMBOL MASUK VR
// ------------------------------------------------------------
document.getElementById("vrButton").addEventListener("click", async () => {
    console.log("TOMBOL VR DITEKAN: Memulai audio...");

    // Buka blokir audio (khusus WebAudio, tidak berpengaruh banyak ke HTML5 tapi bagus untuk jaga-jaga)
    if (BABYLON.Engine.audioEngine && !BABYLON.Engine.audioEngine.unlocked) {
        BABYLON.Engine.audioEngine.unlock();
    }

    // Mainkan audio sambutan sekali saja
    if (!welcomePlayed) {
        welcomePlayed = true;
        welcomeAudio.play()
            .then(() => console.log("AUDIO PLAYING: Sambutan berhasil diputar dari tombol VR!"))
            .catch(err => console.error("Gagal memutar audio sambutan:", err));
    }

    await enterVR();
});


// ------------------------------------------------------------
// INISIALISASI VARIABEL GLOBAL
// ------------------------------------------------------------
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

// ------------------------------------------------------------
// EFEK PARTIKEL AIR KERAN
// ------------------------------------------------------------
function setupWaterParticles() {
    const particleSystem = new BABYLON.ParticleSystem("waterParticles", 1000, scene);
    particleSystem.particleTexture = new BABYLON.Texture("https://playground.babylonjs.com/textures/flare.png", scene);

    // Posisi mulut keran (Maju lebih ke depan agar pas dengan moncong)
    particleSystem.emitter = new BABYLON.Vector3(-5.08, 1.30, 3.20);
    particleSystem.minEmitBox = new BABYLON.Vector3(-0.02, 0, -0.02);
    particleSystem.maxEmitBox = new BABYLON.Vector3(0.02, 0, 0.02);

    // Warna biru air ke putih transparan
    particleSystem.color1 = new BABYLON.Color4(0.5, 0.8, 1.0, 1.0);
    particleSystem.color2 = new BABYLON.Color4(0.2, 0.5, 1.0, 0.8);
    particleSystem.colorDead = new BABYLON.Color4(0.8, 0.9, 1.0, 0.0);

    // Ukuran tetesan air (lebih kecil agar rapi)
    particleSystem.minSize = 0.01;
    particleSystem.maxSize = 0.04;

    // Waktu jatuh ke dasar wastafel
    particleSystem.minLifeTime = 0.2;
    particleSystem.maxLifeTime = 0.35;

    particleSystem.emitRate = 400;

    // SANGAT PENTING: Gunakan ADD blend mode agar background hitam teksturnya jadi transparan
    particleSystem.blendMode = BABYLON.ParticleSystem.BLENDMODE_ADD;

    // Gravitasi agar mengalir ke bawah dengan deras
    particleSystem.gravity = new BABYLON.Vector3(0, -9.81, 0);
    particleSystem.direction1 = new BABYLON.Vector3(-0.05, -1, -0.05);
    particleSystem.direction2 = new BABYLON.Vector3(0.05, -1, 0.05);

    particleSystem.minEmitPower = 0.5;
    particleSystem.maxEmitPower = 1.0;
    particleSystem.updateSpeed = 0.01;

    // Jangan langsung nyala
    particleSystem.stop();

    GameState.waterParticles = particleSystem;
}
setupWaterParticles();

// ------------------------------------------------------------
// INTERAKSI TOMBOL AIR
// ------------------------------------------------------------
const waterAudio = new Audio(waterAudioUrl);
waterAudio.loop = true; // Suara air berulang selama menyala
waterAudio.volume = 0.6; // Sesuaikan volume suara air

scene.onPointerObservable.add((pointerInfo) => {
    if (pointerInfo.type === BABYLON.PointerEventTypes.POINTERPICK) {
        const picked = pointerInfo.pickInfo?.pickedMesh;

        // Mendukung klik baik pada tombol asli maupun pada collider pembungkusnya
        if (picked === tapButton || picked === GameState.tapButtonCol) {
            GameState.waterOn = !GameState.waterOn; // Toggle state global

            tapButton.material.diffuseColor = GameState.waterOn
                ? new BABYLON.Color3(0, 1, 0) // Keran ON = Hijau
                : new BABYLON.Color3(1, 0, 0); // Keran OFF = Merah

            // Kontrol partikel air dan suara
            if (GameState.waterParticles) {
                if (GameState.waterOn) {
                    GameState.waterParticles.start();
                    // Mulai putar suara air
                    waterAudio.play().catch(e => console.warn("Gagal play water bgm:", e));
                } else {
                    GameState.waterParticles.stop();
                    // Hentikan suara air
                    waterAudio.pause();
                    waterAudio.currentTime = 0; // Reset ke awal
                }
            }

            // Jika air dimatikan, hentikan cuci tangan
            if (!GameState.waterOn && GameState.isWashing) {
                GameState.isWashing = false;
                console.log("Air dimatikan - cuci tangan dihentikan");
            }

            console.log(`Keran air ditekan. Status: ${GameState.waterOn ? 'ON' : 'OFF'}`);
        }
    }
});

// ------------------------------------------------------------
// DETEKSI TANGAN DI AREA CUCI TANGAN
// ------------------------------------------------------------

// Variabel untuk melacak controller VR
let leftControllerInArea = false;
let rightControllerInArea = false;

scene.onBeforeRenderObservable.add(() => {
    // Cek jika XR helper tersedia (mode VR)
    if (GameState.xrHelper && GameState.xrHelper.input && GameState.washCollider) {
        const controllers = GameState.xrHelper.input.controllers;

        // Reset status setiap frame
        leftControllerInArea = false;
        rightControllerInArea = false;

        // Periksa setiap controller
        controllers.forEach(controller => {
            if (controller && controller.grip && controller.inputSource) {
                const controllerPos = controller.grip.position;
                const colliderPos = GameState.washCollider.getAbsolutePosition();
                const colliderScaling = GameState.washCollider.scaling;

                // Hitung batas collider
                const minX = colliderPos.x - colliderScaling.x / 2;
                const maxX = colliderPos.x + colliderScaling.x / 2;
                const minY = colliderPos.y - colliderScaling.y / 2;
                const maxY = colliderPos.y + colliderScaling.y / 2;
                const minZ = colliderPos.z - colliderScaling.z / 2;
                const maxZ = colliderPos.z + colliderScaling.z / 2;

                // Cek jika controller berada dalam collider
                const isInArea = controllerPos.x >= minX && controllerPos.x <= maxX &&
                    controllerPos.y >= minY && controllerPos.y <= maxY &&
                    controllerPos.z >= minZ && controllerPos.z <= maxZ;

                // Tentukan controller kiri atau kanan berdasarkan handedness
                if (controller.inputSource.handedness === 'left') {
                    leftControllerInArea = isInArea;
                } else if (controller.inputSource.handedness === 'right') {
                    rightControllerInArea = isInArea;
                }
            }
        });

        // Hitung total tangan dalam area
        const currentHandsInArea = (leftControllerInArea ? 1 : 0) + (rightControllerInArea ? 1 : 0);

        // Deteksi perubahan status tangan
        if (currentHandsInArea !== GameState.handsInWashArea) {
            GameState.handsInWashArea = currentHandsInArea;

            // Logika mulai/berhenti cuci tangan
            if (GameState.handsInWashArea > 0 && GameState.waterOn) {
                if (!GameState.isWashing) {
                    // Mulai cuci tangan
                    GameState.isWashing = true;
                    GameState.washTimeLeft = 3.0; // Mulai dari 3 detik
                    if (GameState.washPanel) {
                        GameState.washPanel.isVisible = true;
                    }
                    console.log("Mulai cuci tangan - Tangan masuk area");
                }
            } else {
                // Berhenti cuci tangan jika tidak ada tangan atau air mati
                if (GameState.isWashing) {
                    GameState.isWashing = false;
                    console.log("Berhenti cuci tangan - Tangan keluar area");

                    // Sembunyikan panel jika belum selesai
                    if (GameState.washTimeLeft > 0 && GameState.washPanel) {
                        setTimeout(() => {
                            GameState.washPanel.isVisible = false;
                        }, 1000);
                    }
                }
            }
        }

        // Update progress cuci tangan
        if (GameState.isWashing && GameState.handsInWashArea > 0 && GameState.waterOn) {
            // Kurangi waktu berdasarkan engine delta time (fallback ke ~60fps jika getDeltaTime tidak tersedia di scope ini)
            const dt = (typeof engine !== 'undefined' ? engine.getDeltaTime() / 1000.0 : 1 / 60.0);
            GameState.washTimeLeft -= dt;
            
            if (GameState.washTimeLeft <= 0) {
                GameState.washTimeLeft = 0;
            }

            // Update teks progress (jika ada)
            if (GameState.washLabel) {
                GameState.washLabel.text = `Mencuci: ${GameState.washTimeLeft.toFixed(1)}s`;
            }

            // Selesai cuci tangan
            if (GameState.washTimeLeft <= 0) {
                GameState.isWashing = false;
                GameState.hasWashedHands = true;
                if (GameState.updateWristChecklist) GameState.updateWristChecklist();
                console.log("Cuci tangan selesai!");

                setTimeout(() => {
                    if (GameState.washPanel) {
                        GameState.washPanel.isVisible = false;
                    }
                    if (GameState.washLabel) {
                        GameState.washLabel.text = "Mencuci: 3.0s";
                    }
                }, 1500);
            }
        }
    } else {
        // Fallback untuk mode desktop (jika perlu)
        // Di sini bisa ditambahkan logika untuk mode non-VR
    }
});

// ------------------------------------------------------------
// SETUP TELEPORTATION VISUAL FEEDBACK
// ------------------------------------------------------------
function setupTeleportationVisuals() {
    // Create teleportation target indicator
    const teleportTarget = BABYLON.MeshBuilder.CreateDisc("teleportTarget", {
        radius: 0.3,
        tessellation: 20
    }, scene);

    teleportTarget.isVisible = false;
    teleportTarget.rotation.x = Math.PI / 2;

    const targetMaterial = new BABYLON.StandardMaterial("teleportTargetMat", scene);
    targetMaterial.diffuseColor = new BABYLON.Color3(0, 1, 0);
    targetMaterial.alpha = 0.6;
    teleportTarget.material = targetMaterial;

    GameState.teleportTarget = teleportTarget;

    // Create teleportation arc/ray
    const teleportArc = BABYLON.MeshBuilder.CreateTube("teleportArc", {
        path: [new BABYLON.Vector3(0, 0, 0), new BABYLON.Vector3(0, 0, -1)],
        radius: 0.02,
        tessellation: 8
    }, scene);

    teleportArc.isVisible = false;

    const arcMaterial = new BABYLON.StandardMaterial("teleportArcMat", scene);
    arcMaterial.diffuseColor = new BABYLON.Color3(0, 1, 1);
    arcMaterial.alpha = 0.7;
    teleportArc.material = arcMaterial;

    GameState.teleportArc = teleportArc;
}

// Initialize teleportation visuals
setupTeleportationVisuals();

// ------------------------------------------------------------
// HANDLE TELEPORTATION EVENTS
// ------------------------------------------------------------
scene.onBeforeRenderObservable.add(() => {
    // Update teleportation visuals jika sedang aktif
    if (GameState.xrHelper && GameState.xrHelper.input) {
        updateTeleportationVisuals();
    }
});

function updateTeleportationVisuals() {
    // This function would be called from the teleportation system in player.js
    // to update the visual feedback during teleportation
}

// ------------------------------------------------------------
// VR CONTROLLER TELEPORTATION FEEDBACK
// ------------------------------------------------------------
if (GameState.xrHelper && GameState.xrHelper.input) {
    GameState.xrHelper.input.onControllerAddedObservable.add((controller) => {
        setupControllerTeleportationFeedback(controller);
    });
}

function setupControllerTeleportationFeedback(controller) {
    // Add haptic feedback or visual feedback for teleportation
    controller.onMotionControllerInitObservable.add((motionController) => {
        console.log(`Controller ${controller.inputSource.handedness} ready for teleportation`);

        // Optional: Add haptic feedback when teleporting
        const triggerComponent = motionController.getComponent("trigger");
        if (triggerComponent) {
            triggerComponent.onButtonStateChangedObservable.add((component) => {
                if (component.pressed) {
                    // Trigger pressed - start teleportation
                    console.log(`Teleportation started with ${controller.inputSource.handedness} controller`);
                } else {
                    // Trigger released - execute teleportation
                    console.log(`Teleportation executed with ${controller.inputSource.handedness} controller`);
                }
            });
        }
    });
}

// ------------------------------------------------------------
// HAND TRACKING TELEPORTATION SUPPORT
// ------------------------------------------------------------
function setupHandTrackingTeleportationSupport() {
    // This would integrate with the hand tracking system in player.js
    console.log("Hand tracking teleportation support initialized");
}

// Initialize hand tracking support
setupHandTrackingTeleportationSupport();

// ------------------------------------------------------------
// TELEPORTATION BOUNDARY CHECKING
// ------------------------------------------------------------
function isValidTeleportLocation(position) {
    // Check if the target position is within valid bounds
    const bounds = {
        minX: -5, maxX: 5,
        minZ: -5, maxZ: 5
    };

    return position.x >= bounds.minX && position.x <= bounds.maxX &&
        position.z >= bounds.minZ && position.z <= bounds.maxZ;
}

// ------------------------------------------------------------
// FALLBACK UNTUK MODE DESKTOP (Opsional)
// ------------------------------------------------------------
// Jika ingin ada interaksi cuci tangan di mode desktop juga
scene.onBeforeRenderObservable.add(() => {
    // Fallback logic untuk desktop bisa ditambahkan di sini
    // Misalnya dengan deteksi posisi mouse atau keyboard
});

// ------------------------------------------------------------
// PERFORMANCE OPTIMIZATION FOR TELEPORTATION
// ------------------------------------------------------------
function optimizeForTeleportation() {
    // Reduce physics updates during teleportation
    if (scene.isPhysicsEnabled()) {
        const physicsEngine = scene.getPhysicsEngine();
        if (physicsEngine) {
            physicsEngine.setTimeStep(1 / 60); // Standard physics update rate
        }
    }

    // Optimize rendering during teleportation
    scene.autoClear = true;
    scene.autoClearDepthAndStencil = true;
}

// Apply optimizations
optimizeForTeleportation();

// ------------------------------------------------------------
// TELEPORTATION EVENT HANDLERS
// ------------------------------------------------------------
window.addEventListener('webxr-teleport-start', (event) => {
    console.log('Teleportation started', event.detail);

    // Show teleportation visuals
    if (GameState.teleportTarget) {
        GameState.teleportTarget.isVisible = true;
        GameState.teleportTarget.position = event.detail.targetPosition;
    }

    if (GameState.teleportArc) {
        GameState.teleportArc.isVisible = true;
    }
});

window.addEventListener('webxr-teleport-end', (event) => {
    console.log('Teleportation completed', event.detail);

    // Hide teleportation visuals
    if (GameState.teleportTarget) {
        GameState.teleportTarget.isVisible = false;
    }

    if (GameState.teleportArc) {
        GameState.teleportArc.isVisible = false;
    }

    // Optional: Add post-teleportation effects
    addPostTeleportEffect(event.detail.targetPosition);
});

function addPostTeleportEffect(position) {
    // Create a simple particle effect at teleport location
    const particleSystem = new BABYLON.ParticleSystem("teleportParticles", 100, scene);
    particleSystem.particleTexture = new BABYLON.Texture("https://www.babylonjs.com/assets/Flare.png", scene);
    particleSystem.emitter = position;
    particleSystem.minSize = 0.1;
    particleSystem.maxSize = 0.3;
    particleSystem.minLifeTime = 0.3;
    particleSystem.maxLifeTime = 0.8;
    particleSystem.emitRate = 50;
    particleSystem.blendMode = BABYLON.ParticleSystem.BLENDMODE_ONEONE;
    particleSystem.minEmitPower = 0.5;
    particleSystem.maxEmitPower = 1;
    particleSystem.updateSpeed = 0.005;

    particleSystem.start();
    setTimeout(() => {
        particleSystem.stop();
        setTimeout(() => {
            particleSystem.dispose();
        }, 1000);
    }, 300);
}

// ------------------------------------------------------------
// DEBUG FEATURES FOR TELEPORTATION
// ------------------------------------------------------------
function setupTeleportationDebug() {
    // Add debug information for teleportation system
    const debugInfo = document.createElement('div');
    debugInfo.style.position = 'absolute';
    debugInfo.style.top = '10px';
    debugInfo.style.left = '10px';
    debugInfo.style.color = 'white';
    debugInfo.style.backgroundColor = 'rgba(0,0,0,0.7)';
    debugInfo.style.padding = '10px';
    debugInfo.style.fontFamily = 'Arial';
    debugInfo.style.fontSize = '12px';
    debugInfo.style.zIndex = '1000';
    debugInfo.innerHTML = `
        <div>Teleportation System: ACTIVE</div>
        <div>Mode: VR Teleportation</div>
        <div>Desktop: WASD Movement</div>
    `;

    document.body.appendChild(debugInfo);

    GameState.teleportationDebug = debugInfo;
}

// Uncomment to enable debug information
// setupTeleportationDebug();

console.log("Main.js berhasil di-load dengan sistem Teleportation VR");