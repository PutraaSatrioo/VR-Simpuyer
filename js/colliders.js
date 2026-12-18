import {scene} from "./scene-setup.js";

export const colliders = [];
export const collMat = new BABYLON.StandardMaterial("coll",scene);
collMat.diffuseColor = new BABYLON.Color3(1,1,1);
collMat.alpha = 0.0; // Sembunyikan collider (sepenuhnya transparan)

export function addColliderBox(name,pos,size){
  const c = BABYLON.MeshBuilder.CreateBox(name,size,scene);
  c.position = pos.clone();
  c.material = collMat;
  c.checkCollisions = true;

  if(scene.isPhysicsEnabled()){
    c.physicsImpostor = new BABYLON.PhysicsImpostor(
      c,BABYLON.PhysicsImpostor.BoxImpostor,{mass:0},scene
    );
  }

  colliders.push(c);
  return c;
}

