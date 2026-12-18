const fs = require('fs');

function replaceWindow(str) {
    return str.replace(/window\.(\w+)/g, (match, p1) => {
        const keep = ['addEventListener', 'removeEventListener', 'innerWidth', 'innerHeight', 'location', 'document', 'setTimeout', 'clearTimeout'];
        if (keep.includes(p1)) return match;
        return 'GameState.' + p1;
    });
}

function processFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    if (!content.includes('import { GameState } from')) {
        content = 'import { GameState } from "./state.js";\n' + content;
    }
    content = replaceWindow(content);
    fs.writeFileSync(filePath, content);
    console.log('Processed', filePath);
}

processFile('c:/Users/dio/Downloads/Simpuyer/js/main.js');
processFile('c:/Users/dio/Downloads/Simpuyer/js/player.js');
// processFile('c:/Users/dio/Downloads/Simpuyer/js/walk.js'); // check if it uses window first
