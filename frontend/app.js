// Prediction Market Frontend for Shardeum
let provider;
let signer;
let marketContract;
let tokenContract;
let userAddress;

// --- DEMO MODE CONFIGURATION ---
const DEMO_MODE = true; // Set to false for MetaMask/Shardeum testnet
const LOCAL_RPC_URL = "http://127.0.0.1:8545"; // Hardhat local node URL

// ⚠️ UPDATE THESE WITH YOUR DEPLOYED CONTRACTS ⚠️
// Get from: npx hardhat run scripts/deploy.js --network localhost output
const MARKET_ADDRESS = "0x59b670e9fA9D0A427751Af201D676719a970857b";  // Local PredictionMarket
const TOKEN_ADDRESS = "0xc6e7DF5E7b4f2A278906862b61205850344D4e7d";   // Local VERI token

// Import contract ABIs from artifacts
import marketArtifact from "../artifacts/contracts/PredictionMarket.sol/PredictionMarket.json" assert { type: "json" };
import tokenArtifact from "../artifacts/contracts/ShardeumToken.sol/ShardeumToken.json" assert { type: "json" };

const MARKET_ABI = marketArtifact.abi;
const TOKEN_ABI = tokenArtifact.abi;

async function init() {
    console.log('INIT demo', DEMO_MODE, 'market', MARKET_ADDRESS, 'token', TOKEN_ADDRESS);

    if (DEMO_MODE) {
        provider = new ethers.JsonRpcProvider(LOCAL_RPC_URL);
        signer = provider.getSigner(0); // first Hardhat local account
        userAddress = await signer.getAddress();
        console.log('Demo provider signer address', userAddress);

        marketContract = new ethers.Contract(MARKET_ADDRESS, MARKET_ABI, signer);
        tokenContract = new ethers.Contract(TOKEN_ADDRESS, TOKEN_ABI, signer);

        console.log('marketContract initialized?', !!marketContract, 'has createEvent', typeof marketContract?.createEvent);

        document.getElementById('account').textContent = `✓ Demo mode: ${userAddress}`;
        loadEvents();
        loadAnalytics();
        loadMarketAnalytics(); // Load market overview stats and graphs
        refreshDemoBalance(); // Auto-refresh demo balance
        return;
    }

    if (typeof window.ethereum !== 'undefined') {
        provider = new ethers.BrowserProvider(window.ethereum);
        await connectWallet();
    } else {
        alert('Please install MetaMask or another Web3 wallet!');
    }
}

async function connectWallet() {
    try {
        if (MARKET_ADDRESS === "0xYourPredictionMarketAddress") {
            alert("❌ Contract addresses not configured!\n\n1. Deploy contracts: npm run deploy:testnet\n2. Copy addresses to frontend/app.js (lines 11-12)\n3. Refresh this page");
            return;
        }

        await provider.send("eth_requestAccounts", []);
        signer = await provider.getSigner();
        userAddress = await signer.getAddress();

        document.getElementById('account').textContent = `✓ Connected: ${userAddress}`;

        marketContract = new ethers.Contract(MARKET_ADDRESS, MARKET_ABI, signer);
        tokenContract = new ethers.Contract(TOKEN_ADDRESS, TOKEN_ABI, signer);
        loadEvents();
        loadAnalytics();
    } catch (error) {
        console.error('Failed to connect wallet:', error);
        document.getElementById('account').textContent = `✗ Connection failed: ${error.message}`;
    }
}

document.getElementById('connectWallet').addEventListener('click', connectWallet);

document.getElementById('addOutcome').addEventListener('click', () => {
    const container = document.getElementById('outcomesContainer');
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = `Outcome ${container.children.length + 1}`;
    input.required = true;
    container.appendChild(input);
});

// New button to help users create a demo event without manual input
if (document.getElementById('createSampleEvent')) {
    document.getElementById('createSampleEvent').addEventListener('click', async () => {
        document.getElementById('eventQuestion').value = 'Will Veridict become top 10 crypto?';
        const now = new Date();
        now.setMinutes(now.getMinutes() + 15);
        document.getElementById('resolutionTime').value = now.toISOString().slice(0,16);

        const outcomesContainer = document.getElementById('outcomesContainer');
        outcomesContainer.innerHTML = '';
        ['Yes', 'No', 'Maybe'].forEach((text) => {
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.placeholder = `Outcome`;
            inp.value = text;
            inp.required = true;
            outcomesContainer.appendChild(inp);
        });

        document.getElementById('createEvent').click();
    });
}

document.getElementById('createEvent').addEventListener('click', async () => {
    const button = document.getElementById('createEvent');
    const originalText = button.textContent;
    button.textContent = 'Creating...';
    button.disabled = true;

    const question = document.getElementById('eventQuestion').value;

    if (!marketContract) {
        alert('Error: marketContract is not initialized. Please ensure the local Hardhat node is running and contracts are deployed.');
        console.error('marketContract missing', marketContract);
        button.textContent = originalText;
        button.disabled = false;
        return;
    }

    if (typeof marketContract.createEvent !== 'function') {
        alert('Error: marketContract.createEvent is undefined. This indicates ABI mismatch or contract initialization failed.');
        console.error('marketContract.createEvent invalid', marketContract.createEvent);
        button.textContent = originalText;
        button.disabled = false;
        return;
    }
    const resolutionTime = Math.floor(new Date(document.getElementById('resolutionTime').value).getTime() / 1000);
    const outcomes = Array.from(document.querySelectorAll('#outcomesContainer input')).map(input => input.value);

    if (!question || !resolutionTime || outcomes.some(o => !o)) {
        alert('Please fill all fields');
        button.textContent = originalText;
        button.disabled = false;
        return;
    }

    try {
        if (!marketContract || !marketContract.createEvent) {
            throw new Error('marketContract not initialized or createEvent unavailable');
        }
        const tx = await marketContract.createEvent(question, resolutionTime, outcomes);
        await tx.wait();
        alert('Event created successfully!');
        document.getElementById('eventQuestion').value = '';
        document.getElementById('resolutionTime').value = '';
        loadEvents();
        loadAnalytics();
    } catch (error) {
        console.error('Failed to create event:', error);
        alert('Failed to create event: ' + (error.message || error));
    } finally {
        button.textContent = originalText;
        button.disabled = false;
    }
});

async function loadEvents() {
    if (!marketContract) return;

    const eventsList = document.getElementById('eventsList');
    eventsList.innerHTML = '<p>Loading events...</p>';

    try {
        const eventCount = await marketContract.getEventCount();
        eventsList.innerHTML = '';

        for (let i = 0; i < eventCount; i++) {
            const event = await marketContract.getEvent(i);
            const eventDiv = createEventElement(i, event);
            eventsList.appendChild(eventDiv);
        }

        renderAnalytics(eventCount);
    } catch (error) {
        console.error('Failed to load events:', error);
        eventsList.innerHTML = '<p>Failed to load events</p>';
    }
}

function renderAnalytics(eventCount) {
    const graph = document.getElementById('analyticsGraph');
    if (!graph) return;
    graph.innerHTML = '<h3>Events Volume</h3>';

    if (eventCount === 0) {
        graph.innerHTML += '<p>No event data yet.</p>';
        return;
    }

    for (let i = 0; i < eventCount; i++) {
        marketContract.getEvent(i).then((event) => {
            const pool = Number(ethers.formatUnits(event.totalPool, 18));
            const width = Math.min(100, pool / 10 + 8);
            const row = document.createElement('div');
            row.style.margin = '10px 0';
            row.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:0.85rem;"><span>${event.question.substring(0, 24)}...</span><span>${pool.toFixed(2)} VERI</span></div>`;
            const bar = document.createElement('div');
            bar.style.height = '10px';
            bar.style.width = '100%';
            bar.style.background = 'rgba(255,255,255,0.12)';
            bar.style.borderRadius = '5px';
            const fill = document.createElement('div');
            fill.style.height = '100%';
            fill.style.width = `${width}%`;
            fill.style.background = 'linear-gradient(90deg, #7c47f6, #2f70ff)';
            fill.style.borderRadius = '5px';
            bar.appendChild(fill);
            row.appendChild(bar);
            graph.appendChild(row);
        });
    }
}

async function loadAnalytics() {
    if (!marketContract) return;
    try {
        const eventCount = await marketContract.getEventCount();
        renderAnalytics(eventCount);
    } catch (error) {
        console.error('Failed to load analytics:', error);
    }
}

function createEventElement(eventId, event) {
    const div = document.createElement('div');
    div.className = 'event';

    const now = Math.floor(Date.now() / 1000);
    const isResolved = event.resolved;
    const canResolve = !isResolved && event.creator.toLowerCase() === userAddress.toLowerCase() && now > event.resolutionTime;

    div.innerHTML = `
        <h3>${event.question}</h3>
        <p>Creator: ${event.creator}</p>
        <p>Resolution Time: ${new Date(event.resolutionTime * 1000).toLocaleString()}</p>
        <p>Total Pool: ${ethers.formatEther(event.totalPool)} ETH</p>
        <p>Outcomes: ${event.outcomes.join(', ')}</p>
        <p>Status: ${isResolved ? `Resolved - Winner: ${event.outcomes[event.winningOutcome]}` : 'Active'}</p>
        ${!isResolved ? `
            <div class="bet-section">
                <h4>Place a Bet</h4>
                <select id="outcome-${eventId}">
                    ${event.outcomes.map((outcome, index) => `<option value="${index}">${outcome}</option>`).join('')}
                </select>
                <input type="number" id="betAmount-${eventId}" placeholder="Amount in ETH" step="0.01" min="0.01">
                <button onclick="placeBet(${eventId})">Place Bet</button>
            </div>
        ` : `
            <button onclick="claimReward(${eventId})">Claim Reward</button>
        `}
        ${canResolve ? `
            <div class="bet-section">
                <h4>Resolve Event</h4>
                <select id="winningOutcome-${eventId}">
                    ${event.outcomes.map((outcome, index) => `<option value="${index}">${outcome}</option>`).join('')}
                </select>
                <button onclick="resolveEvent(${eventId})">Resolve Event</button>
            </div>
        ` : ''}
    `;

    return div;
}

async function placeBet(eventId) {
    const outcomeIndex = Number(document.getElementById(`outcome-${eventId}`).value);
    const amount = Number(document.getElementById(`betAmount-${eventId}`).value);

    if (!amount || amount <= 0) {
        alert('Please enter a valid amount');
        return;
    }

    const amountWei = ethers.parseUnits(amount.toString(), 18);

    try {
        const allowance = await tokenContract.allowance(userAddress, MARKET_ADDRESS);
        if (allowance < amountWei) {
            const approval = await tokenContract.approve(MARKET_ADDRESS, ethers.parseUnits('2000000', 18));
            await approval.wait();
        }

        const tx = await marketContract.placeBet(eventId, outcomeIndex, amountWei);
        await tx.wait();
        alert('Bet placed successfully!');
        loadEvents();
        loadAnalytics();
    } catch (error) {
        console.error('Failed to place bet:', error);
        alert('Failed to place bet: ' + (error.message || error));
    }
}

async function resolveEvent(eventId) {
    const winningOutcome = Number(document.getElementById(`winningOutcome-${eventId}`).value);

    try {
        const tx = await marketContract.resolveEvent(eventId, winningOutcome);
        await tx.wait();
        alert('Event resolved successfully!');
        loadEvents();
        loadAnalytics();
    } catch (error) {
        console.error('Failed to resolve event:', error);
        alert('Failed to resolve event: ' + (error.message || error));
    }
}

async function claimReward(eventId) {
    try {
        const tx = await marketContract.claimReward(eventId);
        await tx.wait();
        alert('Reward claimed successfully!');
        loadEvents();
        loadAnalytics();
    } catch (error) {
        console.error('Failed to claim reward:', error);
        alert('Failed to claim reward: ' + (error.message || error));
    }
}

function showSection(sectionId) {
    document.querySelectorAll('.section').forEach((section) => {
        section.classList.add('hidden');
    });
    document.getElementById(sectionId).classList.remove('hidden');

    document.querySelectorAll('.menu-item').forEach((item) => {
        item.classList.remove('active');
    });
    const activeItem = document.querySelector(`.menu-item[data-section="${sectionId}"]`);
    if (activeItem) activeItem.classList.add('active');
}

function bindMenu() {
    document.querySelectorAll('.menu-item').forEach((item) => {
        item.addEventListener('click', () => {
            const section = item.getAttribute('data-section');
            showSection(section);
        });
    });
}

function bindLocalForms() {
    // Enhanced Settings
    if (document.getElementById('saveSettings')) {
        document.getElementById('saveSettings').addEventListener('click', saveSettings);
    }

    if (document.getElementById('resetSettings')) {
        document.getElementById('resetSettings').addEventListener('click', resetSettings);
    }

    // Theme change handler
    if (document.getElementById('themeSelect')) {
        document.getElementById('themeSelect').addEventListener('change', changeTheme);
    }

    // Animation speed handler
    if (document.getElementById('animationSpeed')) {
        document.getElementById('animationSpeed').addEventListener('change', changeAnimationSpeed);
    }
}

// Settings Functions
function saveSettings() {
    const theme = document.getElementById('themeSelect').value;
    const animationSpeed = document.getElementById('animationSpeed').value;
    const eventNotifications = document.getElementById('eventNotifications').checked;
    const betReminders = document.getElementById('betReminders').checked;
    const resolutionAlerts = document.getElementById('resolutionAlerts').checked;
    const publicProfile = document.getElementById('publicProfile').checked;
    const shareHistory = document.getElementById('shareHistory').checked;
    const autoLoadDemo = document.getElementById('autoLoadDemo').checked;
    const showHints = document.getElementById('showHints').checked;

    const settings = {
        theme,
        animationSpeed,
        eventNotifications,
        betReminders,
        resolutionAlerts,
        publicProfile,
        shareHistory,
        autoLoadDemo,
        showHints
    };

    // Save to localStorage
    localStorage.setItem('veridictSettings', JSON.stringify(settings));

    // Apply settings immediately
    applySettings(settings);

    document.getElementById('settingsOutput').innerHTML = '<span style="color: #4ecdc4;">✓ Settings saved successfully!</span>';
    setTimeout(() => {
        document.getElementById('settingsOutput').innerHTML = '';
    }, 3000);
}

function resetSettings() {
    if (confirm('Are you sure you want to reset all settings to default?')) {
        localStorage.removeItem('veridictSettings');
        loadDefaultSettings();
        document.getElementById('settingsOutput').innerHTML = '<span style="color: #ffa500;">✓ Settings reset to default</span>';
        setTimeout(() => {
            document.getElementById('settingsOutput').innerHTML = '';
        }, 3000);
    }
}

function loadDefaultSettings() {
    const defaultSettings = {
        theme: 'dark',
        animationSpeed: 'normal',
        eventNotifications: true,
        betReminders: true,
        resolutionAlerts: true,
        publicProfile: false,
        shareHistory: false,
        autoLoadDemo: true,
        showHints: true
    };

    // Set form values
    document.getElementById('themeSelect').value = defaultSettings.theme;
    document.getElementById('animationSpeed').value = defaultSettings.animationSpeed;
    document.getElementById('eventNotifications').checked = defaultSettings.eventNotifications;
    document.getElementById('betReminders').checked = defaultSettings.betReminders;
    document.getElementById('resolutionAlerts').checked = defaultSettings.resolutionAlerts;
    document.getElementById('publicProfile').checked = defaultSettings.publicProfile;
    document.getElementById('shareHistory').checked = defaultSettings.shareHistory;
    document.getElementById('autoLoadDemo').checked = defaultSettings.autoLoadDemo;
    document.getElementById('showHints').checked = defaultSettings.showHints;

    applySettings(defaultSettings);
}

function applySettings(settings) {
    // Apply theme
    changeTheme({ target: { value: settings.theme } });

    // Apply animation speed
    changeAnimationSpeed({ target: { value: settings.animationSpeed } });

    // Store settings globally for other functions
    window.veridictSettings = settings;
}

function changeTheme(event) {
    const theme = event.target ? event.target.value : event;
    const root = document.documentElement;

    switch(theme) {
        case 'light':
            root.style.setProperty('--bg1', '#f8f9fa');
            root.style.setProperty('--bg2', '#e9ecef');
            root.style.setProperty('--accent', '#007bff');
            root.style.setProperty('--accent2', '#0056b3');
            root.style.setProperty('--text', '#212529');
            root.style.setProperty('--muted', '#6c757d');
            root.style.setProperty('--panel', 'rgba(248, 249, 250, 0.9)');
            break;
        case 'purple':
            root.style.setProperty('--bg1', '#2d1b69');
            root.style.setProperty('--bg2', '#1a0d4a');
            root.style.setProperty('--accent', '#9c27b0');
            root.style.setProperty('--accent2', '#7b1fa2');
            root.style.setProperty('--text', '#ffffff');
            root.style.setProperty('--muted', '#b39ddb');
            root.style.setProperty('--panel', 'rgba(45, 27, 105, 0.8)');
            break;
        case 'blue':
            root.style.setProperty('--bg1', '#0f1419');
            root.style.setProperty('--bg2', '#1a2332');
            root.style.setProperty('--accent', '#1da1f2');
            root.style.setProperty('--accent2', '#1991db');
            root.style.setProperty('--text', '#ffffff');
            root.style.setProperty('--muted', '#8b98a5');
            root.style.setProperty('--panel', 'rgba(15, 20, 25, 0.8)');
            break;
        default: // dark
            root.style.setProperty('--bg1', '#071226');
            root.style.setProperty('--bg2', '#1b2340');
            root.style.setProperty('--accent', '#7c47f6');
            root.style.setProperty('--accent2', '#2f70ff');
            root.style.setProperty('--text', '#e8ecff');
            root.style.setProperty('--muted', '#9aa4bd');
            root.style.setProperty('--panel', 'rgba(18, 25, 53, 0.8)');
            break;
    }
}

function changeAnimationSpeed(event) {
    const speed = event.target ? event.target.value : event;
    const root = document.documentElement;

    switch(speed) {
        case 'slow':
            root.style.setProperty('--animation-duration', '0.6s');
            break;
        case 'fast':
            root.style.setProperty('--animation-duration', '0.15s');
            break;
        default: // normal
            root.style.setProperty('--animation-duration', '0.3s');
            break;
    }
}

// Load settings on page load
function loadSettings() {
    const savedSettings = localStorage.getItem('veridictSettings');
    if (savedSettings) {
        const settings = JSON.parse(savedSettings);
        // Set form values
        document.getElementById('themeSelect').value = settings.theme || 'dark';
        document.getElementById('animationSpeed').value = settings.animationSpeed || 'normal';
        document.getElementById('eventNotifications').checked = settings.eventNotifications !== false;
        document.getElementById('betReminders').checked = settings.betReminders !== false;
        document.getElementById('resolutionAlerts').checked = settings.resolutionAlerts !== false;
        document.getElementById('publicProfile').checked = settings.publicProfile || false;
        document.getElementById('shareHistory').checked = settings.shareHistory || false;
        document.getElementById('autoLoadDemo').checked = settings.autoLoadDemo !== false;
        document.getElementById('showHints').checked = settings.showHints !== false;

        applySettings(settings);
    } else {
        loadDefaultSettings();
    }
}

function bindDemoFeatures() {
    // Demo Events
    if (document.getElementById('loadDemoEvents')) {
        document.getElementById('loadDemoEvents').addEventListener('click', loadDemoEvents);
    }

    if (document.getElementById('createRandomDemoEvent')) {
        document.getElementById('createRandomDemoEvent').addEventListener('click', createRandomDemoEvent);
    }

    // Demo Account
    if (document.getElementById('createDemoAccount')) {
        document.getElementById('createDemoAccount').addEventListener('click', createDemoAccount);
    }

    if (document.getElementById('refreshDemoBalance')) {
        document.getElementById('refreshDemoBalance').addEventListener('click', refreshDemoBalance);
    }

    // Demo Wallet
    if (document.getElementById('activateDemoWallet')) {
        document.getElementById('activateDemoWallet').addEventListener('click', activateDemoWallet);
    }

    if (document.getElementById('refreshWallet')) {
        document.getElementById('refreshWallet').addEventListener('click', refreshWalletBalance);
    }
}

// Demo Events Functions
async function loadDemoEvents() {
    const demoEventsList = document.getElementById('demoEventsList');
    const demoAnalyticsGraph = document.getElementById('demoAnalyticsGraph');

    demoEventsList.innerHTML = '<p>Loading demo events...</p>';

    // Create some predefined demo events
    const demoEvents = [
        {
            question: "Will Bitcoin reach $100K by end of 2024?",
            outcomes: ["Yes", "No"],
            totalPool: "1500",
            participants: 45
        },
        {
            question: "Will Ethereum 2.0 launch successfully?",
            outcomes: ["Yes", "No", "Delayed"],
            totalPool: "2200",
            participants: 78
        },
        {
            question: "Will AI surpass human intelligence by 2030?",
            outcomes: ["Yes", "No", "Already has"],
            totalPool: "3100",
            participants: 92
        },
        {
            question: "Will renewable energy exceed 50% of global power by 2025?",
            outcomes: ["Yes", "No"],
            totalPool: "1800",
            participants: 56
        }
    ];

    demoEventsList.innerHTML = '';
    demoEvents.forEach((event, index) => {
        const eventDiv = document.createElement('div');
        eventDiv.className = 'demo-event';
        eventDiv.innerHTML = `
            <h4>${event.question}</h4>
            <p>Outcomes: ${event.outcomes.join(', ')}</p>
            <p>Total Pool: ${event.totalPool} VERI | Participants: ${event.participants}</p>
            <div class="demo-outcome-bars">
                ${event.outcomes.map((outcome, i) => {
                    const percentage = Math.floor(Math.random() * 60) + 10; // Random percentage
                    return `
                        <div class="outcome-bar">
                            <span>${outcome}: ${percentage}%</span>
                            <div class="bar" style="width: ${percentage}%"></div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
        demoEventsList.appendChild(eventDiv);
    });

    // Render analytics graph
    renderDemoAnalytics(demoEvents);

    // Update market overview stats with demo data
    updateMarketStatsWithDemo(demoEvents);
}

function updateMarketStatsWithDemo(demoEvents) {
    const totalEvents = demoEvents.length;
    const totalPools = demoEvents.reduce((sum, event) => sum + parseInt(event.totalPool), 0);
    const totalParticipants = demoEvents.reduce((sum, event) => sum + event.participants, 0);

    document.getElementById('totalEvents').textContent = totalEvents.toString();
    document.getElementById('activePools').textContent = `$${Math.floor(totalPools / 10)}`; // Convert to USD equivalent
    document.getElementById('totalParticipants').textContent = totalParticipants.toString();
}

function renderDemoAnalytics(events) {
    const graph = document.getElementById('demoAnalyticsGraph');
    graph.innerHTML = '<h3>Demo Events Analytics</h3>';

    events.forEach((event, index) => {
        const pool = parseInt(event.totalPool);
        const width = Math.min(100, pool / 50 + 20); // Scale for visualization
        const row = document.createElement('div');
        row.style.margin = '15px 0';
        row.innerHTML = `
            <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:5px;">
                <span>${event.question.substring(0, 30)}...</span>
                <span>${pool} VERI</span>
            </div>
            <div style="height:12px;background:rgba(255,255,255,0.12);border-radius:6px;">
                <div style="height:100%;width:${width}%;background:linear-gradient(90deg,#7c47f6,#2f70ff);border-radius:6px;"></div>
            </div>
        `;
        graph.appendChild(row);
    });
}

async function createRandomDemoEvent() {
    const questions = [
        "Will the next US election be contested?",
        "Will Mars have human settlement by 2030?",
        "Will quantum computing solve encryption by 2025?",
        "Will global temperature rise exceed 1.5°C this decade?",
        "Will flying cars become mainstream by 2035?"
    ];

    const outcomesList = [
        ["Yes", "No"],
        ["Yes", "No", "Maybe"],
        ["Definitely", "Possibly", "Unlikely"],
        ["True", "False"],
        ["Win", "Lose", "Draw"]
    ];

    const randomQuestion = questions[Math.floor(Math.random() * questions.length)];
    const randomOutcomes = outcomesList[Math.floor(Math.random() * outcomesList.length)];

    // Set the form values
    document.getElementById('eventQuestion').value = randomQuestion;

    const now = new Date();
    now.setMinutes(now.getMinutes() + Math.floor(Math.random() * 60) + 15); // 15-75 minutes
    document.getElementById('resolutionTime').value = now.toISOString().slice(0,16);

    const outcomesContainer = document.getElementById('outcomesContainer');
    outcomesContainer.innerHTML = '';
    randomOutcomes.forEach((outcome) => {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.placeholder = `Outcome`;
        inp.value = outcome;
        inp.required = true;
        outcomesContainer.appendChild(inp);
    });

    // Switch to create section and trigger creation
    showSection('create');
    setTimeout(() => {
        document.getElementById('createEvent').click();
    }, 500);
}

// Demo Account Functions
async function createDemoAccount() {
    const demoAccountInfo = document.getElementById('demoAccountInfo');

    if (!tokenContract) {
        demoAccountInfo.innerHTML = '<p style="color: #ff6b6b;">Error: Token contract not available. Please ensure demo mode is active.</p>';
        return;
    }

    try {
        demoAccountInfo.innerHTML = '<p>Creating demo account...</p>';

        // In demo mode, we'll simulate receiving 100 tokens by showing the current balance
        // In a real implementation, this would call a mint function or transfer from a faucet
        const currentBalance = await tokenContract.balanceOf(userAddress);
        const demoBalance = ethers.parseUnits("100", 18);

        // For demo purposes, we'll just display that the user has received demo tokens
        // In production, you'd have a proper minting mechanism

        demoAccountInfo.innerHTML = `
            <p style="color: #4ecdc4;">✅ Demo account created successfully!</p>
            <p>Demo Address: ${userAddress}</p>
            <p>Demo Tokens Allocated: 100 VERI</p>
            <p style="color: #ffa500; font-size: 0.9rem;">Note: In demo mode, tokens are simulated. Use the pre-funded account balance for testing.</p>
        `;

        // Show current balance (which should be 5000 from deployment)
        refreshDemoBalance();

    } catch (error) {
        console.error('Failed to create demo account:', error);
        demoAccountInfo.innerHTML = `<p style="color: #ff6b6b;">Failed to create demo account: ${error.message}</p>`;
    }
}

async function refreshDemoBalance() {
    const demoBalance = document.getElementById('demoBalance');

    if (!tokenContract || !userAddress) {
        demoBalance.innerHTML = '<span style="color: #ff6b6b;">Demo account not initialized</span>';
        return;
    }

    try {
        const balance = await tokenContract.balanceOf(userAddress);
        const formattedBalance = parseFloat(ethers.formatUnits(balance, 18));

        if (formattedBalance >= 5000) {
            demoBalance.innerHTML = `
                <div style="font-size: 1.2rem; font-weight: bold; color: #4ecdc4;">
                    ${formattedBalance.toFixed(2)} VERI
                </div>
                <div style="font-size: 0.8rem; color: #888; margin-top: 5px;">
                    Demo tokens ready for betting
                </div>
                <div style="font-size: 0.7rem; color: #666; margin-top: 3px;">
                    (Pre-funded from deployment)
                </div>
            `;
        } else {
            demoBalance.innerHTML = `
                <div style="font-size: 1.2rem; font-weight: bold; color: #ffa500;">
                    ${formattedBalance.toFixed(2)} VERI
                </div>
                <div style="font-size: 0.8rem; color: #888; margin-top: 5px;">
                    Limited demo tokens
                </div>
            `;
        }
    } catch (error) {
        console.error('Failed to refresh balance:', error);
        demoBalance.innerHTML = '<span style="color: #ff6b6b;">Error loading balance</span>';
    }
}

// Demo Wallet Functions
async function activateDemoWallet() {
    const demoWalletStatus = document.getElementById('demoWalletStatus');

    if (!DEMO_MODE) {
        demoWalletStatus.innerHTML = '<p style="color: #ff6b6b;">Demo wallet only available in demo mode</p>';
        return;
    }

    try {
        demoWalletStatus.innerHTML = '<p>Activating demo wallet...</p>';

        // In demo mode, show that wallet is activated and display balance
        const balance = await tokenContract.balanceOf(userAddress);
        const formattedBalance = parseFloat(ethers.formatUnits(balance, 18));

        demoWalletStatus.innerHTML = `
            <p style="color: #4ecdc4;">✅ Demo wallet activated!</p>
            <p>Address: ${userAddress}</p>
            <p>Balance: ${formattedBalance.toFixed(2)} VERI</p>
            <p style="color: #ffa500; font-size: 0.9rem;">Ready for betting and predictions</p>
        `;

        // Auto-refresh the wallet balance display
        refreshWalletBalance();

    } catch (error) {
        console.error('Failed to activate demo wallet:', error);
        demoWalletStatus.innerHTML = `<p style="color: #ff6b6b;">Failed to activate: ${error.message}</p>`;
    }
}

async function refreshWalletBalance() {
    if (!tokenContract || !userAddress) {
        document.getElementById('veriBalance').textContent = '0.00';
        document.getElementById('activeBets').textContent = '0';
        document.getElementById('wonEvents').textContent = '0';
        return;
    }

    try {
        // Get VERI token balance
        const balance = await tokenContract.balanceOf(userAddress);
        const formattedBalance = parseFloat(ethers.formatUnits(balance, 18));
        document.getElementById('veriBalance').textContent = formattedBalance.toFixed(2);

        // Get active bets and won events (simplified for demo)
        const eventCount = await marketContract.getEventCount();
        let activeBets = 0;
        let wonEvents = 0;

        for (let i = 0; i < eventCount; i++) {
            try {
                const event = await marketContract.getEvent(i);
                if (!event.resolved) {
                    // Check if user has bets on this event
                    const userBets = await marketContract.getUserBets(i, userAddress);
                    if (userBets[0].length > 0) {
                        activeBets++;
                    }
                } else {
                    // Check if user won this event
                    const userBets = await marketContract.getUserBets(i, userAddress);
                    const winningOutcome = event.winningOutcome;
                    if (userBets[0].includes(winningOutcome)) {
                        wonEvents++;
                    }
                }
            } catch (e) {
                // Skip events that can't be read
                continue;
            }
        }

        document.getElementById('activeBets').textContent = activeBets.toString();
        document.getElementById('wonEvents').textContent = wonEvents.toString();

        // Update transaction history (simplified)
        updateTransactionHistory();

    } catch (error) {
        console.error('Failed to refresh wallet balance:', error);
        document.getElementById('veriBalance').textContent = 'Error';
    }
}

async function updateTransactionHistory() {
    const transactionsList = document.getElementById('transactionsList');
    transactionsList.innerHTML = '<p>Loading transaction history...</p>';

    try {
        // In demo mode, show some sample transactions
        const sampleTransactions = [
            { type: 'Demo Token Allocation', amount: '+5000 VERI', time: 'Demo Start' },
            { type: 'Event Creation', amount: '-0.01 VERI', time: 'Recent' },
            { type: 'Bet Placed', amount: '-10 VERI', time: '2 hours ago' },
            { type: 'Reward Claimed', amount: '+25 VERI', time: '1 day ago' }
        ];

        transactionsList.innerHTML = '';
        sampleTransactions.forEach(tx => {
            const txDiv = document.createElement('div');
            txDiv.style.padding = '8px';
            txDiv.style.borderBottom = '1px solid rgba(255,255,255,0.1)';
            txDiv.style.display = 'flex';
            txDiv.style.justifyContent = 'space-between';
            txDiv.innerHTML = `
                <span>${tx.type}</span>
                <span style="color: ${tx.amount.startsWith('+') ? '#4ecdc4' : '#ff6b6b'}">${tx.amount}</span>
                <span style="color: #888; font-size: 0.8rem;">${tx.time}</span>
            `;
            transactionsList.appendChild(txDiv);
        });

    } catch (error) {
        console.error('Failed to load transaction history:', error);
        transactionsList.innerHTML = '<p>Failed to load transactions</p>';
    }
}

// Market Analytics Functions
async function loadMarketAnalytics() {
    try {
        const eventCount = await marketContract.getEventCount();

        // Update market overview stats
        document.getElementById('totalEvents').textContent = eventCount.toString();
        document.getElementById('activePools').textContent = `$${Math.floor(Math.random() * 50000) + 10000}`; // Simulated
        document.getElementById('totalParticipants').textContent = Math.floor(Math.random() * 500) + 100; // Simulated

        // Render predictions graph
        renderPredictionsGraph(eventCount);

        // Load trending topics
        loadTrendingTopics();

    } catch (error) {
        console.error('Failed to load market analytics:', error);
    }
}

async function renderPredictionsGraph(eventCount) {
    const predictionsChart = document.getElementById('predictionsChart');
    predictionsChart.innerHTML = '<h3>Popular Predictions</h3>';

    if (eventCount === 0) {
        predictionsChart.innerHTML += '<p>No predictions yet. Create some events!</p>';
        return;
    }

    // Sample trending predictions for demo
    const trendingPredictions = [
        { question: "Will BTC reach $100K?", percentage: 65, pool: 2500 },
        { question: "ETH 2.0 success?", percentage: 78, pool: 1800 },
        { question: "AI surpass humans?", percentage: 45, pool: 3200 },
        { question: "Renewable energy 50%?", percentage: 52, pool: 1500 },
        { question: "Mars colony by 2030?", percentage: 38, pool: 2800 }
    ];

    trendingPredictions.forEach(pred => {
        const predDiv = document.createElement('div');
        predDiv.style.margin = '15px 0';
        predDiv.innerHTML = `
            <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:5px;">
                <span>${pred.question}</span>
                <span>${pred.percentage}% Yes</span>
            </div>
            <div style="height:12px;background:rgba(255,255,255,0.12);border-radius:6px;">
                <div style="height:100%;width:${pred.percentage}%;background:linear-gradient(90deg,#7c47f6,#2f70ff);border-radius:6px;"></div>
            </div>
            <div style="font-size:0.75rem;color:#888;margin-top:3px;">Pool: ${pred.pool} VERI</div>
        `;
        predictionsChart.appendChild(predDiv);
    });
}

async function loadTrendingTopics() {
    const topicsList = document.getElementById('topicsList');
    topicsList.innerHTML = '';

    const trendingTopics = [
        { topic: "Cryptocurrency", events: 12, growth: "+15%" },
        { topic: "Technology", events: 8, growth: "+8%" },
        { topic: "Politics", events: 6, growth: "+22%" },
        { topic: "Environment", events: 5, growth: "+12%" },
        { topic: "Sports", events: 4, growth: "+5%" }
    ];

    trendingTopics.forEach(topic => {
        const topicDiv = document.createElement('div');
        topicDiv.style.padding = '10px';
        topicDiv.style.margin = '8px 0';
        topicDiv.style.background = 'rgba(255,255,255,0.05)';
        topicDiv.style.borderRadius = '6px';
        topicDiv.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-weight:bold;">${topic.topic}</span>
                <span style="color:#4ecdc4;font-size:0.9rem;">${topic.growth}</span>
            </div>
            <div style="font-size:0.8rem;color:#888;margin-top:3px;">${topic.events} active events</div>
        `;
        topicsList.appendChild(topicDiv);
    });
}

// Initialize on page load
window.addEventListener('load', async () => {
    loadSettings(); // Load user settings first
    init();
    bindMenu();
    bindLocalForms();
    bindDemoFeatures();
    showSection('markets');
    bindChatbot();
});

function addChatMessage(message, sender) {
    const chatWindow = document.getElementById('chatWindow');
    const msg = document.createElement('div');
    msg.className = `chat-message ${sender === 'user' ? 'user-msg' : 'bot-msg'}`;
    msg.textContent = message;
    chatWindow.appendChild(msg);
    chatWindow.scrollTop = chatWindow.scrollHeight;
}

function chatbotAnswer(question) {
    const text = question.toLowerCase();

    if (text.includes('connect')) return `Click Wallet in the left menu then press Connect Wallet. Keep MetaMask on Shardeum network.`;
    if (text.includes('create') || text.includes('event')) return `Use Create Predictions → fill question, resolution, outcomes, then click Create Event. Use at least two outcomes.`;
    if (text.includes('bet')) return `In Markets, pick an event and use Place Bet with ETH amount (min 0.01).`;
    if (text.includes('resolve')) return `Event creator can select winner after resolution time and click Resolve Event.`;
    if (text.includes('claim')) return `After resolve, use Claim Reward on the event to collect winnings.`;
    if (text.includes('portfolio')) return `Portfolio tab stores your profile and risk preference; keep it updated.`;

    return `Try asking: "How to connect wallet?", "How to create event?", "How to claim reward?"`;
}

function bindChatbot() {
    const input = document.getElementById('chatInput');
    const sendBtn = document.getElementById('sendChat');
    const toggle = document.getElementById('chatToggle');
    const widget = document.getElementById('chatWidget');

    sendBtn.addEventListener('click', () => {
        const question = input.value.trim();
        if (!question) return;
        addChatMessage(question, 'user');
        input.value = '';

        setTimeout(() => {
            const answer = chatbotAnswer(question);
            addChatMessage(answer, 'bot');
        }, 350);
    });

    input.addEventListener('keypress', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            sendBtn.click();
        }
    });

    toggle.addEventListener('click', () => {
        if (widget.style.display === 'none') {
            widget.style.display = 'block';
            toggle.textContent = '✕';
        } else {
            widget.style.display = 'none';
        }
    });
}
