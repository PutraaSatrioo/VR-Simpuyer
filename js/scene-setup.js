// Scene, engine, canvas
export const canvas = document.getElementById("renderCanvas");
export const info = document.getElementById("info");

export const engine = new BABYLON.Engine(canvas, true);
export const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.84,0.89,0.94,1);

// Light
new BABYLON.HemisphericLight("h", new BABYLON.Vector3(0,1,0), scene).intensity = 0.9;
new BABYLON.DirectionalLight("d1", new BABYLON.Vector3(-3,-6,3), scene).intensity = 1.2;
new BABYLON.DirectionalLight("d2", new BABYLON.Vector3(3,-6,-3), scene).intensity = 1.2;
