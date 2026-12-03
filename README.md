# State?

One button. Press it, hear the clip, watch the live play count tick up for everyone.

Built with Laravel for Rust (Inertia + React), MySQL, and Laravel Cloud's managed Reverb for the live counter.

- `GET /` — the button page (`src/http/handlers/state.rs`)
- `POST /plays` — counts a play and broadcasts `StatePlayed` on the public `state` channel (`src/http/handlers/plays.rs`)
- The clip lives at `public/sounds/state.mp3`; a visitor can't count another play until ~5s after their last one (the clip length)

## Local dev

```sh
cp .env.example .env   # set BROADCAST_CONNECTION=reverb + REVERB_* to see live updates
laravel migrate
laravel dev            # app + queue + vite
laravel reverb:start   # in another terminal
```
