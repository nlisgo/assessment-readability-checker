import { JARGON_TERMS, WEASEL_WORDS } from './jargon.js';
import type { Metrics, MatchResult, TrafficLightScore } from './types.js';

export function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-zA-Z']+/)
    .filter(word => word.length > 0);
}

export function splitSentences(text: string): string[] {
  // Basic abbreviation patterns to avoid splitting on
  const abbreviations = /\b(?:e\.g\.|i\.e\.|et al\.|vs\.|etc\.|Dr\.|Mr\.|Mrs\.|Ms\.|Prof\.)\s*/gi;

  // Replace abbreviations temporarily
  const protectedText = text.replace(abbreviations, match => match.replace(/\./g, '<!DOT!>'));

  // Split on sentence endings
  const sentences = protectedText
    .split(/[.!?]+/)
    .map(sentence => sentence.replace(/<!DOT!>/g, '.').trim())
    .filter(sentence => sentence.length > 0);

  return sentences;
}

export function syllableCount(word: string): number {
  word = word.toLowerCase();

  // Count vowel groups
  const vowelGroups = word.match(/[aeiouy]+/g) || [];
  let syllables = vowelGroups.length;

  // Subtract trailing 'e' if not the only vowel
  if (word.endsWith('e') && syllables > 1) {
    syllables--;
  }

  // Minimum of 1 syllable
  return Math.max(1, syllables);
}

export function wordCount(words: string[]): number {
  return words.length;
}

export function uniqueWordRatio(words: string[]): number {
  if (words.length === 0) return 0;
  const uniqueWords = new Set(words);
  return uniqueWords.size / words.length;
}

export function avgSentenceLength(words: string[], sentences: string[]): number {
  if (sentences.length === 0) return 0;
  return words.length / sentences.length;
}

export function longSentenceCount(sentences: string[]): number {
  return sentences.filter(sentence => {
    const sentenceWords = tokenizeWords(sentence);
    return sentenceWords.length > 25;
  }).length;
}

export function fleschReadingEase(text: string): number {
  const words = tokenizeWords(text);
  const sentences = splitSentences(text);

  if (words.length === 0 || sentences.length === 0) return 0;

  const totalSyllables = words.reduce((sum, word) => sum + syllableCount(word), 0);
  const avgWordsPerSentence = words.length / sentences.length;
  const avgSyllablesPerWord = totalSyllables / words.length;

  return 206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord);
}

export function fleschKincaidGrade(text: string): number {
  const words = tokenizeWords(text);
  const sentences = splitSentences(text);

  if (words.length === 0 || sentences.length === 0) return 0;

  const totalSyllables = words.reduce((sum, word) => sum + syllableCount(word), 0);
  const avgWordsPerSentence = words.length / sentences.length;
  const avgSyllablesPerWord = totalSyllables / words.length;

  return (0.39 * avgWordsPerSentence) + (11.8 * avgSyllablesPerWord) - 15.59;
}

export function passiveVoiceMatches(text: string): MatchResult {
  // Match passive voice patterns: "be" verb + past participle (word ending in -ed)
  const passivePattern = /\b(is|are|was|were|be|been|being)\s+([a-zA-Z]*ed)\b/gi;
  const matches: string[] = [];
  let match;

  while ((match = passivePattern.exec(text)) !== null) {
    // Get context (up to 6 words around the match)
    const start = Math.max(0, match.index - 30);
    const end = Math.min(text.length, match.index + match[0].length + 30);
    const context = text.slice(start, end).trim();
    matches.push(context);
  }

  return {
    count: matches.length,
    matches: matches.slice(0, 3) // Limit to first 3 examples
  };
}

export function nominalizationMatches(words: string[]): MatchResult {
  const nominalizationEndings = ['-tion', '-sion', '-ment', '-ance', '-ence', '-ity', '-ness', '-ship', '-ism'];
  const matches: string[] = [];

  for (const word of words) {
    for (const ending of nominalizationEndings) {
      if (word.endsWith(ending.slice(1)) && word.length > ending.length) {
        matches.push(word);
        break;
      }
    }
  }

  // Remove duplicates and limit to first 3
  const uniqueMatches = [...new Set(matches)];

  return {
    count: matches.length,
    matches: uniqueMatches.slice(0, 3)
  };
}

export function weaselWordMatches(words: string[]): MatchResult {
  const weaselSet = new Set(WEASEL_WORDS);
  const matches: string[] = [];

  for (const word of words) {
    if (weaselSet.has(word)) {
      matches.push(word);
    }
  }

  // Remove duplicates and limit to first 3
  const uniqueMatches = [...new Set(matches)];

  return {
    count: matches.length,
    matches: uniqueMatches.slice(0, 3)
  };
}

export function jargonMatches(words: string[]): MatchResult {
  const jargonSet = new Set(JARGON_TERMS);
  const matches: string[] = [];

  for (const word of words) {
    if (jargonSet.has(word)) {
      matches.push(word);
    }
  }

  // Remove duplicates and limit to first 3
  const uniqueMatches = [...new Set(matches)];

  return {
    count: matches.length,
    matches: uniqueMatches.slice(0, 3)
  };
}

export function jargonDensity(words: string[]): number {
  if (words.length === 0) return 0;
  const jargonResults = jargonMatches(words);
  return jargonResults.count / words.length;
}

export function overallTrafficLightScore(metrics: Metrics): TrafficLightScore {
  const { fleschReadingEase, avgSentenceLength, jargonDensity, longSentenceCount, sentenceCount } = metrics;

  // Calculate long sentence ratio (per 10 sentences)
  const longSentenceRatio = sentenceCount > 0 ? (longSentenceCount / sentenceCount) * 10 : 0;

  // Red conditions (most severe issues)
  if (
    fleschReadingEase < 30 ||
    avgSentenceLength > 28 ||
    jargonDensity >= 0.12 ||
    longSentenceRatio >= 4
  ) {
    return 'red';
  }

  // Amber conditions (moderate issues)
  if (
    (fleschReadingEase >= 30 && fleschReadingEase < 60) ||
    (avgSentenceLength >= 18 && avgSentenceLength <= 28) ||
    (jargonDensity >= 0.06 && jargonDensity < 0.12) ||
    longSentenceRatio >= 2
  ) {
    return 'amber';
  }

  // Otherwise green
  return 'green';
}

export function suggestions(metrics: Metrics, passiveMatches: MatchResult, nominalizationMatches: MatchResult, weaselMatches: MatchResult, jargonResults: MatchResult): string[] {
  const suggestions: string[] = [];

  // Prioritize suggestions by severity

  // Flesch Reading Ease
  if (metrics.fleschReadingEase < 30) {
    suggestions.push('Text is very hard to read. Shorten sentences and use simpler words to aim for Flesch Reading Ease ≥ 60.');
  } else if (metrics.fleschReadingEase < 60) {
    suggestions.push('Consider simplifying language. Aim for Flesch Reading Ease ≥ 60 by using shorter sentences and common words.');
  }

  // Long sentences
  if (metrics.longSentenceCount > 0) {
    suggestions.push(`Break up long sentences (${metrics.longSentenceCount} detected with >25 words). Split into shorter, clearer sentences.`);
  }

  // Average sentence length
  if (metrics.avgSentenceLength > 25) {
    suggestions.push(`Average sentence length is ${metrics.avgSentenceLength.toFixed(1)} words. Aim for 15-20 words per sentence.`);
  }

  // Jargon density
  if (metrics.jargonDensity >= 0.12) {
    const examples = jargonResults.matches.length > 0 ? ` (e.g., ${jargonResults.matches.slice(0, 3).join(', ')})` : '';
    suggestions.push(`High jargon density (${(metrics.jargonDensity * 100).toFixed(1)}% of words)${examples}. Consider plain alternatives.`);
  } else if (metrics.jargonDensity >= 0.06) {
    const examples = jargonResults.matches.length > 0 ? ` (e.g., ${jargonResults.matches.slice(0, 3).join(', ')})` : '';
    suggestions.push(`Moderate jargon usage${examples}. Replace technical terms with simpler alternatives where possible.`);
  }

  // Passive voice
  if (passiveMatches.count > 0) {
    const examples = passiveMatches.matches.length > 0 ? `. Example: "${passiveMatches.matches[0]}"` : '';
    suggestions.push(`Reduce passive voice (${passiveMatches.count} instances found)${examples}. Use active voice for clarity.`);
  }

  // Nominalizations
  if (nominalizationMatches.count >= 5) {
    const examples = nominalizationMatches.matches.length > 0 ? ` (e.g., ${nominalizationMatches.matches.slice(0, 3).join(', ')})` : '';
    suggestions.push(`Reduce nominalizations${examples}. Use verbs instead of noun forms when possible.`);
  }

  // Weasel words
  if (weaselMatches.count >= 5) {
    const examples = weaselMatches.matches.length > 0 ? ` (e.g., ${weaselMatches.matches.slice(0, 3).join(', ')})` : '';
    suggestions.push(`Replace vague words with specifics${examples}. Be more precise and concrete.`);
  }

  // Vocabulary diversity
  if (metrics.uniqueWordRatio < 0.4) {
    suggestions.push('Consider varying vocabulary. Low word diversity can make text repetitive.');
  }

  // Flesch-Kincaid Grade
  if (metrics.fleschKincaidGrade > 16) {
    suggestions.push(`Text requires graduate-level reading (Grade ${metrics.fleschKincaidGrade.toFixed(1)}). Simplify for broader accessibility.`);
  } else if (metrics.fleschKincaidGrade > 12) {
    suggestions.push(`Text requires college-level reading (Grade ${metrics.fleschKincaidGrade.toFixed(1)}). Consider simplifying for general audience.`);
  }

  // If no specific issues, provide general advice
  if (suggestions.length === 0) {
    suggestions.push('Text readability looks good! Continue using clear, concise language.');
  }

  return suggestions.slice(0, 10); // Limit to top 10 suggestions
}

export function analyzeText(text: string): { metrics: Metrics; passiveMatches: MatchResult; nominalizationMatches: MatchResult; weaselMatches: MatchResult; jargonMatches: MatchResult } {
  if (!text.trim()) {
    const emptyMetrics: Metrics = {
      wordCount: 0,
      sentenceCount: 0,
      avgSentenceLength: 0,
      uniqueWordRatio: 0,
      longSentenceCount: 0,
      jargonDensity: 0,
      passiveVoiceCount: 0,
      nominalizationCount: 0,
      fleschReadingEase: 0,
      fleschKincaidGrade: 0,
      syllableCount: 0
    };

    const emptyMatches: MatchResult = { count: 0, matches: [] };

    return {
      metrics: emptyMetrics,
      passiveMatches: emptyMatches,
      nominalizationMatches: emptyMatches,
      weaselMatches: emptyMatches,
      jargonMatches: emptyMatches
    };
  }

  const words = tokenizeWords(text);
  const sentences = splitSentences(text);
  const totalSyllables = words.reduce((sum, word) => sum + syllableCount(word), 0);

  const passiveResults = passiveVoiceMatches(text);
  const nominalizationResults = nominalizationMatches(words);
  const weaselResults = weaselWordMatches(words);
  const jargonResults = jargonMatches(words);

  const metrics: Metrics = {
    wordCount: wordCount(words),
    sentenceCount: sentences.length,
    avgSentenceLength: avgSentenceLength(words, sentences),
    uniqueWordRatio: uniqueWordRatio(words),
    longSentenceCount: longSentenceCount(sentences),
    jargonDensity: jargonResults.count / words.length,
    passiveVoiceCount: passiveResults.count,
    nominalizationCount: nominalizationResults.count,
    fleschReadingEase: fleschReadingEase(text),
    fleschKincaidGrade: fleschKincaidGrade(text),
    syllableCount: totalSyllables
  };

  return {
    metrics,
    passiveMatches: passiveResults,
    nominalizationMatches: nominalizationResults,
    weaselMatches: weaselResults,
    jargonMatches: jargonResults
  };
}