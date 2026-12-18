import { GameState } from "./state.js";
// js/player.js
// Player / XR setup: membuat camera, meng-handle masuk XR, dan mengganti controller locomotion menjadi teleport.
// Pastikan file lain (scene-setup.js, objects.js, walk.js, main.js) ada dan kompatibel.

import { scene, canvas } from "./scene-setup.js";
import { ground } from "./objects.js";

// Exports yang dipakai modul lain
export let camera = null;
export let xrHelper = null;
export let teleportationMode = "none"; // "none" | "controller" | "hand"

// ---------------------------
// Setup Player (camera + XR helper)
// ---------------------------
export async function setupPlayer() {
  // Jika sudah dibuat, kembalikan nilai
  if (camera && xrHelper) return { camera, xrHelper };

  // Buat camera free untuk desktop
  if (!camera) {
    camera = new BABYLON.UniversalCamera("playerCamera", new BABYLON.Vector3(0.19, 1.6, 4.56), scene);
    camera.rotation.y = Math.PI; // <--- ROTASI 180 DERAJAT (Math.PI) DITAMBAHKAN 
    camera.attachControl(canvas, true);
    camera.minZ = 0.1;
    camera.speed = 0.3;

    // Hanya aktifkan rotasi kamera menggunakan klik kanan (tombol 2)
    if (camera.inputs && camera.inputs.attached && camera.inputs.attached.mouse) {
      camera.inputs.attached.mouse.buttons = [2];
    }

    // Mencegah menu klik kanan bawaan browser muncul di canvas
    if (canvas) {
      canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    }
  }

  // Buat XR default experience tapi jangan auto-enter
  if (!xrHelper) {
    try {
      xrHelper = await BABYLON.WebXRDefaultExperience.CreateAsync(scene, {
        floorMeshes: [ground],          // biar teleport tahu mana floor
        disableTeleportation: true      // matikan teleport bawaan Babylon sepenuhnya
      });
      // Jangan langsung enter; main.js akan memanggil enterVR()
      GameState.xrHelper = xrHelper; // optional global ref untuk debugging
      // pasang handler state change untuk meng-enable teleportation saat XR masuk
      enableTeleportationOnXRStart(xrHelper);
    } catch (e) {
      console.warn("Gagal membuat WebXRDefaultExperience:", e);
      xrHelper = null;
    }
  }

  return { camera, xrHelper };
}

// ---------------------------
// Enter VR (dipanggil dari main.js ketika tombol diklik)
// ---------------------------
export async function enterVR() {
  // Pastikan player dan xrHelper dibuat
  if (!xrHelper) {
    try {
      await setupPlayer();
    } catch (e) {
      console.error("Gagal setup player sebelum enterVR:", e);
    }
    if (!xrHelper) {
      console.warn("XR Helper tidak tersedia, batal enter VR.");
      return;
    }
  }

  try {
    await xrHelper.baseExperience.enterXRAsync("immersive-vr", "local-floor");
    console.log("Entered XR");

    // Terapkan offset tinggi
    const xrCam = xrHelper.baseExperience.camera;
    if (xrCam) {
      // Karena Quest 3 terasa terlalu tinggi, kita bisa menurunkan posisinya.
      // Anda bisa mengganti angka 0.5 ini. Semakin besar angkanya, semakin PENDEK karakter Anda.
      const offsetTurun = 0.0; // Diubah ke 0 agar tinggi kembali normal untuk Quest 2

      // Tunggu 1 frame agar posisi asli WebXR sudah tersetting dari sistem Guardian
      setTimeout(() => {
        xrCam.position.y -= offsetTurun;
        console.log("Tinggi VR diturunkan sebesar:", offsetTurun);
      }, 100);
    }
  } catch (e) {
    console.warn("Gagal enter XR:", e);
  }
}

// ---------------------------
// Enable teleportation when XR becomes active
// ---------------------------
export function enableTeleportationOnXRStart(xrHelperInstance) {
  if (!xrHelperInstance || !xrHelperInstance.baseExperience) return;

  xrHelperInstance.baseExperience.onStateChangedObservable.add((state) => {
    if (state === BABYLON.WebXRState.IN_XR) {
      // Setup controller-based teleport (primary)
      try {
        setupControllerTeleportationFallback(xrHelperInstance);
        teleportationMode = "controller";
        console.log("Controller teleport enabled");
      } catch (e) {
        console.warn("setupControllerTeleportationFallback gagal:", e);
      }

      // Try enabling hand-tracking teleport (if device supports)
      try {
        setupHandTrackingTeleportation(xrHelperInstance).then((ok) => {
          if (ok) {
            teleportationMode = "hand";
            console.log("Hand teleport available");
          } else {
            // tetap controller
          }
        }).catch(e => console.warn("Hand teleport init error:", e));
      } catch (e) {
        console.warn("Hand teleport exception:", e);
      }
    }
  });
}

// ---------------------------
// Controller-based teleport (fallback universal)
// Prinsip:
// - Saat trigger ditekan: tampilkan ray + reticle (update tiap frame)
// - Saat release: raycast to ground, jika valid -> pindahkan posisi XR camera root (pertahankan head height)
// ---------------------------
export function setupControllerTeleportationFallback(xrHelperInstance) {
  return; // Dinonaktifkan: teleport khusus untuk hand tracking, kontroler khusus untuk jalan
  if (!xrHelperInstance || !xrHelperInstance.input) return;

  const xrinput = xrHelperInstance.input;
  const sceneLocal = scene;

  // Buat reticle global (dipakai untuk semua controller)
  let reticle = sceneLocal.getMeshByName("teleport_reticle");
  if (!reticle) {
    reticle = BABYLON.MeshBuilder.CreateDisc("teleport_reticle", { radius: 0.3, tessellation: 20 }, sceneLocal);
    reticle.rotation.x = Math.PI / 2;
    reticle.isPickable = false;
    const mat = new BABYLON.StandardMaterial("teleMat", sceneLocal);
    mat.alpha = 0.6;
    mat.diffuseColor = new BABYLON.Color3(0.1, 0.9, 0.3);
    reticle.material = mat;
    reticle.isVisible = false;
  }

  // Simpan per-controller state
  const controllerStates = new Map();

  xrinput.onControllerAddedObservable.add((xrController) => {
    // Hanya izinkan teleport di controller kanan
    if (xrController.inputSource && xrController.inputSource.handedness !== "right") {
      return;
    }
    try {
      // create a small state object for this controller
      const state = {
        active: false,
        tickCallback: null,
        lastPickedPoint: null,
        usingMotionController: false,
        pollButtonObserver: null,
      };
      controllerStates.set(xrController.uniqueId || xrController.inputSource?.targetRayMode || Math.random(), state);

      // Per-frame update function to shoot a ray from controller pointer
      const updateRay = () => {
        // pointer info: prefer pointer.position + forward, fallback to grip
        const pointer = xrController.pointer || xrController.grip;
        if (!pointer) return;
        const origin = pointer.getAbsolutePosition ? pointer.getAbsolutePosition() : pointer.position;
        const forward = pointer.getDirection ? pointer.getDirection(BABYLON.Axis.Z) : (pointer.forward || new BABYLON.Vector3(0, 0, 1));
        if (!origin || !forward) return;

        // buat ray (arah forward dari controller, panjang 20)
        const ray = new BABYLON.Ray(origin, forward, 30);
        const pick = sceneLocal.pickWithRay(ray, (m) => m.isPickable && m !== xrController.grip && m !== xrController.pointer);

        if (pick && pick.hit) {
          // jika hit ground (atau mesh yang kita anggap valid)
          // validasi: pastikan yang tertabrak bukan controller/pointer sendiri
          reticle.position.copyFrom(pick.pickedPoint);
          reticle.isVisible = true;
          state.lastPickedPoint = pick.pickedPoint.clone();
        } else {
          reticle.isVisible = false;
          state.lastPickedPoint = null;
        }
      };

      state.tickCallback = updateRay;

      // Jika motionController tersedia, pakai component trigger
      xrController.onMotionControllerInitObservable.add((motionController) => {
        state.usingMotionController = true;
        // cari komponen trigger/select/squeeze yang relevan
        const triggerComp = Object.values(motionController.components || {}).find(c => /trigger|select|squeeze/i.test(c.id || c.type || ""));
        if (triggerComp) {
          triggerComp.onButtonStateChangedObservable.add((component) => {
            const pressed = !!component.pressed;
            if (pressed && !state.active) {
              // mulai raycast update
              state.active = true;
              sceneLocal.onBeforeRenderObservable.add(state.tickCallback);
            } else if (!pressed && state.active) {
              // release -> teleport jika ada lastPickedPoint
              state.active = false;
              sceneLocal.onBeforeRenderObservable.removeCallback(state.tickCallback);
              if (state.lastPickedPoint) {
                performXRTeleportTo(state.lastPickedPoint, xrHelperInstance);
              }
              reticle.isVisible = false;
            }
          });
        }
      });

      // fallback: jika tidak ada motionController, gunakan gamepad polling (button[0] trigger)
      xrController.onControllerAddedObservable && xrController.onControllerAddedObservable.add(() => { });
      // Some controllers expose .gamepad
      const pollButtons = () => {
        if (!xrController.gamepad) return;
        const gp = xrController.gamepad;
        const pressed = gp.buttons && gp.buttons[0] && gp.buttons[0].pressed;
        if (pressed && !state.active) {
          state.active = true;
          sceneLocal.onBeforeRenderObservable.add(state.tickCallback);
        } else if (!pressed && state.active) {
          state.active = false;
          sceneLocal.onBeforeRenderObservable.removeCallback(state.tickCallback);
          if (state.lastPickedPoint) {
            performXRTeleportTo(state.lastPickedPoint, xrHelperInstance);
          }
          reticle.isVisible = false;
        }
      };
      // polling tiap frame
      state.pollButtonObserver = sceneLocal.onBeforeRenderObservable.add(pollButtons);

      // Clean up kalau controller di-remove
      xrinput.onControllerRemovedObservable.add((removed) => {
        if (removed === xrController) {
          if (state.active) sceneLocal.onBeforeRenderObservable.removeCallback(state.tickCallback);
          if (state.pollButtonObserver) sceneLocal.onBeforeRenderObservable.remove(state.pollButtonObserver);
          controllerStates.delete(xrController.uniqueId || xrController.inputSource?.targetRayMode);
        }
      });
    } catch (err) {
      console.warn("Error while setting up controller teleport handlers:", err);
    }
  });
}

// ---------------------------
// Lakukan teleportasi — pindahkan XR camera root / rig
// Pastikan mempertahankan tinggi kepala (head height)
function performXRTeleportTo(targetPoint, xrHelperInstance) {
  try {
    const xrCam = xrHelperInstance?.baseExperience?.camera;
    if (xrCam) {
      // Dalam Babylon.js WebXR, kamera utama merepresentasikan posisi "ruang" (floor) pemain.
      // Headset menambahkan offset secara lokal. Jadi cukup pindahkan posisinya ke target lantai.
      // Kita pertahankan sumbu Y dari xrCam agar offset tinggi (seperti yang di-set di walk.js) tidak hilang.
      const currentY = xrCam.position.y;
      xrCam.position.copyFrom(targetPoint);
      xrCam.position.y = currentY;
    } else if (typeof camera !== "undefined" && camera.position) {
      // Fallback untuk desktop camera
      const headY = camera.position.y || 1.6;
      camera.position.set(targetPoint.x, targetPoint.y + headY, targetPoint.z);
    }


    // dispatch event supaya visual/FX bisa dipakai (main.js atau plugin lain)
    GameState.dispatchEvent(new CustomEvent("webxr-teleport-end", { detail: { position: targetPoint } }));
    console.log("Teleported to", targetPoint);
  } catch (e) {
    console.warn("Teleport failed:", e);
  }
}

// ---------------------------
// Hand tracking teleportation
// Tangan KIRI: teleport via native WebXR pinch (select event)
// Tangan KANAN: interaksi saja
// ---------------------------
async function setupHandTrackingTeleportation(xrHelperInstance) {
  if (!xrHelperInstance?.baseExperience?.featuresManager) return false;

  try {
    const handTracking = xrHelperInstance.baseExperience.featuresManager.enableFeature(
      BABYLON.WebXRFeatureName.HAND_TRACKING,
      "latest",
      { xrInput: xrHelperInstance.input }
    );

    if (!handTracking) {
      console.warn("Hand tracking tidak tersedia di perangkat ini");
      return false;
    }
    console.log("Hand tracking feature berhasil diaktifkan");

    // Aktifkan Near Interaction (Grab / sentuhan langsung ke UI dan objek)
    try {
      xrHelperInstance.baseExperience.featuresManager.enableFeature(
        BABYLON.WebXRFeatureName.NEAR_INTERACTION,
        "latest",
        { xrInput: xrHelperInstance.input }
      );
      console.log("Near Interaction (Grab) berhasil diaktifkan");
    } catch (e) {
      console.warn("Gagal mengaktifkan Near Interaction:", e);
    }

    // Mengaktifkan kembali raycaster (laser & titik kursor) secara visual
    // agar user bisa berinteraksi dengan panel GUI dan tombol dari jauh
    if (xrHelperInstance.pointerSelection) {
      xrHelperInstance.pointerSelection.displayLaserPointer = true;
      xrHelperInstance.pointerSelection.displaySelectionMesh = true;
    }

    // Buat reticle sekali pakai (Teleport Target Indicator)
    let reticle = scene.getMeshByName("teleport_reticle_hand");
    if (!reticle) {
      reticle = BABYLON.MeshBuilder.CreateDisc("teleport_reticle_hand", { radius: 0.4, tessellation: 32 }, scene);
      reticle.rotation.x = Math.PI / 2;
      reticle.isPickable = false;
      const mat = new BABYLON.StandardMaterial("handTeleMat", scene);
      mat.alpha = 0.9;
      mat.diffuseColor = new BABYLON.Color3(0.0, 1.0, 0.5);
      mat.emissiveColor = new BABYLON.Color3(0.0, 0.8, 0.2);
      mat.disableLighting = true;
      mat.zOffset = -2; // Render di atas lantai
      reticle.material = mat;
      reticle.isVisible = false;
    }

    let isAimingTeleport = false;
    let lastValidPoint = null;

    // Gunakan Native WebXR Session Events untuk deteksi Pinch (Select)
    const session = xrHelperInstance.baseExperience.sessionManager.session;
    if (session) {
      session.addEventListener("selectstart", (event) => {
        if (event.inputSource && event.inputSource.handedness === "left") {
          isAimingTeleport = true;
          console.log("Tangan kiri mulai pinch (aiming teleport)");
        }
      });

      session.addEventListener("selectend", (event) => {
        if (event.inputSource && event.inputSource.handedness === "left") {
          isAimingTeleport = false;
          console.log("Tangan kiri lepas pinch (execute teleport)");
          if (lastValidPoint) {
            performXRTeleportTo(lastValidPoint, xrHelperInstance);
            reticle.isVisible = false;
            lastValidPoint = null;
          }
        }
      });
    } else {
      console.warn("WebXR Session belum aktif, event pinch native tidak bisa didaftarkan.");
    }

    // Render Loop untuk raycast dan visual reticle
    scene.onBeforeRenderObservable.add(() => {
      // Cari input controller tangan kiri untuk teleport
      const leftController = xrHelperInstance.input.controllers.find(
        c => c.inputSource && c.inputSource.handedness === "left"
      );

      // Secara agresif sembunyikan laser pointer bawaan tiap frame untuk SEMUA tangan
      xrHelperInstance.input.controllers.forEach((c) => {
        if (xrHelperInstance.pointerSelection) {
          try {
            const laser = xrHelperInstance.pointerSelection.getLaserPointer(c);
            if (laser) {
              laser.isVisible = false;
              laser.visibility = 0;
            }
            // Sembunyikan juga titik kursor bawaan (selection mesh) di ujung laser
            const selectionMesh = xrHelperInstance.pointerSelection.getSelectionMesh(c);
            if (selectionMesh) {
              selectionMesh.isVisible = false;
              selectionMesh.visibility = 0;
            }
          } catch (e) { }
        }
      });

      if (!isAimingTeleport || !leftController) {
        reticle.isVisible = false;
        lastValidPoint = null;
        return;
      }

      const pointer = leftController.pointer || leftController.grip;
      if (!pointer) return;

      const origin = pointer.getAbsolutePosition ? pointer.getAbsolutePosition() : pointer.position;

      // Arah raycast: Sedikit ke depan (sumbu Z dari pointer) tapi lebih dominan menukik ke bawah (lantai)
      let forward = pointer.forward;
      if (!forward && pointer.getDirection) forward = pointer.getDirection(BABYLON.Axis.Z);
      if (!forward) forward = new BABYLON.Vector3(0, 0, 1);

      let dir = forward.clone().normalize();
      dir.y -= 1.0; // Paksa menukik curam ke bawah
      dir.normalize();

      const ray = new BABYLON.Ray(origin, dir, 20);
      const pick = scene.pickWithRay(ray, (m) => {
        return m.isPickable &&
          m.isVisible &&
          m !== reticle &&
          !m.name.includes("hand") &&
          !m.name.includes("joint");
      });

      if (pick && pick.hit && pick.pickedPoint) {
        reticle.position.copyFrom(pick.pickedPoint);
        reticle.position.y += 0.02; // Angkat sedikit dari lantai
        reticle.isVisible = true;
        lastValidPoint = pick.pickedPoint.clone();
      } else {
        reticle.isVisible = false;
        lastValidPoint = null;
      }
    });

    return true;
  } catch (err) {
    console.warn("Hand tracking teleport gagal:", err);
    return false;
  }
}