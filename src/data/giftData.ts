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
    headline: 'A small note before 2027 begins.',
    subheadline:
      'A few honest words, three notes from 2026, and one small gift waiting at the end.',
    ctaLabel: 'Open Note',
  },

  letter: {
    eyebrow: 'Chapter I · The Letter',
    title: 'Glad we made it through 2026 together.',
    date: 'January 1, 2027',
    paragraphs: [
      'Another year passed faster than expected, and honestly one of the best parts of it was having you around. Not just for big moments, mostly for the random chats, dumb jokes, and staying up talking about nothing.',
      'School gets tiring and loud sometimes, yet somehow you make the hard weeks feel easier to handle. I hope you remember to be as kind to yourself in 2027 as you are to everyone else.',
      'I hope this year brings you calmer weekends, less stress from assignments, good luck on every exam, and plenty of wins worth celebrating. Whatever comes next, I am always rooting for you.',
    ],
    closing: 'Happy 2027, my friend.',
    signature: 'Always in your corner',
  },

  memories: {
    eyebrow: 'Chapter II · 2026 Little Notes',
    title: 'Three moments worth keeping.',
    subtitle: 'Tap a card to flip it and read the note behind it.',
    items: [
      {
        id: 'mem-1',
        season: 'Early 2026',
        title: 'After-School Chats',
        caption:
          'Starting with one quick message and ending up laughing about random things for way too long.',
      },
      {
        id: 'mem-2',
        season: 'Mid 2026',
        title: 'Nothing Planned',
        caption:
          'The best days never needed a schedule. Easy company made ordinary afternoons worth remembering.',
      },
      {
        id: 'mem-3',
        season: 'Late 2026',
        title: 'Same Team Always',
        caption:
          'Thank you for listening when things felt heavy, and for always showing up without making it weird.',
      },
      {
        id: 'mem-4',
        season: '2027 Ahead',
        title: 'Next Chapter',
        caption:
          'Closing 2026 grateful, ready for whatever good days come next.',
      },
    ] as MemoryItem[],
  },

  wishes: {
    eyebrow: 'Chapter III · Four Wishes',
    title: 'Four wishes for your 2027.',
    items: [
      {
        id: 'wish-1',
        number: '01',
        title: 'Slow Mornings',
        prompt: 'Tap to unseal',
        message:
          'Long weekend sleep-ins, zero rushed mornings, and real rest after exhausting school weeks.',
      },
      {
        id: 'wish-2',
        number: '02',
        title: 'Quiet Courage',
        prompt: 'Tap to unseal',
        message:
          'Whenever something feels intimidating in 2027, trust yourself enough to try anyway.',
      },
      {
        id: 'wish-3',
        number: '03',
        title: 'Good Days',
        prompt: 'Tap to unseal',
        message:
          'More laughs between classes, smoother rank games, and days that fly by for all the right reasons.',
      },
      {
        id: 'wish-4',
        number: '04',
        title: 'Lighter Mind',
        prompt: 'Tap to unseal',
        message:
          'Less overthinking at night, and the reminder that you never have to carry everything by yourself.',
      },
    ] as WishItem[],
  },

  voucher: {
    eyebrow: 'Chapter IV · The Gift',
    title: 'One last thing.',
    passTitle: 'One Last Thing',
    giftHeadline: "I'll buy you weekly diamond pass",
    giftDescription: '',
    ctaUnseal: 'Open Gift',
    ctaClaimed: 'Gift Unsealed',
  },
};
