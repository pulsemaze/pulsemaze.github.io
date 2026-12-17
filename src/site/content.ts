// Verified project facts and presenter script.
// Checked against the private game repository on 2026-12-17 (HEAD 2b161be). Only implemented, measured facts;
// pending work is labelled as pending. No internal paths or identifiers.

export const IDENTITY = {
  name: 'Pulse Maze',
  tagline: ['Escape.', 'Adapt.', 'Survive.'],
  developer: 'Parth J. Nadiyapara',
  credit: 'AI-assisted development using coding assistants.',
};

export type Tone = 'dark' | 'light';
export type Section = { id: string; label: string; tone: Tone; bg: string; seconds: number; notes: string[] };

// Background colours are interpolated by scroll between neighbouring sections.
export const SECTIONS: Section[] = [
  { id: 'title', label: 'Pulse Maze', tone: 'dark', bg: '#0A0A0C', seconds: 15, notes: [
    'Good morning. This is Pulse Maze: a 3D puzzle-adventure for Android that I designed and developed.',
    'Its tagline is Escape, Adapt, Survive, and the 3D maze behind me is an illustration built for this presentation, not game footage.',
  ] },
  { id: 'intro', label: 'Motivation', tone: 'dark', bg: '#0A0A0C', seconds: 20, notes: [
    'Most maze games are static: you learn the map and you win. I wanted a maze that watches back.',
    'The goal was to combine three disciplines in one shippable product: game design in Unity, native Android engineering in Kotlin, and applied machine learning for the enemy.',
  ] },
  { id: 'loop', label: 'Core gameplay', tone: 'dark', bg: '#0E0F12', seconds: 18, notes: [
    'Every level follows one loop: explore, collect the mandatory crystals, solve the puzzle, evade the guardians and reach the exit.',
    'Retries are unlimited, checkpoints restore progress, and stars are based on objectives — never on time.',
  ] },
  { id: 'worlds', label: 'Five worlds', tone: 'dark', bg: '#101411', seconds: 40, notes: [
    'The campaign has five worlds with five levels each — twenty-five unique, hand-authored mazes.',
    'These are dedicated captures of each world finale, rendered from the actual Unity scenes with characters and HUD hidden. The framing is a presentation camera, not the gameplay camera.',
    'Forest teaches movement and symbol paths; Crystal Caves introduces Pulse Scan and the first Hunter; Sky Islands adds bridges and the Decoy; the Ancient Temple adds memory puzzles and the Shield; and the Living Maze combines everything.',
  ] },
  { id: 'progress', label: 'Progression', tone: 'light', bg: '#ECE9E2', seconds: 18, notes: [
    'Progression is objective-based: 75 stars, 74 secret fragments and 25 third-star challenges.',
    'Four abilities unlock along the campaign: Sprint at level 4, Pulse Scan at 7, Decoy at 12 and Shield at 18. Stars never block progress.',
  ] },
  { id: 'characters', label: 'Lumi & Pip', tone: 'dark', bg: '#0B0C10', seconds: 18, notes: [
    'Lumi is the playable explorer, with 19 animation clips. Pip is the companion who gives context-aware hints — never the full answer — with 11 clips.',
    'The turnaround is a studio render of the in-game models, driven by your scroll.',
  ] },
  { id: 'enemies', label: 'Enemy intelligence', tone: 'dark', bg: '#0A0A0C', seconds: 22, notes: [
    'There are three guardian roles. The Scout patrols and searches the last place it saw you. The Guardian protects a region with timed barriers. The Hunter is the trained agent.',
    'The key design rule is fairness: no enemy reads Lumi’s hidden position. Walls block sight, and a capture is a gentle bubble, then a checkpoint.',
  ] },
  { id: 'rl', label: 'Reinforcement learning', tone: 'dark', bg: '#0C0D14', seconds: 22, notes: [
    'The Hunter was trained with PPO using Unity ML-Agents and PyTorch, across many parallel training arenas.',
    'It observes only fair information — line of sight, last-known position, nearby walls, route layout and recent movement — and chooses between pursue, intercept, search, explore and guard. Version 6 trained for 2.5 million steps.',
  ] },
  { id: 'eval', label: 'Evaluation', tone: 'light', bg: '#ECE9E2', seconds: 25, notes: [
    'I evaluated five controllers on held-out mazes: 1,200 episodes, 240 per controller — four player strategies, three difficulties, twenty episodes each.',
    'The trained V6 Hunter captured in 80 percent of episodes, the scripted baseline 77.5, V5 74.6, the V6 scripted variant 71.7 and random 65.8.',
    'This is one evaluation run. The margin over the scripted baseline is six captures in 240, so I describe V6 as on par to slightly ahead — not a proven advantage. Every controller had zero unfair detections.',
  ] },
  { id: 'pipeline', label: 'Model pipeline', tone: 'dark', bg: '#0A0A0C', seconds: 15, notes: [
    'The pipeline: train with PPO in Python, evaluate on held-out layouts, export to ONNX, and run inference on the device with Unity’s Inference Engine — fully offline.',
    'Weights do not change in the shipped game; the Hunter adapts because its observations change.',
  ] },
  { id: 'stack', label: 'Technology', tone: 'dark', bg: '#0A0A0C', seconds: 12, notes: [
    'The stack: Unity 6.3 LTS with the Universal Render Pipeline and C#, Kotlin for native Android, Python, PyTorch and ML-Agents for training, ONNX for the model, Blender for original assets, and Git.',
  ] },
  { id: 'architecture', label: 'Architecture', tone: 'light', bg: '#E4E1DA', seconds: 18, notes: [
    'The architecture is layered and event-driven: small components instead of one manager.',
    'Presentation sits on gameplay; gameplay raises events; enemy intelligence reads only fair sensors; services handle saves and settings; and the platform layer talks to Android.',
  ] },
  { id: 'android', label: 'Android & Kotlin', tone: 'dark', bg: '#0A0A0C', seconds: 15, notes: [
    'Kotlin is used where Android needs it: an AAR library reached through JNI static calls handles lifecycle tracking and haptics.',
    'Lifecycle events are polled and tagged as actual, inferred or simulated, and Kotlin never changes gameplay state. Incoming-call pause was confirmed on an Android phone; on-device haptics verification is still pending.',
  ] },
  { id: 'ui', label: 'Interface & mini-map', tone: 'dark', bg: '#0E1013', seconds: 20, notes: [
    'These are captures of the current interface: the home screen over each world lobby, world and level select, settings and customisation.',
    'The HUD mini-map has two modes: Local Tracking, which follows Lumi, and Full Map, which shows the whole maze. Secrets stay hidden in both.',
  ] },
  { id: 'testing', label: 'Testing & optimisation', tone: 'light', bg: '#ECE9E2', seconds: 18, notes: [
    'The current full EditMode suite passes 78 of 78. The last full PlayMode regression, before the latest polish, passed 294 of 295 with one known intermittent test.',
    'An automated audit confirms zero overlapping floor geometry across all 25 levels. In my own Android device testing, gameplay ran at 60 frames per second in real time. That is an observation from testing on a phone, not a guarantee for every device or an automated benchmark.',
  ] },
  { id: 'status', label: 'Status', tone: 'dark', bg: '#0A0A0C', seconds: 18, notes: [
    'Implemented: all 25 levels, three enemy roles, the trained Hunter, stars and rewards, the full interface and the Kotlin bridge.',
    'Remaining: the final polish phase — transitions, GUI polish, cosmetics, owner-approved audio, the ending sequence — then a full regression, new builds and device validation.',
  ] },
  { id: 'end', label: 'Conclusion', tone: 'dark', bg: '#070708', seconds: 15, notes: [
    'Pulse Maze brings game design, Android engineering and machine learning together in one product.',
    'Escape. Adapt. Survive. Thank you — I’m happy to take questions.',
  ] },
];

export const WORLDS = [
  { n: '01', id: 'l05', name: 'Enchanted Forest', short: 'Forest', levels: '1–5', finale: 'Level 5 · Forest Trial',
    line: 'Movement, colour-and-symbol paths and the first Scout.', bg: '#0F1A13', accent: '#9BD37A', tone: 'dark' as Tone },
  { n: '02', id: 'l10', name: 'Crystal Caves', short: 'Caves', levels: '6–10', finale: 'Level 10 · Crystal Escape',
    line: 'Patterns, Pulse Scan and the first Hunter.', bg: '#121327', accent: '#8F96FF', tone: 'dark' as Tone },
  { n: '03', id: 'l15', name: 'Sky Islands', short: 'Sky', levels: '11–15', finale: 'Level 15 · Sky Trial',
    line: 'Bridges, timing and the Decoy.', bg: '#DCE5EA', accent: '#2F6FD6', tone: 'light' as Tone },
  { n: '04', id: 'l20', name: 'Ancient Temple', short: 'Temple', levels: '16–20', finale: 'Level 20 · Temple Trial',
    line: 'Memory, symbols, timed barriers and the Shield.', bg: '#1C140D', accent: '#E3A35C', tone: 'dark' as Tone },
  { n: '05', id: 'l25', name: 'The Living Maze', short: 'Living', levels: '21–25', finale: 'Level 25 · The Living Maze',
    line: 'Moving walls, every guardian, one final escape.', bg: '#160F1E', accent: '#D58BFF', tone: 'dark' as Tone },
];

export const STATS = { worlds: 5, levels: 25, stars: 75, fragments: 74, challenges: 25, lumiClips: 19, pipClips: 11 };

export const ABILITIES = [
  { level: 4, name: 'Sprint', detail: '+40% speed for 3 s' },
  { level: 7, name: 'Pulse Scan', detail: 'Reveals nearby clues' },
  { level: 12, name: 'Decoy', detail: 'A misleading signal' },
  { level: 18, name: 'Shield', detail: 'Prevents one capture' },
];

// One held-out evaluation run: 240 episodes per controller = 4 player strategies × 3 difficulties × 20 episodes.
export const EVAL = [
  { label: 'V6 trained', captures: 192, rate: 80.0, key: true },
  { label: 'Scripted baseline', captures: 186, rate: 77.5 },
  { label: 'V5 trained', captures: 179, rate: 74.6 },
  { label: 'V6 scripted', captures: 172, rate: 71.7 },
  { label: 'Random', captures: 158, rate: 65.8 },
];

export const TOTAL_SECONDS = SECTIONS.reduce((s, x) => s + x.seconds, 0);
