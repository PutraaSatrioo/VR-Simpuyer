// hands/hand-setup.js
import { scene } from "../scene-setup.js"; // Sesuaikan path

// 25 nama sendi WebXR standar yang harus dilacak
const JOINT_NAMES = [
    'wrist', 
    'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip',
    'index-finger-metacarpal', 'index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip',
    'middle-finger-metacarpal', 'middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal', 'middle-finger-tip',
    'ring-finger-metacarpal', 'ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal', 'ring-finger-tip',
    'pinky-finger-metacarpal', 'pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal', 'pinky-finger-tip'
];

/**
 * Membuat mesh (bola) untuk merepresentasikan setiap sendi tangan WebXR.
 * @param {string} side - 'left' atau 'right'
 * @returns {BABYLON.AbstractMesh[]} Array berisi 25 mesh sendi.
 */
export function createJointMeshes(side) {
    const meshes = [];
    
    // Template mesh sendi
    const sphere = BABYLON.MeshBuilder.CreateSphere("jointTemplate", {diameter: 0.015}, scene);
    sphere.isVisible = false; // Sembunyikan template asli
    
    const mat = new BABYLON.StandardMaterial("jointMat", scene);
    mat.diffuseColor = side === 'left' ? BABYLON.Color3.Blue() : BABYLON.Color3.Red();
    mat.alpha = 0.8; 

    // Kloning template dan beri nama untuk setiap sendi
    for (const name of JOINT_NAMES) {
        const jointMesh = sphere.clone(`${side}-${name}-mesh`);
        jointMesh.material = mat;
        jointMesh.isVisible = true; 
        meshes.push(jointMesh);
    }
    
    // Buang template setelah selesai
    sphere.dispose();
    
    return meshes;
}