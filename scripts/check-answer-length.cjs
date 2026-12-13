const bank = require('../assets/diagnostic-bank.js');
const engine = require('../assets/diagnostic-engine.js');
const responses = Object.fromEntries(bank.items.map(item => {
  const longest = item.choices.reduce((a, b) => a.text.length >= b.text.length ? a : b);
  return [item.id, longest.id];
}));
const report = engine.scoreAttempt(bank, responses);
console.log('Longest-choice strategy:', report.score, '/', report.maxScore);
console.log('Skills classified as strengths:', report.strengths.length, '/', bank.skills.length);
