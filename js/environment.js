import { scene } from "./scene-setup.js";
import { collMat } from "./colliders.js";
import { tryImportMesh } from "./loader.js";

// Helper for Wall
function createWallBox(name, pos, w, h, rotY=0) {
    const wall = BABYLON.MeshBuilder.CreateBox(name, {
        width: w,
        height: h,
        depth: 0.1
    }, scene);
    wall.position = pos;
    wall.rotation.y = rotY;
    const m = new BABYLON.StandardMaterial(name+"_m", scene);
    m.diffuseColor = new BABYLON.Color3(0.5, 0.8, 0.8);
    wall.material = m;
    wall.checkCollisions = true;
    return wall;
}

// Helper for Interior Collider
export function createInteriorCollider(name, pos, size) {
    const col = BABYLON.MeshBuilder.CreateBox(name, {
        width: size.x,
        height: size.y,
        depth: size.z
    }, scene);
    col.position = pos;
    col.material = collMat;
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

export function setupRoom() {
    // GROUND
    const ground = BABYLON.MeshBuilder.CreateGround("g",{width:30,height:30},scene);
    ground.checkCollisions = true;
    ground.isPickable = true;
    ground.material = new BABYLON.GridMaterial("grid", scene);
    ground.material.mainColor = new BABYLON.Color3(0.8,0.85,0.9);
    ground.material.lineColor = new BABYLON.Color3(0.6,0.7,0.8);

    if(scene.isPhysicsEnabled()){
      ground.physicsImpostor = new BABYLON.PhysicsImpostor(
        ground,BABYLON.PhysicsImpostor.BoxImpostor,{mass:0},scene);
    }

    // WALLS
    createWallBox("w_back",  new BABYLON.Vector3(0,2.5,-5.8), 30, 5, 0);
    createWallBox("w_front", new BABYLON.Vector3(0,2.5, 5.7), 30, 5, Math.PI);
    createWallBox("w_left",  new BABYLON.Vector3(-5.7,2.5,0),  30, 5, Math.PI/2);
    createWallBox("w_right", new BABYLON.Vector3( 5.7,2.5,0),  30, 5,-Math.PI/2);

    // ROOF
    const roof = BABYLON.MeshBuilder.CreatePlane("roof", { width: 30, height: 30 }, scene);
    roof.position = new BABYLON.Vector3(0, 5.0, 0); 
    roof.rotation.x = Math.PI / 2;
    const roofMat = new BABYLON.StandardMaterial("roofMat", scene);
    roofMat.diffuseColor = new BABYLON.Color3(0.3, 0.3, 0.3);
    roofMat.backFaceCulling = false; 
    roof.material = roofMat;
    if (scene.isPhysicsEnabled()) {
        roof.physicsImpostor = new BABYLON.PhysicsImpostor(
            roof, BABYLON.PhysicsImpostor.BoxImpostor, { mass: 0 }, scene
        );
    }

    // Colliders Meja
    createInteriorCollider("ColMeja1", new BABYLON.Vector3(4.3, 0.3, 5), new BABYLON.Vector3(3.5, 1, 0.7));
    createInteriorCollider("ColMeja2", new BABYLON.Vector3(-5.5, 0.6, -5.3), new BABYLON.Vector3(3.5, 0, 0.7));
    createInteriorCollider("ColMeja3", new BABYLON.Vector3(5.3, 1.5, -4.5), new BABYLON.Vector3(0.7, 2.8, 3.5));
    createInteriorCollider("ColMeja4", new BABYLON.Vector3(-4.5, 0.6, 5.3), new BABYLON.Vector3(3.5, 0, 0.7));
    createInteriorCollider("ColMeja5", new BABYLON.Vector3(-4.7, 0.4, 3.9), new BABYLON.Vector3(0.7, 0, 3.5));
    createInteriorCollider("Lantai", new BABYLON.Vector3(6.7, -0.05, 3.9), new BABYLON.Vector3(30, 0.1, 30));
    
    // Meja Collider tambahan untuk meja utama
    const mejaCollider = BABYLON.MeshBuilder.CreateBox("mejaCollider", {width: 2.5,height: 0.9,depth: 1.7}, scene);
    mejaCollider.position = new BABYLON.Vector3(0.5, .365, 1.75);
    mejaCollider.material = collMat;
    mejaCollider.checkCollisions = true;

    if (scene.isPhysicsEnabled()) {
        mejaCollider.physicsImpostor = new BABYLON.PhysicsImpostor(
            mejaCollider,BABYLON.PhysicsImpostor.BoxImpostor,{ mass: 0 },scene
        );
    }
}

export async function spawnAssetLab() {
    const assetPath = "./Asset/3DAset/";
    
    // 1. KURSI.glb
    await tryImportMesh(assetPath, "KURSI.glb", (res) => {
        const kursi = res.meshes[0];
        kursi.scaling = new BABYLON.Vector3(0.8, 0.8, 0.8); 
        kursi.position = new BABYLON.Vector3(4, 1, -4); 
        kursi.rotation.y = Math.PI / 2; 
        createInteriorCollider("colKursi", new BABYLON.Vector3(4, 1, -4), new BABYLON.Vector3(0.6, 2.8, 0.6));
    });

    // 2. Kulkas.glb
    await tryImportMesh(assetPath, "Kulkas.glb", (res) => {
        const kulkas = res.meshes[0];
        kulkas.scaling = new BABYLON.Vector3(0.3, 0.3, 0.3);
        kulkas.position = new BABYLON.Vector3(5.5, 1.5, 1);
        kulkas.rotation.y = Math.PI;
        createInteriorCollider("colKulkas", new BABYLON.Vector3(5.5, 1.5, 1), new BABYLON.Vector3(1.3, 2.8, 1.3));
    });
    
    await tryImportMesh(assetPath, "LEMARI.glb", (res) => {
        const lemari = res.meshes[0];
        lemari.scaling = new BABYLON.Vector3(0.3, 0.3, 0.3);
        lemari.position = new BABYLON.Vector3(-5.3, 1, -2);
        lemari.rotation.y = Math.PI;
        createInteriorCollider("colLemari", new BABYLON.Vector3(-5.3, 1, -2), new BABYLON.Vector3(1.3, 2.8, 1.3));
    });
    
    // 3 tongsampah
    await tryImportMesh(assetPath, "TONGSAMPAH.glb", (res) => {
        const tong = res.meshes[0];
        tong.scaling = new BABYLON.Vector3(0.15, 0.15, 0.15);
        tong.position = new BABYLON.Vector3(-3.2, 0.4, -5.2);
        tong.rotation.y = Math.PI;
        createInteriorCollider("colTongsampah", new BABYLON.Vector3(-3.2, 0.4, -5.2), new BABYLON.Vector3(0.6, 2.8, 0.6));
    });
    
    await tryImportMesh(assetPath, "RAK.glb", (res) => {
        const rak = res.meshes[0];
        rak.scaling = new BABYLON.Vector3(0.2, 0.2, 0.2);
        rak.position = new BABYLON.Vector3(5.5, 2.5, -4);
        rak.rotation.y = Math.PI;
        createInteriorCollider("colRak", new BABYLON.Vector3(5.5, 2.5, -4), new BABYLON.Vector3(0.6, 2.8, 0.6));
    });
    
    // tongsampah2
    await tryImportMesh(assetPath, "TONGSAMPAH.glb", (res) => {
        const tong = res.meshes[0];
        tong.scaling = new BABYLON.Vector3(0.15, 0.15, 0.15);
        tong.position = new BABYLON.Vector3(-5.3, 0.4, 1.8);
        tong.rotation.y = Math.PI;
        createInteriorCollider("colTongsampah2", new BABYLON.Vector3(-5.3, 0.4, 1.8), new BABYLON.Vector3(0.6, 2.8, 0.6));
    });
    
    // POSTER 1
    const babylonPoster = BABYLON.MeshBuilder.CreatePlane("babylonPoster", {width: 0.9, height: 1.1}, scene);
    babylonPoster.position = new BABYLON.Vector3(2.5, 2.0, -5.7); 
    const posterMat = new BABYLON.StandardMaterial("babylonPosterMat", scene);
    posterMat.diffuseTexture = new BABYLON.Texture("./Asset/2DAset/PARACETAMOL.jpg", scene);
    posterMat.diffuseTexture.vScale = 1; 
    posterMat.diffuseTexture.uScale = -1;
    posterMat.backFaceCulling = false; 
    babylonPoster.material = posterMat;
    
    // POSTER 2
    const newPoster = BABYLON.MeshBuilder.CreatePlane("newPoster", {width: 0.9, height: 1.1}, scene);
    newPoster.position = new BABYLON.Vector3(-5.6, 2.0, 0); 
    newPoster.rotation.y = Math.PI / 2;
    const newPosterMat = new BABYLON.StandardMaterial("newPosterMat", scene);
    newPosterMat.diffuseTexture = new BABYLON.Texture("./Asset/2DAset/CODEIN.jpg", scene);
    newPosterMat.diffuseTexture.uScale = -1; 
    newPosterMat.backFaceCulling = false; 
    newPoster.material = newPosterMat;
    
    // POSTER 3
    const poster3 = BABYLON.MeshBuilder.CreateBox("poster3", {width: 0.9, height: 1.1, depth: 0.05}, scene);
    poster3.position = new BABYLON.Vector3(-2.5, 2.0, -5.6); 
    const posterMat2 = new BABYLON.StandardMaterial("posterMat3", scene);
    posterMat2.diffuseTexture = new BABYLON.Texture("./Asset/2DAset/SL.jpg", scene); 
    posterMat2.diffuseTexture.vScale = -1;
    posterMat2.diffuseTexture.uScale = -1;
    posterMat2.backFaceCulling = false; 
    poster3.material = posterMat2;

    // Meja Utama
    await tryImportMesh(assetPath,"Meja2.glb",(res)=>{
      const meja = res.meshes[0];
      meja.scaling = new BABYLON.Vector3(0.3,0.15,0.15);
      meja.position = new BABYLON.Vector3(-2, 0.7, 1);
    });

    // Main Lab
    await tryImportMesh(assetPath,"MainLab.glb",(res)=>{
      const root = res.meshes[0];
      root.scaling = new BABYLON.Vector3(0.15,0.15,0.15);
    });
}
