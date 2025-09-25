import { describe, it, expect } from 'vitest';
import {
  tokenizeWords,
  splitSentences,
  syllableCount,
  wordCount,
  uniqueWordRatio,
  avgSentenceLength,
  longSentenceCount,
  fleschReadingEase,
  fleschKincaidGrade,
  passiveVoiceMatches,
  nominalizationMatches,
  weaselWordMatches,
  jargonMatches,
  jargonDensity,
  overallTrafficLightScore,
  suggestions,
  analyzeText
} from '../src/analyzers';

describe('tokenizeWords', () => {
  it('should split text into lowercase words', () => {
    const result = tokenizeWords('Hello World! How are you?');
    expect(result).toEqual(['hello', 'world', 'how', 'are', 'you']);
  });

  it('should preserve apostrophes within words', () => {
    const result = tokenizeWords("Don't worry, it's fine.");
    expect(result).toEqual(['don\'t', 'worry', 'it\'s', 'fine']);
  });

  it('should handle empty text', () => {
    const result = tokenizeWords('');
    expect(result).toEqual([]);
  });

  it('should filter out empty strings', () => {
    const result = tokenizeWords('Hello   world!');
    expect(result).toEqual(['hello', 'world']);
  });
});

describe('splitSentences', () => {
  it('should split on sentence endings', () => {
    const result = splitSentences('Hello world. How are you? I am fine!');
    expect(result).toEqual(['Hello world', 'How are you', 'I am fine']);
  });

  it('should handle abbreviations', () => {
    const result = splitSentences('This is e.g. an example. This is another sentence.');
    expect(result).toEqual(['This is e.g. an example', 'This is another sentence']);
  });

  it('should handle empty text', () => {
    const result = splitSentences('');
    expect(result).toEqual([]);
  });

  it('should handle text without sentence endings', () => {
    const result = splitSentences('Hello world');
    expect(result).toEqual(['Hello world']);
  });
});

describe('syllableCount', () => {
  it('should count syllables correctly for common words', () => {
    expect(syllableCount('science')).toBe(2);
    expect(syllableCount('studies')).toBe(2);
    expect(syllableCount('queue')).toBe(1);
    expect(syllableCount('done')).toBe(1);
    expect(syllableCount('the')).toBe(1);
    expect(syllableCount('hello')).toBe(2);
  });

  it('should handle trailing e', () => {
    expect(syllableCount('make')).toBe(1);
    expect(syllableCount('take')).toBe(1);
    expect(syllableCount('bee')).toBe(1); // Should not subtract e when only vowel group
  });

  it('should have minimum of 1 syllable', () => {
    expect(syllableCount('a')).toBe(1);
    expect(syllableCount('I')).toBe(1);
  });
});

describe('wordCount', () => {
  it('should count words correctly', () => {
    expect(wordCount(['hello', 'world'])).toBe(2);
    expect(wordCount([])).toBe(0);
    expect(wordCount(['single'])).toBe(1);
  });
});

describe('uniqueWordRatio', () => {
  it('should calculate unique word ratio', () => {
    expect(uniqueWordRatio(['hello', 'world', 'hello'])).toBeCloseTo(0.667, 2);
    expect(uniqueWordRatio(['hello', 'world'])).toBe(1);
    expect(uniqueWordRatio([])).toBe(0);
  });
});

describe('avgSentenceLength', () => {
  it('should calculate average sentence length', () => {
    const words = ['hello', 'world', 'how', 'are', 'you'];
    const sentences = ['hello world', 'how are you'];
    expect(avgSentenceLength(words, sentences)).toBe(2.5);
  });

  it('should handle empty sentences', () => {
    expect(avgSentenceLength(['hello'], [])).toBe(0);
  });
});

describe('longSentenceCount', () => {
  it('should count sentences with more than 25 words', () => {
    const shortSentence = 'This is a short sentence.';
    const longSentence = 'This is a very long sentence that contains more than twenty-five words and should be counted as a long sentence by our function because it exceeds the threshold.';

    expect(longSentenceCount([shortSentence])).toBe(0);
    expect(longSentenceCount([longSentence])).toBe(1);
    expect(longSentenceCount([shortSentence, longSentence])).toBe(1);
  });
});

describe('fleschReadingEase', () => {
  it('should calculate Flesch Reading Ease', () => {
    const text = 'The cat sat on the mat. Dogs run fast.';
    const result = fleschReadingEase(text);
    expect(result).toBeGreaterThan(0);
    expect(result).toBeLessThan(120);
  });

  it('should handle empty text', () => {
    expect(fleschReadingEase('')).toBe(0);
  });
});

describe('fleschKincaidGrade', () => {
  it('should calculate Flesch-Kincaid Grade', () => {
    const text = 'The cat sat on the mat. Dogs run fast.';
    const result = fleschKincaidGrade(text);
    expect(result).toBeGreaterThan(-10);
    expect(result).toBeLessThan(30);
  });

  it('should handle empty text', () => {
    expect(fleschKincaidGrade('')).toBe(0);
  });
});

describe('passiveVoiceMatches', () => {
  it('should detect passive voice patterns', () => {
    const text = 'The study was conducted by researchers. The results were analyzed carefully.';
    const result = passiveVoiceMatches(text);

    expect(result.count).toBeGreaterThan(0);
    expect(result.matches.length).toBeGreaterThan(0);
    expect(result.matches[0]).toContain('was conducted');
  });

  it('should handle text without passive voice', () => {
    const text = 'Researchers conducted the study. They analyzed the results.';
    const result = passiveVoiceMatches(text);

    expect(result.count).toBe(0);
    expect(result.matches).toEqual([]);
  });

  it('should limit matches to 3 examples', () => {
    const text = 'It was done. It was made. It was created. It was finished. It was completed.';
    const result = passiveVoiceMatches(text);

    expect(result.matches.length).toBeLessThanOrEqual(3);
  });
});

describe('nominalizationMatches', () => {
  it('should detect nominalization endings', () => {
    const words = ['implementation', 'decision', 'management', 'significance'];
    const result = nominalizationMatches(words);

    expect(result.count).toBe(4);
    expect(result.matches).toContain('implementation');
    expect(result.matches).toContain('decision');
  });

  it('should handle words without nominalizations', () => {
    const words = ['run', 'jump', 'think', 'create'];
    const result = nominalizationMatches(words);

    expect(result.count).toBe(0);
    expect(result.matches).toEqual([]);
  });

  it('should remove duplicates', () => {
    const words = ['implementation', 'implementation', 'decision'];
    const result = nominalizationMatches(words);

    expect(result.count).toBe(3); // Total count includes duplicates
    expect(result.matches.length).toBe(2); // Unique matches
  });
});

describe('weaselWordMatches', () => {
  it('should detect weasel words', () => {
    const words = ['significant', 'various', 'clearly', 'robust'];
    const result = weaselWordMatches(words);

    expect(result.count).toBe(4);
    expect(result.matches).toContain('significant');
    expect(result.matches).toContain('various');
  });

  it('should handle words without weasel words', () => {
    const words = ['specific', 'precise', 'exact'];
    const result = weaselWordMatches(words);

    expect(result.count).toBe(0);
  });
});

describe('jargonMatches', () => {
  it('should detect jargon terms', () => {
    const words = ['methodology', 'framework', 'paradigm', 'optimization'];
    const result = jargonMatches(words);

    expect(result.count).toBe(4);
    expect(result.matches).toContain('methodology');
    expect(result.matches).toContain('framework');
  });

  it('should handle words without jargon', () => {
    const words = ['simple', 'easy', 'clear'];
    const result = jargonMatches(words);

    expect(result.count).toBe(0);
  });
});

describe('overallTrafficLightScore', () => {
  it('should return red for poor readability', () => {
    const metrics = {
      wordCount: 100,
      sentenceCount: 5,
      avgSentenceLength: 30,
      uniqueWordRatio: 0.5,
      longSentenceCount: 3,
      jargonDensity: 0.15,
      passiveVoiceCount: 5,
      nominalizationCount: 10,
      fleschReadingEase: 20,
      fleschKincaidGrade: 15,
      syllableCount: 150
    };

    expect(overallTrafficLightScore(metrics)).toBe('red');
  });

  it('should return green for good readability', () => {
    const metrics = {
      wordCount: 100,
      sentenceCount: 10,
      avgSentenceLength: 10,
      uniqueWordRatio: 0.8,
      longSentenceCount: 0,
      jargonDensity: 0.02,
      passiveVoiceCount: 1,
      nominalizationCount: 2,
      fleschReadingEase: 80,
      fleschKincaidGrade: 8,
      syllableCount: 120
    };

    expect(overallTrafficLightScore(metrics)).toBe('green');
  });

  it('should return amber for moderate readability', () => {
    const metrics = {
      wordCount: 100,
      sentenceCount: 8,
      avgSentenceLength: 20,
      uniqueWordRatio: 0.6,
      longSentenceCount: 1,
      jargonDensity: 0.08,
      passiveVoiceCount: 3,
      nominalizationCount: 5,
      fleschReadingEase: 45,
      fleschKincaidGrade: 12,
      syllableCount: 135
    };

    expect(overallTrafficLightScore(metrics)).toBe('amber');
  });
});

describe('suggestions', () => {
  it('should generate relevant suggestions', () => {
    const metrics = {
      wordCount: 100,
      sentenceCount: 3,
      avgSentenceLength: 33,
      uniqueWordRatio: 0.3,
      longSentenceCount: 2,
      jargonDensity: 0.15,
      passiveVoiceCount: 5,
      nominalizationCount: 8,
      fleschReadingEase: 25,
      fleschKincaidGrade: 18,
      syllableCount: 180
    };

    const passiveMatches = { count: 5, matches: ['was conducted by'] };
    const nominalizationMatches = { count: 8, matches: ['implementation', 'decision'] };
    const weaselMatches = { count: 3, matches: ['significant'] };
    const jargonResults = { count: 15, matches: ['methodology', 'framework'] };

    const result = suggestions(metrics, passiveMatches, nominalizationMatches, weaselMatches, jargonResults);

    expect(result.length).toBeGreaterThan(0);
    expect(result.some(s => s.includes('hard to read'))).toBe(true);
    expect(result.some(s => s.includes('long sentences'))).toBe(true);
  });

  it('should provide positive feedback for good text', () => {
    const metrics = {
      wordCount: 50,
      sentenceCount: 5,
      avgSentenceLength: 10,
      uniqueWordRatio: 0.8,
      longSentenceCount: 0,
      jargonDensity: 0.02,
      passiveVoiceCount: 0,
      nominalizationCount: 1,
      fleschReadingEase: 80,
      fleschKincaidGrade: 8,
      syllableCount: 60
    };

    const emptyMatches = { count: 0, matches: [] };
    const result = suggestions(metrics, emptyMatches, emptyMatches, emptyMatches, emptyMatches);

    expect(result.some(s => s.includes('looks good'))).toBe(true);
  });
});

describe('analyzeText', () => {
  it('should analyze text and return complete results', () => {
    const text = 'The quick brown fox jumps over the lazy dog. This is a simple sentence for testing.';
    const result = analyzeText(text);

    expect(result.metrics.wordCount).toBeGreaterThan(0);
    expect(result.metrics.sentenceCount).toBe(2);
    expect(result.passiveMatches).toBeDefined();
    expect(result.nominalizationMatches).toBeDefined();
    expect(result.weaselMatches).toBeDefined();
    expect(result.jargonMatches).toBeDefined();
  });

  it('should handle empty text', () => {
    const result = analyzeText('');

    expect(result.metrics.wordCount).toBe(0);
    expect(result.metrics.sentenceCount).toBe(0);
    expect(result.passiveMatches.count).toBe(0);
  });

  it('should handle single sentence', () => {
    const result = analyzeText('This is a single sentence.');

    expect(result.metrics.sentenceCount).toBe(1);
    expect(result.metrics.wordCount).toBe(5);
  });
});