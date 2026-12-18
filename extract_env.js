const fs = require('fs');
const obj = fs.readFileSync('c:/Users/dio/Downloads/Simpuyer/js/objects.js', 'utf8');

const startMarker = 'export const ground = BABYLON.MeshBuilder.CreateGround';
const endMarker = '/* ============================================================\n   OBAT KHUSUS';

const startIndex = obj.indexOf(startMarker);
const endIndex = obj.indexOf(endMarker);

if (startIndex === -1 || endIndex === -1) {
    console.error('Could not find markers');
    process.exit(1);
}

const before = obj.substring(0, startIndex);
const after = obj.substring(endIndex);

const newObj = before + '\nimport * as ENV from "./environment.js";\nENV.setupRoom();\nENV.spawnAssetLab();\n\n' + after;

fs.writeFileSync('c:/Users/dio/Downloads/Simpuyer/js/objects.js', newObj);
console.log('Removed environment logic from objects.js');
