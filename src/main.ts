import { analyzeText, overallTrafficLightScore, suggestions } from './analyzers.js';
import { debounce, formatPercentage, formatNumber, formatInteger, copyToClipboard } from './utils.js';
import type { AnalysisResult, TrafficLightScore } from './types.js';

class ReadabilityApp {
  private textInput: HTMLTextAreaElement;
  private debouncedAnalyze: () => void;
  private currentResult: AnalysisResult | null = null;

  constructor() {
    this.textInput = document.getElementById('text-input') as HTMLTextAreaElement;
    this.debouncedAnalyze = debounce(() => this.analyzeAndRender(), 150);
    this.init();
  }

  private init(): void {
    // Set up event listeners
    this.textInput.addEventListener('input', () => {
      this.debouncedAnalyze();
    });

    // Export buttons
    const copyJsonButton = document.getElementById('copy-json') as HTMLButtonElement;
    const copySuggestionsButton = document.getElementById('copy-suggestions') as HTMLButtonElement;

    copyJsonButton.addEventListener('click', () => this.copyJson());
    copySuggestionsButton.addEventListener('click', () => this.copySuggestions());

    // Initial analysis (empty state)
    this.analyzeAndRender();
  }

  private analyzeAndRender(): void {
    const text = this.textInput.value;

    // Handle empty text case
    if (!text.trim()) {
      this.currentResult = null;
      this.renderEmptyState();
      this.updateExportButtons();
      return;
    }

    const analysis = analyzeText(text);
    const trafficLight = overallTrafficLightScore(analysis.metrics);
    const suggestionsList = suggestions(
      analysis.metrics,
      analysis.passiveMatches,
      analysis.nominalizationMatches,
      analysis.weaselMatches,
      analysis.jargonMatches
    );

    this.currentResult = {
      metrics: analysis.metrics,
      trafficLight,
      verdict: this.getVerdict(trafficLight),
      suggestions: suggestionsList,
      passiveVoiceMatches: analysis.passiveMatches,
      nominalizationMatches: analysis.nominalizationMatches,
      weaselWordMatches: analysis.weaselMatches,
      jargonMatches: analysis.jargonMatches
    };

    this.renderResults();
    this.updateExportButtons();
  }

  private getVerdict(trafficLight: TrafficLightScore): string {
    switch (trafficLight) {
      case 'red':
        return 'Hard to read';
      case 'amber':
        return 'Needs simplification';
      case 'green':
        return 'Clear and readable';
    }
  }

  private renderResults(): void {
    if (!this.currentResult) return;

    const { metrics, trafficLight, verdict, suggestions } = this.currentResult;

    // Update overview
    this.updateTrafficLight(trafficLight, verdict);

    // Update metrics
    this.updateMetrics(metrics);

    // Update readability scores
    this.updateReadabilityScores(metrics);

    // Update suggestions
    this.updateSuggestions(suggestions);
  }

  private updateTrafficLight(trafficLight: TrafficLightScore, verdict: string): void {
    const chip = document.querySelector('.chip') as HTMLElement;
    const verdictElement = document.querySelector('.verdict') as HTMLElement;

    // Update chip class and text
    chip.className = `chip ${trafficLight}`;
    chip.textContent = verdict;

    // Don't repeat the same text - leave verdict element empty or use different text
    verdictElement.textContent = '';
  }

  private renderEmptyState(): void {
    // Set empty state for overview
    const chip = document.querySelector('.chip') as HTMLElement;
    const verdictElement = document.querySelector('.verdict') as HTMLElement;

    chip.className = 'chip green';
    chip.textContent = 'Ready';
    verdictElement.textContent = 'Enter text to analyze';

    // Reset all metrics to 0
    const elements = {
      'word-count': '0',
      'sentence-count': '0',
      'avg-sentence-length': '0',
      'unique-word-ratio': '0%',
      'long-sentences': '0',
      'jargon-density': '0%',
      'passive-voice': '0',
      'nominalizations': '0'
    };

    for (const [id, value] of Object.entries(elements)) {
      const element = document.getElementById(id);
      if (element) {
        element.textContent = value;
      }
    }

    // Reset readability scores
    const fleschEaseElement = document.getElementById('flesch-ease');
    const fleschGradeElement = document.getElementById('flesch-grade');

    if (fleschEaseElement) fleschEaseElement.textContent = '0';
    if (fleschGradeElement) fleschGradeElement.textContent = '0.0';

    // Reset suggestions
    const suggestionsList = document.getElementById('suggestions-list') as HTMLOListElement;
    suggestionsList.innerHTML = '<li>Enter text to see suggestions</li>';
  }

  private updateMetrics(metrics: typeof this.currentResult.metrics): void {
    const elements = {
      'word-count': formatInteger(metrics.wordCount),
      'sentence-count': formatInteger(metrics.sentenceCount),
      'avg-sentence-length': formatNumber(metrics.avgSentenceLength),
      'unique-word-ratio': formatPercentage(metrics.uniqueWordRatio),
      'long-sentences': formatInteger(metrics.longSentenceCount),
      'jargon-density': formatPercentage(metrics.jargonDensity),
      'passive-voice': formatInteger(metrics.passiveVoiceCount),
      'nominalizations': formatInteger(metrics.nominalizationCount)
    };

    for (const [id, value] of Object.entries(elements)) {
      const element = document.getElementById(id);
      if (element) {
        element.textContent = value;
      }
    }
  }

  private updateReadabilityScores(metrics: typeof this.currentResult.metrics): void {
    const fleschEaseElement = document.getElementById('flesch-ease');
    const fleschGradeElement = document.getElementById('flesch-grade');

    if (fleschEaseElement) {
      fleschEaseElement.textContent = formatInteger(metrics.fleschReadingEase);
    }

    if (fleschGradeElement) {
      fleschGradeElement.textContent = formatNumber(metrics.fleschKincaidGrade);
    }
  }

  private updateSuggestions(suggestions: string[]): void {
    const suggestionsList = document.getElementById('suggestions-list') as HTMLOListElement;

    if (suggestions.length === 0) {
      suggestionsList.innerHTML = '<li>Enter text to see suggestions</li>';
      return;
    }

    suggestionsList.innerHTML = suggestions
      .map(suggestion => `<li>${this.escapeHtml(suggestion)}</li>`)
      .join('');
  }

  private updateExportButtons(): void {
    const copyJsonButton = document.getElementById('copy-json') as HTMLButtonElement;
    const copySuggestionsButton = document.getElementById('copy-suggestions') as HTMLButtonElement;

    const hasContent = this.currentResult && this.currentResult.metrics.wordCount > 0;

    copyJsonButton.disabled = !hasContent;
    copySuggestionsButton.disabled = !hasContent;
  }

  private async copyJson(): Promise<void> {
    if (!this.currentResult) return;

    const jsonString = JSON.stringify(this.currentResult, null, 2);
    const success = await copyToClipboard(jsonString);

    this.showCopyFeedback('copy-json', success);
  }

  private async copySuggestions(): Promise<void> {
    if (!this.currentResult) return;

    const suggestionsText = this.currentResult.suggestions.join('\n');
    const success = await copyToClipboard(suggestionsText);

    this.showCopyFeedback('copy-suggestions', success);
  }

  private showCopyFeedback(buttonId: string, success: boolean): void {
    const button = document.getElementById(buttonId) as HTMLButtonElement;
    const originalText = button.textContent;

    button.textContent = success ? 'Copied!' : 'Failed to copy';
    button.style.backgroundColor = success ? 'var(--color-green)' : 'var(--color-red)';
    button.style.color = 'white';

    setTimeout(() => {
      button.textContent = originalText;
      button.style.backgroundColor = '';
      button.style.color = '';
    }, 2000);
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize the app when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new ReadabilityApp();
});