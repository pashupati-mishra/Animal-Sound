// Data Structure: Chapters
const chapters = [
    {
        id: 1,
        name: "Chapter 1: Farm Friends",
        animals: [
            { name: "Dog", emoji: "🐶", sound: "assets/sounds/dog.mp3" },
            { name: "Cat", emoji: "🐱", sound: "assets/sounds/cat.mp3" },
            { name: "Cow", emoji: "🐮", sound: "assets/sounds/cow.mp3" },
            { name: "Horse", emoji: "🐴", sound: "assets/sounds/horse.mp3" },
            { name: "Rooster", emoji: "🐓", sound: "assets/sounds/rooster.mp3" },
            { name: "Duck", emoji: "🦆", sound: "assets/sounds/duck.mp3" }
        ],
        requiredScore: 50 // Score required to unlock next chapter
    },
    {
        id: 2,
        name: "Chapter 2: Wild Animals",
        animals: [
            { name: "Lion", emoji: "🦁", sound: "assets/sounds/lion.mp3" },
            { name: "Elephant", emoji: "🐘", sound: "assets/sounds/Elephant.mp3" },
            { name: "Monkey", emoji: "🐒", sound: "assets/sounds/Monkey.mp3" }, 
            { name: "Tiger", emoji: "🐯", sound: "assets/sounds/Tiger.mp3" }
        ],
        requiredScore: 100 // Cumulative Score needed to pass this chapter
    },
    {
        id: 3,
        name: "Chapter 3: Birds & Bugs",
        animals: [
            { name: "Owl", emoji: "🦉", sound: "assets/sounds/owl.mp3" },
            { name: "Parrot", emoji: "🦜", sound: "assets/sounds/Parot.mp3" },
            { name: "Frog", emoji: "🐸", sound: "assets/sounds/frogs.mp3" },
            { name: "Bee", emoji: "🐝", sound: "assets/sounds/bee.mp3" },
            { name: "Snake", emoji: "🐍", sound: "assets/sounds/snake.mp3" }
        ],
        requiredScore: Infinity // Last chapter
    }
];

// Fallback Speech Synthesizer for animals without direct audio linked
const synthesizeSpeech = (text) => {
    return new Promise((resolve) => {
        const msg = new SpeechSynthesisUtterance(text);
        msg.rate = 0.8;
        msg.pitch = 1.5; // High pitch for kids
        msg.onend = resolve;
        window.speechSynthesis.speak(msg);
    });
};

// Game State
let currentChapterIndex = 0;
let score = 0;
let consecutiveMatches = 0;
let currentAnimals = [];
let correctAnimal = null;
let isPlaying = false;
let isWaitingForNext = false;

// DOM Elements
const chapterTitleEl = document.getElementById('chapter-title');
const scoreEl = document.getElementById('score');
const starsEl = document.getElementById('stars');
const animalGrid = document.getElementById('animal-grid');
const audioEl = document.getElementById('animal-sound');
const replayBtn = document.getElementById('replay-btn');
const feedbackOverlay = document.getElementById('feedback-overlay');
const feedbackTitle = document.getElementById('feedback-title');
const feedbackMessage = document.getElementById('feedback-message');
const nextBtn = document.getElementById('next-btn');
const chapterOverlay = document.getElementById('chapter-overlay');
const nextChapterBtn = document.getElementById('next-chapter-btn');

// Correct/Wrong basic sounds
const playFeedbackSound = (isCorrect) => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    if (isCorrect) {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.1);
        osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.5, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.5);
    } else {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.5, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.5);
    }
};

// Utility: Shuffle Array
const shuffleArray = (array) => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
};

// Initialization
const initGame = () => {
    currentChapterIndex = 0;
    score = 0;
    consecutiveMatches = 0;
    updateScore();
    startRound();
};

const startRound = () => {
    isWaitingForNext = false;
    feedbackOverlay.classList.add('hidden');
    chapterOverlay.classList.add('hidden');
    nextBtn.classList.add('hidden');
    
    const currentChapter = chapters[currentChapterIndex];
    chapterTitleEl.innerText = currentChapter.name;
    
    // Pick 4 random animals from the current chapter's pool
    const shuffledPool = shuffleArray(currentChapter.animals);
    currentAnimals = shuffledPool.slice(0, 4);
    
    // Pick 1 correct animal
    correctAnimal = currentAnimals[Math.floor(Math.random() * currentAnimals.length)];
    
    renderCards();
    
    // Delay playing sound slightly to let UI render
    setTimeout(playAnimalSound, 500); 
};

const renderCards = () => {
    animalGrid.innerHTML = '';
    currentAnimals.forEach(animal => {
        const card = document.createElement('div');
        card.className = 'animal-card';
        card.dataset.name = animal.name;
        
        if (animal.img) {
            const img = document.createElement('img');
            img.src = animal.img;
            img.alt = animal.name;
            card.appendChild(img);
        } else {
            const emoji = document.createElement('div');
            emoji.className = 'emoji';
            emoji.innerText = animal.emoji;
            card.appendChild(emoji);
        }
        
        const nameLabel = document.createElement('div');
        nameLabel.className = 'animal-name';
        nameLabel.innerText = animal.name;
        card.appendChild(nameLabel);
        
        card.addEventListener('click', () => handleCardClick(card, animal));
        animalGrid.appendChild(card);
    });
};

const playAnimalSound = () => {
    if(!correctAnimal) return;
    isPlaying = true;
    
    if (correctAnimal.sound) {
        audioEl.src = correctAnimal.sound;
        audioEl.play().catch(e => {
            console.warn("Audio playback failed (usually requires interaction first)", e);
            replayBtn.style.animation = "bounce 1s";
            setTimeout(() => replayBtn.style.animation = "", 1000);
        }).finally(() => {
            isPlaying = false;
        });
    } else {
        synthesizeSpeech(`${correctAnimal.name} sound!`).then(() => isPlaying = false);
    }
};

const handleCardClick = (cardEl, selectedAnimal) => {
    if (isWaitingForNext) return;
    
    if (selectedAnimal.name === correctAnimal.name) {
        isWaitingForNext = true;
        cardEl.classList.add('correct');
        score += 10;
        consecutiveMatches++;
        updateScore();
        playFeedbackSound(true);
        createConfetti();
        
        const currentChapter = chapters[currentChapterIndex];
        
        // Wait briefly to show the correct feedback animations before checking chapter progression
        setTimeout(() => {
            if (score >= currentChapter.requiredScore && currentChapterIndex < chapters.length - 1) {
                showChapterComplete();
            } else {
                showFeedback(true, selectedAnimal);
            }
        }, 300);
        
    } else {
        if (cardEl.classList.contains('wrong')) return; 
        cardEl.classList.add('wrong');
        consecutiveMatches = 0;
        updateScore();
        playFeedbackSound(false);
        showFeedback(false, selectedAnimal);
    }
};

const showFeedback = (isCorrect, animal) => {
    feedbackOverlay.classList.remove('hidden');
    if (isCorrect) {
        feedbackTitle.innerText = "Correct! 🎉";
        feedbackTitle.style.color = "var(--correct-color)";
        feedbackMessage.innerText = `It's a ${animal.name} ${animal.emoji}!`;
        nextBtn.classList.remove('hidden');
    } else {
        feedbackTitle.innerText = "Try Again!";
        feedbackTitle.style.color = "var(--error-color)";
        feedbackMessage.innerText = `That was a ${animal.name} ${animal.emoji}. Listen closely to the sound!`;
        
        setTimeout(() => {
            feedbackOverlay.classList.add('hidden');
        }, 2000);
    }
};

const showChapterComplete = () => {
    feedbackOverlay.classList.add('hidden'); // Hide simple feedback overlay
    chapterOverlay.classList.remove('hidden'); // Show chapter complete overlay
};

const updateScore = () => {
    scoreEl.innerText = score;
    starsEl.innerText = '⭐'.repeat(Math.min(consecutiveMatches, 5));
};

// Event Listeners
replayBtn.addEventListener('click', () => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') {
        ctx.resume();
    }
    playAnimalSound();
});
nextBtn.addEventListener('click', startRound);

nextChapterBtn.addEventListener('click', () => {
    currentChapterIndex++;
    consecutiveMatches = 0;
    updateScore();
    startRound();
});

// Simple Confetti
const createConfetti = () => {
    const canvas = document.getElementById('confetti-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    const particles = [];
    const colors = ['#f44336', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#03a9f4', '#00bcd4', '#009688', '#4CAF50', '#8BC34A', '#CDDC39', '#FFEB3B', '#FFC107', '#FF9800', '#FF5722'];
    
    for (let i = 0; i < 150; i++) {
        particles.push({
            x: canvas.width / 2,
            y: canvas.height / 2,
            r: Math.random() * 6 + 2,
            dx: Math.random() * 15 - 7.5,
            dy: Math.random() * -15 - 5,
            color: colors[Math.floor(Math.random() * colors.length)]
        });
    }
    
    const animateConfetti = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let active = false;
        particles.forEach(p => {
            p.x += p.dx;
            p.y += p.dy;
            p.dy += 0.5; // Gravity
            if (p.y < canvas.height) active = true;
            
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();
        });
        
        if (active) {
            requestAnimationFrame(animateConfetti);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    };
    
    animateConfetti();
};

// --- Navigation & Learn Mode ---
const homeScreen = document.getElementById('home-screen');
const learnScreen = document.getElementById('learn-screen');
const playScreen = document.getElementById('play-screen');
const btnGotoLearn = document.getElementById('btn-goto-learn');
const btnGotoPlay = document.getElementById('btn-goto-play');
const btnLearnBack = document.getElementById('btn-learn-back');
const btnPlayBack = document.getElementById('btn-play-back');
const learnGrid = document.getElementById('learn-grid');

const showScreen = (screen) => {
    homeScreen.classList.add('hidden');
    learnScreen.classList.add('hidden');
    playScreen.classList.add('hidden');
    screen.classList.remove('hidden');
};

btnGotoLearn.addEventListener('click', () => {
    initLearnMode();
    showScreen(learnScreen);
});

btnGotoPlay.addEventListener('click', () => {
    initGame();
    showScreen(playScreen);
});

btnLearnBack.addEventListener('click', () => {
    if(!audioEl.paused) audioEl.pause();
    showScreen(homeScreen);
});

btnPlayBack.addEventListener('click', () => {
    if(!audioEl.paused) audioEl.pause();
    showScreen(homeScreen);
});

const playAnyAnimalSound = (animal) => {
    if (animal.sound) {
        audioEl.src = animal.sound;
        audioEl.play().catch(e => console.warn("Audio play failed:", e));
    } else {
        synthesizeSpeech(`${animal.name} sound!`);
    }
};

const initLearnMode = () => {
    learnGrid.innerHTML = '';
    const allAnimals = chapters.flatMap(c => c.animals).filter(a => a.sound || a.name);
    allAnimals.forEach(animal => {
        const card = document.createElement('div');
        card.className = 'animal-card';
        
        if (animal.img) {
            const img = document.createElement('img');
            img.src = animal.img;
            img.alt = animal.name;
            card.appendChild(img);
        } else {
            const emoji = document.createElement('div');
            emoji.className = 'emoji';
            emoji.innerText = animal.emoji;
            card.appendChild(emoji);
        }
        
        const nameLabel = document.createElement('div');
        nameLabel.className = 'animal-name';
        nameLabel.innerText = animal.name;
        card.appendChild(nameLabel);
        
        card.addEventListener('click', () => {
            card.classList.add('correct');
            setTimeout(() => card.classList.remove('correct'), 500);
            playAnyAnimalSound(animal);
        });
        
        learnGrid.appendChild(card);
    });
};

// Start on home screen
document.addEventListener('DOMContentLoaded', () => {
    showScreen(homeScreen);
});
