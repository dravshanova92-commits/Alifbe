
const alphabet = [
    "A", "B", "D", "E", "F", "G", "H",
    "I", "J", "K", "L", "M", "N", "O",
    "P", "Q", "R", "S", "T", "U", "V",
    "X", "Y", "Z", "O‘", "G‘", "Sh", "Ch", "Ng"
];

const lessons = [
    { word: "ONA", parts: ["O", "NA"], emoji: "👩", hint: "Mehribon inson — ona." },
    { word: "OTA", parts: ["O", "TA"], emoji: "👨", hint: "Oilamizdagi aziz inson — ota." },
    { word: "BOLA", parts: ["BO", "LA"], emoji: "🧒", hint: "Kichkina farzand — bola." },
    { word: "OLMA", parts: ["OL", "MA"], emoji: "🍎", hint: "Mazali meva — olma." },
    { word: "ANOR", parts: ["A", "NOR"], emoji: "🍎", hint: "Qizil donali meva — anor." },
    { word: "KITOB", parts: ["KI", "TOB"], emoji: "📚", hint: "O‘qish uchun kerakli narsa — kitob." },
    { word: "MAKTAB", parts: ["MAK", "TAB"], emoji: "🏫", hint: "Bilim oladigan joy — maktab." },
    { word: "DARAXT", parts: ["DA", "RAXT"], emoji: "🌳", hint: "Barglari va shoxlari bor — daraxt." },
    { word: "QUYOSH", parts: ["QU", "YOSH"], emoji: "☀️", hint: "Osmonda nur sochadi — quyosh." },
    { word: "KAPALAK", parts: ["KA", "PA", "LAK"], emoji: "🦋", hint: "Rang-barang qanotli hasharot — kapalak." }
];

let current = 0;
let stars = 0;
let completed = new Set();
let soundOn = true;
let recognition = null;
let listening = false;

const $ = id => document.getElementById(id);

// Harflar va apostroflarni normallashtirish
function normalize(value) {
    return value
        .toLocaleUpperCase("uz-UZ")
        .replace(/[‘’ʻ`´']/g, "")
        .replace(/\s+/g, "")
        .replace(/[^A-Z]/g, "");
}

// Matnni ovoz chiqarib o‘qish
function speak(text) {
    if (!soundOn || !("speechSynthesis" in window)) return;

    speechSynthesis.cancel();

    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = "uz-UZ";
    voice.rate = 0.75;
    voice.pitch = 1.15;

    speechSynthesis.speak(voice);
}

// Alifboni chiqarish
function renderAlphabet() {
    const alphabetBox = $("alphabet");
    alphabetBox.innerHTML = "";

    alphabet.forEach(letter => {
        const button = document.createElement("button");

        button.className = "letter";
        button.textContent = letter;

        button.addEventListener("click", () => {
            speak(letter);
        });

        alphabetBox.appendChild(button);
    });
}

// Mashqni ekranga chiqarish
function renderLesson() {
    const lesson = lessons[current];

    $("lessonNumber").textContent = `${current + 1}-MASHQ`;
    $("wordEmoji").textContent = lesson.emoji;
    $("word").textContent = lesson.word;
    $("hint").textContent = lesson.hint;

    $("syllables").innerHTML = "";

    lesson.parts.forEach(part => {
        const button = document.createElement("button");

        button.className = "syllable";
        button.textContent = part;

        button.addEventListener("click", () => {
            speak(part);
        });

        $("syllables").appendChild(button);
    });

    $("counter").textContent =
        `${current + 1} / ${lessons.length}`;

    $("prevBtn").disabled = current === 0;

    $("nextBtn").textContent =
        current === lessons.length - 1
            ? "Boshidan ↻"
            : "Keyingi →";

    $("answer").value = "";

    $("status").textContent = completed.has(current)
        ? "Bu mashqni bajargansan! ⭐"
        : "Tayyor bo‘lsang, boshlaymiz!";
}

// Natijalarni yangilash
function updateProgress() {
    $("stars").textContent = stars;

    $("progressText").textContent =
        `${completed.size} / ${lessons.length}`;

    $("progressBar").style.width =
        `${completed.size / lessons.length * 100}%`;
}

// G‘alaba ovozi
function playVictorySound() {
    if (!soundOn) return;

    try {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        const context = new AudioContextClass();

        [523, 659, 784, 1047].forEach((frequency, index) => {
            const oscillator = context.createOscillator();
            const gain = context.createGain();

            const start = context.currentTime + index * 0.12;

            oscillator.frequency.value = frequency;
            oscillator.type = "sine";

            gain.gain.setValueAtTime(0.001, start);
            gain.gain.exponentialRampToValueAtTime(0.15, start + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);

            oscillator.connect(gain);
            gain.connect(context.destination);

            oscillator.start(start);
            oscillator.stop(start + 0.3);
        });

        setTimeout(() => context.close(), 1200);
    } catch (error) {
        console.warn("Ovoz effekti ishlamadi:", error);
    }
}

// Rangli portlash
function createConfetti() {
    const colors = [
        "#ff719e",
        "#ffcf57",
        "#6857e8",
        "#65d9b0",
        "#65b8ff",
        "#ff9c54"
    ];

    for (let i = 0; i < 85; i++) {
        const piece = document.createElement("div");

        piece.className = "confetti";
        piece.style.left = Math.random() * 100 + "vw";
        piece.style.backgroundColor =
            colors[Math.floor(Math.random() * colors.length)];

        piece.style.animationDelay = Math.random() * 0.5 + "s";

        document.body.appendChild(piece);

        setTimeout(() => piece.remove(), 2600);
    }
}

// To‘g‘ri javob
function celebrate() {
    const firstTime = !completed.has(current);

    if (firstTime) {
        completed.add(current);
        stars++;
        updateProgress();
    }

    $("successText").textContent =
        `“${lessons[current].word}” so‘zini to‘g‘ri o‘qiding!`;

    $("successModal").classList.add("show");
    $("successModal").setAttribute("aria-hidden", "false");

    createConfetti();
    playVictorySound();

    speak("Barakalla! Juda yaxshi o‘qiding!");
}

// Javobni tekshirish
function checkAnswer(value) {
    const answer = normalize(value);
    const correct = normalize(lessons[current].word);

    if (!answer) {
        $("status").textContent =
            "Avval so‘zni ayt yoki yozib ko‘r!";
        return;
    }

    if (answer === correct) {
        celebrate();
    } else {
        $("status").textContent =
            "Yana bir bor urinib ko‘r! 💪";

        speak(lessons[current].parts.join(" ... "));
    }
}

// Mikrofon orqali o‘qish
function startMicrophone() {
    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        $("status").textContent =
            "Mikrofon tanish funksiyasi mavjud emas. So‘zni yozib tekshir.";

        return;
    }

    if (listening) return;

    recognition = new SpeechRecognition();

    recognition.lang = "uz-UZ";
    recognition.interimResults = false;
    recognition.maxAlternatives = 5;

    listening = true;

    $("micBtn").disabled = true;
    $("micBtn").textContent = "🎧 Tinglayapman...";

    $("status").textContent =
        "So‘zni aniq talaffuz qil!";

    recognition.onresult = event => {
        const alternatives = Array.from(event.results[0])
            .map(result => normalize(result.transcript));

        const correct = normalize(lessons[current].word);

        if (alternatives.includes(correct)) {
            checkAnswer(lessons[current].word);
        } else {
            $("status").textContent =
                "So‘z aniq eshitilmadi. Yana urinib ko‘r!";
        }
    };

    recognition.onerror = event => {
        $("status").textContent =
            event.error === "not-allowed"
                ? "Mikrofonga ruxsat berilmadi. So‘zni yozib tekshir."
                : "Ovoz aniqlanmadi. Yana urinib ko‘r!";
    };

    recognition.onend = () => {
        listening = false;

        $("micBtn").disabled = false;
        $("micBtn").textContent = "🎙️ Mikrofonni bosib o‘qi";
    };

    try {
        recognition.start();
    } catch (error) {
        listening = false;
        $("micBtn").disabled = false;
        $("micBtn").textContent = "🎙️ Mikrofonni bosib o‘qi";

        $("status").textContent =
            "Mikrofonni ishga tushirib bo‘lmadi.";
    }
}

// Tugmalar
$("listenBtn").addEventListener("click", () => {
    speak(lessons[current].parts.join(" ... "));
});

$("micBtn").addEventListener("click", startMicrophone);

$("checkBtn").addEventListener("click", () => {
    checkAnswer($("answer").value);
});

$("answer").addEventListener("keydown", event => {
    if (event.key === "Enter") {
        checkAnswer(event.target.value);
    }
});

$("prevBtn").addEventListener("click", () => {
    if (current > 0) {
        current--;
        renderLesson();
    }
});

$("nextBtn").addEventListener("click", () => {
    current = current === lessons.length - 1
        ? 0
        : current + 1;

    renderLesson();
});

$("continueBtn").addEventListener("click", () => {
    $("successModal").classList.remove("show");
    $("successModal").setAttribute("aria-hidden", "true");

    if (current < lessons.length - 1) {
        current++;
        renderLesson();
    }
});

// Dastlabki ishga tushirish
renderAlphabet();
renderLesson();
updateProgress();
