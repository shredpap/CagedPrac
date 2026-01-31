'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { MetronomeEngine } from '@/lib/metronome-engine'
import { CAGEDPracticeStateMachine, CurrentState } from '@/lib/caged-practice-state'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Play, Pause, Settings, Guitar, Zap, Music, Ruler, Clock } from 'lucide-react'
import Preloader from '@/components/preloader'

export default function CAGEDPracticeApp() {
  const metronomeEngineRef = useRef<MetronomeEngine | null>(null)
  const stateMachineRef = useRef<CAGEDPracticeStateMachine | null>(null)

  // State
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentState, setCurrentState] = useState<CurrentState>({
    bpm: 100,
    currentChord: null,
    nextChord: null,
    isPlaying: false,
    currentMeasure: 0,
    currentBeat: 0,
    measuresUntilChange: 4,
    showPreview: false,
    beatSinceLastChange: 0,
  })

  // Configuration
  const [minBpm, setMinBpm] = useState(60)
  const [maxBpm, setMaxBpm] = useState(140)
  const [intervalType, setIntervalType] = useState<'measures' | 'seconds'>('measures')
  const [intervalValue, setIntervalValue] = useState(4)
  const [chordType, setChordType] = useState<'Major' | 'Minor'>('Major')
  const [practiceMode, setPracticeMode] = useState<'Chord' | 'Scale'>('Chord')
  const [showFretboard, setShowFretboard] = useState(true)
  const [volume, setVolume] = useState(0.5)
  const [beatFlash, setBeatFlash] = useState(false)
  const [isFirstBeat, setIsFirstBeat] = useState(false)

  // Initialize engines
  useEffect(() => {
    const metronome = new MetronomeEngine({
      bpm: (minBpm + maxBpm) / 2,
      beatsPerMeasure: 4,
      volume,
    })

    const stateMachine = new CAGEDPracticeStateMachine({
      minBpm,
      maxBpm,
      intervalType,
      intervalValue,
      chordType,
      practiceMode,
      warningBeats: 2,
    })

    stateMachine.setMetronomeEngine(metronome)
    stateMachine.onStateChange((state) => {
      setCurrentState(state)
      setIsPlaying(state.isPlaying)
    })

    metronome.onBeatEvent((beat: number, measure: number, bpm: number) => {
      if (stateMachine) {
        stateMachine.onBeat(beat, measure, bpm)
      }
      
      // Visual beat flash on first beat
      setIsFirstBeat(beat === 0)
      setBeatFlash(true)
      setTimeout(() => setBeatFlash(false), 100)
    })

    metronome.onMeasureEvent((measure: number, bpm: number) => {
      if (stateMachine) {
        stateMachine.onMeasure(measure, bpm)
      }
    })

    metronomeEngineRef.current = metronome
    stateMachineRef.current = stateMachine

    return () => {
      metronome.destroy()
      stateMachine.destroy()
    }
  }, [])

  // Update metronome volume
  useEffect(() => {
    if (metronomeEngineRef.current) {
      metronomeEngineRef.current.setVolume(volume)
    }
  }, [volume])

  // Update state machine config when settings change
  useEffect(() => {
    if (stateMachineRef.current) {
      stateMachineRef.current.updateConfig({
        minBpm,
        maxBpm,
        intervalType,
        intervalValue,
        chordType,
        practiceMode,
      })
    }
  }, [minBpm, maxBpm, intervalType, intervalValue, chordType, practiceMode])

  const handleStartStop = async () => {
    if (!metronomeEngineRef.current || !stateMachineRef.current) return

    if (isPlaying) {
      stateMachineRef.current.stop()
      metronomeEngineRef.current.stop()
    } else {
      try {
        await metronomeEngineRef.current.start()
        stateMachineRef.current.start()
      } catch (error) {
        console.error('Failed to start:', error)
        alert('Failed to start. Please make sure audio is enabled.')
      }
    }
  }

  const getAccentColor = () => {
    return 'text-emerald-400' // Electric green
  }

  const getSecondaryColor = () => {
    return 'text-amber-400' // Amber accent
  }

  const getProgressPercent = () => {
    if (intervalType === 'measures') {
      return ((intervalValue - currentState.measuresUntilChange) / intervalValue) * 100
    } else {
      const totalBeats = intervalValue * (currentState.bpm / 60)
      const currentBeats = currentState.beatSinceLastChange
      return (currentBeats / totalBeats) * 100
    }
  }

  return (
    <>
      <Preloader />
      <div className="min-h-screen flex flex-col bg-neutral-950 text-white">
        {/* Top Corner Branding */}
        <div className="fixed top-4 left-4 z-40">
          <h1 className="font-montserrat font-semibold text-white text-xl md:text-2xl tracking-wide">
            Shreyash
          </h1>
        </div>

        {/* Main Content */}
        <main className="flex-1 container mx-auto px-4 py-8 pt-16 max-w-6xl">
          {/* Header */}
          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-4xl font-bold mb-2">
              <span className="text-emerald-400">CAGED</span> Practice System
            </h2>
            <p className="text-neutral-400 text-lg">Dynamic Tempo & Visualization Engine</p>
          </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Settings */}
          <Card className="bg-neutral-900 border-neutral-800 p-6">
            <Tabs defaultValue="tempo" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6 bg-neutral-800">
                <TabsTrigger value="tempo" className="data-[state=active]:bg-emerald-600">
                  <Zap className="w-4 h-4 mr-2" />
                  Tempo
                </TabsTrigger>
                <TabsTrigger value="practice" className="data-[state=active]:bg-emerald-600">
                  <Guitar className="w-4 h-4 mr-2" />
                  Practice
                </TabsTrigger>
              </TabsList>

              <TabsContent value="tempo" className="space-y-6">
                {/* BPM Range */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <Label className="text-neutral-300">Min BPM</Label>
                    <span className="text-2xl font-bold text-emerald-400">{minBpm}</span>
                  </div>
                  <Slider
                    value={[minBpm]}
                    onValueChange={(value) => setMinBpm(value[0])}
                    min={40}
                    max={200}
                    step={5}
                    className="cursor-pointer"
                  />

                  <div className="flex justify-between items-center">
                    <Label className="text-neutral-300">Max BPM</Label>
                    <span className="text-2xl font-bold text-emerald-400">{maxBpm}</span>
                  </div>
                  <Slider
                    value={[maxBpm]}
                    onValueChange={(value) => setMaxBpm(value[0])}
                    min={40}
                    max={240}
                    step={5}
                    className="cursor-pointer"
                  />
                </div>

                {/* Interval Settings */}
                <div className="space-y-4 pt-4 border-t border-neutral-800">
                  <Label className="text-neutral-300 text-lg font-semibold">
                    Change Interval
                  </Label>

                  <div className="flex gap-2">
                    <Button
                      variant={intervalType === 'measures' ? 'default' : 'outline'}
                      onClick={() => setIntervalType('measures')}
                      className={intervalType === 'measures' ? 'bg-emerald-600 hover:bg-emerald-700' : 'border-neutral-700 text-neutral-300'}
                    >
                      <Music className="w-4 h-4 mr-2" />
                      Measures
                    </Button>
                    <Button
                      variant={intervalType === 'seconds' ? 'default' : 'outline'}
                      onClick={() => setIntervalType('seconds')}
                      className={intervalType === 'seconds' ? 'bg-emerald-600 hover:bg-emerald-700' : 'border-neutral-700 text-neutral-300'}
                    >
                      <Clock className="w-4 h-4 mr-2" />
                      Seconds
                    </Button>
                  </div>

                  <div className="flex justify-between items-center">
                    <Label className="text-neutral-300">
                      {intervalType === 'measures' ? 'Measures' : 'Seconds'}
                    </Label>
                    <span className="text-2xl font-bold text-amber-400">{intervalValue}</span>
                  </div>
                  <Slider
                    value={[intervalValue]}
                    onValueChange={(value) => setIntervalValue(value[0])}
                    min={intervalType === 'measures' ? 1 : 5}
                    max={intervalType === 'measures' ? 16 : 120}
                    step={intervalType === 'measures' ? 1 : 5}
                    className="cursor-pointer"
                  />
                </div>

                {/* Volume */}
                <div className="space-y-4 pt-4 border-t border-neutral-800">
                  <div className="flex justify-between items-center">
                    <Label className="text-neutral-300">Volume</Label>
                    <span className="text-lg text-neutral-400">{Math.round(volume * 100)}%</span>
                  </div>
                  <Slider
                    value={[volume]}
                    onValueChange={(value) => setVolume(value[0])}
                    min={0}
                    max={1}
                    step={0.1}
                    className="cursor-pointer"
                  />
                </div>
              </TabsContent>

              <TabsContent value="practice" className="space-y-6">
                {/* Chord Type */}
                <div className="space-y-4">
                  <Label className="text-neutral-300 text-lg font-semibold">Chord Type</Label>
                  <div className="flex gap-2">
                    <Button
                      variant={chordType === 'Major' ? 'default' : 'outline'}
                      onClick={() => setChordType('Major')}
                      className={chordType === 'Major' ? 'bg-emerald-600 hover:bg-emerald-700' : 'border-neutral-700 text-neutral-300'}
                    >
                      Major
                    </Button>
                    <Button
                      variant={chordType === 'Minor' ? 'default' : 'outline'}
                      onClick={() => setChordType('Minor')}
                      className={chordType === 'Minor' ? 'bg-emerald-600 hover:bg-emerald-700' : 'border-neutral-700 text-neutral-300'}
                    >
                      Minor
                    </Button>
                  </div>
                </div>

                {/* Practice Mode */}
                <div className="space-y-4 pt-4 border-t border-neutral-800">
                  <Label className="text-neutral-300 text-lg font-semibold">Practice Mode</Label>
                  <div className="flex gap-2">
                    <Button
                      variant={practiceMode === 'Chord' ? 'default' : 'outline'}
                      onClick={() => setPracticeMode('Chord')}
                      className={practiceMode === 'Chord' ? 'bg-emerald-600 hover:bg-emerald-700' : 'border-neutral-700 text-neutral-300'}
                    >
                      <Music className="w-4 h-4 mr-2" />
                      Chord
                    </Button>
                    <Button
                      variant={practiceMode === 'Scale' ? 'default' : 'outline'}
                      onClick={() => setPracticeMode('Scale')}
                      className={practiceMode === 'Scale' ? 'bg-emerald-600 hover:bg-emerald-700' : 'border-neutral-700 text-neutral-300'}
                    >
                      <Ruler className="w-4 h-4 mr-2" />
                      Scale
                    </Button>
                  </div>
                </div>

                {/* Fretboard Toggle */}
                <div className="space-y-4 pt-4 border-t border-neutral-800">
                  <div className="flex items-center justify-between">
                    <Label className="text-neutral-300">Show Fretboard</Label>
                    <Switch
                      checked={showFretboard}
                      onCheckedChange={setShowFretboard}
                    />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </Card>

          {/* Center Panel - Main Display */}
          <Card className="lg:col-span-2 bg-neutral-900 border-neutral-800 p-6 flex flex-col">
            {/* Beat Flash Indicator */}
            <div
              className={`
                w-full h-2 rounded-full mb-6 transition-all duration-100
                ${beatFlash && isFirstBeat ? 'bg-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.8)]' : 
                  beatFlash ? 'bg-emerald-700' : 'bg-neutral-800'}
              `}
            />

            {/* BPM Display */}
            <div className="text-center mb-8">
              <div className="text-sm text-neutral-400 mb-2">Current Tempo</div>
              <div className="text-6xl md:text-7xl font-bold text-emerald-400">
                {currentState.bpm}
              </div>
              <div className="text-lg text-neutral-400 mt-2">BPM</div>
            </div>

            {/* Main Chord Display */}
            <div className="flex-1 flex flex-col items-center justify-center mb-6">
              {currentState.currentChord ? (
                <div className="text-center">
                  <div className="text-5xl md:text-7xl font-bold text-white mb-4">
                    {currentState.currentChord.key}
                  </div>
                  <div className="text-3xl md:text-4xl font-semibold text-amber-400 mb-2">
                    {currentState.currentChord.type}
                  </div>
                  <div className="text-4xl md:text-5xl font-bold text-emerald-400">
                    {currentState.currentChord.shape} Shape
                  </div>
                </div>
              ) : (
                <div className="text-center text-neutral-500 text-3xl font-light">
                  Press Start to begin
                </div>
              )}
            </div>

            {/* Coming Up Next Preview */}
            {currentState.showPreview && currentState.nextChord && (
              <div className="mt-auto pt-6 border-t border-neutral-800">
                <div className="text-neutral-400 text-sm mb-2">Coming Up Next →</div>
                <div className="flex items-center justify-center gap-4 text-xl">
                  <span className="text-white font-bold">{currentState.nextChord.key}</span>
                  <span className="text-amber-400">{currentState.nextChord.type}</span>
                  <span className="text-emerald-400">{currentState.nextChord.shape} Shape</span>
                </div>
              </div>
            )}

            {/* Progress Bar */}
            <div className="mt-6">
              <div className="w-full h-3 bg-neutral-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-300"
                  style={{ width: `${getProgressPercent()}%` }}
                />
              </div>
              <div className="flex justify-between text-sm text-neutral-400 mt-2">
                <span>{intervalType === 'measures' ? 
                  `${currentState.measuresUntilChange} measures left` : 
                  `${Math.round(intervalValue - (currentState.beatSinceLastChange * 60 / currentState.bpm))}s left`}</span>
                <span>Beat {currentState.currentBeat + 1}/4</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Fretboard Visualization */}
        {showFretboard && currentState.currentChord && (
          <Card className="mt-6 bg-neutral-900 border-neutral-800 p-6">
            <h3 className="text-xl font-semibold text-white mb-4">Fretboard Visualization</h3>
            <FretboardVisualization
              key={`${currentState.currentChord.key}-${currentState.currentChord.shape}`}
              chord={currentState.currentChord}
            />
          </Card>
        )}

        {/* Start/Stop Button */}
        <div className="mt-8 flex justify-center">
          <Button
            onClick={handleStartStop}
            size="lg"
            className={`
              text-2xl px-16 py-8 font-bold rounded-full
              ${isPlaying 
                ? 'bg-red-600 hover:bg-red-700 shadow-[0_0_30px_rgba(220,38,38,0.5)]' 
                : 'bg-emerald-600 hover:bg-emerald-700 shadow-[0_0_30px_rgba(16,185,129,0.5)]'}
              transition-all duration-300
            `}
          >
            {isPlaying ? (
              <>
                <Pause className="w-8 h-8 mr-3" />
                STOP
              </>
            ) : (
              <>
                <Play className="w-8 h-8 mr-3" />
                START
              </>
            )}
          </Button>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-neutral-900 border-t border-neutral-800 py-4 mt-auto">
        <div className="container mx-auto px-4 text-center text-neutral-400 text-sm">
          <p>Built with React, Tailwind CSS, and Web Audio API for precision timing</p>
        </div>
      </footer>
    </div>
    </>
  )
}

// Fretboard Visualization Component
function FretboardVisualization({ chord }: { chord: any }) {
  const strings = 6
  const frets = 12

  // Simple root note positions (simplified for visualization)
  const getRootPosition = () => {
    const shapeFret: Record<string, number> = {
      'C': 8,
      'A': 5,
      'G': 3,
      'E': 0,
      'D': 10,
    }
    
    const shapeBase: Record<string, { string: number; fret: number }> = {
      'C': { string: 5, fret: 3 },
      'A': { string: 5, fret: 0 },
      'G': { string: 6, fret: 3 },
      'E': { string: 6, fret: 0 },
      'D': { string: 4, fret: 0 },
    }
    
    return shapeBase[chord.shape] || { string: 5, fret: 0 }
  }

  const rootPos = getRootPosition()

  return (
    <div className="w-full overflow-x-auto">
      <svg
        width="100%"
        height="200"
        viewBox="0 0 800 200"
        className="mx-auto"
      >
        {/* Strings */}
        {Array.from({ length: strings }).map((_, i) => {
          const y = 30 + i * 28
          return (
            <line
              key={`string-${i}`}
              x1="50"
              y1={y}
              x2="780"
              y2={y}
              stroke="#71717a"
              strokeWidth={i === 0 ? 2 : 1}
            />
          )
        })}

        {/* Frets */}
        {Array.from({ length: frets }).map((_, i) => {
          const x = 50 + i * 60
          const isNut = i === 0
          return (
            <line
              key={`fret-${i}`}
              x1={x}
              y1="30"
              x2={x}
              y2="170"
              stroke="#71717a"
              strokeWidth={isNut ? 4 : 1}
            />
          )
        })}

        {/* Fret Markers */}
        {[3, 5, 7, 9].map((fret) => (
          <circle
            key={`marker-${fret}`}
            cx={50 + fret * 60 - 30}
            cy="100"
            r="6"
            fill="#52525b"
          />
        ))}
        {[12].map((fret) => (
          <>
            <circle
              key={`marker-${fret}-1`}
              cx={50 + fret * 60 - 30}
              cy="70"
              r="6"
              fill="#52525b"
            />
            <circle
              key={`marker-${fret}-2`}
              cx={50 + fret * 60 - 30}
              cy="130"
              r="6"
              fill="#52525b"
            />
          </>
        ))}

        {/* Root Note Highlight */}
        <circle
          cx={50 + rootPos.fret * 60}
          cy={30 + (6 - rootPos.string) * 28}
          r="16"
          fill="#10b981"
          opacity="0.8"
          className="animate-pulse"
        />
        <text
          x={50 + rootPos.fret * 60}
          y={30 + (6 - rootPos.string) * 28 + 5}
          textAnchor="middle"
          fill="#000"
          fontSize="12"
          fontWeight="bold"
        >
          R
        </text>

        {/* Shape Outline Pattern */}
        <text
          x="420"
          y="195"
          textAnchor="middle"
          fill="#a3e635"
          fontSize="14"
          fontWeight="bold"
        >
          Root note highlighted in green
        </text>
      </svg>
    </div>
  )
}
