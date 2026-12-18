import {scene, info} from "./scene-setup.js";

if(window.CANNON){
  scene.enablePhysics(new BABYLON.Vector3(0,-9.8,0),
    new BABYLON.CannonJSPlugin()
  );
  info.textContent = "Physics: ON";
}else{
  info.textContent = "Physics: OFF";
}
