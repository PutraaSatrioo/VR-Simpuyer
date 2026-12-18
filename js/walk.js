// walk.js (ganti fungsi setupDesktopMovement / controller-movement terkait)
import { scene } from "./scene-setup.js";
import { camera, xrHelper } from "./player.js";

export function setupDesktopMovement() {
  if (!camera) return;

  const WALK = 0.3;
  const RUN  = 0.5;

  // Pastikan WASD hanya aktif saat NOT in XR
  const inXR = xrHelper && xrHelper.baseExperience && xrHelper.baseExperience.state === BABYLON.WebXRState.IN_XR;
  if (inXR) {
    // jangan attach keyboard controls saat sedang di XR
    camera.speed = 0;
    return;
  }

  camera.speed = WALK;

  // clear existing keys to avoid duplicate pushes
  camera.keysUp.length = 0;
  camera.keysDown.length = 0;
  camera.keysLeft.length = 0;
  camera.keysRight.length = 0;

  camera.keysUp.push(87);   // W
  camera.keysDown.push(83); // S
  camera.keysLeft.push(65); // A
  camera.keysRight.push(68);// D

  // SHIFT to run
  const handler = (k) => {
    if (k.type === BABYLON.KeyboardEventTypes.KEYDOWN && k.event.key === "Shift") camera.speed = RUN;
    if (k.type === BABYLON.KeyboardEventTypes.KEYUP   && k.event.key === "Shift") camera.speed = WALK;
  };
  scene.onKeyboardObservable.add(handler);

  // kalau xrHelper ada, dengarkan transisi state untuk menonaktifkan/aktifkan desktop keys
  if (xrHelper && xrHelper.baseExperience) {
    xrHelper.baseExperience.onStateChangedObservable.add((state) => {
      if (state === BABYLON.WebXRState.IN_XR) {
        // disable desktop movement while in XR
        camera.keysUp.length = 0;
        camera.keysDown.length = 0;
        camera.keysLeft.length = 0;
        camera.keysRight.length = 0;
        camera.speed = 0;
      } else if (state === BABYLON.WebXRState.EXITING_XR || state === BABYLON.WebXRState.NOT_IN_XR) {
        // re-enable WASD
        camera.keysUp.push(87);
        camera.keysDown.push(83);
        camera.keysLeft.push(65);
        camera.keysRight.push(68);
        camera.speed = WALK;
      }
    });
  }
}
export function setupControllerTeleportationFallback(xrHelper) {
  return; // Dinonaktifkan: teleport khusus untuk hand tracking, kontroler khusus untuk jalan
  if (!xrHelper || !xrHelper.input) return;
  const scene = xrHelper.scene;

  // simpan reticle/target visual, buat satu jika belum ada
  let teleportReticle = scene.getMeshByName("teleportReticle");
  if (!teleportReticle) {
    teleportReticle = BABYLON.MeshBuilder.CreateDisc("teleportReticle", { radius: 0.25 }, scene);
    teleportReticle.rotation.x = Math.PI / 2;
    teleportReticle.isVisible = false;
    teleportReticle.material = new BABYLON.StandardMaterial("teleMat", scene);
    teleportReticle.material.alpha = 0.6;
  }

  xrHelper.input.onControllerAddedObservable.add((xrInput) => {
    // Hanya izinkan teleport di controller kanan
    if (xrInput.inputSource && xrInput.inputSource.handedness !== "right") {
      return;
    }
    // gunakan pointer (ray) dari controller
    const pointer = xrInput.pointer; // pointer memiliki position/direction
    if (!pointer) return;

    let active = false;

    // tombol trigger/primary press: beberapa controller expose components, fallback ke input.gamepad
    const updateRay = () => {
      if (!active) return;
      // buat ray dari pointer
      const origin = pointer.position || pointer.getAbsolutePosition?.();
      const forward = pointer.forward || pointer.getForwardRay?.()?.direction;
      if (!origin || !forward) return;

      const ray = new BABYLON.Ray(origin, forward, 50);
      const pick = scene.pickWithRay(ray, (m) => m.isPickable && m.name !== pointer.name);

      if (pick && pick.hit) {
        teleportReticle.position.copyFrom(pick.pickedPoint);
        teleportReticle.isVisible = true;
      } else {
        teleportReticle.isVisible = false;
      }
    };

    // detect button press/release — prefer motionController component if available
    xrInput.onControllerStateChangedObservable.add(() => {
      // if motionController exists, listen to components e.g., trigger
      if (xrInput.motionController) {
        const mc = xrInput.motionController;
        const triggerComp = Object.values(mc.components).find(c => /trigger|squeeze|select/i.test(c.type || c.id || ""));
        if (triggerComp) {
          triggerComp.onButtonStateChangedObservable.add(() => {
            const pressed = triggerComp.pressed;
            if (pressed) {
              active = true;
              scene.onBeforeRenderObservable.add(updateRay);
            } else {
              // release -> perform teleport if reticle visible
              active = false;
              scene.onBeforeRenderObservable.removeCallback(updateRay);
              if (teleportReticle.isVisible) {
                // pindahkan kamera / xr camera parent
                const xrCamera = xrHelper.baseExperience.camera;
                if (xrCamera) {
                  const targetNode = xrCamera.rootMesh || xrCamera;
                  const height = targetNode.position.y; // pertahankan tinggi kepala
                  targetNode.position.set(teleportReticle.position.x, height, teleportReticle.position.z);
                  // dispatch event untuk efek
                  window.dispatchEvent(new CustomEvent("webxr-teleport", { detail: { position: teleportReticle.position } }));
                }
              }
              teleportReticle.isVisible = false;
            }
          });
        }
      } else {
        // fallback: gamepad buttons
        const gp = xrInput.gamepad;
        if (!gp) return;
        // gunakan button[0] sebagai trigger
        const checkButtons = () => {
          const pressed = gp.buttons[0]?.pressed;
          if (pressed && !active) {
            active = true;
            scene.onBeforeRenderObservable.add(updateRay);
          } else if (!pressed && active) {
            // release
            active = false;
            scene.onBeforeRenderObservable.removeCallback(updateRay);
            if (teleportReticle.isVisible) {
              const xrCamera = xrHelper.baseExperience.camera;
              if (xrCamera) {
                const targetNode = xrCamera.rootMesh || xrCamera;
                const height = targetNode.position.y;
                targetNode.position.set(teleportReticle.position.x, height, teleportReticle.position.z);
                window.dispatchEvent(new CustomEvent("webxr-teleport", { detail: { position: teleportReticle.position } }));
              }
            }
            teleportReticle.isVisible = false;
          }
        };
        // poll tiap frame
        scene.onBeforeRenderObservable.add(checkButtons);
      }
    });
  });
}
export function setupVRMovement(xrHelperInstance) {
  const xr = xrHelperInstance || xrHelper;
  if (!xr || !xr.baseExperience) {
    console.warn("setupVRMovement: xrHelper tidak tersedia.");
    return;
  }

  const MOVE_SPEED = 0.03; // kecepatan jalan per frame
  // Cek apakah device adalah Quest 3 dari User Agent browser
  const isQuest3 = navigator.userAgent.toLowerCase().includes("quest 3");
  
  // UBAH ANGKA INI UNTUK MENYESUAIKAN TINGGI VR
  // Quest 2 sebelumnya pakai -0.6. Untuk Quest 3 kita buat lebih rendah (misalnya -1.2 atau -1.0)
  const VR_HEIGHT_OFFSET = isQuest3 ? -1.2 : -0.6; 

  xr.baseExperience.onStateChangedObservable.add((state) => {
    if (state === BABYLON.WebXRState.IN_XR) {
      console.log("VR Thumbstick locomotion aktif.");

      // Set ketinggian VR saat masuk
      const xrCam = xr.baseExperience.camera;
      if (xrCam && xrCam.rootMesh) {
        // Atur ketinggian kamera XR (biasanya 0 karena local-floor memakai tracking headset)
        // Ditambah offset jika kamu merasa masih terlalu tinggi
        xrCam.rootMesh.position.y = VR_HEIGHT_OFFSET;
      }

      // Daftarkan update tiap frame untuk baca thumbstick
      scene.onBeforeRenderObservable.add(() => {
        if (!xr.input) return;

        const xrCam = xr.baseExperience.camera;
        if (!xrCam) return;

        // Cari root yang bisa dipindahkan
        const root = xrCam.rootMesh || xrCam;

        xr.input.controllers.forEach((controller) => {
          // Gunakan thumbstick tangan KIRI untuk bergerak
          if (!controller.inputSource || controller.inputSource.handedness !== "left") return;

          const motionController = controller.motionController;
          if (!motionController) return;

          // Cari komponen thumbstick / touchpad
          const thumbstick = motionController.getComponent("xr-standard-thumbstick")
            || motionController.getComponent("thumbstick")
            || Object.values(motionController.components || {}).find(
              (c) => /thumbstick|touchpad|trackpad/i.test(c.type || c.id || "")
            );

          if (!thumbstick || !thumbstick.axes) return;

          const axisX = thumbstick.axes.x || 0; // kiri-kanan
          const axisY = -(thumbstick.axes.y || 0); // INVERT sumbu Y (depan-belakang) agar dorong ke depan = maju

          // Terapkan deadzone
          const DEADZONE = 0.1;
          if (Math.abs(axisX) < DEADZONE && Math.abs(axisY) < DEADZONE) return;

          // Hitung arah berdasarkan rotasi kamera (arah pandang headset)
          // Forward = arah Z negatif lokal kamera di world space
          const forward = xrCam.getDirection(BABYLON.Axis.Z);
          const right = xrCam.getDirection(BABYLON.Axis.X);

          // Hanya gerak di bidang horizontal (XZ), abaikan komponen Y
          forward.y = 0;
          forward.normalize();
          right.y = 0;
          right.normalize();

          // Hitung perpindahan: forward * axisY (depan) + right * axisX (samping)
          const moveDir = forward.scale(axisY * MOVE_SPEED).add(right.scale(axisX * MOVE_SPEED));

          // Gerakkan root
          root.position.addInPlace(moveDir);
        });
      });
    }
  });
}
