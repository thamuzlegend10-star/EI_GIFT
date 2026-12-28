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
      'We have known each other for a long time, and December turned out to be the best plot twist.',
    ctaLabel: 'Open Note',
  },

  letter: {
    eyebrow: 'Chapter I · The Letter',
    title: 'Glad we finally started talking properly.',
    date: 'January 1, 2027',
    paragraphs: [
      'We have known each other for so long, yet somehow December is when we actually started getting close. Looking back at the end of 2026, those random conversations ended up becoming the best part of my month.',
      'It did not take long for talking to you to feel easy. Between school, dumb jokes, and late chats, I am genuinely glad we stopped just knowing each other from afar.',
      'For 2027, I hope school goes lighter on you, you get calmer weekends and good sleep, and we keep getting closer than we are now. No rush, just glad you are here as the new year starts.',
    ],
    closing: 'Happy 2027, glad we got close.',
    signature: 'Always in your corner',
  },

  memories: {
    eyebrow: 'Chapter II · December Notes',
    title: 'Three things from this month.',
    subtitle: 'Tap a card to flip it and read the note behind it.',
    items: [
      {
        id: 'mem-1',
        season: 'Known Long Ago',
        title: 'Long Time No Real Talk',
        caption:
          'Funny how we knew each other for so long before December finally gave us a reason to talk properly.',
      },
      {
        id: 'mem-2',
        season: 'December 2026',
        title: 'Chats That Clicked',
        caption:
          'One random conversation turned into easy laughs and way too many messages before we even noticed.',
      },
      {
        id: 'mem-3',
        season: 'Into 2027',
        title: 'Just Getting Started',
        caption:
          'Getting close right at the end of the year honestly felt like the best timing.',
      },
      {
        id: 'mem-4',
        season: '2027 Ahead',
        title: 'Next Chapter',
        caption:
          'Looking forward to a whole year instead of just one month.',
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
        title: 'Actual Sleep',
        prompt: 'Tap to unseal',
        message:
          'More nights where you actually sleep early instead of fighting your own sleep schedule. Morning alarms should hurt less in 2027.',
      },
      {
        id: 'wish-2',
        number: '02',
        title: 'Small Luck',
        prompt: 'Tap to unseal',
        message:
          'Easy questions on tests and zero lag when you play rank. Hope the canteen never runs out of your favorite snack either.',
      },
      {
        id: 'wish-3',
        number: '03',
        title: 'Good Days',
        prompt: 'Tap to unseal',
        message:
          'More dumb jokes between classes and plans that actually make it out of the group chat.',
      },
      {
        id: 'wish-4',
        number: '04',
        title: 'Less Stress',
        prompt: 'Tap to unseal',
        message:
          'No freeloaders in group projects and way less overthinking before bed. Anytime you need to rant, I am around.',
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
