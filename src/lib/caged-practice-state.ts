/**
 * State Machine for CAGED Practice Session
 * Manages tempo transitions, CAGED randomization, and preview system
 */

import { MusicalKey, Shape, ChordType, getAllChordCombinations } from './caged-data';

export type IntervalType = 'measures' | 'seconds';
export type PracticeMode = 'Chord' | 'Scale';

export interface PracticeConfig {
  minBpm: number;
  maxBpm: number;
  intervalType: IntervalType;
  intervalValue: number; // measures or seconds
  chordType: ChordType;
  practiceMode: PracticeMode;
  warningBeats: number; // beats before change to show preview (default: 2)
}

export interface CurrentState {
  bpm: number;
  currentChord: {
    key: MusicalKey;
    shape: Shape;
    type: ChordType;
    name: string;
  } | null;
  nextChord: {
    key: MusicalKey;
    shape: Shape;
    type: ChordType;
    name: string;
  } | null;
  isPlaying: boolean;
  currentMeasure: number;
  currentBeat: number;
  measuresUntilChange: number;
  showPreview: boolean;
  beatSinceLastChange: number;
}

export type StateChangeCallback = (state: CurrentState) => void;

export class CAGEDPracticeStateMachine {
  private config: PracticeConfig;
  private currentState: CurrentState;
  private metronomeEngine: any; // Will be MetronomeEngine instance
  
  private onChange: StateChangeCallback | null = null;
  private intervalTimer: number | null = null;
  private availableCombinations: Array<{
    key: MusicalKey;
    shape: Shape;
    type: ChordType;
    name: string;
  }> = [];
  
  // Timing tracking for time-based intervals
  private lastTempoChangeTime: number = 0;

  constructor(config: Partial<PracticeConfig>) {
    this.config = {
      minBpm: config.minBpm || 60,
      maxBpm: config.maxBpm || 140,
      intervalType: config.intervalType || 'measures',
      intervalValue: config.intervalValue || 4,
      chordType: config.chordType || 'Major',
      practiceMode: config.practiceMode || 'Chord',
      warningBeats: config.warningBeats || 2,
    };

    this.currentState = {
      bpm: (this.config.minBpm + this.config.maxBpm) / 2,
      currentChord: null,
      nextChord: null,
      isPlaying: false,
      currentMeasure: 0,
      currentBeat: 0,
      measuresUntilChange: this.config.intervalValue,
      showPreview: false,
      beatSinceLastChange: 0,
    };

    // Initialize available combinations
    this.refreshCombinations();
  }

  /**
   * Set the metronome engine instance
   */
  setMetronomeEngine(engine: any): void {
    this.metronomeEngine = engine;
  }

  /**
   * Refresh available chord/shape combinations
   */
  private refreshCombinations(): void {
    this.availableCombinations = getAllChordCombinations(this.config.chordType);
  }

  /**
   * Generate a random BPM within the configured range
   */
  private getRandomBpm(): number {
    const range = this.config.maxBpm - this.config.minBpm;
    return Math.floor(this.config.minBpm + Math.random() * range);
  }

  /**
   * Generate a random chord/shape combination
   */
  private getRandomChord(): {
    key: MusicalKey;
    shape: Shape;
    type: ChordType;
    name: string;
  } {
    if (this.availableCombinations.length === 0) {
      this.refreshCombinations();
    }

    const randomIndex = Math.floor(Math.random() * this.availableCombinations.length);
    return { ...this.availableCombinations[randomIndex] };
  }

  /**
   * Generate the next state (BPM and chord)
   */
  private generateNextState(): {
    bpm: number;
    chord: {
      key: MusicalKey;
      shape: Shape;
      type: ChordType;
      name: string;
    };
  } {
    return {
      bpm: this.getRandomBpm(),
      chord: this.getRandomChord(),
    };
  }

  /**
   * Handle beat event from metronome
   */
  onBeat(beat: number, measure: number, bpm: number): void {
    this.currentState.currentBeat = beat;
    this.currentState.bpm = bpm;
    this.currentState.beatSinceLastChange++;

    // Check if we should show preview (coming up next)
    if (this.config.intervalType === 'measures') {
      const beatsUntilChange = this.config.intervalValue * 4 - this.currentState.beatSinceLastChange;
      if (beatsUntilChange <= this.config.warningBeats && this.currentState.nextChord) {
        this.currentState.showPreview = true;
      } else {
        this.currentState.showPreview = false;
      }
    } else {
      // Time-based interval preview logic
      const timeSinceChange = (Date.now() - this.lastTempoChangeTime) / 1000;
      const timeUntilChange = this.config.intervalValue - timeSinceChange;
      const beatsUntilChange = timeUntilChange * (bpm / 60);
      
      if (beatsUntilChange <= this.config.warningBeats && this.currentState.nextChord) {
        this.currentState.showPreview = true;
      } else {
        this.currentState.showPreview = false;
      }
    }

    this.notifyStateChange();
  }

  /**
   * Handle measure event from metronome
   */
  onMeasure(measure: number, bpm: number): void {
    this.currentState.currentMeasure = measure;
    
    // Check if it's time to change (measure-based interval)
    if (this.config.intervalType === 'measures') {
      this.currentState.measuresUntilChange--;
      
      if (this.currentState.measuresUntilChange <= 0) {
        this.performTempoChange();
      }
    }

    this.notifyStateChange();
  }

  /**
   * Perform the actual tempo change
   */
  private performTempoChange(): void {
    const nextState = this.generateNextState();
    
    // Update current state
    if (this.currentState.currentChord) {
      // Current becomes old, next becomes current
      this.currentState.currentChord = this.currentState.nextChord || nextState.chord;
    } else {
      this.currentState.currentChord = nextState.chord;
    }
    
    this.currentState.nextChord = nextState.chord;
    this.currentState.bpm = nextState.bpm;
    this.currentState.beatSinceLastChange = 0;
    this.currentState.measuresUntilChange = this.config.intervalValue;
    this.currentState.showPreview = false;
    this.lastTempoChangeTime = Date.now();

    // Schedule tempo change in metronome engine
    if (this.metronomeEngine) {
      this.metronomeEngine.setTempo(nextState.bpm);
    }
  }

  /**
   * Start time-based interval checking (for seconds-based intervals)
   */
  private startTimeBasedChecking(): void {
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
    }

    this.lastTempoChangeTime = Date.now();

    this.intervalTimer = window.setInterval(() => {
      if (!this.currentState.isPlaying) return;

      const timeSinceChange = (Date.now() - this.lastTempoChangeTime) / 1000;
      
      if (timeSinceChange >= this.config.intervalValue) {
        this.performTempoChange();
      }
    }, 100); // Check every 100ms
  }

  /**
   * Stop time-based checking
   */
  private stopTimeBasedChecking(): void {
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
    }
  }

  /**
   * Start the practice session
   */
  start(): void {
    if (this.currentState.isPlaying) return;

    this.currentState.isPlaying = true;
    this.currentState.currentMeasure = 0;
    this.currentState.currentBeat = 0;
    this.currentState.beatSinceLastChange = 0;
    this.currentState.measuresUntilChange = this.config.intervalValue;
    this.currentState.showPreview = false;

    // Generate initial state
    const initialState = this.generateNextState();
    this.currentState.bpm = initialState.bpm;
    this.currentState.currentChord = initialState.chord;
    this.currentState.nextChord = this.generateNextState().chord;
    this.lastTempoChangeTime = Date.now();

    // Start time-based checking if needed
    if (this.config.intervalType === 'seconds') {
      this.startTimeBasedChecking();
    }

    // Initialize metronome tempo
    if (this.metronomeEngine) {
      this.metronomeEngine.setTempo(this.currentState.bpm);
    }

    this.notifyStateChange();
  }

  /**
   * Stop the practice session
   */
  stop(): void {
    this.currentState.isPlaying = false;
    this.stopTimeBasedChecking();
    this.notifyStateChange();
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<PracticeConfig>): void {
    this.config = { ...this.config, ...newConfig };
    
    // Rebuild combinations if chord type changed
    if (newConfig.chordType !== undefined) {
      this.refreshCombinations();
    }

    // Update measures until change if interval changed
    if (newConfig.intervalValue !== undefined && this.config.intervalType === 'measures') {
      this.currentState.measuresUntilChange = newConfig.intervalValue;
    }

    // Restart time-based checking if needed
    if (this.config.intervalType === 'seconds' && this.currentState.isPlaying) {
      this.startTimeBasedChecking();
    }
  }

  /**
   * Get current state
   */
  getState(): CurrentState {
    return { ...this.currentState };
  }

  /**
   * Get current config
   */
  getConfig(): PracticeConfig {
    return { ...this.config };
  }

  /**
   * Set state change callback
   */
  onStateChange(callback: StateChangeCallback): void {
    this.onChange = callback;
  }

  /**
   * Notify listeners of state change
   */
  private notifyStateChange(): void {
    if (this.onChange) {
      this.onChange({ ...this.currentState });
    }
  }

  /**
   * Force a manual change (for testing or user override)
   */
  forceChange(): void {
    this.performTempoChange();
  }

  /**
   * Reset the state
   */
  reset(): void {
    this.stop();
    this.currentState = {
      bpm: (this.config.minBpm + this.config.maxBpm) / 2,
      currentChord: null,
      nextChord: null,
      isPlaying: false,
      currentMeasure: 0,
      currentBeat: 0,
      measuresUntilChange: this.config.intervalValue,
      showPreview: false,
      beatSinceLastChange: 0,
    };
    this.notifyStateChange();
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.stop();
    this.onChange = null;
  }
}

export default CAGEDPracticeStateMachine;
