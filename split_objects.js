const fs = require('fs');

let obj = fs.readFileSync('c:/Users/dio/Downloads/Simpuyer/js/objects.js', 'utf8');

// The UI functions start around line 1220.
const uiStart = obj.indexOf('export function setupRecipePanel');
if (uiStart === -1) {
    console.error('Could not find setupRecipePanel');
    process.exit(1);
}

const objParts = obj.substring(0, uiStart);
const guiParts = obj.substring(uiStart);

function replaceWindow(str) {
    return str.replace(/window\.(\w+)/g, (match, p1) => {
        const keep = ['addEventListener', 'removeEventListener', 'innerWidth', 'innerHeight', 'location', 'document', 'setTimeout', 'clearTimeout'];
        if (keep.includes(p1)) return match;
        return 'GameState.' + p1;
    });
}

const objFinal = 'import { GameState } from "./state.js";\nimport * as GUI from "./gui.js";\n' + replaceWindow(objParts) + '\n\n// Initialize GUI\nGUI.setupRecipePanel();\nGUI.setupRecipePanel1();\nGUI.setupHintPanelWithBounds();\nGUI.setupUsernameInput();\nGUI.creditPanel();\n';

const guiFinal = 'import { scene } from "./scene-setup.js";\nimport { GameState } from "./state.js";\n\n' + replaceWindow(guiParts);

fs.writeFileSync('c:/Users/dio/Downloads/Simpuyer/js/objects.js', objFinal);
fs.writeFileSync('c:/Users/dio/Downloads/Simpuyer/js/gui.js', guiFinal);
console.log('Split objects.js into objects.js and gui.js');
