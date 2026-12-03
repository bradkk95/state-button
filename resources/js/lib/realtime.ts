import type { ReverbConfig } from '../types';

// A tiny Pusher-protocol client for Laravel Reverb's public channels, so live updates need no extra npm packages...
type Handler = (event: string, data: unknown) => void;
export type Status = 'connecting' | 'connected' | 'offline';

interface PusherFrame {
    event: string;
    channel?: string;
    data?: unknown;
}

let socket: WebSocket | null = null;
let config: ReverbConfig | null = null;
let status: Status = 'offline';
let retries = 0;
let heartbeat: number | undefined;

const handlers = new Map<string, Set<Handler>>();
const statusListeners = new Set<(status: Status) => void>();

export function connectRealtime(reverb: ReverbConfig): void {
    if (config || !reverb.key || !reverb.host || typeof WebSocket === 'undefined') {
        return;
    }

    config = reverb;
    open();
}

export function onStatusChange(listener: (status: Status) => void): () => void {
    statusListeners.add(listener);
    listener(status);

    return () => statusListeners.delete(listener);
}

export function subscribe(channel: string, handler: Handler): () => void {
    let set = handlers.get(channel);

    if (!set) {
        set = new Set();
        handlers.set(channel, set);
        send({ event: 'pusher:subscribe', data: { channel } });
    }

    set.add(handler);

    return () => {
        set.delete(handler);

        if (set.size === 0) {
            handlers.delete(channel);
            send({ event: 'pusher:unsubscribe', data: { channel } });
        }
    };
}

function open(): void {
    if (!config?.key || !config.host) {
        return;
    }

    const secure = (config.scheme ?? 'https') === 'https';
    const port = config.port ?? (secure ? '443' : '80');
    const url = `${secure ? 'wss' : 'ws'}://${config.host}:${port}/app/${config.key}?protocol=7&client=js&version=8.4.0&flash=false`;

    setStatus('connecting');
    socket = new WebSocket(url);

    socket.onmessage = (message) => receive(message.data as string);
    socket.onclose = () => {
        window.clearInterval(heartbeat);
        setStatus('offline');
        retries++;
        window.setTimeout(open, Math.min(30_000, 1_000 * 2 ** Math.min(retries, 5)));
    };
    socket.onerror = () => socket?.close();
}

function receive(raw: string): void {
    let frame: PusherFrame;

    try {
        frame = JSON.parse(raw) as PusherFrame;
    } catch {
        return;
    }

    const data = typeof frame.data === 'string' ? safeParse(frame.data) : frame.data;

    switch (frame.event) {
        case 'pusher:connection_established':
            retries = 0;
            setStatus('connected');
            heartbeat = window.setInterval(() => send({ event: 'pusher:ping', data: {} }), 25_000);
            handlers.forEach((_, channel) => send({ event: 'pusher:subscribe', data: { channel } }));
            return;
        case 'pusher:ping':
            send({ event: 'pusher:pong', data: {} });
            return;
        case 'pusher:pong':
        case 'pusher_internal:subscription_succeeded':
            return;
        case 'pusher:error':
            console.warn('Realtime error', data);
            return;
    }

    if (frame.channel) {
        handlers.get(frame.channel)?.forEach((handler) => handler(frame.event, data));
    }
}

function send(frame: PusherFrame): void {
    if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(frame));
    }
}

function setStatus(next: Status): void {
    status = next;
    statusListeners.forEach((listener) => listener(next));
}

function safeParse(value: string): unknown {
    try {
        return JSON.parse(value);
    } catch {
        return value;
    }
}
