// All the words on the page live here, so they're easy to change.

export const NAME = 'Fawaz';

// Change this to your name if you want to sign it.
export const SIGNED = 'a well-wisher';

export const BALLOON_WISHES = [
  'May Allah bless Symmet and everything you build',
  'May Allah give you good health and peace of mind',
  'May Allah keep good people around you, always',
];

export type Project = {
  name: string;
  tag: string;
  emoji: string;
  note: string;
};

export const PROJECTS: Project[] = [
  {
    name: 'Symmet',
    tag: 'the startup',
    emoji: '🛋️',
    note:
      'Helping big furniture showrooms show their designs with AI. Building your own startup while still in college takes guts. Hope this is the year it really takes off.',
  },
  {
    name: 'HippocampAI',
    tag: 'SanDisk Hackathon · 1st runner-up',
    emoji: '🧠',
    note:
      'AI memory that fits on a USB drive and goes wherever you go. 1st runner-up out of 1000+ teams is no small thing. That was really cool to see.',
  },
  {
    name: 'TraceBrain',
    tag: 'Graph Hacks 2026',
    emoji: '🕸️',
    note:
      'A company memory where every answer shows where it came from. Most AI tools never do that. You did.',
  },
  {
    name: 'NexusRAG',
    tag: 'one piece a day, for 30 days',
    emoji: '⚡',
    note:
      'Showing up every single day and shipping a tested piece is real discipline. Most people quit by day 5.',
  },
  {
    name: 'sarvam-editor',
    tag: 'for Indian creators',
    emoji: '🎬',
    note:
      'An open-source video editor with captions and dubbing in Indian languages. That will help a lot of creators.',
  },
  {
    name: 'Drone rescue sim',
    tag: 'robotics side',
    emoji: '🚁',
    note:
      'Drones that help find people in floods. AI, maps and robotics in one project. Proper hero stuff.',
  },
];

export const STATS = [
  { value: 40, suffix: '+', label: 'projects on GitHub' },
  { value: 1000, suffix: '+', label: 'teams you beat at SanDisk' },
  { value: 30, suffix: '', label: 'days of NexusRAG' },
  { value: 3000, suffix: '%', label: 'power level today' },
];

export const LETTER = [
  `Happy birthday, ${NAME}! 🎉`,
  'You helped me when things were hard. I never forgot that, and I’m still thankful for it.',
  'No need to reply to this. I just wanted you to know someone out here is cheering for you, and for Symmet too.',
  'And don’t worry. I’m not asking you to talk again or go back to how things were. I won’t start anything or bother you. I just want you to know that I still wish you the best.',
  'I’m sorry for the things I did that hurt you.',
  'I know you think a lot. Late at night, around 2am, there’s a lot going on in your head. Plans, thoughts, maybe some regrets. You don’t say it out loud, and you’re good at hiding it. But sometimes your face says it anyway.',
  'So just remember this. You don’t have to be tough and strong all the time. It’s okay to feel things. It’s okay to get emotional and talk to someone about it.',
  'Don’t hide what you feel just to make sure everyone else is okay. Take care of yourself first. You matter too.',
  'If you ever feel low, or feel like giving up, remember that you’re doing great. This tough time will pass.',
  'There’s always someone wishing the best for you. If you ever need help, or just someone to listen, that person is here.',
  'May Allah bless you with good health, peace of mind and lots of success this year. Ameen. 🤲',
  'Keep building. Keep shipping. And eat a lot of cake today. 🎂',
];
