// Configurações do seu Firebase (Substitua pelos seus dados do console do Firebase)
const firebaseConfig = {
    apiKey: "AIzaSyBmb42_rLF-zjohi9BpM6cUSscoBWcycwI",
    authDomain: "bolao-copa-2026-3e275.firebaseapp.com",
    databaseURL: "https://bolao-copa-2026-3e275-default-rtdb.firebaseio.com",
    projectId: "bolao-copa-2026-3e275",
    storageBucket: "bolao-copa-2026-3e275.firebasestorage.app",
    messagingSenderId: "996718931273",
    appId: "1:996718931273:web:eceb770bb6edcc3bc3fe98"
  };


// Inicializa o Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// --- FUNÇÕES DO ADMINISTRADOR ---

// Salva um novo jogo no banco
function salvarJogo(e) {
    e.preventDefault();
    const adversario = document.getElementById('adversario').value;
    const dataLimite = document.getElementById('data-limite').value;

    const novoJogoRef = db.ref('jogos').push();
    novoJogoRef.set({
        adversario: adversario,
        dataLimite: new Date(dataLimite).getTime(),
        golsBrasil: null,
        golsAdversario: null
    }).then(() => {
        alert("Jogo cadastrado com sucesso!");
        document.getElementById('game-form').reset();
    });
}

// Lista os jogos no painel do Admin para atualizar o placar
function listarJogosAdmin() {
    db.ref('jogos').on('value', (snapshot) => {
        const jogosDiv = document.getElementById('admin-games-list');
        jogosDiv.innerHTML = '';
        
        snapshot.forEach((childSnapshot) => {
            const id = childSnapshot.key;
            const jogo = childSnapshot.val();
            
            const card = document.createElement('div');
            card.className = 'game-card';
            card.innerHTML = `
                <h3>Brasil x ${jogo.adversario}</h3>
                <p>Limite: ${new Date(jogo.dataLimite).toLocaleString()}</p>
                <div>
                    Placar Final: 
                    BR <input type="number" id="br-${id}" class="placar-input" value="${jogo.golsBrasil ?? ''}"> x 
                    <input type="number" id="adv-${id}" class="placar-input" value="${jogo.golsAdversario ?? ''}"> ${jogo.adversario}
                </div>
                <button onclick="salvarResultado('${id}')" style="margin-top: 10px;">Salvar Resultado</button>
            `;
            jogosDiv.appendChild(card);
        });
    });
}

// Salva o placar oficial do jogo
function salvarResultado(id) {
    const golsBrasil = document.getElementById(`br-${id}`).value;
    const golsAdversario = document.getElementById(`adv-${id}`).value;

    db.ref(`jogos/${id}`).update({
        golsBrasil: golsBrasil !== "" ? parseInt(golsBrasil) : null,
        golsAdversario: golsAdversario !== "" ? parseInt(golsAdversario) : null
    }).then(() => alert("Placar atualizado!"));
}


// --- FUNÇÕES DO CLIENTE ---

// Lista os jogos na tela do cliente e valida o horário
function listarJogosCliente() {
    db.ref('jogos').on('value', (snapshot) => {
        const gamesList = document.getElementById('games-list');
        gamesList.innerHTML = '';
        const agora = new Date().getTime();

        snapshot.forEach((childSnapshot) => {
            const id = childSnapshot.key;
            const jogo = childSnapshot.val();
            const jaPassouDoTempo = agora > jogo.dataLimite;

            const card = document.createElement('div');
            card.className = 'game-card';

            if (jaPassouDoTempo) {
                card.innerHTML = `
                    <h3>Brasil x ${jogo.adversario}</h3>
                    <p class="bloqueado">❌ Apostas encerradas para este jogo.</p>
                    <p>Placar Oficial: ${jogo.golsBrasil ?? '?'} x ${jogo.golsAdversario ?? '?'}</p>
                `;
            } else {
                card.innerHTML = `
                    <h3>Brasil x ${jogo.adversario}</h3>
                    <p>Tempo restante para apostar!</p>
                    <div>
                        Seu Palpite: 
                        BR <input type="number" id="p-br-${id}" class="placar-input" min="0"> x 
                        <input type="number" id="p-adv-${id}" class="placar-input" min="0"> ${jogo.adversario}
                    </div>
                    <button onclick="enviarAposta('${id}')" style="margin-top: 10px; background-color: var(--verde);">Enviar Palpite</button>
                `;
            }
            gamesList.appendChild(card);
        });
    });
}

// Envia a aposta do cliente para o banco
function enviarAposta(jogoId) {
    const nome = document.getElementById('client-name').value;
    const email = document.getElementById('client-email').value;
    const palpiteBR = document.getElementById(`p-br-${jogoId}`).value;
    const palpiteAdv = document.getElementById(`p-adv-${jogoId}`).value;

    if (!nome || !email || palpiteBR === "" || palpiteAdv === "") {
        alert("Por favor, preencha seus dados e o palpite completo.");
        return;
    }

    // Validação de segurança no Front-end (verifica a hora novamente antes de enviar)
    db.ref(`jogos/${jogoId}`).once('value').then((snapshot) => {
        const jogo = snapshot.val();
        if (new Date().getTime() > jogo.dataLimite) {
            alert("Infelizmente o tempo limite para este jogo acabou!");
            location.reload();
            return;
        }

        // Salva a aposta vinculada ao ID do jogo
        db.ref('apostas').push({
            jogoId: jogoId,
            nome: nome,
            email: email,
            palpiteBR: parseInt(palpiteBR),
            palpiteAdv: parseInt(palpiteAdv)
        }).then(() => {
            alert("Palpite computado com sucesso! Boa sorte!");
        });
    });
}