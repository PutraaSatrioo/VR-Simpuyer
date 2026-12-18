// Centralized Game State to replace `window.*` globals.

export const GameState = {
    // Water and Handwashing
    waterOn: false,
    isWashing: false,
    washProgress: 0,
    handsInArea: 0,
    
    // UI Elements
    washBar: null,
    recipePanel1: null,
    recipePanel2: null,
    hintPanel: null,
    timeText: null,
    usernameText: null,

    // Game Objects
    mortarCollider: null,
    timbangan: null,
    scaleText: null,
    kertasMesh: null,
    kertasCollider: null,
    obatMini: null,
    airStreamMeshes: [],
    
    // VR / XR
    xrHelper: null,
    
    // Player Info
    playerUsername: "Guest",
    
    // Logic States
    mortarCount: 0,
    crushCount: 0,
    bubuk2InMortar: false,
    pillsCount: 0,
    bubuk2OnScale: false,
    bubuk2Weight: 1.0,
    
    // Game Flags
    obatMovedToScale: false,
    b1Poured: false
};
