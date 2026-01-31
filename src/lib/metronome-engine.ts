/**
 * Precision Metronome Engine using Web Audio API
 * Uses lookahead scheduling for sample-accurate timing
 * NOT using setInterval for audio timing (critical requirement)
 */

export type BeatCallback = (beat: number, measure: number, bpm: number) => void;
export type MeasureCallback = (measure: number, bpm: number) => void;
export type TempoChangeCallback = (newBpm: number) => void;

export interface MetronomeConfig {
  bpm: number;
  beatsPerMeasure: number;
  volume: number;
}

export interface ScheduledNote {
  time: number;
  beat: number;
  measure: number;
  bpm: number;
}

export class MetronomeEngine {
  private audioContext: AudioContext | null = null;
  private isPlaying: boolean = false;
  private bpm: number = 120;
  private beatsPerMeasure: number = 4;
  private volume: number = 0.5;
  
  // Timing-related
  private nextNoteTime: number = 0;
  private currentBeat: number = 0;
  private currentMeasure: number = 0;
  private scheduleAheadTime: number = 0.1; // 100ms lookahead
  private lookahead: number = 25.0; // 25ms scheduling interval
  private scheduleTimer: number | null = null;
  
  // Callbacks
  private onBeat: BeatCallback | null = null;
  private onMeasure: MeasureCallback | null = null;
  private onTempoChange: TempoChangeCallback | null = null;
  
  // State machine for tempo changes
  private pendingTempoChange: number | null = null;
  private tempoChangeMeasure: number = 0;
  private isTempoChangePending: boolean = false;

  // Audio buffers
  private highClickBuffer: AudioBuffer | null = null;
  private lowClickBuffer: AudioBuffer | null = null;

  constructor(config?: Partial<MetronomeConfig>) {
    if (config) {
      this.bpm = config.bpm || 120;
      this.beatsPerMeasure = config.beatsPerMeasure || 4;
      this.volume = config.volume || 0.5;
    }
  }

  /**
   * Initialize audio context and create click sounds
   */
  async init(): Promise<void> {
    if (this.audioContext) {
      return;
    }

    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      await this.audioContext.resume();
      
      // Generate click sounds
      await this.generateClickSounds();
    } catch (error) {
      console.error('Failed to initialize audio context:', error);
      throw new Error('Audio initialization failed. Please ensure your browser supports Web Audio API.');
    }
  }

  /**
   * Generate synthesized click sounds (no external files needed)
   */
  private async generateClickSounds(): Promise<void> {
    if (!this.audioContext) return;

    const sampleRate = this.audioContext.sampleRate;
    const duration = 0.05; // 50ms click

    // High click (downbeat)
    const highBuffer = this.audioContext.createBuffer(1, sampleRate * duration, sampleRate);
    const highData = highBuffer.getChannelData(0);
    for (let i = 0; i < highData.length; i++) {
      const t = i / sampleRate;
      highData[i] = Math.sin(2 * Math.PI * 1000 * t) * Math.exp(-t * 50);
    }
    this.highClickBuffer = highBuffer;

    // Low click (other beats)
    const lowBuffer = this.audioContext.createBuffer(1, sampleRate * duration, sampleRate);
    const lowData = lowBuffer.getChannelData(0);
    for (let i = 0; i < lowData.length; i++) {
      const t = i / sampleRate;
      lowData[i] = Math.sin(2 * Math.PI * 800 * t) * Math.exp(-t * 50);
    }
    this.lowClickBuffer = lowBuffer;
  }

  /**
   * Schedule a single note at the specified time
   */
  private scheduleNote(time: number, beat: number, measure: number): void {
    if (!this.audioContext) return;

    const isDownbeat = beat === 0;
    const clickBuffer = isDownbeat ? this.highClickBuffer : this.lowClickBuffer;

    if (!clickBuffer) return;

    const source = this.audioContext.createBufferSource();
    source.buffer = clickBuffer;

    const gainNode = this.audioContext.createGain();
    gainNode.gain.value = this.volume;
    gainNode.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

    source.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    source.start(time);
    source.stop(time + 0.06);

    // Call visual callbacks (scheduled for when the note plays)
    // Use setTimeout to trigger visual changes at the right moment
    const timeUntilNote = (time - this.audioContext.currentTime) * 1000;
    setTimeout(() => {
      if (this.onBeat) {
        this.onBeat(beat, measure, this.bpm);
      }
      
      // Trigger measure callback on downbeat
      if (isDownbeat && this.onMeasure) {
        this.onMeasure(measure, this.bpm);
      }
    }, Math.max(0, timeUntilNote));
  }

  /**
   * Main scheduler function - runs on interval
   */
  private scheduler(): void {
    if (!this.audioContext || !this.isPlaying) return;

    // Schedule notes ahead of current time
    while (this.nextNoteTime < this.audioContext.currentTime + this.scheduleAheadTime) {
      
      // Check if we need to change tempo
      if (this.isTempoChangePending && this.currentBeat === 0 && this.currentMeasure === this.tempoChangeMeasure) {
        if (this.pendingTempoChange !== null) {
          this.bpm = this.pendingTempoChange;
          this.pendingTempoChange = null;
          this.isTempoChangePending = false;
          
          if (this.onTempoChange) {
            this.onTempoChange(this.bpm);
          }
        }
      }

      this.scheduleNote(this.nextNoteTime, this.currentBeat, this.currentMeasure);

      // Advance to next note
      const secondsPerBeat = 60.0 / this.bpm;
      this.nextNoteTime += secondsPerBeat;

      // Advance beat and measure counters
      this.currentBeat++;
      if (this.currentBeat >= this.beatsPerMeasure) {
        this.currentBeat = 0;
        this.currentMeasure++;
      }
    }
  }

  /**
   * Start the metronome
   */
  async start(): Promise<void> {
    if (this.isPlaying) return;

    await this.init();
    
    if (!this.audioContext) {
      throw new Error('Audio context not initialized');
    }

    // Resume audio context if suspended
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }

    this.isPlaying = true;
    this.currentBeat = 0;
    this.currentMeasure = 0;
    this.nextNoteTime = this.audioContext.currentTime + 0.05;

    // Start the scheduler
    this.scheduleTimer = window.setInterval(() => {
      this.scheduler();
    }, this.lookahead);
  }

  /**
   * Stop the metronome
   */
  stop(): void {
    this.isPlaying = false;

    if (this.scheduleTimer !== null) {
      clearInterval(this.scheduleTimer);
      this.scheduleTimer = null;
    }

    this.currentBeat = 0;
    this.currentMeasure = 0;
  }

  /**
   * Schedule a tempo change on the next measure
   */
  scheduleTempoChange(newBpm: number, measuresUntilChange: number = 1): void {
    if (!this.isPlaying) {
      this.bpm = newBpm;
      return;
    }

    this.pendingTempoChange = newBpm;
    this.tempoChangeMeasure = this.currentMeasure + measuresUntilChange;
    this.isTempoChangePending = true;
  }

  /**
   * Immediately change tempo (for seamless transitions during practice)
   */
  setTempo(newBpm: number): void {
    this.bpm = Math.max(40, Math.min(240, newBpm));
  }

  /**
   * Get current tempo
   */
  getTempo(): number {
    return this.bpm;
  }

  /**
   * Set volume
   */
  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  /**
   * Set beats per measure
   */
  setBeatsPerMeasure(beats: number): void {
    this.beatsPerMeasure = Math.max(2, Math.min(8, beats));
  }

  /**
   * Check if metronome is playing
   */
  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  /**
   * Get current beat (0-based)
   */
  getCurrentBeat(): number {
    return this.currentBeat;
  }

  /**
   * Get current measure
   */
  getCurrentMeasure(): number {
    return this.currentMeasure;
  }

  /**
   * Set beat callback
   */
  onBeatEvent(callback: BeatCallback): void {
    this.onBeat = callback;
  }

  /**
   * Set measure callback
   */
  onMeasureEvent(callback: MeasureCallback): void {
    this.onMeasure = callback;
  }

  /**
   * Set tempo change callback
   */
  onTempoChangeEvent(callback: TempoChangeCallback): void {
    this.onTempoChange = callback;
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.stop();
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }

    this.onBeat = null;
    this.onMeasure = null;
    this.onTempoChange = null;
  }
}

export default MetronomeEngine;
