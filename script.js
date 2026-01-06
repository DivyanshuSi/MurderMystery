let activeId = "";
let gameState = {
    noteDecoded: false,
    lockerObserved: false,
    lockerOpened: false,
    hasMap: false,
    hasWatch:false,
    hasNews:false,
    hasNews1:false
};
window.onload = function() {
    console.log("Detective Board Initialized.");
};

const clues = {
    arthur: { title: "Arthur Penhaligon", image: "Arthur.png", text: "The Butler. Highly defensive about the Library's inventory." },
    eleanor: { title: "Eleanor Vane", image: "Eleanor.png", text: "The Widow. Claims she was in the garden, but her dress is clean." },
    marcus: { title: "Marcus Thorne", image: "Markus.png", text: "The Business Rival. Julian was about to bankrupt him." },
    aris: { title: "Dr. Aris", image: "Aris.png", text: "The Physician. His Digitalis bottle went missing at 10:00 PM." },
    cipher_note: { title: "Coded Note", image: "note.png", text: "Caesar Cipher (+1 Shift). Letters: 'U Z M D'" },
    secret_map: { title: "Estate Map", image: "map.png", text: "Shows a hidden entrance behind the library cupboard." },
    broken_watch: { 
        title: "Broken Watch", 
        image: "watch.png", 
        text: "A gold pocket watch with 'M.T.' engraved on it. The glass is shattered, and the hands are frozen at 10:15 PM." 
    },
    news_clipping: { 
        title: "Medical Scandal", 
        image: "news.png", 
        text: "A 10-year-old clipping about a malpractice suit. Julian Vane was the lead witness against a 'young, promising doctor'." 
    },
    news_clipping1: { 
        title: "Mass Layoff", 
        image: "news1.png", 
        text: "Julian Vane was about to layoff many employees due to financial restructuring.The article describes Julian's plan to automate the entire estate and let go of staff who have served for decades. This gave everyone in the house a reason to want him gone tonight" 
    }
};

const dialogue = {
    arthur: [
        { q: "Where were you at 10:15?", a: "I was in the kitchen, Detective." },
        {q: "How long have you served the Vanes?", a: "Forty years this spring, Detective. I’ve seen this house through its best and worst."},
        {q: "The Gazette says Julian was firing everyone. You too?",
requires: "hasNews1",
          a: "The papers enjoy their drama. I was merely 'restructuring' the pantry. Though, I did see Dr. Aris arguing with Julian about a life insurance policy... or was it a medical bill?"},
        { q: "The map shows a passage in your room.", requires: "hasMap", a: "I... I use that to get to the wine cellar faster. That's all!" }
    ],
    eleanor: [
        {q: "How was your relationship with Julian?", a: "Business was his first wife, Detective. I was merely the one who shared his dinner table."},
        {q: "Where were you during the incident?", a: "In my chambers, asleep. The house was quiet until the screaming started."},
        {q: "Why is there mud on your boots?", a: "I took a walk in the rose garden. The house felt... suffocating tonight."},
        {q: "Marcus says he heard you in the study.", requires: "hasWatch", a: "Marcus Thorne is a desperate man. He would blame the wallpaper to save his own skin."}
    ],
    marcus: [
        { q: "Why were you at the manor tonight?", a: "To finalize a merger. Julian was being stubborn, but that's hardly a motive for murder." },
        {q: "Did you enter the study at 10:00 PM?", a: "I went to the door, found it locked, and returned to the lounge. I don't waste time with locked doors."},
        { q: "Is this your watch?", requires: "hasWatch", a: "I... I must have dropped it during our argument earlier in the evening. It proves nothing." }
    ],
    aris: [
        {q:"What was Julian’s medical condition?", a:"His heart was weak. I prescribed Digitalis to keep him stable, but the dose found in his wine was lethal."},
        {q:"Did you leave your bag unattended?", a:"Only for a moment in the hallway while I spoke with Eleanor. It was a lapse in judgment."},
        {q:"Do you suspect foul play?", a:"The room was locked from the inside. Science suggests a tragedy; my gut suggests a shadow."},
        {q:"Who else knew about the Digitalis?" , requires: "hasMap", a:"The staff handles my bag often. Anyone with access to the service corridors could have slipped it out."},
        {q:"I found this news clipping. Julian testified against you and ruined your first practice!", 
            requires: "hasNews", 
            a: "Julian Vane liked to play God with people's careers. I simply made sure he couldn't do it to anyone else. But I didn't kill him tonight... I didn't have to. He was already dying."}
    ]
};



// 1. Board & Flashlight
const board = document.getElementById('board');
board.addEventListener('mousemove', e => {
    const rect = board.getBoundingClientRect();
    board.style.setProperty('--x', ((e.clientX - rect.left) / rect.width) * 100 + '%');
    board.style.setProperty('--y', ((e.clientY - rect.top) / rect.height) * 100 + '%');
});

function startInvestigation() {
    document.getElementById('briefing-overlay').style.display = 'none';
}

// 2. Crime Scene Drawing
const canvas = document.getElementById('drawingCanvas');
const ctx = canvas.getContext('2d');
let drawing = false;
const lockerHitbox = { x: 580, y: 120, w: 120, h: 280 }; // Adjust to your image

canvas.onmousedown = () => { drawing = true; ctx.beginPath(); ctx.strokeStyle = 'red'; ctx.lineWidth = 4; };
canvas.onmousemove = (e) => {
    if (!drawing) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    ctx.lineTo(x, y); ctx.stroke();
    // Check hit
    if (x > lockerHitbox.x && x < lockerHitbox.x + lockerHitbox.w && y > lockerHitbox.y && y < lockerHitbox.y + lockerHitbox.h) {
        gameState.lockerObserved = true;
        document.getElementById('canvas-feedback').innerText = "OBJECT FOUND: A locked cupboard in the corner.";
    }
};
canvas.onmouseup = () => {
    drawing = false;
    if (gameState.lockerObserved) {
        // SUCCESS: Clear drawing and unlock board
        setTimeout(() => {
            ctx.clearRect(0, 0, canvas.width, canvas.height); // This removes the drawing
            document.getElementById('library_locker').classList.remove('hidden-item');
            locker.style.display = "block";
            alert("Detective Instinct: You've noted the cupboard's location. Board updated.");
            closeModal('crime-scene-modal');
        }, 500); // Small delay so they see their circle for a split second
    } else {
        // FAIL: Clear drawing so they can try again
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        document.getElementById('canvas-feedback').innerText = "Nothing significant found. Try again.";
    }
};

// 3. Clue System
function openClue(id) {
    activeId = id;
    const modal = document.getElementById('clue-modal');
    
    // Update Left Side
    document.getElementById('modal-title').innerText = clues[id].title;
    document.getElementById('modal-img').src = clues[id].image;
    document.getElementById('modal-desc').innerText = clues[id].text;

    // Handle Decipher Tool Visibility
    const decipherTool = document.getElementById('decipher-interface');
    decipherTool.style.display = (id === 'cipher_note' && !gameState.noteDecoded) ? 'block' : 'none';

    // Update Right Side (Interrogation)
    const options = document.getElementById('question-options');
    const history = document.getElementById('chat-history');
    options.innerHTML = "";
    history.innerHTML = `<p><em>Refining file on ${clues[id].title}...</em></p>`;

    if (dialogue[id]) {
        dialogue[id].forEach(item => {
            // Check if player has the required evidence to ask the question
            if (item.requires && !gameState[item.requires]) return;

            const btn = document.createElement('button');
            btn.className = "dialogue-btn";
            btn.innerText = item.q;
            btn.onclick = () => {
                history.innerHTML += `<p class="user-msg"><strong>DET:</strong> ${item.q}</p>`;
                setTimeout(() => {
                    history.innerHTML += `<p class="suspect-msg"><strong>${clues[id].title}:</strong> ${item.a}</p>`;
                    history.scrollTop = history.scrollHeight;
                }, 400);
            };
            options.appendChild(btn);
        });
    } else {
        history.innerHTML = `<p><strong>LOG:</strong> ${clues[id].text}</p>`;
    }

    modal.style.display = 'block';
}

// MANUAL CIPHER CHECK
function checkManualCipher() {
    const input = document.getElementById('player-cipher-input').value.toUpperCase();
    const feedback = document.getElementById('cipher-feedback');
    if (input === "VANE") {
        gameState.noteDecoded = true;
        feedback.innerText = "SUCCESS: 'VANE' CONFIRMED.";
        feedback.style.color = "#0f0";
        clues.cipher_note.text = "Decoded: VANE. This is likely the cupboard password.";
        document.getElementById('modal-desc').innerText = clues.cipher_note.text;
    } else {
        feedback.innerText = "ERROR: INVALID KEY.";
        feedback.style.color = "#f00";
    }
}

// LOCKER CHECK
function checkLocker() {
    activeId='library_locker'
    const pass = document.getElementById('locker-pass').value.toUpperCase();
    if (pass === "VANE") {
        gameState.lockerOpened = true;
        gameState.hasMap = true;
        document.getElementById('locker-tag').innerText = "OPENED";
        document.getElementById('secret_map').classList.remove('hidden-item');
        alert("Cupboard opened! You've found a secret servers quater map.");
        closeModal('locker-modal');
    } else {
        alert("The lock doesn't move.");
    }
}
// 5. Final Accusation
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('accuse-trigger')) {
        e.stopPropagation();
        activeId = e.target.parentElement.id;
        document.getElementById('accuse-target').innerText = "Accuse " + clues[activeId].title;
        document.getElementById('accusationModal').style.display = 'block';
    }
});
function closeAccuseOutside(event) {
    const modal = document.getElementById('accusationModal');
    // If the click was on the dark background (the modal), not the content box
    if (event.target === modal) {
        closeModal('accusationModal');
    }
}

function finalizeCase() {
    const weapon = document.getElementById('w-select').value;
    const motive = document.getElementById('m-select').value;
    const resultDiv = document.getElementById('verdict-result');

    // 1. Clear previous results
    resultDiv.innerHTML = "";

    // 2. Selection Check
    if (weapon === "none" || motive === "none") {
        resultDiv.innerHTML = "<p style='color: orange;'>Select both weapon and motive!</p>";
        return;
    }

    // 3. THE LOGIC GATE
    if (activeId === 'arthur') {
        // Arthur specific requirements
        if (weapon === 'poison' && motive === 'layoffs') {
            if (gameState.hasMap) {
                triggerArrest();
            } else {
                // The ONLY place the Map is required
                resultDiv.innerHTML = "<p style='color: #ffeb3b;'>You have the right man, but no PROOF of how he entered. Find the Map!</p>";
            }
        } else {
            resultDiv.innerHTML = "<p style='color: #f44336;'>Theory rejected. Arthur's timeline doesn't match this.</p>";
        }
    } 
    else if (activeId === 'eleanor' || activeId === 'marcus' || activeId === 'aris') {
        // You can accuse these people WITHOUT the map
        resultDiv.innerHTML = `<p style='color: #f44336;'>INCORRECT: ${activeId.toUpperCase()} has a solid alibi. You need more evidence to pin it on them.</p>`;
    } 
    else {
        // Safety if activeId is empty
        resultDiv.innerHTML = "<p style='color: white;'>Please select a suspect on the board first.</p>";
    }
}
// Ensure your closeModal function works for all
function closeModal(id) {
    document.getElementById(id).style.display = 'none';
    // Reset verdict text when closing
    if(id === 'accusationModal') document.getElementById('verdict-result').innerHTML = "";
}
function openCrimeScene() { document.getElementById('crime-scene-modal').style.display = 'block'; }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }
// Add this to your script.js
function openLockerUI() {
    activeId = 'library_locker'; // Set the context
    const modal = document.getElementById('locker-modal');
    if (modal) {
        modal.style.display = 'block';
        // Clear the previous input so it's fresh
        document.getElementById('locker-pass').value = "";
    }
}
function openAccusation(suspectId) {
    activeId = suspectId; // This "locks in" who you are talking about
    document.getElementById('accusationModal').style.display = 'block';
    
    // Optional: Update the header of the modal to show who you're accusing
    document.getElementById('accuse-target').innerText = "Accusing: " + suspectId.toUpperCase();
}
function triggerArrest() {
    // 1. Play Sound
    const sound = document.getElementById('jail-sound');
    sound.play();

    // 2. Shake the screen
    document.body.classList.add('shake');
    
    // 3. Close the accusation modal and open the arrest screen
    closeModal('accusationModal');
    document.getElementById('arrest-screen').style.display = 'flex';

    // 4. Wait for the GIF to "arrest" then show the letter
    setTimeout(() => {
        document.getElementById('handcuff-gif').style.display = 'none';
        document.getElementById('confession-letter').style.display = 'block';
        document.body.classList.remove('shake');
    }, 3000); // 3-second arrest animation
}

