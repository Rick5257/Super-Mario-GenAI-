export class AudioManager {
  ctx: AudioContext | null = null;
  isPlayingBgm: boolean = false;
  nextNoteTime: number = 0;
  timerID: number | undefined;
  
  // Simple cheerful melody
  melody = [
    { freq: 261.63, dur: 0.2 }, { freq: 329.63, dur: 0.2 }, { freq: 392.00, dur: 0.2 }, { freq: 0, dur: 0.2 },
    { freq: 261.63, dur: 0.2 }, { freq: 329.63, dur: 0.2 }, { freq: 392.00, dur: 0.2 }, { freq: 0, dur: 0.2 },
    { freq: 440.00, dur: 0.4 }, { freq: 392.00, dur: 0.4 }, { freq: 329.63, dur: 0.4 }, { freq: 261.63, dur: 0.4 },
    { freq: 392.00, dur: 0.4 }, { freq: 329.63, dur: 0.4 }, { freq: 293.66, dur: 0.4 }, { freq: 246.94, dur: 0.4 },
  ];
  noteIndex = 0;

  constructor() {
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.error("Web Audio API not supported");
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playJump() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(600, this.ctx.currentTime + 0.1);
    
    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }

  playKill() {
     if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(10, this.ctx.currentTime + 0.1);
    
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.1);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }
  
  playCoin() {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, this.ctx.currentTime); // B5
    osc.frequency.setValueAtTime(1318.51, this.ctx.currentTime + 0.08); // E6
    
    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.3);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 0.3);
  }

  playWin() {
     if (!this.ctx) return;
     const now = this.ctx.currentTime;
     // Victory fanfare
     [523.25, 659.25, 783.99, 1046.50, 0, 783.99, 1046.50].forEach((freq, i) => {
        if (freq === 0) return;
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.type = 'square';
        osc.frequency.value = freq;
        const startTime = now + i * 0.12;
        gain.gain.setValueAtTime(0.05, startTime);
        gain.gain.linearRampToValueAtTime(0, startTime + 0.2);
        osc.start(startTime);
        osc.stop(startTime + 0.2);
     });
  }
  
  playDie() {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(300, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(50, this.ctx.currentTime + 0.8);
      
      gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.8);
      
      osc.start();
      osc.stop(this.ctx.currentTime + 0.8);
  }

  startBGM() {
    if (this.isPlayingBgm || !this.ctx) return;
    this.isPlayingBgm = true;
    this.noteIndex = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.scheduler();
  }

  stopBGM() {
    this.isPlayingBgm = false;
    if (this.timerID) window.clearTimeout(this.timerID);
  }

  scheduler = () => {
    if (!this.isPlayingBgm || !this.ctx) return;
    
    // Schedule ahead
    while (this.nextNoteTime < this.ctx.currentTime + 0.1) {
        this.playNote(this.melody[this.noteIndex]);
        this.nextNoteTime += this.melody[this.noteIndex].dur;
        this.noteIndex = (this.noteIndex + 1) % this.melody.length;
    }
    this.timerID = window.setTimeout(this.scheduler, 25);
  }

  playNote(note: {freq: number, dur: number}) {
      if (!this.ctx || note.freq === 0) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.type = 'triangle'; // Softer, flute-like for BGM
      osc.frequency.value = note.freq;
      
      gain.gain.setValueAtTime(0.03, this.nextNoteTime);
      gain.gain.linearRampToValueAtTime(0, this.nextNoteTime + note.dur - 0.05);
      
      osc.start(this.nextNoteTime);
      osc.stop(this.nextNoteTime + note.dur);
  }
}

export const audioManager = new AudioManager();