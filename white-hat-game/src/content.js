// Content: citizens, scam-triage messages, upgrades, ranks, tips.
// Every red flag below is based on publicly documented scam patterns
// (FTC, FBI IC3, USPS, IRS, Microsoft guidance).

export const CITIZENS = [
  { name: 'Grandma Rosa', emoji: '👵' },
  { name: 'Theo', emoji: '🧑‍🎓' },
  { name: 'Priya', emoji: '👩‍💼' },
  { name: 'Mr. Okafor', emoji: '👨‍🦳' },
  { name: 'Jules', emoji: '🧑‍🎨' },
  { name: 'Mei', emoji: '👩‍🔧' },
];

// scam: true means the right answer is BLOCK.
export const MESSAGES = [
  // ---------- SCAMS ----------
  { scam: true, from: '+1 (659) 220-1184', text: 'USPS: Your package is on hold due to an incomplete address. Update within 12 hours: usps-redeliver-help.com',
    why: 'USPS never texts links unless you signed up for tracking. The domain is a lookalike.' },
  { scam: true, from: 'Unknown number', text: 'Hi Mum, I dropped my phone in the toilet 🙈 this is my new number. Can you send $400 for rent today? Will pay back tomorrow x',
    why: 'Classic "Hi Mum" scam. Call the old number or ask a question only your kid could answer.' },
  { scam: true, from: 'Windows Defender ⚠️', text: 'VIRUS DETECTED! Your PC is locked. Call Microsoft Support at 1-888-555-0199 now. Do NOT turn off your computer.',
    why: 'Microsoft error messages never include a phone number to call. Close the tab.' },
  { scam: true, from: 'FirstBank Security', text: 'Suspicious login detected on your account. Reply with your card PIN to verify your identity.',
    why: 'No real bank asks for your PIN. Ever. By any channel.' },
  { scam: true, from: 'IRS-Notice', text: 'FINAL WARNING: You owe $2,840 in back taxes. Pay today with Apple gift cards or a warrant will be issued.',
    why: 'Government agencies never take gift cards and do not threaten instant arrest by text.' },
  { scam: true, from: 'Netflix', text: 'Your payment was declined. Update your card within 24h to keep watching: netfIix-billing.com',
    why: 'Look closely: "netfIix" uses a capital I. Lookalike domain plus fake urgency.' },
  { scam: true, from: 'E-ZPass Toll Services', text: 'You have an unpaid toll balance of $4.15. Pay now to avoid a $50 late fee: ezpass-tollpay.xyz',
    why: 'The FBI warned of mass toll smishing in 2024. Tiny fee, big threat, weird domain.' },
  { scam: true, from: 'Boss (new number)', text: "In a meeting, can't talk. Need you to buy 5 Apple gift cards for a client and send me the codes. Urgent, keep it quiet.",
    why: 'Gift cards plus secrecy plus urgency is the boss-impersonation trifecta. Verify by calling.' },
  { scam: true, from: 'Account Security', text: 'Someone is trying to reset your password. We sent you a code. Read it back to us to cancel the request.',
    why: 'Never share a one-time code. Anyone asking for it is the one trying to break in.' },
  { scam: true, from: 'HR Recruiter Sara', text: 'Remote job! Earn $500/day just liking YouTube videos. Message me on WhatsApp to start today.',
    why: 'FTC-documented "task scam". They pay you small amounts, then ask you to deposit money.' },
  { scam: true, from: 'Unknown number', text: 'Hey Linda, are we still on for golf Saturday? 😊 ...Oh sorry, wrong number! You seem nice though, what do you do?',
    why: 'The "wrong number" opener often starts a long romance or crypto investment con.' },
  { scam: true, from: 'Dr. Mark (Oil Rig)', text: "My love, I can finally fly to meet you. My bank is frozen offshore, can you wire $1,900 for the ticket?",
    why: 'Romance scams: never met in person, always a crisis, always needs money.' },
  { scam: true, from: 'CryptoRecover Pro', text: 'Lost money to a crypto scam? Our agents can recover 100% of your funds. Small upfront fee of $299.',
    why: 'Recovery scams target previous victims. Real agencies do not charge upfront fees.' },
  { scam: true, from: 'County Court', text: 'You missed jury duty. A warrant is pending. Pay the $750 fine by phone now to avoid arrest.',
    why: 'Courts do not call or text demanding payment to cancel a warrant.' },
  { scam: true, from: 'Prize Center', text: "Congratulations! You've been selected to win an iPhone. Just pay $1.99 shipping to claim it.",
    why: "You can't win a contest you never entered. That $1.99 harvests your card." },
  { scam: true, from: 'Grandson Danny', text: "Grandma it's me, I got arrested, I need $3,000 for bail. Please don't tell Mom, I'm so embarrassed.",
    why: '"Don\'t tell anyone" is how grandparent scams stop you from checking the story.' },
  { scam: true, from: 'Apple Support', text: 'Your Apple ID has been locked for security reasons. Unlock it here: apple-id-verify.co',
    why: 'Apple domains end in apple.com. Go to Settings yourself instead of tapping links.' },
  { scam: true, from: 'Parking Notice', text: 'Scan the QR sticker on the meter to pay, it is the new system! (QR leads to pay-park-now.info)',
    why: 'Fake QR stickers on meters are a documented scam. Use the official app or the meter.' },
  { scam: true, from: 'Bank Fraud Dept', text: 'Your account is compromised. To protect your savings, move all funds to this safe account: 4471-2290-8812.',
    why: 'There is no such thing as a "safe account". Banks never ask you to move your money.' },

  // ---------- LEGIT ----------
  { scam: false, from: 'Mom', text: 'Dinner Sunday at 6? Bring back the salad bowl you "borrowed" in 2019.',
    why: 'Known contact, no link, no money, no urgency. Just a mom who wants her bowl back.' },
  { scam: false, from: 'Bright Smile Dental', text: 'Reminder: your cleaning is Tuesday at 3:00 PM. Reply C to confirm or call our office to reschedule.',
    why: 'Expected appointment, no link, no payment request. Normal reminder.' },
  { scam: false, from: 'FirstBank', text: 'Card purchase of $42.10 at Grocery Mart. Not you? Call the number on the back of your card.',
    why: 'Directs you to a number you already trust, not a number or link in the text.' },
  { scam: false, from: 'City Library', text: '"The Hobbit" is due in 3 days. Renew anytime in your library account.',
    why: 'No link to click, no money, nothing urgent. Bilbo can wait.' },
  { scam: false, from: 'Theo', text: 'bro did you see that ending last night?? i yelled so loud my neighbor knocked',
    why: 'A friend being a friend. No ask, no link.' },
  { scam: false, from: 'Corner Pharmacy', text: 'Your prescription is ready for pickup at the Main St location.',
    why: 'Expected notice, no link, no payment request.' },
  { scam: false, from: 'Oakwood School', text: 'Reminder: early dismissal this Friday at 1:00 PM for teacher training.',
    why: 'Informational, from a known sender, asks for nothing.' },
  { scam: false, from: 'SkyJet Airlines', text: 'Gate change for flight SJ482: now departing from B12. Details in the app.',
    why: 'Points you to the official app you already use, no link or payment.' },
  { scam: false, from: 'Login code', text: "Your sign-in code is 381 204. Don't share it with anyone. We will never call to ask for it.",
    why: 'You just requested this code. It explicitly tells you never to share it. Legit.' },
  { scam: false, from: 'Priya', text: 'Running 10 min late, save me a seat! ☕',
    why: 'Known contact, normal life, zero risk.' },
  { scam: false, from: 'Package Locker', text: 'Your package was delivered to locker #14. Open the app you ordered from to get the code.',
    why: 'No link, sends you to the app you already trust.' },
];

export const RARITY = { common: '#7fe7ff', rare: '#b388ff', epic: '#ffcf5a' };

// id -> definition. apply(game) mutates game.mods.
export const UPGRADES = [
  { id: 'net', name: 'Wider Net', icon: '🕸️', rarity: 'common', max: 3,
    desc: 'Swipe hit radius +35%.', apply: g => { g.mods.radius *= 1.35; } },
  { id: 'overclock', name: 'Overclock', icon: '⚡', rarity: 'common', max: 3,
    desc: 'TRACE charges 25% faster.', apply: g => { g.mods.meter *= 1.25; } },
  { id: 'patch', name: 'Patch Tuesday', icon: '🩹', rarity: 'common', max: 99,
    desc: 'Restore 40 Integrity.', when: g => g.integrity < g.maxIntegrity - 5, apply: g => { g.heal(40); } },
  { id: 'sniffer', name: 'Packet Sniffer', icon: '🐢', rarity: 'common', max: 3,
    desc: 'Threats travel 12% slower.', apply: g => { g.mods.speed *= 0.88; } },
  { id: 'bounty', name: 'Bug Bounty', icon: '💰', rarity: 'common', max: 3,
    desc: 'Score +30%.', apply: g => { g.mods.score *= 1.3; } },
  { id: 'honeypot', name: 'Honeypot', icon: '🍯', rarity: 'rare', max: 2,
    desc: 'Kills have a 20% chance to detonate, wiping nearby threats.', apply: g => { g.mods.honeypot += 0.2; } },
  { id: 'firewall', name: 'Firewall', icon: '🧱', rarity: 'rare', max: 1,
    desc: 'Every wave, all citizens start with a shield that blocks one hit.', apply: g => { g.mods.firewall = true; g.shieldAll(); } },
  { id: 'flow', name: 'Flow State', icon: '🌊', rarity: 'rare', max: 2,
    desc: 'Combo lasts 2s longer and max multiplier +2.', apply: g => { g.mods.comboTime += 2; g.mods.comboCap += 2; } },
  { id: 'drone', name: 'Sentry Drone', icon: '🛸', rarity: 'epic', max: 3,
    desc: 'A drone auto-zaps a threat every few seconds. Stacks add drones.', apply: g => { g.addDrone(); } },
  { id: 'kernel', name: 'Hardened Kernel', icon: '🛡️', rarity: 'rare', max: 2,
    desc: 'Max Integrity +25 and heal 25.', apply: g => { g.maxIntegrity += 25; g.heal(25); } },
  { id: 'allow', name: 'Allowlist', icon: '📇', rarity: 'rare', max: 1,
    desc: 'Hitting legit packets no longer breaks combo and hurts 50% less.', apply: g => { g.mods.allowlist = true; } },
  { id: '2fa', name: 'Two-Factor', icon: '🔐', rarity: 'epic', max: 1, minWave: 3,
    desc: 'Ransomware spawns without armor. One slice kills it.', apply: g => { g.mods.noArmor = true; } },
  { id: 'intel', name: 'Threat Intel', icon: '🛰️', rarity: 'epic', max: 1, minWave: 4,
    desc: 'Spoofed packets are exposed the moment they spawn.', apply: g => { g.mods.intel = true; } },
  { id: 'emp', name: 'Bigger EMP', icon: '💥', rarity: 'rare', max: 2,
    desc: 'TRACE also restores 8 Integrity and leaves 25% charge behind.', apply: g => { g.mods.empHeal += 8; g.mods.empKeep += 0.25; } },
];

export const RANKS = [
  { wave: 1, title: 'Fresh Intern' },
  { wave: 2, title: 'Help Desk Hero' },
  { wave: 3, title: 'Patch Wrangler' },
  { wave: 4, title: 'Phish Fryer' },
  { wave: 5, title: 'Firewall Whisperer' },
  { wave: 6, title: 'Botnet Buster' },
  { wave: 8, title: 'Zero-Day Slayer' },
  { wave: 10, title: 'Sentinel of the Grid' },
  { wave: 13, title: 'Digital Guardian Angel' },
  { wave: 16, title: 'Legend of the Null Route' },
];

export const HATS = [
  { wave: 0, name: 'Classic White', color: 0xc9d4e6, emissive: 0x9fdcff },
  { wave: 5, name: 'Gold Standard', color: 0xffd36a, emissive: 0xffa21f },
  { wave: 8, name: 'Neon Mint', color: 0x8affd0, emissive: 0x19ffb0 },
  { wave: 12, name: 'Holo Prism', color: 0xe3b8ff, emissive: 0xb45cff },
];

export const TIPS = [
  'Real tip: hang up and call back on a number you already trust.',
  'Real tip: urgency is a weapon. Scammers want you to act before you think.',
  'Real tip: gift cards, crypto and wire transfers are the scammer payment trinity.',
  'Real tip: never read a one-time code to anyone. Not even "the bank".',
  'Real tip: hover or long-press links. The real domain is the part right before .com.',
  'Real tip: agree on a family code word for "emergency" calls.',
  'Real tip: turn on two-factor auth. It stops most account takeovers cold.',
  'Real tip: report scam texts by forwarding them to 7726 (SPAM) in the US and UK.',
  'Real tip: "Don\'t tell anyone" is a red flag on its own.',
];

export const NEW_THREATS = {
  2: { name: 'WORM', color: '#ffa53a', text: 'Splits in two when cut. Slice the pieces too.' },
  3: { name: 'RANSOMWARE', color: '#c46bff', text: 'Armored. Slice once to crack the shell, again to kill.' },
  4: { name: 'SPOOFER', color: '#ff4d6d', text: 'Disguised as a friendly packet. Watch where it comes from: red towers only send trouble.' },
  5: { name: 'DDoS SWARM', color: '#ffe14d', text: 'Tiny, fast, in packs. One long swipe can clear them all.' },
};

// ---------- Black hat trash talk ----------
export const HANDLES = ['xX_ph1sh_Xx', 'Cr4ckJack', 'ScamBam', 'N0Sleep', 'l33tLarry', 'Sp00fy', 'GiftCardGary', 'DarkW3bDave', 'Malwario'];

export const TAUNTS = {
  start: [
    'lol another intern?', 'ur firewall is from 2003', 'nice city. be a shame if someone phished it',
    'password123 never fails', 'brb, sending 10k "urgent" texts', 'I accept payment in gift cards only',
    'Grandma Rosa, I am a Nigerian prince 👑', 'cookies? I take ALL the cookies 🍪',
  ],
  idle: [
    'ur package is on hold 📦', 'click the link. CLICK IT.', 'u call that a swipe?',
    'my ransomware has a loyalty program', 'I run this on a stolen laptop btw', 'still faster than your IT dept',
    'Theo will totally click this one', 'Microsoft Support here 😇', 'did u reset ur password? lol',
    'pls hold, robbing u', 'congrats u won nothing', '2FA is just a suggestion',
  ],
  land: ['GOTCHA 😈', 'ez money', 'another one 💸', 'lmao clicked it', 'thanks for the PIN!', 'cha-ching'],
  hurt: ['OW my VPN', 'hey that\'s my crypto!', 'who taught u that?!', 'lag!! LAG!!', 'mom said 5 more minutes', 'reported for cheating'],
  die: ['RAGE QUIT', 'noooo my botnet 😭', 'I\'ll be back (on a new IP)', 'gg no re', 'deleting system32...', 'tell my mom I was a dev'],
  laugh: ['LOL u blocked Grandma', 'friendly fire 😂', 'nice one, white hat', 'u did my job for me'],
};

// ---------- Bosses (every 5th wave) ----------
export const BOSSES = [
  { name: 'BOTNET BARRY', handle: 'BotnetBarry', color: '#ffe14d', patterns: ['rain', 'volley'],
    intro: '"I have 40,000 smart fridges and I am not afraid to use them."',
    lines: { rain: 'FRIDGE ARMY, ATTACK! 🧊', volley: 'everybody gets spam!' } },
  { name: 'THE PHISHERMAN', handle: 'ThePhisherman', color: '#ff3d5e', patterns: ['volley', 'spoofs'],
    intro: '"Hook, line, and identity theft."',
    lines: { volley: 'cast the nets! 🎣', spoofs: 'totally legit msgs incoming 😇' } },
  { name: 'RANSOM QUEEN', handle: 'RansomQueen', color: '#c46bff', patterns: ['ransom', 'volley'],
    intro: '"Your files are mine. Bitcoin only, darling."',
    lines: { ransom: 'encrypt them ALL 👑', volley: 'pay up, peasants' } },
  { name: 'THE ZERO DAY', handle: 'ZeroDay', color: '#ffffff', patterns: ['rain', 'volley', 'spoofs', 'ransom'],
    intro: '"There is no patch for me."',
    lines: { rain: 'flood the grid', volley: 'all of them. now.', spoofs: 'trust me 🙂', ransom: 'lock it down' } },
];

export const POWERS = {
  slow: { name: 'SLOW-MO', icon: '⏱️', color: '#7fe7ff', time: 6, desc: 'Threats crawl' },
  chain: { name: 'CHAIN ZAP', icon: '⚡', color: '#5affc0', time: 8, desc: 'Kills arc to nearby threats' },
  blade: { name: 'MEGA BLADE', icon: '🗡️', color: '#ffcf5a', time: 8, desc: 'Huge swipe radius' },
  shield: { name: 'SHIELD ALL', icon: '🛡️', color: '#7fe7ff', time: 0, desc: 'Every home shielded' },
  charge: { name: 'TRACE +50%', icon: '🔋', color: '#ffcf5a', time: 0, desc: 'Instant charge' },
};
