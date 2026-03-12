// =====================================================================
// 1. CONFIGURAÇÃO E CONEXÃO
// =====================================================================
const firebaseConfig = {
    apiKey: "AIzaSyBKTsevzWDMK1Ri81eL4AwObJ9zRPcB7LY",
    authDomain: "central-mipal.firebaseapp.com",
    projectId: "central-mipal",
    storageBucket: "central-mipal.firebasestorage.app",
    messagingSenderId: "890396396324",
    appId: "1:890396396324:web:38499cbcf10f84e82341b1"
};

firebase.initializeApp(firebaseConfig);
const bancoDeDados = firebase.firestore();

let allCards = [];
let currentFolderId = null; // Controla se estamos na "Biblioteca" ou no Início

// =====================================================================
// 2. MOTOR DE CARTÕES (DASHBOARD)
// =====================================================================

// Escuta o banco em tempo real e garante que o ID do Firebase seja usado
bancoDeDados.collection("cartoes_menu").onSnapshot((snapshot) => {
    allCards = [];
    snapshot.forEach((doc) => {
        const data = doc.data();
        // Força o ID do documento para dentro do objeto, para a edição não falhar
        allCards.push({ id: doc.id, ...data });
    });
    renderCards(currentFolderId);
});

function renderCards(folderId) {
    currentFolderId = folderId;
    const container = document.getElementById('dashboard-content');
    if (!container) return;
    container.innerHTML = "";

    // Filtra os cartões: se folderId é null, mostra a home. Se não, mostra o que está dentro da pasta.
    const filteredCards = allCards.filter(c => c.parentId === folderId);

    if (folderId === null) {
        // RENDERIZAÇÃO DA HOME (SEÇÕES)
        renderSection(container, 'Ferramentas de Produção', 'tools');
        renderSection(container, 'Nuvem & Arquivos', 'cloud');
    } else {
        // RENDERIZAÇÃO DENTRO DE UMA PASTA (EX: BIBLIOTECA)
        const folder = allCards.find(c => c.id === folderId);
        const title = folder ? folder.title : "Pasta";
        
        const header = document.createElement('div');
        header.className = 'section-title';
        header.innerHTML = `<span>${title}</span> <button class="btn-back-menu" onclick="goUpFolder()">← Voltar</button>`;
        container.appendChild(header);

        const grid = document.createElement('div');
        grid.className = 'apps-grid';
        filteredCards.forEach(card => grid.appendChild(createCardElement(card)));
        grid.appendChild(createAddButton(folder ? folder.section : 'tools'));
        container.appendChild(grid);
    }
}

function renderSection(container, title, sectionName) {
    const divTitle = document.createElement('div');
    divTitle.className = 'section-title';
    divTitle.innerText = title;
    container.appendChild(divTitle);

    const grid = document.createElement('div');
    grid.className = 'apps-grid';
    const sectionCards = allCards.filter(c => c.parentId === null && c.section === sectionName);
    sectionCards.forEach(card => grid.appendChild(createCardElement(card)));
    grid.appendChild(createAddButton(sectionName));
    container.appendChild(grid);
}

function createCardElement(card) {
    const el = document.createElement('div');
    el.className = 'app-card';
    const iconHtml = card.iconType === 'url' ? `<img src="${card.icon}">` : `<svg class="icon-svg">${card.icon}</svg>`;
    
    el.innerHTML = `
        <div class="edit-card-trigger" onclick="event.stopPropagation(); openEditModal('${card.id}')">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
        </div>
        <div class="icon-area">${iconHtml}</div>
        <div class="app-title">${card.title}</div>
        <div class="app-desc">${card.desc}</div>
        <div class="app-footer">${card.type === 'folder' ? 'ACESSAR PASTA →' : 'ABRIR →'}</div>
    `;
    el.onclick = () => executeCardAction(card);
    return el;
}

function createAddButton(section) {
    const btn = document.createElement('div');
    btn.className = 'app-card add-new';
    btn.innerHTML = '<div class="plus-icon">+</div><div style="font-size:12px; font-weight:bold;">Novo Cartão</div>';
    btn.onclick = () => openCreateModal(section);
    return btn;
}

function executeCardAction(card) {
    if (card.type === 'folder') renderCards(card.id);
    else if (card.type === 'view') navigateTo(card.target);
    // O segredo está aqui: o '_blank' força o navegador a SEMPRE abrir uma aba nova zerada!
    else if (card.type === 'link') window.open(card.target, 'aba_' + card.id);
    else if (card.type === 'app') openAppModal(card.target, card.title);
}

function goUpFolder() {
    const current = allCards.find(c => c.id === currentFolderId);
    renderCards(current && current.parentId ? current.parentId : null);
}

// =====================================================================
// 3. GESTÃO DOS MODAIS (CRIAR E EDITAR)
// =====================================================================

function openCreateModal(section) {
    document.getElementById('modal-card-title').innerText = "Novo Cartão";
    document.getElementById('edit-card-id').value = ""; // Vazio = Criar novo
    document.getElementById('edit-card-section').value = section;
    document.getElementById('edit-title').value = "";
    document.getElementById('edit-desc').value = "";
    document.getElementById('edit-target').value = "";
    document.getElementById('edit-svg-code').value = "";
    document.querySelector('.btn-delete').style.display = 'none';
    document.getElementById('card-edit-modal').style.display = 'flex';
}

function openEditModal(cardId) {
    const card = allCards.find(c => c.id === cardId);
    if (!card) return alert("Erro: Cartão não encontrado no sistema.");

    document.getElementById('modal-card-title').innerText = "Editar Cartão";
    document.getElementById('edit-card-id').value = card.id;
    document.getElementById('edit-card-section').value = card.section || "tools";
    document.getElementById('edit-title').value = card.title;
    document.getElementById('edit-desc').value = card.desc;
    document.getElementById('edit-action').value = card.type;
    document.getElementById('edit-target').value = card.target;
    
    if (card.iconType === 'url') {
        document.getElementById('edit-icon-type').value = 'url';
        document.getElementById('edit-img-url').value = card.icon;
    } else {
        document.getElementById('edit-icon-type').value = 'svg';
        document.getElementById('edit-svg-code').value = card.icon;
    }

    toggleIconInput();
    document.querySelector('.btn-delete').style.display = 'block';
    document.getElementById('card-edit-modal').style.display = 'flex';
}

function closeCardModal() { document.getElementById('card-edit-modal').style.display = 'none'; }

async function saveCardData() {
    const id = document.getElementById('edit-card-id').value;
    const section = document.getElementById('edit-card-section').value;
    const title = document.getElementById('edit-title').value;
    const desc = document.getElementById('edit-desc').value;
    const type = document.getElementById('edit-action').value;
    const target = document.getElementById('edit-target').value;
    const iconType = document.getElementById('edit-icon-type').value;
    const icon = iconType === 'svg' ? document.getElementById('edit-svg-code').value : document.getElementById('edit-img-url').value;

    if (!title) return alert("O título é obrigatório!");

    const dados = {
        title, desc, type, target, icon, iconType, section,
        parentId: currentFolderId, // Se estivermos na Biblioteca, o parentId será o ID dela
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    try {
        if (id) {
            await bancoDeDados.collection("cartoes_menu").doc(id).update(dados);
        } else {
            await bancoDeDados.collection("cartoes_menu").add(dados);
        }
        closeCardModal();
        alert("✅ Salvo com sucesso!");
    } catch (e) { alert("Erro ao salvar: " + e.message); }
}

async function deleteCurrentCard() {
    const id = document.getElementById('edit-card-id').value;
    if (id && confirm("Deseja excluir este cartão?")) {
        await bancoDeDados.collection("cartoes_menu").doc(id).delete();
        closeCardModal();
    }
}

function toggleIconInput() {
    const type = document.getElementById('edit-icon-type').value;
    document.getElementById('edit-svg-code').style.display = type === 'svg' ? 'block' : 'none';
    document.getElementById('edit-img-url').style.display = type === 'url' ? 'block' : 'none';
}

function toggleCardInputs() {} // Mantido para compatibilidade

// =====================================================================
// 4. FUNÇÕES GERAIS DE UI (TELAS, ABAS E IMAGENS)
// =====================================================================

function navigateTo(id) {
    document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
    const target = document.getElementById(id);
    if (target) target.classList.add('active');
}

function openTab(id) {
    document.querySelectorAll('.tab-content, .tab-btn').forEach(el => el.classList.remove('active'));
    const tabContent = document.getElementById('tab-' + id);
    if(tabContent) tabContent.classList.add('active');
    
    const btn = document.querySelector(`[onclick="openTab('${id}')"]`);
    if(btn) btn.classList.add('active');
}

function enterSystem() { 
    document.getElementById('login-screen').style.display = 'none'; 
}

// --- AS FUNÇÕES QUE EU TINHA "CORTADO" SEM QUERER VOLTARAM ---
function toggleDarkMode() { 
    document.body.setAttribute('data-theme', document.body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); 
}

function openDrivePopup() { 
    window.open(driveFolderLink,'MipalDrive',`width=1000,height=700,top=${(screen.height-700)/2},left=${(screen.width-1000)/2}`); 
}

function closeDrive() { 
    document.getElementById('drive-modal').classList.remove('open'); 
    document.getElementById('drive-iframe').src="about:blank"; 
}

function openAppModal(url, title) {
    document.getElementById('app-modal-title').innerText = title;
    document.getElementById('app-iframe').src = url;
    document.getElementById('app-modal').classList.add('open');
}

function closeAppModal() {
    document.getElementById('app-modal').classList.remove('open');
    document.getElementById('app-iframe').src = "";
}
// -------------------------------------------------------------

function showFloat(url, event) {
    const float = document.getElementById('float-preview');
    const img = document.getElementById('float-img');
    if(!url || !float || !img) return;

    let urlFinal = url;
    if (url.includes("drive.google.com/file/d/")) {
        const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
        if (match && match[1]) {
           urlFinal = `https://drive.google.com/thumbnail?id=${match[1]}&sz=w800`;
        }
    }

    img.src = urlFinal;
    float.style.display = 'block';
    moveFloat(event);
}

function moveFloat(event) {
  
}

function hideFloat() {
    const float = document.getElementById('float-preview');
    if(float) float.style.display = 'none';
}
// =====================================================================
// 5. MOTOR FIREBASE PLANILHAS (Importação, Cabeçalhos e Filtros)
// =====================================================================

function triggerImport(target) {
    importarCSV(target);
}

// 1. CARREGAR TABELA E CRIAR CABEÇALHOS
async function carregarPlanilhaFirebase(docId, tableId, footerId) {
    const tbody = document.getElementById(tableId);
    const footer = document.getElementById(footerId);
    if(!tbody) return;

    try {
        if(footer) footer.innerText = "Buscando dados na nuvem...";
        
        const doc = await bancoDeDados.collection('planilhas').doc(docId).get();
        
        if(!doc.exists) {
            tbody.innerHTML = "";
            let btnTarget = (docId === 'galvanizado' || docId === 'aluminio') ? 'chapas' : docId;
            if(footer) footer.innerHTML = `Vazio. <button onclick="triggerImport('${btnTarget}')" style="padding:4px 8px; cursor:pointer; background:#1B2657; color:white; border:none; border-radius:4px; font-weight:bold;">📥 Importar CSV</button>`;
            return;
        }

        const data = doc.data();
        const headers = data.headers || [];
        const rows = data.rows || []; 

        // --- MÁGICA 1: RECRIANDO OS CABEÇALHOS COM BOTÃO DE FILTRO ---
        const table = tbody.parentElement;
        let thead = table.querySelector('thead');
        if(thead) thead.remove();
        thead = document.createElement('thead');
        let trHead = document.createElement('tr');
        
        let domColIndex = 0; // Controla qual coluna estamos clicando
        headers.forEach(h => {
            if (h.toLowerCase() === 'tipo') return; // Oculta a coluna "tipo" das chapas

            let th = document.createElement('th');
            if(h.toLowerCase().includes('imagem') || h.toLowerCase().includes('img') || h.toLowerCase().includes('link')) {
                th.innerHTML = `IMG`;
            } else {
                let currentIndex = domColIndex;
                // Coloca o nome da coluna e uma setinha indicando que é clicável
                th.innerHTML = `${h.toUpperCase()} <span style="font-size:11px; opacity:0.5; margin-left:4px;">↕</span>`;
                th.style.cursor = "pointer";
                th.title = "Clique para organizar esta coluna";
                th.onclick = () => sortTable(tableId, currentIndex); // Ativa o filtro!
            }
            trHead.appendChild(th);
            domColIndex++;
        });
        thead.appendChild(trHead);
        table.insertBefore(thead, tbody);

        // --- MÁGICA 2: PREENCHENDO AS PEÇAS ---
        tbody.innerHTML = "";
        rows.forEach(rowObj => {
            let tr = "<tr>";
            let imgUrl = "";
            
            headers.forEach(h => {
                let val = rowObj[h] || "";
                
                if(h.toLowerCase().includes('imagem') || h.toLowerCase().includes('img') || h.toLowerCase().includes('link')) {
                    imgUrl = val;
                } else if (h.toLowerCase() !== 'tipo') { 
                    tr += `<td>${val}</td>`;
                }
            });

            if(imgUrl && imgUrl.length > 5) {
                tr += `<td>
                        <div class="icon-preview" 
                             onmouseenter="showFloat('${imgUrl}', event)" 
                             onmousemove="moveFloat(event)" 
                             onmouseleave="hideFloat()"
                             onclick="window.open('${imgUrl}', '_blank')"
                             title="Clique para ampliar">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                        </div>
                       </td>`;
            } else {
                tr += `<td>-</td>`;
            }
            tr += "</tr>";
            tbody.innerHTML += tr;
        });

        let btnTarget = (docId === 'galvanizado' || docId === 'aluminio') ? 'chapas' : docId;
        if(footer) footer.innerHTML = `Total: ${rows.length} itens | <button onclick="triggerImport('${btnTarget}')" style="margin-left:10px; padding:3px 8px; cursor:pointer; background:transparent; border:1px solid #666; color:inherit; border-radius:3px; font-size:11px;">🔄 Atualizar Dados</button>`;

    } catch (e) {
        console.error("Erro Firebase:", e);
        if(footer) footer.innerText = "Erro ao carregar do banco de dados.";
    }
}

// --- MÁGICA 3: A FUNÇÃO DE ORDENAR/FILTRAR ---
function sortTable(tbodyId, colIndex) {
    const tbody = document.getElementById(tbodyId);
    const rows = Array.from(tbody.querySelectorAll('tr'));
    
    // Descobre se já está organizado para inverter a ordem (A-Z ou Z-A)
    const isAscending = tbody.getAttribute('data-sort-dir') === 'asc';
    const direction = isAscending ? -1 : 1;
    tbody.setAttribute('data-sort-dir', isAscending ? 'desc' : 'asc');

    rows.sort((a, b) => {
        const aText = a.children[colIndex].innerText.trim();
        const bText = b.children[colIndex].innerText.trim();
        
        // Tenta ordenar como número primeiro (ex: medidas, códigos)
        const aNum = parseFloat(aText.replace(',', '.'));
        const bNum = parseFloat(bText.replace(',', '.'));
        
        if (!isNaN(aNum) && !isNaN(bNum)) {
            return (aNum - bNum) * direction;
        }
        // Se não for número, ordena como texto (A-Z)
        return aText.localeCompare(bText) * direction;
    });

    // Remonta a tabela organizada
    tbody.innerHTML = '';
    rows.forEach(row => tbody.appendChild(row));
}

// 4. IMPORTAR CSV (Mantido Blindado contra erros de Coluna)
function importarCSV(docId) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv';
    
    input.onchange = e => {
        const file = e.target.files[0];
        if(!file) return;

        const reader = new FileReader();
        reader.onload = async (evento) => {
            const text = evento.target.result;
            const lines = text.split(/\r?\n/).map(r => r.trim()).filter(r => r);
            if(lines.length < 2) return alert("O CSV está vazio ou só tem o cabeçalho!");

            const separador = lines[0].includes(';') ? ';' : ',';
            const regex = new RegExp(`${separador}(?=(?:(?:[^"]*"){2})*[^"]*$)`);
            
            const headers = lines[0].split(regex).map(h => h.replace(/"/g, '').trim().toLowerCase());
            const rows = [];
            
            for(let i=1; i<lines.length; i++){
                const cols = lines[i].split(regex).map(c => c.replace(/"/g, '').trim());
                let fichaDaPeca = {};
                headers.forEach((h, index) => {
                    if (h && h.trim() !== "") {
                        fichaDaPeca[h] = cols[index] || "";
                    }
                });
                if(Object.keys(fichaDaPeca).length > 0) {
                    rows.push(fichaDaPeca); 
                }
            }

            try {
                if (docId === 'chapas') {
                    const galv = rows.filter(d => d.tipo && d.tipo.toUpperCase().includes('GALV'));
                    const alum = rows.filter(d => d.tipo && d.tipo.toUpperCase().includes('ALUM'));
                    
                    await bancoDeDados.collection('planilhas').doc('galvanizado').set({ headers: Object.keys(galv[0] || {}), rows: galv });
                    await bancoDeDados.collection('planilhas').doc('aluminio').set({ headers: Object.keys(alum[0] || {}), rows: alum });
                    
                    alert("✅ Chapas importadas e separadas (Galvanizado e Alumínio) com sucesso!");
                    carregarPlanilhaFirebase('galvanizado', 'tbody-galv', 'footer-galv');
                    carregarPlanilhaFirebase('aluminio', 'tbody-alum', 'footer-alum');
                } else {
                    await bancoDeDados.collection('planilhas').doc(docId).set({
                        headers: headers.filter(h => h.trim() !== ""),
                        rows: rows
                    });
                    alert("✅ Dados salvos na nuvem do Firebase com sucesso!");
                    
                    if(docId === 'plugs') carregarPlanilhaFirebase('plugs', 'tbody-plugs', 'footer-plugs');
                    if(docId === 'fixadores') carregarPlanilhaFirebase('fixadores', 'tbody-fixadores', 'footer-fixadores');
                }
            } catch(error) {
                console.error(error);
                alert("Erro ao salvar no Firebase: " + error.message);
            }
        };
        reader.readAsText(file, "UTF-8");			
    };
    input.click();
}

// =====================================================================
// 6. INICIALIZAÇÃO DO SISTEMA
// =====================================================================

renderCards(null);

// =======================================================
// --- INICIALIZAÇÃO DE TODAS AS TABELAS DO SISTEMA ---
// =======================================================

// 1. As originais
carregarPlanilhaFirebase('aluminio', 'tbody-alum', 'footer-alum');
carregarPlanilhaFirebase('inox', 'tbody-inox', 'footer-inox');
carregarPlanilhaFirebase('plugs', 'tbody-plugs', 'footer-plugs');
carregarPlanilhaFirebase('fixadores', 'tbody-fixadores', 'footer-fixadores');

// 2. As novas abas de Chapas
carregarPlanilhaFirebase('alumnaval', 'tbody-alumnaval', 'footer-alumnaval');
carregarPlanilhaFirebase('latao', 'tbody-latao', 'footer-latao');
carregarPlanilhaFirebase('cobre', 'tbody-cobre', 'footer-cobre');
carregarPlanilhaFirebase('galvanizado', 'tbody-galvanizado', 'footer-galvanizado');

// 3. Os novos Catálogos
carregarPlanilhaFirebase('aletas', 'tbody-aletas', 'footer-aletas');
carregarPlanilhaFirebase('adaptadores', 'tbody-adaptadores', 'footer-adaptadores');
carregarPlanilhaFirebase('castanhas', 'tbody-castanhas', 'footer-castanhas');
carregarPlanilhaFirebase('curvas', 'tbody-curvas', 'footer-curvas');
carregarPlanilhaFirebase('tubos', 'tbody-tubos', 'footer-tubos');
carregarPlanilhaFirebase('eletricos', 'tbody-eletricos', 'footer-eletricos');
carregarPlanilhaFirebase('motores', 'tbody-motores', 'footer-motores');
carregarPlanilhaFirebase('valvulas', 'tbody-valvulas', 'footer-valvulas');
carregarPlanilhaFirebase('borracha', 'tbody-borracha', 'footer-borracha');

carregarPlanilhaFirebase('valvulas', 'tbody-valvulas', 'footer-valvulas');
carregarPlanilhaFirebase('borracha', 'tbody-borracha', 'footer-borracha');

// =====================================================================
// 7. MOTOR DAS FORMAS GEOMÉTRICAS (RADPUNCH) E GERADORES
// =====================================================================

// --- MOTOR DAS FORMAS GEOMÉTRICAS (RADPUNCH) ---
function selecionarForma(formaID) {
    document.querySelectorAll('.shape-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.view-section.active .tab-content').forEach(tab => tab.classList.remove('active'));
    event.currentTarget.classList.add('active');
    document.getElementById('tab-' + formaID).classList.add('active');
}

carregarPlanilhaFirebase('radpunch_redondo', 'tbody-radpunch-redondo', 'footer-radpunch-redondo');
carregarPlanilhaFirebase('radpunch_quadrado', 'tbody-radpunch-quadrado', 'footer-radpunch-quadrado');
carregarPlanilhaFirebase('radpunch_retangular', 'tbody-radpunch-retangular', 'footer-radpunch-retangular');
carregarPlanilhaFirebase('radpunch_oblongo', 'tbody-radpunch-oblongo', 'footer-radpunch-oblongo');
carregarPlanilhaFirebase('radpunch_sextavado', 'tbody-radpunch-sextavado', 'footer-radpunch-sextavado');
carregarPlanilhaFirebase('radpunch_curvo', 'tbody-radpunch-curvo', 'footer-radpunch-curvo');
carregarPlanilhaFirebase('radpunch_especial', 'tbody-radpunch-especial', 'footer-radpunch-especial');

// --- O BANCO DE DADOS DE TODAS AS BITOLAS DA MIPAL (COLETORES) ---
const bitolasColetores = [
    { prefixo: 'CO1001', desc: '1" c/ 3/8"' }, { prefixo: 'CO1003', desc: '1" c/ 5/8"' },
    { prefixo: 'CO1021', desc: '1/2" c/ 3/8"' }, { prefixo: 'CO1022', desc: '1/2" c/ 1/2"' }, { prefixo: 'CO1023', desc: '1/2" c/ 5/8"' },
    { prefixo: 'CO1041', desc: '1/4" c/ 3/8"' },
    { prefixo: 'CO1121', desc: '1.1/2" c/ 3/8"' }, { prefixo: 'CO1122', desc: '1.1/2" c/ 1/2"' }, { prefixo: 'CO1123', desc: '1.1/2" c/ 5/8"' },
    { prefixo: 'CO1141', desc: '1.1/4" c/ 3/8"' }, { prefixo: 'CO1142', desc: '1.1/4" c/ 1/2"' }, { prefixo: 'CO1143', desc: '1.1/4" c/ 5/8"' },
    { prefixo: 'CO1181', desc: '1.1/8" c/ 3/8"' }, { prefixo: 'CO1182', desc: '1.1/8" c/ 1/2"' }, { prefixo: 'CO1183', desc: '1.1/8" c/ 5/8"' }, { prefixo: 'CO1185', desc: '1.1/8" (Gás Quente)' },
    { prefixo: 'CO1341', desc: '1.3/4" c/ 3/8"' },
    { prefixo: 'CO1381', desc: '1.3/8" c/ 3/8"' }, { prefixo: 'CO1382', desc: '1.3/8" c/ 1/2"' },
    { prefixo: 'CO1581', desc: '1.5/8" c/ 3/8"' }, { prefixo: 'CO1582', desc: '1.5/8" c/ 1/2"' }, { prefixo: 'CO1583', desc: '1.5/8" c/ 5/8"' },
    { prefixo: 'CO2001', desc: '2" c/ 3/8"' }, { prefixo: 'CO2002', desc: '2" c/ 1/2"' }, { prefixo: 'CO2003', desc: '2" c/ 5/8"' },
    { prefixo: 'CO2122', desc: '2.1/2" c/ 1/2"' }, { prefixo: 'CO2123', desc: '2.1/2" c/ 5/8"' },
    { prefixo: 'CO2181', desc: '2.1/8" c/ 3/8"' }, { prefixo: 'CO2182', desc: '2.1/8" c/ 1/2"' }, { prefixo: 'CO2183', desc: '2.1/8" c/ 5/8"' },
    { prefixo: 'CO2582', desc: '2.5/8" c/ 1/2"' }, { prefixo: 'CO2583', desc: '2.5/8" c/ 5/8"' },
    { prefixo: 'CO3001', desc: '3" c/ 3/8"' }, { prefixo: 'CO3002', desc: '3" c/ 1/2"' }, { prefixo: 'CO3003', desc: '3" c/ 5/8"' },
    { prefixo: 'CO3041', desc: '3/4" c/ 3/8"' }, { prefixo: 'CO3042', desc: '3/4" c/ 1/2"' }, { prefixo: 'CO3043', desc: '3/4" c/ 5/8"' },
    { prefixo: 'CO3081', desc: '3/8" c/ 3/8"' },
    { prefixo: 'CO3181', desc: '3.1/8" c/ 3/8"' }, { prefixo: 'CO3182', desc: '3.1/8" c/ 1/2"' }, { prefixo: 'CO3183', desc: '3.1/8" c/ 5/8"' },
    { prefixo: 'CO4003', desc: '4" c/ 5/8"' },
    { prefixo: 'CO5081', desc: '5/8" c/ 3/8"' }, { prefixo: 'CO5082', desc: '5/8" c/ 1/2"' }, { prefixo: 'CO5083', desc: '5/8" c/ 5/8"' },
    { prefixo: 'CO7081', desc: '7/8" c/ 3/8"' }, { prefixo: 'CO7082', desc: '7/8" c/ 1/2"' }, { prefixo: 'CO7083', desc: '7/8" c/ 5/8"' }
];


// --- INICIALIZA OS DROPDOWNS AO ABRIR O SISTEMA ---
window.addEventListener('DOMContentLoaded', () => {
    // Dropdown Distribuidores
    const selectFuros = document.getElementById('dist-furos');
    if(selectFuros) {
        for(let i = 1; i <= 30; i++) {
            let numStr = i.toString().padStart(2, '0');
            selectFuros.innerHTML += `<option value="${numStr}">${numStr} Furos</option>`;
        }
    }
    
    // Dropdown Coletores
    const selectColBitola = document.getElementById('col-bitola');
    if(selectColBitola) {
        bitolasColetores.forEach(b => {
            // AQUI ESTÁ A MÁGICA: Colocamos o prefixo na frente!
            selectColBitola.innerHTML += `<option value="${b.prefixo}">${b.prefixo} - ${b.desc}</option>`;
        });
        selectColBitola.value = "CO1381"; // Deixa a 1.3/8 selecionada por padrão
        atualizarPrefixoColetor();
    }
    
    carregarHistoricoGeradores('coletores', 'tbody-hist-coletores');
    carregarHistoricoGeradores('distribuidores', 'tbody-hist-distribuidores');
});


// --- MÓDULO DOS COLETORES ---
function atualizarPrefixoColetor() {
    const select = document.getElementById('col-bitola');
    const prefixo = select.value;
    
    // Busca a descrição limpa lá no banco de dados para não repetir o CO1381 no texto de baixo
    const bitolaObj = bitolasColetores.find(b => b.prefixo === prefixo);
    const descLimpa = bitolaObj ? bitolaObj.desc : "";

    document.getElementById('col-base-code').innerText = prefixo;
    document.getElementById('col-base-desc').innerText = `Coletor ${descLimpa}`;
}

async function configurarSequenciaColetor() {
    const select = document.getElementById('col-bitola');
    const prefixo = select.value;
    const desc = select.options[select.selectedIndex].text;

    let senha = prompt(`Ajuste Manual do Sequencial: ${prefixo} \nQual foi o ÚLTIMO número cadastrado na planilha antiga para ESSA bitola?`);
    if(senha !== null && senha.trim() !== "" && !isNaN(senha)) {
        let seq = parseInt(senha);
        await bancoDeDados.collection('configuracoes').doc(`seq_coletores_${prefixo}`).set({ ultimo: seq });
        alert(`✅ Sequência atualizada!\nO próximo código gerado será o ${seq + 1}.`);
    }
}

async function gerarCodigoColetor() {
    const cliente = document.getElementById('col-cliente').value.trim().toUpperCase();
    const tipo = document.getElementById('col-tipo').value;
    const selectBitola = document.getElementById('col-bitola');
    const prefixo = selectBitola.value;
    
    // Pega a descrição limpa para salvar no banco de dados
    const bitolaObj = bitolasColetores.find(b => b.prefixo === prefixo);
    const descLimpa = bitolaObj ? bitolaObj.desc : selectBitola.options[selectBitola.selectedIndex].text;

    if(!cliente) return alert("Digite o nome do cliente / projeto!");

    try {
        const docRef = bancoDeDados.collection('configuracoes').doc(`seq_coletores_${prefixo}`);
        const docSnap = await docRef.get();
        let ultimoSeq = docSnap.exists ? docSnap.data().ultimo : 0;
        
        let novoSeq = ultimoSeq + 1;
        let seqFormatado = novoSeq.toString().padStart(3, '0');
        let codigoFinal = prefixo + seqFormatado;

        const registro = {
            codigo: codigoFinal, cliente: cliente, tipo: tipo, bitola: descLimpa,
            data: new Date().toLocaleString('pt-BR'),
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        await bancoDeDados.collection('hist_coletores').add(registro);
        await docRef.set({ ultimo: novoSeq });

        document.getElementById('col-banner').style.display = 'block';
        document.getElementById('col-banner').innerText = codigoFinal;
        document.getElementById('col-blocks').style.display = 'flex';
        document.getElementById('col-seq').innerText = seqFormatado;
        document.getElementById('col-saved-cli').innerText = cliente;
        document.getElementById('col-saved-tipo').innerText = tipo;
        document.getElementById('col-cliente').value = "";

    } catch (e) {
        alert("Erro de conexão com o Banco de Dados.");
        console.error(e);
    }
}


// --- MÓDULO DOS DISTRIBUIDORES ---
async function configurarSequencia(tipo) {
    let senha = prompt(`Ajuste Manual do Sequencial de ${tipo.toUpperCase()}\nQual foi o ÚLTIMO número cadastrado na planilha antiga?`);
    if(senha !== null && senha.trim() !== "" && !isNaN(senha)) {
        let seq = parseInt(senha);
        await bancoDeDados.collection('configuracoes').doc(`seq_${tipo}`).set({ ultimo: seq });
        alert(`✅ Sequência atualizada! O próximo código será o ${seq + 1}.`);
    }
}

async function gerarCodigoDistribuidor() {
    const cliente = document.getElementById('dist-cliente').value.trim().toUpperCase();
    const furos = document.getElementById('dist-furos').value;
    const bitolaSelect = document.getElementById('dist-bitola');
    const saidaSelect = document.getElementById('dist-saida');
    
    if(!cliente) return alert("Digite o nome do produto/cliente!");

    try {
        const docRef = bancoDeDados.collection('configuracoes').doc('seq_distribuidores');
        const docSnap = await docRef.get();
        let ultimoSeq = docSnap.exists ? docSnap.data().ultimo : 0;
        
        let novoSeq = ultimoSeq + 1;
        let seqFormatado = novoSeq.toString().padStart(3, '0');
        let baseFixa = "DI" + furos + bitolaSelect.value + saidaSelect.value;
        let codigoFinal = baseFixa + seqFormatado;

        const registro = {
            codigo: codigoFinal, cliente: cliente, furos: furos,
            bitola: bitolaSelect.options[bitolaSelect.selectedIndex].text,
            saida: saidaSelect.options[saidaSelect.selectedIndex].text,
            data: new Date().toLocaleString('pt-BR'),
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        await bancoDeDados.collection('hist_distribuidores').add(registro);
        await docRef.set({ ultimo: novoSeq });

        document.getElementById('dist-banner').style.display = 'block';
        document.getElementById('dist-banner').innerText = codigoFinal;
        document.getElementById('dist-blocks').style.display = 'flex';
        document.getElementById('dist-base').innerText = baseFixa;
        document.getElementById('dist-desc-base').innerText = `${furos}F | ${bitolaSelect.options[bitolaSelect.selectedIndex].text} | ${saidaSelect.options[saidaSelect.selectedIndex].text}`;
        document.getElementById('dist-seq').innerText = seqFormatado;
        document.getElementById('dist-saved-cli').innerText = cliente;
        document.getElementById('dist-cliente').value = "";

    } catch (e) {
        alert("Erro de conexão com o Banco de Dados.");
        console.error(e);
    }
}


// --- ATUALIZAÇÃO DA TABELA EM TEMPO REAL ---
function carregarHistoricoGeradores(tipo, tbodyId) {
    const tbody = document.getElementById(tbodyId);
    if(!tbody) return;

    bancoDeDados.collection(`hist_${tipo}`)
        .orderBy('timestamp', 'desc')
        .onSnapshot((snapshot) => {
            tbody.innerHTML = "";
            snapshot.forEach((doc) => {
                const item = doc.data();
                let tr = "<tr>";
                tr += `<td style="font-weight:bold; color:var(--mipal-orange); font-size:14px;">${item.codigo}</td>`;
                tr += `<td>${item.cliente}</td>`;
                
                if (tipo === 'coletores') {
                    tr += `<td style="font-weight:bold;">${item.bitola || "-"}</td><td>${item.tipo}</td>`;
                } else {
                    tr += `<td>${item.furos}</td><td>${item.bitola}</td><td>${item.saida}</td>`;
                }
                
                tr += `<td style="font-size:11px; color:#666;">${item.data || "-"}</td>`;
                tr += "</tr>";
                tbody.innerHTML += tr;
            });
        });
}