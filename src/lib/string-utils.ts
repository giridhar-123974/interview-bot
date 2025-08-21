/**
 * String Manipulation utilities for cleaning and formatting user inputs and AI responses
 * Used to clean and format user inputs and AI responses (e.g., punctuation, spacing, parsing)
 */

export interface StringCleanupOptions {
  removeExtraSpaces?: boolean;
  normalizePunctuation?: boolean;
  removeSpecialChars?: boolean;
  maxLength?: number;
  preserveNewlines?: boolean;
  trimWhitespace?: boolean;
}

export interface TextFormattingOptions {
  capitalizeFirst?: boolean;
  addPeriods?: boolean;
  fixCommonTypos?: boolean;
  normalizeQuotes?: boolean;
  formatCodeBlocks?: boolean;
}

/**
 * Clean and format text input
 */
export function cleanText(
  text: string,
  options: StringCleanupOptions = {}
): string {
  let cleaned = text;

  const {
    removeExtraSpaces = true,
    normalizePunctuation = true,
    removeSpecialChars = false,
    maxLength,
    preserveNewlines = true,
    trimWhitespace = true
  } = options;

  // Trim whitespace
  if (trimWhitespace) {
    cleaned = cleaned.trim();
  }

  // Remove extra spaces
  if (removeExtraSpaces) {
    if (preserveNewlines) {
      // Replace multiple spaces with single space, but preserve newlines
      cleaned = cleaned.replace(/[ \t]+/g, ' ');
      cleaned = cleaned.replace(/\n\s*\n/g, '\n\n'); // Normalize multiple newlines
    } else {
      // Replace all whitespace with single space
      cleaned = cleaned.replace(/\s+/g, ' ');
    }
  }

  // Normalize punctuation
  if (normalizePunctuation) {
    // Fix common punctuation issues
    cleaned = cleaned.replace(/\s+([.,!?;:])/g, '$1'); // Remove spaces before punctuation
    cleaned = cleaned.replace(/([.,!?;:])\s*([.,!?;:])/g, '$1'); // Remove duplicate punctuation
    cleaned = cleaned.replace(/([.,!?;:])\s*([A-Za-z])/g, '$1 $2'); // Add space after punctuation before letters
  }

  // Remove special characters (optional)
  if (removeSpecialChars) {
    cleaned = cleaned.replace(/[^\w\s.,!?;:()[\]{}"'`~@#$%^&*+=|\\<>/]/g, '');
  }

  // Truncate if max length specified
  if (maxLength && cleaned.length > maxLength) {
    cleaned = cleaned.substring(0, maxLength);
    // Try to break at word boundary
    const lastSpace = cleaned.lastIndexOf(' ');
    if (lastSpace > maxLength * 0.8) {
      cleaned = cleaned.substring(0, lastSpace);
    }
    cleaned += '...';
  }

  return cleaned;
}

/**
 * Format text with various formatting options
 */
export function formatText(
  text: string,
  options: TextFormattingOptions = {}
): string {
  let formatted = text;

  const {
    capitalizeFirst = false,
    addPeriods = false,
    fixCommonTypos = true,
    normalizeQuotes = true,
    formatCodeBlocks = true
  } = options;

  // Fix common typos
  if (fixCommonTypos) {
    const typos: Record<string, string> = {
      'teh': 'the',
      'recieve': 'receive',
      'seperate': 'separate',
      'occured': 'occurred',
      'begining': 'beginning',
      'definately': 'definitely',
      'accomodate': 'accommodate',
      'alot': 'a lot',
      'allways': 'always',
      'neccessary': 'necessary'
    };

    Object.entries(typos).forEach(([typo, correction]) => {
      const regex = new RegExp(`\\b${typo}\\b`, 'gi');
      formatted = formatted.replace(regex, correction);
    });
  }

  // Normalize quotes
  if (normalizeQuotes) {
    formatted = formatted
      .replace(/[""]/g, '"') // Smart quotes to regular quotes
      .replace(/['']/g, "'") // Smart apostrophes to regular apostrophes
      .replace(/``/g, '"') // LaTeX quotes to regular quotes
      .replace(/''/g, '"'); // LaTeX quotes to regular quotes
  }

  // Format code blocks
  if (formatCodeBlocks) {
    // Ensure code blocks have proper spacing
    formatted = formatted.replace(/(```[\s\S]*?```)/g, (match) => {
      return '\n' + match + '\n';
    });
  }

  // Capitalize first letter
  if (capitalizeFirst && formatted.length > 0) {
    formatted = formatted.charAt(0).toUpperCase() + formatted.slice(1);
  }

  // Add periods to sentences that don't have them
  if (addPeriods) {
    // Add period to sentences that end without punctuation
    formatted = formatted.replace(/([a-z])\s+([A-Z])/g, '$1. $2');
    // Don't add period if it already ends with punctuation
    if (!/[.!?]$/.test(formatted)) {
      formatted += '.';
    }
  }

  return formatted;
}

/**
 * Parse and extract structured data from text
 */
export function parseText(text: string): {
  sentences: string[];
  words: string[];
  paragraphs: string[];
  codeBlocks: string[];
  urls: string[];
} {
  const sentences = text
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.length > 0);

  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(word => word.length > 0);

  const paragraphs = text
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(p => p.length > 0);

  const codeBlocks = text
    .match(/```[\s\S]*?```/g)
    ?.map(block => block.trim()) || [];

  const urlRegex = /https?:\/\/[^\s]+/g;
  const urls = text.match(urlRegex) || [];

  return {
    sentences,
    words,
    paragraphs,
    codeBlocks,
    urls
  };
}

/**
 * Extract keywords from text
 */
export function extractKeywords(text: string, maxKeywords: number = 10): string[] {
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
    'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
    'will', 'would', 'could', 'should', 'may', 'might', 'must', 'can', 'this', 'that', 'these', 'those',
    'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them'
  ]);

  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(word => word.length > 2 && !stopWords.has(word));

  const wordCount: Record<string, number> = {};
  words.forEach(word => {
    wordCount[word] = (wordCount[word] || 0) + 1;
  });

  return Object.entries(wordCount)
    .sort(([, a], [, b]) => b - a)
    .slice(0, maxKeywords)
    .map(([word]) => word);
}

/**
 * Calculate text statistics
 */
export function getTextStats(text: string): {
  characterCount: number;
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
  averageWordLength: number;
  readingTime: number; // in minutes
} {
  const { sentences, words, paragraphs } = parseText(text);
  
  const characterCount = text.length;
  const wordCount = words.length;
  const sentenceCount = sentences.length;
  const paragraphCount = paragraphs.length;
  const averageWordLength = wordCount > 0 
    ? words.reduce((sum, word) => sum + word.length, 0) / wordCount 
    : 0;
  
  // Average reading speed: 200-250 words per minute
  const readingTime = wordCount / 225;

  return {
    characterCount,
    wordCount,
    sentenceCount,
    paragraphCount,
    averageWordLength,
    readingTime
  };
}

/**
 * Validate text input
 */
export function validateText(
  text: string,
  minLength: number = 1,
  maxLength: number = 10000
): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!text || text.trim().length === 0) {
    errors.push('Text cannot be empty');
  }

  if (text.length < minLength) {
    errors.push(`Text must be at least ${minLength} characters long`);
  }

  if (text.length > maxLength) {
    errors.push(`Text cannot exceed ${maxLength} characters`);
  }

  // Check for excessive repetition
  const words = text.toLowerCase().split(/\s+/);
  const wordCount: Record<string, number> = {};
  words.forEach(word => {
    wordCount[word] = (wordCount[word] || 0) + 1;
  });

  const maxRepetition = Math.max(...Object.values(wordCount));
  if (maxRepetition > words.length * 0.3) {
    errors.push('Text contains excessive word repetition');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Sanitize text for safe display
 */
export function sanitizeText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

/**
 * Convert text to different formats
 */
export function convertTextFormat(text: string, format: 'uppercase' | 'lowercase' | 'titlecase' | 'camelcase' | 'snakecase' | 'kebabcase'): string {
  switch (format) {
    case 'uppercase':
      return text.toUpperCase();
    case 'lowercase':
      return text.toLowerCase();
    case 'titlecase':
      return text.replace(/\w\S*/g, (txt) => 
        txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
      );
    case 'camelcase':
      return text
        .toLowerCase()
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase());
    case 'snakecase':
      return text
        .toLowerCase()
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
    case 'kebabcase':
      return text
        .toLowerCase()
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    default:
      return text;
  }
} 