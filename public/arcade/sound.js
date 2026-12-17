// Short Web Audio effects for the sound hooks in crisp-game-lib.
var sss = (() => {
  let audio;
  const tones = {
    coin: 900,
    laser: 510,
    explosion: 95,
    powerUp: 380,
    jump: 290,
    hit: 155,
    select: 660,
    click: 430,
    random: 245,
  };
  const idle = () => {};
  function startAudio() {
    if (!window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(idle);
  }
  function play(effect) {
    if (!audio || audio.state !== "running") return;
    const oscillator = audio.createOscillator(),
      gain = audio.createGain();
    const t = audio.currentTime;
    const pitch = tones[effect] || 320;
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(pitch, t);
    oscillator.frequency.exponentialRampToValueAtTime(
      pitch * (pitch > 200 ? 1.5 : 0.4),
      t + 0.1,
    );
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(t);
    oscillator.stop(t + 0.15);
  }
  return {
    startAudio,
    play,
    init: idle,
    update: idle,
    setTempo: idle,
    setQuantize: idle,
    playBgm: idle,
    stopBgm: idle,
    playMml: idle,
    stopMml: idle,
  };
})();
