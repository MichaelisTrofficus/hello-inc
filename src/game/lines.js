// Canned dialogue. Used by the offline demo, and by the server when no
// LLM key is set. {task} is replaced with the task text.

export const LINES = {
  received: {
    pm: ['New ticket: "{task}". Let\'s not rush into doing it.', 'Big one, team: "{task}". Kickoff in 5.'],
    intern: ['I could just... do it? It takes 2 seconds.', 'Done. Wait, nobody asked me.'],
  },
  kickoff: {
    pm: ['Let\'s align on what "{task}" means to us as a company.', 'Before we start, what does success look like?'],
    designer: ['Is "{task}" on-brand though? Feels very 2019.', 'I\'ll need a moodboard first.'],
    marketing: ['What\'s the go-to-market for "{task}"?', 'Can we make it go viral?'],
    engineer: ['I can ship it in 5 minutes.', 'It\'s literally one line of code.'],
    cfo: ['Who approved the budget for this meeting?', 'This meeting costs $4,000 an hour.'],
    qa: ['Have we defined the edge cases of "{task}"?', 'What if the user says "{task}" twice?'],
    security: ['Has "{task}" been pen-tested?', 'I need a threat model.'],
  },
  sleep: {
    pm: ['Great sync. Let\'s sleep on it and reconvene tomorrow.', 'Parking this until tomorrow 9am.'],
  },
  web3: {
    web3: ['What if "{task}"... but on-chain?', '"{task}" as an NFT. Hear me out.', 'We should tokenize "{task}".'],
    cfo: ['No.', 'Absolutely not.'],
  },
  legalFail: {
    lawyer: ['I need a second opinion.', 'Is "{task}" trademarked?', 'Precedent is unclear.'],
  },
  legalOk: {
    lawyer: ['Approved. Legally speaking, it\'s "probably fine".', 'Approved, with 14 pages of disclaimers.'],
  },
  hr: {
    hr: ['"hi" excludes people who say "hey". Rejected.', 'This wording is not inclusive. Rejected.'],
  },
  rewrite: {
    designer: ['Fine. "Hello". With a capital H. Brand guidelines.', '"Hello." The period adds gravitas.'],
    intern: ['That\'s... the same thing.', 'I wrote "hello" on day 1 too.'],
  },
  ceoWait: {
    pm: ['We need CEO sign-off.', 'Escalating to the CEO.'],
    intern: ['Can I go home?', 'This is my 6th coffee.'],
  },
  ceoApproved: {
    ceo: ['Love it. Ship it. Synergy.', 'Approved. This is why I hired you all.'],
  },
  ceoTimeout: {
    ceo: ['(auto-reply) I\'m at Davos. Approved, I guess.', '(out of office) Do whatever.'],
  },
  react: {
    ceo: ['Proud of what WE built.', 'I did this.'],
    pm: ['Shipped on time*. (*time redefined)', 'Great velocity, team.'],
    designer: ['Pixel perfect.', 'Award submission incoming.'],
    marketing: ['Posting this on LinkedIn.', 'Thrilled to announce...'],
    engineer: ['I could have done this on day 1.', 'Closing my laptop.'],
    lawyer: ['No comment.', 'Subject to review.'],
    hr: ['Let\'s celebrate inclusively.', 'Mandatory fun at 5pm.'],
    cfo: ['That was expensive.', 'Who\'s paying for the cake?'],
    web3: ['Still think it should be on-chain.', 'Wen token?'],
    qa: ['Found a bug: it says hello.', 'Works on my machine.'],
    security: ['I\'m still auditing it.', 'Trust no one.'],
    intern: ['It was "hi" on day 1...', 'Can I go home now?'],
  },
  fired: {
    pm: ['Wait, what?', 'Let\'s circle back on that.'],
    intern: ['Finally.', 'Free at last.'],
  },
};

export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function line(section, agent, task) {
  const pool = (LINES[section] && LINES[section][agent]) || ['...'];
  return pick(pool).replaceAll('{task}', task);
}

// Reaction order after the launch announcement: priority in action.
export const REACTION_PRIORITY = { ceo: 600, pm: 300, marketing: 200, designer: 100, cfo: 50, lawyer: 0, hr: 0, qa: -50, security: -50, engineer: -100, web3: -200, intern: -600 };
