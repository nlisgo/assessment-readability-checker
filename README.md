# Assessment Readability Checker

A client-side web application that analyzes text readability and provides actionable suggestions for improvement. Built with TypeScript, Vite, and vanilla web technologies.

## Features

- **Real-time Analysis**: Live readability feedback as you type (debounced for performance)
- **Traffic Light System**: Visual indicators (red/amber/green) for overall readability
- **Comprehensive Metrics**: Word count, sentence analysis, jargon detection, passive voice identification
- **Readability Scores**: Flesch Reading Ease and Flesch-Kincaid Grade Level
- **Actionable Suggestions**: Prioritized recommendations for improving text clarity
- **Export Options**: Copy analysis results as JSON or plain text suggestions

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run tests
npm run test

# Build for production
npm run build

# Preview production build
npm run preview

# Type checking
npm run lint
```

## How It Works

### Metrics Computed

The tool analyzes text using various heuristic methods:

**Basic Metrics:**
- Word count and sentence count
- Average sentence length
- Unique word ratio (vocabulary diversity)
- Long sentences (>25 words)

**Readability Scores:**
- **Flesch Reading Ease**: 206.835 − 1.015×(words/sentences) − 84.6×(syllables/words)
- **Flesch-Kincaid Grade**: 0.39×(words/sentences) + 11.8×(syllables/words) − 15.59

**Language Quality Analysis:**
- **Jargon Density**: Percentage of academic/technical terms
- **Passive Voice**: Detection using "be" verb + past participle patterns
- **Nominalizations**: Words ending in -tion, -sion, -ment, etc.
- **Weasel Words**: Vague qualifiers like "significant," "various," "clearly"

### Traffic Light Scoring

The overall readability score uses a priority system:

- **🔴 Red (Hard to read)**: Flesch < 30, avg sentence length > 28 words, jargon density ≥ 12%, or ≥4 long sentences per 10
- **🟡 Amber (Needs simplification)**: Flesch 30-59, avg sentence length 18-28 words, jargon density 6-12%, or ≥2 long sentences per 10
- **🟢 Green (Clear and readable)**: Better scores than amber thresholds

### Suggestions Algorithm

Suggestions are prioritized by severity:

1. **Critical issues** (very low Flesch scores, excessive sentence length)
2. **Structure problems** (too many long sentences)
3. **Language complexity** (high jargon density, passive voice overuse)
4. **Style improvements** (nominalizations, weasel words)
5. **Accessibility concerns** (high grade level requirements)

## Limitations

This tool uses heuristic analysis with known limitations:

- **Syllable counting** is approximate (vowel group counting)
- **Sentence splitting** uses basic punctuation rules
- **Passive voice detection** relies on simple regex patterns
- **Context awareness** is limited (doesn't understand meaning)
- **Domain specificity** not considered (technical writing may require jargon)

The tool is designed for general-purpose writing assessment. Professional editors and human judgment remain essential for high-stakes content.

## Technology Stack

- **Build Tool**: Vite 4.4+
- **Language**: TypeScript (strict mode)
- **Testing**: Vitest
- **Styling**: Vanilla CSS with CSS custom properties
- **Dependencies**: Zero runtime dependencies (development only)

## Browser Support

- Modern browsers with ES2020 support
- Clipboard API for copy functionality (with fallback)
- Responsive design for mobile and desktop

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes with tests
4. Ensure `npm run test` and `npm run lint` pass
5. Submit a pull request

## License

MIT License - feel free to use this tool in your projects.