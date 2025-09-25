export interface Metrics {
  wordCount: number;
  sentenceCount: number;
  avgSentenceLength: number;
  uniqueWordRatio: number;
  longSentenceCount: number;
  jargonDensity: number;
  passiveVoiceCount: number;
  nominalizationCount: number;
  fleschReadingEase: number;
  fleschKincaidGrade: number;
  syllableCount: number;
}

export interface MatchResult {
  count: number;
  matches: string[];
}

export type TrafficLightScore = 'red' | 'amber' | 'green';

export interface AnalysisResult {
  metrics: Metrics;
  trafficLight: TrafficLightScore;
  verdict: string;
  suggestions: string[];
  passiveVoiceMatches: MatchResult;
  nominalizationMatches: MatchResult;
  weaselWordMatches: MatchResult;
  jargonMatches: MatchResult;
}