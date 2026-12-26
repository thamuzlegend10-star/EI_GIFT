export interface MemoryItem {
  id: string;
  season: string;
  title: string;
  caption: string;
}

export interface WishItem {
  id: string;
  number: string;
  title: string;
  prompt: string;
  message: string;
}

export const giftData = {
  // Locked until 2027-01-01 00:00:00 WIB (UTC+7)
  enableNewYearLock: true,
  unlockDateIso: '2027-01-01T00:00:00+07:00',

  recipientName: 'My Favorite Person',
  senderName: 'Always in your corner',
  editionLabel: 'NEW YEAR EDITION · 2027',

  cover: {
    headline: 'A quiet keepsake for the year ahead.',
    subheadline:
      'Before 2027 gets busy, here are a few notes, memories, and one small gift waiting for you.',
    ctaLabel: 'Open Keepsake',
  },

  letter: {
    eyebrow: 'Chapter I · The Letter',
    title: 'To another year of being glad you exist.',
    date: 'January 1, 2027',
    paragraphs: [
      'Another year turned its page, and if there is one constant I am grateful for, it is having you around. Looking back at 2026, it was not only the big days that mattered, it was the random chats, the dumb jokes, and knowing you were always one message away.',
      'You have a rare way of making heavy school days feel lighter for everyone around you. I hope you give yourself half as much patience and warmth this year as you give to the people you care about.',
      'May 2027 bring you easy weekends, classes that do not drain you, small wins you feel proud of, and quiet peace after the fireworks fade. Whatever high school throws at us next, I am cheering for you from the front row.',
    ],
    closing: 'Happy New Year, my friend.',
    signature: 'Always in your corner',
  },

  memories: {
    eyebrow: 'Chapter II · 2026 Little Notes',
    title: 'Three moments worth keeping.',
    subtitle: 'Tap any card to flip it and read the note behind it.',
    items: [
      {
        id: 'mem-1',
        season: 'Spring 2026',
        title: 'Talks That Lasted Too Long',
        caption:
          'Every time we said "just a quick chat" and somehow ended up laughing about everything hours later.',
      },
      {
        id: 'mem-2',
        season: 'Summer 2026',
        title: 'Zero Plans, Best Days',
        caption:
          'Proof that the best afternoons never need a plan, just good company and easy laughs.',
      },
      {
        id: 'mem-3',
        season: 'Autumn 2026',
        title: 'Always In Each Other’s Corner',
        caption:
          'Thank you for every honest talk, every pep talk, and every time you listened without judgment.',
      },
      {
        id: 'mem-4',
        season: 'Winter 2026',
        title: 'Stepping Into 2027',
        caption:
          'Closing out 2026 grateful, and looking forward to everything good waiting for you next.',
      },
    ] as MemoryItem[],
  },

  wishes: {
    eyebrow: 'Chapter III · Four Wishes',
    title: 'Tap each seal to open a wish for your 2027.',
    items: [
      {
        id: 'wish-1',
        number: '01',
        title: 'Soft Mornings',
        prompt: 'Tap to unseal',
        message:
          'Slow weekend mornings, zero alarms when you need rest most, and plenty of good sleep after busy school weeks.',
      },
      {
        id: 'wish-2',
        number: '02',
        title: 'Brave Leaps',
        prompt: 'Tap to unseal',
        message:
          'Whenever something excites and scares you at the same time in 2027, I hope you trust yourself enough to go for it.',
      },
      {
        id: 'wish-3',
        number: '03',
        title: 'Unfiltered Joy',
        prompt: 'Tap to unseal',
        message:
          'More belly laughs between classes, clean win streaks, and days where you forget to check the clock because you are too happy.',
      },
      {
        id: 'wish-4',
        number: '04',
        title: 'Steady Peace',
        prompt: 'Tap to unseal',
        message:
          'A quiet confidence that everything meant for you arrives on time, and that you never have to carry anything alone.',
      },
    ] as WishItem[],
  },

  voucher: {
    eyebrow: 'Chapter IV · The Gift',
    title: 'One last thing, just for you.',
    passTitle: 'A Small Gift',
    giftHeadline: "I'll buy you weekly diamond pass",
    giftDescription: '',
    ctaUnseal: 'Reveal Your Gift',
    ctaClaimed: 'Gift Unsealed',
  },
};
