import { Head, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { connectRealtime, onStatusChange, subscribe, type Status } from '../lib/realtime';
import type { SharedProps } from '../types';

interface Props {
    plays: number;
}

const CLIP_URL = '/sounds/state.mp3';
const RING_RADIUS = 46;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

export default function State({ plays: initialPlays }: Props) {
    const { reverb } = usePage<SharedProps>().props;

    const [plays, setPlays] = useState(initialPlays);
    const [bumped, setBumped] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [waves, setWaves] = useState<number[]>([]);
    const [status, setStatus] = useState<Status>('offline');

    const audio = useRef<HTMLAudioElement | null>(null);
    const analyser = useRef<AnalyserNode | null>(null);
    const button = useRef<HTMLButtonElement | null>(null);
    const frame = useRef<number>(0);

    const showCount = useCallback((next: number) => {
        setPlays((current) => {
            if (next > current) {
                setBumped((key) => key + 1);
                return next;
            }

            return current;
        });
    }, []);

    useEffect(() => {
        connectRealtime(reverb);
        const stopStatus = onStatusChange(setStatus);
        const stopListening = subscribe('state', (event, data) => {
            if (event === 'StatePlayed') {
                showCount((data as { plays: number }).plays);
            }
        });

        return () => {
            stopStatus();
            stopListening();
        };
    }, [reverb, showCount]);

    useEffect(() => {
        const clip = new Audio(CLIP_URL);
        clip.preload = 'auto';
        audio.current = clip;

        const finish = () => {
            cancelAnimationFrame(frame.current);
            setPlaying(false);
            setProgress(0);
            button.current?.style.setProperty('--pulse', '1');
        };

        clip.addEventListener('ended', finish);
        clip.addEventListener('error', finish);

        return () => {
            clip.pause();
            clip.removeEventListener('ended', finish);
            clip.removeEventListener('error', finish);
            cancelAnimationFrame(frame.current);
        };
    }, []);

    const animate = useCallback(() => {
        const clip = audio.current;

        if (!clip) {
            return;
        }

        if (clip.duration > 0) {
            setProgress(clip.currentTime / clip.duration);
        }

        if (analyser.current && button.current) {
            const levels = new Uint8Array(analyser.current.frequencyBinCount);
            analyser.current.getByteFrequencyData(levels);
            const loudness = levels.reduce((sum, level) => sum + level, 0) / levels.length / 255;
            button.current.style.setProperty('--pulse', (1 + loudness * 0.35).toFixed(3));
        }

        frame.current = requestAnimationFrame(animate);
    }, []);

    const play = async () => {
        const clip = audio.current;

        if (!clip || playing) {
            return;
        }

        setPlaying(true);
        setWaves((current) => [...current.slice(-4), Date.now()]);
        listenTo(clip);
        clip.currentTime = 0;

        try {
            await clip.play();
        } catch {
            setPlaying(false);
            return;
        }

        frame.current = requestAnimationFrame(animate);
        void recordPlay().then((next) => next !== null && showCount(next));
    };

    const listenTo = (clip: HTMLAudioElement) => {
        if (analyser.current) {
            void analyser.current.context.resume();
            return;
        }

        if (typeof AudioContext === 'undefined') {
            return;
        }

        try {
            const context = new AudioContext();
            const node = context.createAnalyser();
            node.fftSize = 64;
            context.createMediaElementSource(clip).connect(node);
            node.connect(context.destination);
            analyser.current = node;
        } catch {
            analyser.current = null;
        }
    };

    return (
        <>
            <Head title="State?" />

            <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-asphalt">
                <div
                    aria-hidden
                    data-driving={playing}
                    className="road-lines pointer-events-none absolute inset-y-0 left-1/2 w-2 -translate-x-1/2 opacity-25"
                />
                <div aria-hidden className="hazard pointer-events-none absolute inset-x-0 top-0 h-3 opacity-80" />
                <div aria-hidden className="hazard pointer-events-none absolute inset-x-0 bottom-0 h-3 opacity-80" />
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.75)_70%)]"
                />

                <main className="relative flex flex-col items-center gap-14 px-6">
                    <div className="relative grid size-64 place-items-center sm:size-80">
                        {waves.map((wave) => (
                            <span
                                key={wave}
                                aria-hidden
                                onAnimationEnd={() => setWaves((current) => current.filter((item) => item !== wave))}
                                className="absolute inset-6 animate-shockwave rounded-full border-4 border-sign"
                            />
                        ))}

                        <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                            <circle cx="50" cy="50" r={RING_RADIUS} fill="none" strokeWidth="2" className="stroke-white/10" />
                            <circle
                                cx="50"
                                cy="50"
                                r={RING_RADIUS}
                                fill="none"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                className="stroke-sign"
                                strokeDasharray={RING_LENGTH}
                                strokeDashoffset={RING_LENGTH * (1 - progress)}
                            />
                        </svg>

                        <button
                            ref={button}
                            type="button"
                            onClick={() => void play()}
                            disabled={playing}
                            aria-label={playing ? 'Playing…' : 'Play State?'}
                            style={{ transform: 'scale(var(--pulse, 1))' }}
                            className="relative grid size-48 cursor-pointer place-items-center rounded-full bg-sign text-tar shadow-[0_0_0_8px_rgba(255,212,0,0.12),0_20px_60px_-10px_rgba(255,212,0,0.55)] transition-[transform,box-shadow,background-color] duration-75 ease-out outline-none hover:bg-[#ffdf33] focus-visible:ring-4 focus-visible:ring-chalk/70 active:scale-95 disabled:cursor-not-allowed sm:size-60"
                        >
                            <span className="font-display text-6xl tracking-wide uppercase sm:text-7xl">State?</span>
                            <span
                                className={`absolute bottom-9 text-[10px] font-semibold tracking-[0.3em] uppercase transition-opacity sm:bottom-11 ${playing ? 'opacity-70' : 'opacity-0'}`}
                            >
                                Playing
                            </span>
                        </button>
                    </div>

                    <div className="flex animate-rise flex-col items-center gap-2 text-center">
                        <span
                            key={bumped}
                            className="animate-bump font-display text-5xl text-chalk tabular-nums sm:text-6xl"
                        >
                            {plays.toLocaleString()}
                        </span>
                        <span className="flex items-center gap-2 text-xs font-medium tracking-[0.25em] text-dim uppercase">
                            <span
                                className={`size-2 rounded-full ${status === 'connected' ? 'animate-live bg-live' : 'bg-dim'}`}
                            />
                            {plays === 1 ? 'play' : 'plays'} · {status === 'connected' ? 'live' : 'reconnecting'}
                        </span>
                    </div>
                </main>
            </div>
        </>
    );
}

async function recordPlay(): Promise<number | null> {
    const token = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]+)/);

    try {
        const response = await fetch('/plays', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                Accept: 'application/json',
                ...(token ? { 'X-XSRF-TOKEN': decodeURIComponent(token[1]) } : {}),
            },
        });

        if (!response.ok) {
            return null;
        }

        return ((await response.json()) as { plays: number }).plays;
    } catch {
        return null;
    }
}
