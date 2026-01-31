// CAGED System Data Structures
// Comprehensive mapping of all 5 CAGED shapes across 12 keys

export type MusicalKey = 'C' | 'C#' | 'D' | 'D#' | 'E' | 'F' | 'F#' | 'G' | 'G#' | 'A' | 'A#' | 'B';
export type Shape = 'C' | 'A' | 'G' | 'E' | 'D';
export type ChordType = 'Major' | 'Minor';
export type ScaleType = 'Pentatonic' | 'Diatonic';
export type PracticeMode = 'Chord' | 'Scale';

export interface CAGEDShape {
  shape: Shape;
  name: string;
  positions: number[]; // Starting fret positions
  rootNote: number; // String and fret of root note
  pattern: number[][]; // [string][fret] finger pattern
}

export interface ChordShape {
  key: MusicalKey;
  shape: Shape;
  type: ChordType;
  name: string;
  fretboardPositions: FretPosition[];
}

export interface FretPosition {
  string: number; // 1-6 (high E to low E)
  fret: number; // 0-24
  isRoot: boolean;
  isMuted: boolean;
}

export interface CAGEDEntry {
  key: MusicalKey;
  type: ChordType;
  shapes: {
    C: ChordShape;
    A: ChordShape;
    G: ChordShape;
    E: ChordShape;
    D: ChordShape;
  };
}

// All musical keys in order
export const MUSICAL_KEYS: MusicalKey[] = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const SHAPES: Shape[] = ['C', 'A', 'G', 'E', 'D'];

// Root note positions for each CAGED shape (string, fret)
const ROOT_POSITIONS: Record<Shape, { string: number; fret: number }> = {
  C: { string: 5, fret: 3 }, // A string, 3rd fret
  A: { string: 5, fret: 0 }, // A string, open
  G: { string: 6, fret: 3 }, // E string, 3rd fret
  E: { string: 6, fret: 0 }, // E string, open
  D: { string: 4, fret: 0 }, // D string, open
};

// Calculate fret position based on root note offset
function calculateFret(baseString: number, baseFret: number, semitones: number): FretPosition {
  let string = baseString;
  let fret = baseFret + semitones;

  // Handle string crossings with guitar tuning intervals
  while (fret < 0) {
    fret += 5;
    string--;
    if (string < 1) return { string, fret: 0, isRoot: false, isMuted: true };
  }

  // Move to lower strings when fret is too high
  while (fret > 12) {
    const tuningInterval = string === 2 ? 4 : 5; // B to G is 4 semitones, others are 5
    fret -= tuningInterval;
    string++;
    if (string > 6) return { string, fret: 0, isRoot: false, isMuted: true };
  }

  return { string, fret, isRoot: semitones === 0, isMuted: false };
}

// Generate chord positions for a key and shape
function generateChordPositions(key: MusicalKey, shape: Shape, type: ChordType): FretPosition[] {
  const keyIndex = MUSICAL_KEYS.indexOf(key);
  const rootPos = ROOT_POSITIONS[shape];
  
  // Base pattern for Major chord (root, major third, perfect fifth)
  const majorIntervals = [0, 4, 7, 12]; // Root, M3, P5, Root octave
  const minorIntervals = [0, 3, 7, 12]; // Root, m3, P5, Root octave
  
  const intervals = type === 'Major' ? majorIntervals : minorIntervals;
  
  const positions: FretPosition[] = [];
  
  // Generate positions for each interval
  intervals.forEach((interval, index) => {
    const pos = calculateFret(rootPos.string, rootPos.fret, interval);
    positions.push(pos);
    
    // Add additional notes for fuller chord (varies by shape)
    if (index === 0) {
      // Add octave
      const octavePos = calculateFret(rootPos.string, rootPos.fret, 12);
      positions.push(octavePos);
    }
  });

  return positions;
}

// Generate complete CAGED data for all keys
export function generateCAGEDDatabase(): CAGEDEntry[] {
  const database: CAGEDEntry[] = [];

  MUSICAL_KEYS.forEach((key) => {
    const entry: CAGEDEntry = {
      key,
      type: 'Major',
      shapes: {} as any,
    };

    SHAPES.forEach((shape) => {
      const majorPositions = generateChordPositions(key, shape, 'Major');
      const minorPositions = generateChordPositions(key, shape, 'Minor');

      entry.shapes[shape] = {
        key,
        shape,
        type: 'Major',
        name: `${key} Major - ${shape} Shape`,
        fretboardPositions: majorPositions,
      };
    });

    database.push(entry);
    
    // Also add minor version
    const minorEntry: CAGEDEntry = {
      key,
      type: 'Minor',
      shapes: {} as any,
    };

    SHAPES.forEach((shape) => {
      const minorPositions = generateChordPositions(key, shape, 'Minor');
      minorEntry.shapes[shape] = {
        key,
        shape,
        type: 'Minor',
        name: `${key} Minor - ${shape} Shape`,
        fretboardPositions: minorPositions,
      };
    });

    database.push(minorEntry);
  });

  return database;
}

// Get all combinations for randomization
export function getAllChordCombinations(
  chordType?: ChordType,
  excludeKeys?: MusicalKey[]
): { key: MusicalKey; shape: Shape; type: ChordType; name: string }[] {
  const db = generateCAGEDDatabase();
  const combinations: { key: MusicalKey; shape: Shape; type: ChordType; name: string }[] = [];

  db.forEach((entry) => {
    if (chordType && entry.type !== chordType) return;
    if (excludeKeys && excludeKeys.includes(entry.key)) return;

    SHAPES.forEach((shape) => {
      const shapeData = entry.shapes[shape];
      combinations.push({
        key: shapeData.key,
        shape: shapeData.shape,
        type: shapeData.type,
        name: shapeData.name,
      });
    });
  });

  return combinations;
}

// Get scale intervals
export function getScaleIntervals(scaleType: ScaleType): number[] {
  switch (scaleType) {
    case 'Pentatonic':
      return [0, 2, 4, 7, 9, 12]; // Minor pentatonic
    case 'Diatonic':
      return [0, 2, 4, 5, 7, 9, 11, 12]; // Natural minor
    default:
      return [0, 2, 4, 7, 9, 12];
  }
}

// Fretboard data for visualization
export interface FretboardData {
  strings: number[]; // 1-6
  frets: number[]; // 0-12 or 0-24
}

export function getFretboardData(): FretboardData {
  return {
    strings: [1, 2, 3, 4, 5, 6],
    frets: Array.from({ length: 13 }, (_, i) => i),
  };
}

// Get fret note name (for root note display)
export function getFretNoteName(string: number, fret: number): string {
  const openStrings: Record<number, MusicalKey> = {
    1: 'E',
    2: 'B',
    3: 'G',
    4: 'D',
    5: 'A',
    6: 'E',
  };

  const keyIndex = MUSICAL_KEYS.indexOf(openStrings[string]);
  const noteIndex = (keyIndex + fret) % 12;
  return MUSICAL_KEYS[noteIndex];
}

// Pre-generated database for quick access
export const CAGED_DATABASE = generateCAGEDDatabase();

export default CAGED_DATABASE;
