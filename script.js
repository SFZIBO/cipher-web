/**
 * Cipher Explorer - Core Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- State & Constants ---
    const state = {
        theme: localStorage.getItem('theme') || 'light',
        currentAlgo: 'caesar',
        isWorking: false
    };

    const INDO_FREQ = {
        'A': 12.6, 'B': 2.3, 'C': 0.9, 'D': 4.1, 'E': 8.4, 'F': 0.3, 'G': 3.3, 
        'H': 2.9, 'I': 7.5, 'J': 0.6, 'K': 4.7, 'L': 4.0, 'M': 3.5, 'N': 9.6, 
        'O': 1.8, 'P': 3.0, 'Q': 0.1, 'R': 5.4, 'S': 5.3, 'T': 5.7, 'U': 5.0, 
        'V': 0.2, 'W': 1.1, 'X': 0.1, 'Y': 1.2, 'Z': 0.1
    };

    const MOD = 26;

    // --- DOM Elements ---
    const body = document.body;
    const themeSwitcher = document.getElementById('themeSwitcher');
    const algoSelect = document.getElementById('algoSelect');
    const algoWarning = document.getElementById('algoWarning');
    const dynamicParams = document.getElementById('dynamicParams');
    const mainInput = document.getElementById('mainInput');
    const outputText = document.getElementById('outputText');
    const stepsContent = document.getElementById('stepsContent');
    const currentFreqChart = document.getElementById('currentFreqChart');
    const refFreqChart = document.getElementById('refFreqChart');
    const encryptBtn = document.getElementById('encryptBtn');
    const decryptBtn = document.getElementById('decryptBtn');
    const hashBtn = document.getElementById('hashBtn');
    const copyBtn = document.getElementById('copyBtn');
    const loader = document.getElementById('loader');
    const tabLinks = document.querySelectorAll('.tab-link');
    const tabContents = document.querySelectorAll('.tab-content');

    // --- Initialization ---
    initTheme();
    updateParams();
    renderRefChart();

    // --- Core UI Events ---
    mainInput.addEventListener('input', updateAnalysis);
    themeSwitcher.addEventListener('click', toggleTheme);
    algoSelect.addEventListener('change', (e) => {
        state.currentAlgo = e.target.value;
        updateParams();
        checkSafety();
    });

    tabLinks.forEach(link => {
        link.addEventListener('click', () => {
            const targetTab = link.getAttribute('data-tab');
            switchTab(targetTab);
        });
    });

    encryptBtn.addEventListener('click', () => handleAction('encrypt'));
    decryptBtn.addEventListener('click', () => handleAction('decrypt'));
    hashBtn.addEventListener('click', () => handleAction('hash'));
    copyBtn.addEventListener('click', copyResult);

    // --- Theme Management ---
    function initTheme() {
        body.className = state.theme + '-theme';
        themeSwitcher.querySelector('.mode-icon').textContent = state.theme === 'light' ? '🌙' : '☀️';
    }

    function toggleTheme() {
        state.theme = state.theme === 'light' ? 'dark' : 'light';
        localStorage.setItem('theme', state.theme);
        initTheme();
    }

    // --- Tab Management ---
    function switchTab(tabId) {
        tabLinks.forEach(l => l.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));
        
        document.querySelector(`.tab-link[data-tab="${tabId}"]`).classList.add('active');
        document.getElementById(tabId).classList.add('active');
    }

    // --- UI Logic ---
    function updateParams() {
        dynamicParams.innerHTML = '';
        const algo = state.currentAlgo;

        // Reset display
        encryptBtn.classList.remove('hidden');
        decryptBtn.classList.remove('hidden');
        hashBtn.classList.add('hidden');

        switch(algo) {
            case 'caesar':
                addParamInput('shift', 'Shift (0-25)', 'number', '3');
                break;
            case 'vigenere':
                addParamInput('key', 'Kunci (Kata)', 'text', 'KEY');
                break;
            case 'affine':
                addParamInput('a', 'Koefisien a (Ganjil, bukan 13)', 'number', '5');
                addParamInput('b', 'Koefisien b', 'number', '8');
                break;
            case 'hill':
                addParamInput('k11', 'K11', 'number', '3');
                addParamInput('k12', 'K12', 'number', '3');
                addParamInput('k21', 'K21', 'number', '2');
                addParamInput('k22', 'K22', 'number', '5');
                break;
            case 'playfair':
                addParamInput('key', 'Kata Kunci', 'text', 'MONARCHY');
                break;
            case 'aes':
                addParamInput('key', 'Kunci (16 karakter)', 'text', '1234567890123456');
                break;
            case 'rsa':
                const div = document.createElement('div');
                div.innerHTML = `
                    <button id="genRsaKeys" class="btn secondary" style="margin-bottom: 0.5rem">Generate Key Baru</button>
                    <div class="input-helper">RSA menggunakan kunci otomatis untuk demo ini.</div>
                `;
                dynamicParams.appendChild(div);
                document.getElementById('genRsaKeys').onclick = generateRSAKeys;
                break;
            case 'sha256':
                encryptBtn.classList.add('hidden');
                decryptBtn.classList.add('hidden');
                hashBtn.classList.remove('hidden');
                break;
        }
    }

    function addParamInput(id, label, type, defaultValue) {
        const group = document.createElement('div');
        group.className = 'form-group';
        group.innerHTML = `
            <label for="param_${id}">${label}</label>
            <input type="${type}" id="param_${id}" value="${defaultValue}">
        `;
        dynamicParams.appendChild(group);
    }

    function checkSafety() {
        const unsafe = ['caesar', 'vigenere', 'affine', 'hill', 'playfair'];
        if (unsafe.includes(state.currentAlgo)) {
            algoWarning.classList.remove('hidden');
        } else {
            algoWarning.classList.add('hidden');
        }
    }

    function showLoader(show) {
        state.isWorking = show;
        loader.classList.toggle('hidden', !show);
    }

    function copyResult() {
        navigator.clipboard.writeText(outputText.textContent);
        const icon = copyBtn.textContent;
        copyBtn.textContent = '✅';
        setTimeout(() => copyBtn.textContent = icon, 2000);
    }

    // --- Action Handler ---
    async function handleAction(type) {
        const input = mainInput.value.trim();
        if (!input && type !== 'hash') {
            alert('Silakan masukkan teks input!');
            return;
        }

        showLoader(true);
        setTimeout(async () => {
            try {
                let result = '';
                let steps = '';

                switch(state.currentAlgo) {
                    case 'caesar':
                        ({result, steps} = caesarAction(input, type));
                        break;
                    case 'vigenere':
                        ({result, steps} = vigenereAction(input, type));
                        break;
                    case 'affine':
                        ({result, steps} = affineAction(input, type));
                        break;
                    case 'hill':
                        ({result, steps} = hillAction(input, type));
                        break;
                    case 'playfair':
                        ({result, steps} = playfairAction(input, type));
                        break;
                    case 'sha256':
                        ({result, steps} = await sha256Action(input));
                        break;
                    case 'aes':
                        ({result, steps} = await aesAction(input, type));
                        break;
                    case 'rsa':
                        ({result, steps} = await rsaAction(input, type));
                        break;
                }

                outputText.textContent = result;
                stepsContent.innerHTML = steps;
                switchTab('result');
            } catch (err) {
                console.error(err);
                alert('Terjadi kesalahan: ' + err.message);
            } finally {
                showLoader(false);
            }
        }, 300); // Small delay for visual feedback
    }

    // --- Algorithm Implementations ---

    // 1. CAESAR CIPHER
    function caesarAction(text, mode) {
        let shift = parseInt(document.getElementById('param_shift').value) % 26;
        if (isNaN(shift)) throw new Error('Shift harus angka!');
        if (mode === 'decrypt') shift = (26 - shift) % 26;

        let result = '';
        let stepHtml = `<div class="step-card">
            <h4>🧮 Rumus Caesar</h4>
            <span class="step-formula">${mode === 'encrypt' ? 'C = (P + k) mod 26' : 'P = (C - k) mod 26'}</span>
            <p>Parameter k = ${shift}</p>
        </div>
        <table class="math-table">
            <thead><tr><th>Char</th><th>Val</th><th>Shifted</th><th>Mod 26</th><th>Res</th></tr></thead>
            <tbody>`;

        text.toUpperCase().split('').forEach(char => {
            if (char.match(/[A-Z]/)) {
                const code = char.charCodeAt(0) - 65;
                const shifted = code + shift;
                const modded = ((shifted % 26) + 26) % 26;
                const resChar = String.fromCharCode(modded + 65);
                result += resChar;
                stepHtml += `<tr><td>${char}</td><td>${code}</td><td>${shifted}</td><td>${modded}</td><td>${resChar}</td></tr>`;
            } else {
                result += char;
            }
        });

        stepHtml += `</tbody></table>`;
        return { result, steps: stepHtml };
    }

    // 2. VIGENERE CIPHER
    function vigenereAction(text, mode) {
        const key = document.getElementById('param_key').value.toUpperCase().replace(/[^A-Z]/g, '');
        if (!key) throw new Error('Kunci tidak boleh kosong!');

        let result = '';
        let stepHtml = `<div class="step-card">
            <h4>🧮 Penjumlahan Modular</h4>
            <p>Kunci yang digunakan: <b>${key}</b> (diulang sesuai panjang teks)</p>
        </div>
        <table class="math-table">
            <thead><tr><th>Teks</th><th>Kunci</th><th>P+K mod 26</th><th>Hasil</th></tr></thead>
            <tbody>`;

        let keyIdx = 0;
        const cleanText = text.toUpperCase();

        for (let i = 0; i < cleanText.length; i++) {
            const char = cleanText[i];
            if (char.match(/[A-Z]/)) {
                const p = char.charCodeAt(0) - 65;
                const k = key[keyIdx % key.length].charCodeAt(0) - 65;
                const shift = mode === 'encrypt' ? k : (26 - k);
                const res = (p + shift) % 26;
                const resChar = String.fromCharCode(res + 65);
                
                result += resChar;
                stepHtml += `<tr><td>${char}(${p})</td><td>${key[keyIdx % key.length]}(${k})</td><td>(${p} ${mode === 'encrypt' ? '+' : '-'} ${k}) mod 26</td><td>${resChar}(${res})</td></tr>`;
                keyIdx++;
            } else {
                result += char;
            }
        }

        stepHtml += `</tbody></table>`;
        return { result, steps: stepHtml };
    }

    // 3. AFFINE CIPHER
    function affineAction(text, mode) {
        const a = parseInt(document.getElementById('param_a').value);
        const b = parseInt(document.getElementById('param_b').value);

        // Check if GCD(a, 26) = 1
        if (gcd(a, 26) !== 1) throw new Error('Parameter "a" harus relatif prima dengan 26 (contoh: 1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25)');

        let stepHtml = `<div class="step-card">
            <h4>🧮 Rumus Affine</h4>
            <span class="step-formula">${mode === 'encrypt' ? 'C = (aP + b) mod 26' : 'P = a⁻¹(C - b) mod 26'}</span>
            <p>a = ${a}, b = ${b}</p>`;

        let aInv = 0;
        if (mode === 'decrypt') {
            aInv = modInverse(a, 26);
            stepHtml += `<p>Invers modular a (${a}⁻¹ mod 26) = <b>${aInv}</b></p>`;
        }
        stepHtml += `</div><table class="math-table">
            <thead><tr><th>Char</th><th>Hitungan</th><th>Hasil</th></tr></thead><tbody>`;

        let result = '';
        text.toUpperCase().split('').forEach(char => {
            if (char.match(/[A-Z]/)) {
                const p = char.charCodeAt(0) - 65;
                let res;
                if (mode === 'encrypt') {
                    res = (a * p + b) % 26;
                    stepHtml += `<tr><td>${char}(${p})</td><td>(${a}×${p} + ${b}) mod 26</td><td>${String.fromCharCode(res + 65)}</td></tr>`;
                } else {
                    res = (aInv * (p - b + 26)) % 26;
                    stepHtml += `<tr><td>${char}(${p})</td><td>${aInv}×(${p} - ${b}) mod 26</td><td>${String.fromCharCode(res + 65)}</td></tr>`;
                }
                result += String.fromCharCode(res + 65);
            } else {
                result += char;
            }
        });

        stepHtml += `</tbody></table>`;
        return { result, steps: stepHtml };
    }

    // 4. HILL CIPHER (2x2)
    function hillAction(text, mode) {
        const k11 = parseInt(document.getElementById('param_k11').value);
        const k12 = parseInt(document.getElementById('param_k12').value);
        const k21 = parseInt(document.getElementById('param_k21').value);
        const k22 = parseInt(document.getElementById('param_k22').value);

        const matrix = [[k11, k12], [k21, k22]];
        const det = (matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0]);
        const detMod = ((det % 26) + 26) % 26;

        if (gcd(detMod, 26) !== 1) throw new Error('Determinan matriks harus relatif prima dengan 26 agar memiliki invers!');

        let activeMatrix = matrix;
        let stepHtml = `<div class="step-card">
            <h4>📐 Perkalian Matriks</h4>
            <p>Matriks Kunci:</p>
            <pre>[${k11} ${k12}]\n[${k21} ${k22}]</pre>
            <p>Determinan: ${det} mod 26 = ${detMod}</p>`;

        if (mode === 'decrypt') {
            const invDet = modInverse(detMod, 26);
            activeMatrix = [
                [(matrix[1][1] * invDet) % 26, ((-matrix[0][1] % 26 + 26) * invDet) % 26],
                [((-matrix[1][0] % 26 + 26) * invDet) % 26, (matrix[0][0] * invDet) % 26]
            ];
            stepHtml += `<p>Invers Matriks (K⁻¹):</p>
            <pre>[${activeMatrix[0][0]} ${activeMatrix[0][1]}]\n[${activeMatrix[1][0]} ${activeMatrix[1][1]}]</pre>`;
        }
        stepHtml += `</div>`;

        let clean = text.toUpperCase().replace(/[^A-Z]/g, '');
        if (clean.length % 2 !== 0) {
            clean += 'X';
            stepHtml += `<p>Padding 'X' ditambahkan karena panjang teks ganjil.</p>`;
        }

        let result = '';
        stepHtml += `<table class="math-table"><thead><tr><th>Blok</th><th>Vektor</th><th>K × V</th><th>Mod 26</th><th>Hasil</th></tr></thead><tbody>`;

        for (let i = 0; i < clean.length; i += 2) {
            const p1 = clean[i].charCodeAt(0) - 65;
            const p2 = clean[i + 1].charCodeAt(0) - 65;
            
            const r1 = (activeMatrix[0][0] * p1 + activeMatrix[0][1] * p2) % 26;
            const r2 = (activeMatrix[1][0] * p1 + activeMatrix[1][1] * p2) % 26;
            
            const c1 = String.fromCharCode(r1 + 65);
            const c2 = String.fromCharCode(r2 + 65);
            
            result += c1 + c2;
            stepHtml += `<tr><td>${clean[i]}${clean[i+1]}</td><td>[${p1}, ${p2}]</td><td>[${activeMatrix[0][0]}×${p1}+${activeMatrix[0][1]}×${p2}, ...]</td><td>[${r1}, ${r2}]</td><td>${c1}${c2}</td></tr>`;
        }
        stepHtml += `</tbody></table>`;

        return { result, steps: stepHtml };
    }

    // 5. PLAYFAIR CIPHER
    function playfairAction(text, mode) {
        const key = document.getElementById('param_key').value.toUpperCase().replace(/J/g, 'I').replace(/[^A-Z]/g, '');
        
        // Build Grid
        const alphabet = "ABCDEFGHIKLMNOPQRSTUVWXYZ";
        let gridStr = "";
        const combined = key + alphabet;
        for(let char of combined) {
            if (!gridStr.includes(char)) gridStr += char;
        }

        const grid = [];
        for(let i=0; i<5; i++) grid.push(gridStr.slice(i*5, i*5+5).split(''));

        let stepHtml = `<div class="step-card">
            <h4>🧱 Playfair Grid (5x5)</h4>
            <table class="math-table" style="width: auto; margin: 10px auto;">
                <tbody>`;
        grid.forEach(row => {
            stepHtml += `<tr>` + row.map(c => `<td>${c}</td>`).join('') + `</tr>`;
        });
        stepHtml += `</tbody></table></div>`;

        // Prepare Digrams
        let clean = text.toUpperCase().replace(/J/g, 'I').replace(/[^A-Z]/g, '');
        let digrams = [];
        for(let i=0; i < clean.length; i++) {
            let a = clean[i];
            let b = clean[i+1];
            if (!b || a === b) {
                digrams.push([a, 'X']);
            } else {
                digrams.push([a, b]);
                i++;
            }
        }

        const findPos = (char) => {
            for(let r=0; r<5; r++) {
                for(let c=0; c<5; c++) {
                    if (grid[r][c] === char) return [r, c];
                }
            }
        };

        let result = "";
        stepHtml += `<table class="math-table"><thead><tr><th>Digram</th><th>Posisi</th><th>Aturan</th><th>Hasil</th></tr></thead><tbody>`;

        digrams.forEach(d => {
            const [r1, c1] = findPos(d[0]);
            const [r2, c2] = findPos(d[1]);
            let res = "";
            let rule = "";

            if (r1 === r2) { // Same Row
                const shift = mode === 'encrypt' ? 1 : 4;
                res = grid[r1][(c1 + shift) % 5] + grid[r2][(c2 + shift) % 5];
                rule = "Satu Baris (Geser)";
            } else if (c1 === c2) { // Same Column
                const shift = mode === 'encrypt' ? 1 : 4;
                res = grid[(r1 + shift) % 5][c1] + grid[(r2 + shift) % 5][c2];
                rule = "Satu Kolom (Geser)";
            } else { // Rectangle
                res = grid[r1][c2] + grid[r2][c1];
                rule = "Persegi (Tukar Kolom)";
            }
            result += res;
            stepHtml += `<tr><td>${d.join('')}</td><td>(${r1},${c1}) (${r2},${c2})</td><td>${rule}</td><td>${res}</td></tr>`;
        });

        stepHtml += `</tbody></table>`;
        return { result, steps: stepHtml };
    }

    // 6. SHA-256 (Web Crypto)
    async function sha256Action(text) {
        const msgUint8 = new TextEncoder().encode(text);
        const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

        const steps = `<div class="step-card">
            <h4>⚡ Konsep SHA-256</h4>
            <p>1. <b>Padding:</b> Pesan ditambah bit sehingga panjangnya kongruen dengan 448 mod 512.</p>
            <p>2. <b>Inisialisasi:</b> Menggunakan 8 nilai hash awal (H0-H7) dari akar kuadrat bilangan prima pertama.</p>
            <p>3. <b>Compression Loop:</b> 64 round pengolahan bit menggunakan fungsi logika (Ch, Maj, Σ, σ).</p>
            <p>4. <b>Final:</b> Menggabungkan variabel hash menjadi 256-bit (64 karakter hex).</p>
        </div>
        <div class="step-card">
            <p>Input byte length: <b>${msgUint8.length} bytes</b></p>
            <p>Hash Result (Hex): <code style="word-break: break-all">${hashHex}</code></p>
        </div>`;

        return { result: hashHex, steps };
    }

    // 7. AES-128 (Web Crypto)
    async function aesAction(text, mode) {
        const keyStr = document.getElementById('param_key').value;
        if (keyStr.length !== 16) throw new Error('Kunci AES-128 harus tepat 16 karakter!');

        const encoder = new TextEncoder();
        const decoder = new TextDecoder();
        const keyData = encoder.encode(keyStr);
        const key = await crypto.subtle.importKey('raw', keyData, 'AES-CBC', false, ['encrypt', 'decrypt']);
        
        // Fixed IV for teaching simplicity (In production use crypto.getRandomValues)
        const iv = new Uint8Array(16).fill(0x30); 

        let result = '';
        if (mode === 'encrypt') {
            const encrypted = await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, encoder.encode(text));
            result = btoa(String.fromCharCode(...new Uint8Array(encrypted)));
        } else {
            try {
                const data = new Uint8Array(atob(text).split('').map(c => c.charCodeAt(0)));
                const decrypted = await crypto.subtle.decrypt({ name: 'AES-CBC', iv }, key, data);
                result = decoder.decode(decrypted);
            } catch (e) {
                throw new Error('Dekripsi gagal! Pastikan teks adalah Base64 valid dari hasil AES.');
            }
        }

        const steps = `<div class="step-card">
            <h4>💎 Proses AES (Rijndael)</h4>
            <p>AES-128 menggunakan 10 round transformasi pada blok 128-bit.</p>
            <ul>
                <li><b>Key Expansion:</b> Mengubah kunci 128-bit menjadi round keys.</li>
                <li><b>SubBytes:</b> Substitusi non-linear per byte (S-Box).</li>
                <li><b>ShiftRows:</b> Pergeseran siklik baris pada state.</li>
                <li><b>MixColumns:</b> Operasi linear antar kolom.</li>
                <li><b>AddRoundKey:</b> XOR state dengan round key.</li>
            </ul>
        </div>
        <div class="step-card">
            <h5>Visualisasi 1 Round (Dummy Example)</h5>
            <table class="math-table">
                <tr><td>Round 1</td><td>SubBytes</td><td>ShiftRows</td><td>MixCol</td></tr>
                <tr><td>In: 32 43 f6 ...</td><td>bc d1 16 ...</td><td>bc 16 d1 ...</td><td>Finished!</td></tr>
            </table>
        </div>`;

        return { result, steps };
    }

    // 8. RSA-2048 (Web Crypto)
    let rsaKeyPair = null;
    async function generateRSAKeys() {
        showLoader(true);
        try {
            rsaKeyPair = await crypto.subtle.generateKey(
                {
                    name: "RSA-OAEP",
                    modulusLength: 2048,
                    publicExponent: new Uint8Array([1, 0, 1]),
                    hash: "SHA-256",
                },
                true,
                ["encrypt", "decrypt"]
            );
            alert('Kunci RSA 2048-bit berhasil di-generate!');
        } catch (e) {
            alert('Gagal generate kunci: ' + e.message);
        } finally {
            showLoader(false);
        }
    }

    async function rsaAction(text, mode) {
        if (!rsaKeyPair) {
            await generateRSAKeys();
        }

        const encoder = new TextEncoder();
        const decoder = new TextDecoder();
        let result = '';

        if (mode === 'encrypt') {
            const encrypted = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, rsaKeyPair.publicKey, encoder.encode(text));
            result = btoa(String.fromCharCode(...new Uint8Array(encrypted)));
        } else {
            try {
                const data = new Uint8Array(atob(text).split('').map(c => c.charCodeAt(0)));
                const decrypted = await crypto.subtle.decrypt({ name: "RSA-OAEP" }, rsaKeyPair.privateKey, data);
                result = decoder.decode(decrypted);
            } catch (e) {
                 throw new Error('RSA Decrypt gagal! Pastikan input adalah ciphertext valid.');
            }
        }

        const steps = `<div class="step-card">
            <h4>🔑 Konsep RSA (Asimetris)</h4>
            <p>Berdasarkan faktorisasi bilangan prima besar <code>n = p × q</code>.</p>
            <span class="step-formula">C = Mᵉ mod n | M = Cᵈ mod n</span>
            <p>Demo ini menggunakan angka kecil untuk edukasi:</p>
            <ul>
                <li>Misal p=3, q=11 → n=33</li>
                <li>φ(n) = (3-1)(11-1) = 20</li>
                <li>Pilih e=7 (relatif prima dengan 20)</li>
                <li>Hitung d (invers modular e mod 20) → d=3</li>
                <li>Pesan M=2 → C = 2⁷ mod 33 = 128 mod 33 = 29</li>
            </ul>
        </div>`;

        return { result, steps };
    }

    // --- Analysis Logic ---
    function updateAnalysis() {
        const text = mainInput.value.toUpperCase();
        const counts = {};
        let total = 0;

        // Reset counts
        "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split('').forEach(c => counts[c] = 0);

        // Count
        for (let char of text) {
            if (counts[char] !== undefined) {
                counts[char]++;
                total++;
            }
        }

        // Calculate Percentages
        const freqs = {};
        for (let char in counts) {
            freqs[char] = total === 0 ? 0 : (counts[char] / total) * 100;
        }

        renderChart(currentFreqChart, freqs);
    }

    function renderRefChart() {
        renderChart(refFreqChart, INDO_FREQ, true);
    }

    function renderChart(container, data, isRef = false) {
        container.innerHTML = '';
        const max = Math.max(...Object.values(data), 12); // Use 12 as min max for fixed height

        Object.keys(data).sort().forEach(char => {
            const val = data[char];
            const height = (val / max) * 100;
            const bar = document.createElement('div');
            bar.className = 'freq-bar' + (isRef ? ' ref' : '');
            bar.style.height = `${height}%`;
            bar.setAttribute('data-label', char);
            bar.title = `${char}: ${val.toFixed(1)}%`;
            container.appendChild(bar);
        });
    }

    // --- Math Utils ---
    function gcd(a, b) {
        a = Math.abs(a);
        b = Math.abs(b);
        while (b) {
            a %= b;
            [a, b] = [b, a];
        }
        return a;
    }

    function modInverse(a, m) {
        a = ((a % m) + m) % m;
        for (let x = 1; x < m; x++) {
            if ((a * x) % m === 1) return x;
        }
        return 1;
    }
});
