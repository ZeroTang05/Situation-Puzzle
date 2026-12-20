/** 英文版沿用《终点线》的谜面、线索顺序和判定，短句按镜头时长编排。 */
import { copy as uiCopy } from '@jev/i18n';

export const BRAND = uiCopy.en.brand;
export const COVER = { tagline: 'Can you explain the ghost?', action: 'Watch trailer' } as const;
export const HOOK_LINES = [
  'For seven years, I left it switched off.',
  'When I turned it on, I saw a ghost.',
  'Day by day, I got closer.',
  'And just as I caught up… I lost again.',
] as const;
export const HOOK_QUESTION = 'Who did I lose to?';
export const LOGO_TAGLINE = "I'm Jev, your AI host.";

export const RULES = {
  heading: 'How to play',
  surfaceLabel: 'The story',
  surfaceNote: 'Everyone sees it',
  surfaceText: 'I turned it on after seven years. There was a ghost. I was thrilled.',
  bottomLabel: 'The truth',
  bottomNote: 'Only Jev knows',
  bottomText: 'Piece together the clues until you can explain what happened.',
  askLine: 'Ask a yes-or-no question. Jev answers…',
} as const;

export const PUZZLE_TITLE = 'The Finish Line';
export const PUZZLE_STORY = 'I turned it on after seven years and saw a ghost. I almost caught up with it. Then I lost again.';
export const DEMO_CAPTIONS = [
  { title: 'Ask away', sub: 'Was it a game? Was the ghost real?' },
  { title: 'Try another angle', sub: 'Even Jev can be uncertain.' },
  { title: 'Need a hint?', sub: 'Unlock three clues, one at a time.' },
  { title: 'Crack the case', sub: 'Tell Jev what happened and why.' },
] as const;
export const DEMO_QUESTIONS = [
  { text: 'Was it a game console?', verdict: 'yes', confidence: 0.92 },
  { text: 'Was the ghost real?', verdict: 'no', confidence: 0.97 },
  { text: 'Could the ghost see me?', verdict: 'uncertain', confidence: 0.51 },
] as const;
export const DEMO_HINT = { label: 'Hint 1/3', text: 'The ghost comes from a racing game.' } as const;
export const DEMO_SOLVE = { visible: 'The ghost was ', hidden: "a replay of Dad's best lap." } as const;
export const DEMO_SOLVED = 'Solved!';
export const PHONE = { back: 'Back', players: 'Players 1/8', ask: 'Ask', solve: 'Solve', placeholder: 'Ask a question…', judging: 'Thinking…' } as const;

export const MULTI = {
  captionA: { title: 'Team up', sub: 'Invite up to seven friends with one link.' },
  captionB: { title: 'Be the host', sub: 'Let your friends do the guessing.' },
  invite: 'Invite link copied',
  players: ['Alex', 'Mia', 'Ben', 'Zoe', 'Kai', 'Theo', 'Ivy', 'Leo'],
  chat: [
    { name: 'Mia', text: 'Same route every time?', verdict: 'yes', confidence: 0.88 },
    { name: 'Zoe', text: 'Was it a shared console?', verdict: 'yes', confidence: 0.81 },
  ],
  pending: { name: 'Ben', text: "Was it someone else's lap?" },
  waiting: 'Waiting for the host…',
  hostTag: 'Host',
  hostBy: "Host's call",
} as const;

export const FEATURES = [
  { title: '446 puzzles', sub: 'From everyday mysteries to the supernatural', icon: 'bowl', count: 446 },
  { title: 'Solo play', sub: 'Free, no sign-in required', icon: 'solo' },
  { title: 'Two languages', sub: 'Play in English or Chinese', icon: 'globe' },
  { title: 'Write a puzzle', sub: 'Challenge the community with your own story', icon: 'pen' },
] as const;
export const ENDING_SLOGAN = 'What will you ask first?';
