// All the words on the page live here, so they're easy to change.

export const NAME = 'Fawaz';

// Change this to your name if you want to sign it.
export const SIGNED = 'a well-wisher';

export const BALLOON_WISHES = [
  'May Allah bless Symmet and everything you build',
  'May Allah give you good health and peace of mind',
  'May Allah keep good people around you, always',
];

// He was born on 4 December 2004 (month is 0-based in JS: 11 = December).
export const BIRTH = new Date(2004, 11, 4);

// ---- Claude gift card ----
// After you buy the gift, paste the redeem link and/or code you receive here.
export const GIFT = {
  plan: 'Claude Pro',
  link: '', // e.g. the redeem link from your gift email
  code: '', // e.g. the gift code, if you got one
  note: [
    'I thought this would be a useful gift for you, from my side.',
    'A small bit of support for all the systems you’re building. I hope it helps you build them faster, cleaner and better than ever. 🚀',
    'Go make something amazing with it.',
  ],
};

export const LETTER = [
  `Happy birthday, ${NAME}! 🎉`,
  'You helped me when things were hard. I never forgot that, and I’m still thankful for it.',
  'No need to reply to this. I just wanted you to know someone out here is cheering for you, and for Symmet too.',
  'And don’t worry. I’m not asking you to talk again or go back to how things were. I won’t start anything or bother you. I just want you to know that I still wish you the best.',
  'I’m sorry for the things I did that hurt you.',
  'I know you think a lot. Late at night, around 2am, there’s a lot going on in your head. Plans, thoughts, maybe some regrets. You don’t say it out loud, and you’re good at hiding it. But sometimes your face says it anyway.',
  'So just remember this. You don’t have to be tough and strong all the time. It’s okay to feel things. It’s okay to get emotional and talk to someone about it.',
  'Don’t hide what you feel just to make sure everyone else is okay. Take care of yourself first. You matter too.',
  'If you ever feel low, or feel like giving up, please don’t. Not now, not ever. Look at how far you’ve already come. You’re doing way better than you think.',
  'Hard days don’t last forever. This tough time will pass, and you’ll come out of it stronger, like you always do.',
  'There’s always someone wishing the best for you. If you ever need help, or just someone to listen, that person is here.',
  'May Allah bless you with good health, peace of mind and lots of success this year. Ameen. 🤲',
  'Keep building. Keep shipping. And today, treat yourself to a Bounty. Okay, maybe three. You’ve earned them. 🥥🍫',
];
