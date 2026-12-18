
import { useEffect, useState, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import languages from './utils/languageData.json'
import { loadFonts } from './utils/fonts'
import { buildAtlas } from './utils/textAtlas'
import { buildFlower } from './utils/petalCoordinates'
import Experience from './components/Experience'

export default function App() {
    const [data, setData] = useState(null)
    const [playId, setPlayId] = useState(0)
    const [started, setStarted] = useState(false)
    const [minimumTimePassed, setMinimumTimePassed] = useState(false)
    const audioRef = useRef(null)

    useEffect(() => {
        const timer = setTimeout(() => {
            setMinimumTimePassed(true)
        }, 5000)

        return () => clearTimeout(timer)
    }, [])

    useEffect(() => {
        loadFonts().then((stacks) => {
            const atlas = buildAtlas(languages, stacks)
            const small = Math.min(window.innerWidth, window.innerHeight) < 700
            const flower = buildFlower(atlas.entries, { density: small ? 0.6 : 1 })
            setData({ atlas, flower })
        })

        const onKey = (e) => {
            if (e.key === 'r' || e.key === 'R') {
                setPlayId((n) => n + 1)
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    useEffect(() => {
        if (!started) return

        const audio = audioRef.current
        if (!audio) return

        let frame

        const updateVolume = () => {
            const elapsed = audio.currentTime - 126
            const fadeIn = Math.min(1, Math.max(0, elapsed / 5))
            audio.volume = fadeIn * 0.7
            frame = requestAnimationFrame(updateVolume)
        }

        const handleVisibility = () => {
            if (document.hidden) {
                audio.pause()
            } else {
                audio.play().catch(() => { })
            }
        }

        document.addEventListener('visibilitychange', handleVisibility)
        frame = requestAnimationFrame(updateVolume)

        return () => {
            cancelAnimationFrame(frame)
            document.removeEventListener('visibilitychange', handleVisibility)
        }
    }, [started])

    const begin = async () => {
        const audio = audioRef.current
        audio.currentTime = 126
        audio.volume = 0

        try {
            await audio.play()
            setStarted(true)
        } catch (error) {
            console.error('Audio playback failed:', error)
        }
    }

    return (
        <div className="app-shell">
            <audio
                ref={audioRef}
                src={`${import.meta.env.BASE_URL}angel.mp3`}
                preload="auto"
                onEnded={() => {
                    const audio = audioRef.current
                    if (!audio) return
                    audio.currentTime = 126
                    audio.play().catch(() => { })
                }}
            />

            {(!data || !minimumTimePassed) && (
                <div className="loading-screen">
                    <div className="loading-glow" />
                    <p>Something beautiful is taking shape...</p>
                </div>
            )}

            {data && minimumTimePassed && !started && (
                <div className="loading-screen">
                    <div className="loading-glow" />
                    <button className="begin-button" onClick={begin}>
                        Begin
                    </button>
                </div>
            )}

            {data && started && (
                <div className="scene-enter">
                    <Canvas
                        dpr={[1, 2]}
                        gl={{ antialias: false, powerPreference: 'high-performance' }}
                        camera={{ fov: 38, near: 0.05, far: 250, position: [3, 2, 4] }}
                    >
                        <Experience
                            key={playId}
                            atlas={data.atlas}
                            flower={data.flower}
                            playId={playId}
                        />
                    </Canvas>
                </div>
            )}
        </div>
    )
}
