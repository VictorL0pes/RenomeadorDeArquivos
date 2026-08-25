const CPF_PATTERN = /\d{3}[.\s]?\d{3}[.\s]?\d{3}[-\s]?\d{2}/g;

export function isValidCPF(digits) {
  if (!/^\d{11}$/.test(digits)) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;

  const calcCheckDigit = (base) => {
    let sum = 0;
    for (let i = 0; i < base.length; i++) {
      sum += parseInt(base[i], 10) * (base.length + 1 - i);
    }
    const remainder = (sum * 10) % 11;
    return remainder === 10 ? 0 : remainder;
  };

  const d1 = calcCheckDigit(digits.slice(0, 9));
  const d2 = calcCheckDigit(digits.slice(0, 9) + d1);

  return digits[9] === String(d1) && digits[10] === String(d2);
}

export function findCandidateCPFs(text) {
  if (!text) return [];
  const matches = text.match(CPF_PATTERN) || [];
  return matches.map((m) => m.replace(/\D/g, '')).filter((d) => d.length === 11);
}

export function findBestCPF(text) {
  const candidates = findCandidateCPFs(text);
  if (candidates.length === 0) return null;

  const validOne = candidates.find(isValidCPF);
  if (validOne) return { digits: validOne, valid: true };

  return { digits: candidates[0], valid: false };
}

export function formatCPF(digits) {
  if (!/^\d{11}$/.test(digits)) return digits;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}
