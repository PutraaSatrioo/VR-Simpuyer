import { GameState } from "./state.js";

export function safeDispose(mesh, collider) {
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
            try { if (mesh && !mesh.isDisposed()) mesh.dispose(); } catch {}
            try { if (collider && !collider.isDisposed()) collider.dispose(); } catch {}
        }, 30);

    } catch (e) {
        console.warn("safeDispose error:", e);
    }
}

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
