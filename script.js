let currentSpeed = 0;
let isOscillating = false;

const blades = document.getElementById('blades');
const fanAssembly = document.getElementById('fan-assembly');
const buttons = document.querySelectorAll('.btn');

// --- Audio Context & Nodes ---
let audioCtx;
let noiseSource;
let gainNode;
let filterNode;
let isAudioInitialized = false;

function initAudio() {
    if (isAudioInitialized) return;

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();

    // Create Brown Noise Buffer
    const bufferSize = audioCtx.sampleRate * 2; // 2 seconds buffer
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        // Brown noise: integrate white noise
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = data[i];
        data[i] *= 3.5; // Compensate for gain loss
    }

    // Nodes setup
    // We create the source every time we start, but here we just prep the graph structure concept
    // Actual graph is built in startSound()

    isAudioInitialized = true;
}

let lastOut = 0;

function startSound() {
    if (!audioCtx) initAudio();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    if (!noiseSource) {
        // Create Source
        const bufferSize = audioCtx.sampleRate * 2;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            data[i] = (lastOut + (0.02 * white)) / 1.02;
            lastOut = data[i];
            data[i] *= 3.5;
        }

        noiseSource = audioCtx.createBufferSource();
        noiseSource.buffer = buffer;
        noiseSource.loop = true;

        // Create Filter (LowPass to make it hummy)
        filterNode = audioCtx.createBiquadFilter();
        filterNode.type = 'lowpass';
        filterNode.frequency.value = 100; // Default low

        // Create Gain (Volume)
        gainNode = audioCtx.createGain();
        gainNode.gain.value = 0;

        // Connect graph
        noiseSource.connect(filterNode);
        filterNode.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        noiseSource.start();
    }
}

function updateSound(speed) {
    if (!audioCtx) return;

    const now = audioCtx.currentTime;

    if (speed === 0) {
        // Fade out
        if (gainNode) {
            gainNode.gain.linearRampToValueAtTime(0, now + 0.5);
        }
    } else {
        // Ensure sound is running
        startSound();

        // Parameters for each speed
        let volume = 0;
        let frequency = 100;

        switch (speed) {
            case 1:
                volume = 0.1;
                frequency = 120;
                break;
            case 2:
                volume = 0.2;
                frequency = 180;
                break;
            case 3:
                volume = 0.35;
                frequency = 260;
                break;
        }

        // Ramp to new values
        gainNode.gain.linearRampToValueAtTime(volume, now + 1);
        filterNode.frequency.linearRampToValueAtTime(frequency, now + 1);
    }
}

function setSpeed(speed) {
    // Initialize audio on first interaction
    if (!isAudioInitialized && speed > 0) {
        initAudio();
    }

    currentSpeed = speed;

    // Update UI (Buttons)
    buttons.forEach((btn, index) => {
        if (index === speed) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // Reset Animation Classes
    blades.classList.remove('spin', 'speed-1', 'speed-2', 'speed-3');
    // Also remove speed classes from head (for ribbons)
    document.querySelector('.fan-head').classList.remove('speed-1', 'speed-2', 'speed-3');

    // Remove all speed classes from body (for dog)
    document.body.classList.remove('fan-on', 'speed-1', 'speed-2', 'speed-3');

    // Apply New Speed
    if (speed > 0) {
        void blades.offsetWidth;
        blades.classList.add('spin', `speed-${speed}`);
        document.querySelector('.fan-head').classList.add(`speed-${speed}`);

        // Add speed class to body for dog animations
        document.body.classList.add('fan-on', `speed-${speed}`);

        // Remove inertia if it was there
        blades.style.animation = '';
    } else {
        // INERTIA STOP: Instead of removing class immediately, let it spin down
        // We use a custom animation for stopping
        blades.style.animation = 'spin-stop 4s ease-out forwards';
    }

    // Update Audio
    updateSound(speed);
}

function toggleSwing() {
    const toggle = document.getElementById('swing-toggle');
    isOscillating = toggle.checked;

    if (isOscillating) {
        fanAssembly.classList.add('oscillating');
    } else {
        fanAssembly.classList.remove('oscillating');
        fanAssembly.style.transform = 'rotateY(0deg)';
    }
}

function setTilt(val) {
    // Rotate X axis for tilt
    // We need to maintain the Y rotation if it's swinging, but CSS animation handles Y.
    // So we apply X rotation to a wrapper or the assembly itself.
    // Since animation overrides transform, we might need a wrapper.
    // A better way: Wrap the head in a 'tilt-neck'.
    // For now, let's try applying it to the fan-motor and fan-head container logic?
    // Simplest: The 'fan-assembly' pivots. The swing animation uses keyframes.
    // We can't easily mix dynamic transform with keyframe animation on the same element without web animations API or a wrapper.
    // Let's assume the user wants simple tilt. We can rotate the .fan-head inside the assembly!

    const head = document.querySelector('.fan-head');
    const motor = document.querySelector('.fan-motor');
    // Both need to tilt together.
    // Let's rotate the whole assembly container? No, that tilts the base connection.

    // Let's rotate the inner parts.
    head.style.transform = `translateZ(0px) rotateX(${-val}deg)`;
    motor.style.transform = `translate(-50%, -50%) translateZ(-40px) rotateX(${-val}deg)`;
}

function toggleNightMode() {
    document.body.classList.toggle('night-mode');
}

// Add keyframes for stopping inertia dynamically
const styleSheet = document.createElement("style");
styleSheet.innerText = `
@keyframes spin-stop {
    from { transform: translate(-50%, -50%) rotate(0deg); }
    to { transform: translate(-50%, -50%) rotate(720deg); }
}
`;
document.head.appendChild(styleSheet);

// Initialize
setSpeed(0);
