const fs = require('fs');
let gui = fs.readFileSync('c:/Users/dio/Downloads/Simpuyer/js/gui.js', 'utf8');

gui = gui.replace('function setupHintPanelWithBounds', 'export function setupHintPanelWithBounds');
gui = gui.replace('function setupUsernameInput', 'export function setupUsernameInput');

gui = gui.replace('// Panggil fungsi ini di akhir file objects.js (pastikan setelah setup lab)\nsetupRecipePanel();', '');
gui = gui.replace('// Panggil fungsi ini di akhir file objects.js\nsetupRecipePanel1();', '');
gui = gui.replace('setupHintPanelWithBounds();', '');
gui = gui.replace('window.addEventListener(\'load\', function() {\n    setTimeout(setupUsernameInput, 500);\n});', '');
gui = gui.replace('creditPanel();', '');
gui = gui.replace('GameState.setUsername = setUsername;', 'GameState.setUsername = setUsername;\nwindow.setUsername = setUsername;');

fs.writeFileSync('c:/Users/dio/Downloads/Simpuyer/js/gui.js', gui);
console.log('Fixed gui.js');
