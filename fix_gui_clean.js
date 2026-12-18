const fs = require('fs');

const guiContent = fs.readFileSync('c:/Users/dio/Downloads/Simpuyer/js/gui.js', 'utf8');

// Find the last occurrence of 'export function setupUsernameInput()'
const startIndex = guiContent.lastIndexOf('export function setupUsernameInput()');
const beforeSetupUsername = guiContent.substring(0, startIndex);

const cleanEnd = `export function setupUsernameInput() {
    // Buat form input username
    const inputHTML = \`
        <div id="usernameModal" style="
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0,0,0,0.8);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000;
        ">
            <div style="
                background: white;
                padding: 30px;
                border-radius: 10px;
                text-align: center;
                min-width: 300px;
            ">
                <h2>Masukkan Username</h2>
                <input type="text" id="usernameInput" placeholder="Nama Anda" style="
                    padding: 10px;
                    margin: 15px 0;
                    width: 80%;
                    font-size: 16px;
                    border: 2px solid #ccc;
                    border-radius: 5px;
                ">
                <button onclick="setUsername()" style="
                    padding: 10px 20px;
                    background: #4CAF50;
                    color: white;
                    border: none;
                    border-radius: 5px;
                    cursor: pointer;
                    font-size: 16px;
                ">Mulai Game</button>
            </div>
        </div>
    \`;
    
    document.body.insertAdjacentHTML('beforeend', inputHTML);
    
    // Focus ke input
    setTimeout(() => {
        const input = document.getElementById('usernameInput');
        if (input) input.focus();
    }, 100);
}

// Fungsi untuk menyimpan username
function setUsername() {
    const input = document.getElementById('usernameInput');
    const username = input.value.trim() || 'Guest';
    
    // Simpan username ke window
    GameState.playerUsername = username;
    
    // Update teks username di panel jika sudah ada
    if (GameState.usernameText) {
        GameState.usernameText.text = "User: " + username;
    }
    
    // Hapus modal
    const modal = document.getElementById('usernameModal');
    if (modal) modal.remove();
    
    console.log("Username disimpan:", username);
}

GameState.setUsername = setUsername;
window.setUsername = setUsername;

// Support Enter key untuk submit
document.addEventListener('keypress', function(e) {
    if (e.key === 'Enter' && document.getElementById('usernameModal')) {
        setUsername();
    }
});

export function creditPanel() {
    // 1. BUAT PLANE (PAPAN) UNTUK TEMPAT GUI
    const panelPlane = BABYLON.MeshBuilder.CreatePlane("recipePanelPlane", {
        width: 1,
        height: 0.5
    }, scene);

    // Posisikan di atas meja (sekitar x=0.5, y=1.25, z=1.7)
    // Geser ke kanan sedikit (x=2), naik ke y=1.7, z=0.5
    panelPlane.position = new BABYLON.Vector3(-5.6, 1.7, -4);
    // Sedikit miring ke arah user/pusat lab
    panelPlane.rotation.y = Math.PI / -2; 
    panelPlane.rotation.x = 0;
    
    // Pastikan plane tidak memblokir pick untuk objek lain
    panelPlane.isPickable = false;

    // 2. BUAT ADVANCED DYNAMIC TEXTURE (GUI)
    const advancedTexture = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(
        panelPlane,
        panelPlane.width,
        panelPlane.height
    );

    // 3. BUAT CONTAINER UTAMA UNTUK LATAR BELAKANG
    const panelContainer = new BABYLON.GUI.Rectangle("panelContainer");
    panelContainer.width = 1.0;
    panelContainer.height = 1.0;
    panelContainer.cornerRadius = 15;
    panelContainer.color = "white";
    panelContainer.thickness = 6;
    panelContainer.background = "rgba(96, 175, 255, 0.85)"; // Warna biru gelap transparan
    advancedTexture.addControl(panelContainer);

    // 4. JUDUL
    const title = new BABYLON.GUI.TextBlock("recipeTitle");
    title.text = \`CREDIT
    _________________________________________________________________\`;
    title.color = "white";
    title.fontSize = 70;
    title.fontFamily = "'Bebas Neue', sans-serif";
    title.top = "-35%"; // Mengatur posisi teks di 10% dari tinggi panel
    title.left = "0%"; // Mengatur posisi teks di 5% dari lebar panel

    // Jika ingin aligntment lebih manual
    title.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
    title.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
    title.paddingTop = 0.1;
    panelContainer.addControl(title);

    // 5. ISI RESEP
    const recipeText = new BABYLON.GUI.TextBlock("recipeBody");
    recipeText.text = \`
Dibuat oleh: 
Marwah Mahayaidha | Farrel Dio Imansyah | Putra Satrio Situmeang
Syaila Almira | Raphael Pramudya | Amalia 

Pembimbing
Sritrusta Sukaridhoto, S.T., Ph.D | Faris  Saifullah
\`;
    recipeText.color = "white";
    recipeText.fontSize = 40;
    recipeText.fontFamily = "'Bebas Neue', sans-serif";
    recipeText.top = "10%";
    recipeText.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_CENTER;
    recipeText.textVerticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
    recipeText.paddingTop = "15%";
    recipeText.paddingLeft = "0%";
    recipeText.lineSpacing = 0.15;
    panelContainer.addControl(recipeText);

    console.log("Panel Resep Obat dipasang.");

    GameState.recipePanel = panelPlane; // Simpan referensi jika diperlukan
}
`;

fs.writeFileSync('c:/Users/dio/Downloads/Simpuyer/js/gui.js', beforeSetupUsername + cleanEnd);
console.log('Fixed GUI JS');
