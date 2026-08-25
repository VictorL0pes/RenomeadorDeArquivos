function normalize(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

export function classify(text, rules) {
  if (!text) return { type: 'INDEFINIDO', score: 0, runnerUpScore: 0 };

  const normalizedText = normalize(text);
  const scores = {};

  for (const [type, keywords] of Object.entries(rules)) {
    let score = 0;
    for (const keyword of keywords) {
      if (normalizedText.includes(normalize(keyword))) score++;
    }
    scores[type] = score;
  }

  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [topType, topScore] = ranked[0];
  const runnerUpScore = ranked[1] ? ranked[1][1] : 0;

  if (topScore === 0) return { type: 'INDEFINIDO', score: 0, runnerUpScore: 0 };

  return { type: topType, score: topScore, runnerUpScore };
}

export function typeConfidence(classification) {
  if (classification.type === 'INDEFINIDO') return 'none';
  return classification.score >= 2 ? 'strong' : 'weak';
}
