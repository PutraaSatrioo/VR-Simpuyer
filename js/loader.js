import {scene} from "./scene-setup.js";

export async function tryImportMesh(path,file,onReady){
  try{
    const res = await BABYLON.SceneLoader.ImportMeshAsync("", path, file, scene);
    if(res.meshes.length>0) onReady(res);
  }catch(e){
    console.log("Load error:", file);
  }
}
