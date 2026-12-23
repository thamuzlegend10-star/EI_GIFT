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
      'Before 2027 gets busy, I wanted to leave a few words, memories, and a small promise waiting here for you.',
    ctaLabel: 'Untie & Open',
  },

  letter: {
    eyebrow: 'Chapter I · The Letter',
    title: 'To another year of being glad you exist.',
    date: 'January 1, 2027',
    paragraphs: [
      'Another year has turned its page, and if there is one constant I am endlessly grateful for, it is having you in my life. Looking back at 2026, it was not just the big milestones that mattered—it was the random voice notes, the late-night laughs, and the quiet comfort of knowing you are always just a message away.',
      'You have a rare way of making ordinary days feel lighter for everyone around you. I hope you give yourself half as much grace and warmth this year as you so effortlessly give to the people you love.',
      'May 2027 bring you slow Sunday mornings, work that excites you, adventures that surprise you, and peace that stays long after the fireworks fade. Whatever this year holds, I am cheering for you from the front row.',
    ],
    closing: 'Happy New Year, my friend.',
    signature: 'With all my gratitude',
  },

  memories: {
    eyebrow: 'Chapter II · 2026 Little Notes',
    title: 'Four moments worth keeping.',
    subtitle: 'No photos needed—just the things from this year that still make me smile.',
    items: [
      {
        id: 'mem-1',
        season: 'Spring 2026',
        title: 'Talks That Lasted Too Long',
        caption:
          'Every time we said "just a quick chat" and somehow ended up solving half of life hours later.',
      },
      {
        id: 'mem-2',
        season: 'Summer 2026',
        title: 'Zero Plans, Best Days',
        caption:
          'Proof that the best afternoons never need an itinerary—just good company and easy laughs.',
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
          'Closing out 2026 with gratitude—and excited for everything good waiting for you next.',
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
          'I wish you unhurried mornings with warm sunlight, good coffee, and zero alarms when you need rest most.',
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
          'More belly laughs, spontaneous dinner plans, and days where you forget to check your phone because you are too happy.',
      },
      {
        id: 'wish-4',
        number: '04',
        title: 'Steady Peace',
        prompt: 'Tap to unseal',
        message:
          'A quiet confidence that everything meant for you will find you right on time—and that you never have to carry anything alone.',
      },
    ] as WishItem[],
  },

  voucher: {
    eyebrow: 'Chapter IV · The Gift',
    title: 'One last thing, just for you.',
    passTitle: '2027 Friendship Pass',
    giftHeadline: 'Dinner, Dessert & Our Next Adventure — On Me',
    giftDescription:
      'Redeemable anytime in 2027. Pick your favorite spot, a movie night, or a weekend coffee crawl—no occasion needed, no expiry date.',
    redeemCode: 'NEWYEAR-2027-YOURS',
    ctaUnseal: 'Reveal Your Gift',
    ctaClaimed: 'Gift Unsealed · Valid All 2027',
  },
};
