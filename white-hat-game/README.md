# White Hat: Night Shift

A mobile-first three.js arcade game. You're a white hat defending a small city's network from scammers and black hat hackers.

**Play locally:** `cd white-hat-game && python3 -m http.server 8000`, then open `http://localhost:8000` (on a phone, use your computer's LAN IP). three.js is vendored in `vendor/`, so there's no build step and nothing loads from a CDN. It works as-is on GitHub Pages.

## Core loop

| Timescale | What the player does |
|---|---|
| **Every ~1s** | Swipe through red threat packets flying from black hat towers to citizens' homes. Avoid blue packets, which are real messages. Slicing one hurts the city and breaks your combo. |
| **Every ~10s** | A long swipe through several threats gives a DOUBLE/TRIPLE/PURGE bonus. The kill sound climbs a musical scale as your combo grows. The **TRACE** meter fills, and you choose between spending it now to progress or holding it as a panic button. |
| **Every ~25s** | A **scam triage card** freezes time. A citizen got a text (fake USPS redelivery, "Hi Mum", toll smishing, real dentist reminder...). Block it or deliver it. The answer shows the real-world red flag. Right answers shield that home and charge TRACE. |
| **Every wave (~30-90s)** | TRACE fires an EMP that clears the board and beams a black hat server. Take down every server to clear the wave, then pick 1 of 3 upgrades (drones, honeypots, firewall, 2FA...). |
| **Every run** | Score, rank title by wave reached, persistent best, hat unlocks at waves 5/8/12, and a real anti-scam tip on the game over screen. |

## Fun systems

- **Slice physics:** every sliced packet splits in two along your swipe direction.
- **OVERDRIVE:** at a 20-kill combo (again at 45, 70...), you get 8s of x2 score and a bigger blade, the grid turns gold, and the trail goes rainbow. Taking a hit ends it.
- **Gold star power-ups:** stars fly from the friendly relays about every 15s. Slice one to get Slow-Mo, Chain Zap (kills arc to nearby threats), Mega Blade, Shield All, or +50% TRACE.
- **Clutch saves:** slice a threat in the last moments before it lands for a 1.5x bonus and a relieved citizen.
- **Trash talk:** every black hat has a handle and taunts you in speech bubbles. It gloats when a threat lands, whines when traced, and rage-quits when downed. Citizens react with emoji.
- **Boss fights every 5 waves:** Botnet Barry, The Phisherman, Ransom Queen and The Zero Day. Each has signature attacks (DDoS rain, hook volleys, spoofer parades, ransomware barrages) and an enraged final phase. Beating one guarantees an epic upgrade.

## Difficulty ramp

- New threat type every early wave: **Worm** (splits when cut, w2), **Ransomware** (armored, needs two separate swipes, w3), **Spoofer** (disguised as a legit packet, so read where it came from, w4), **DDoS swarm** (w5), **Botnet surges** (w6+).
- More servers per wave (1 → 5), servers need 2 traces from wave 8, and packets get faster.
- The last servers standing fire faster ("desperation"), so a wave never fizzles out.
- Triage cards get shorter timers. Legit traffic gets denser, so there's more on screen you must *not* hit.

## Controls

- **Touch / mouse:** swipe or tap packets. Tap TRACE when it glows.
- **Cards:** buttons, or swipe the card left (block) / right (deliver).
- **Keyboard:** `Space` = TRACE, `←`/`→` on cards, `P`/`Esc` = pause.

## Files

- `src/main.js`: scene, simulation, input, waves, UI
- `src/content.js`: scam messages and red flags, upgrades, ranks, hats, tips
- `src/audio.js`: WebAudio synth for every sound effect plus the adaptive music, with no audio files
