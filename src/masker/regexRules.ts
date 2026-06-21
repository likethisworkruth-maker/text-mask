import type { MaskLabel } from './types';

export interface RegexRule {
  label: MaskLabel;
  pattern: RegExp;
}

export const regexRules: RegexRule[] = [
  {
    label: 'EMAIL',
    // Matches typical email addresses
    pattern: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
  },
  {
    label: 'PHONE',
    // Matches Japanese landlines (e.g. 03-1234-5678) and mobile phones (e.g. 090-1234-5678, +81-90-1234-5678)
    pattern: /(?:\+81-\d{1,4}-\d{1,4}-\d{3,4}|0\d{1,4}-\d{1,4}-\d{3,4}|\b0[789]0-\d{4}-\d{4}\b)/g
  },
  {
    label: 'URL',
    // Matches http/https URLs
    pattern: /https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_+.~#?&//=]*)/g
  },
  {
    label: 'POSTAL_CODE',
    // Matches Japanese postal codes (e.g. 123-4567)
    pattern: /\b\d{3}-\d{4}\b/g
  },
  {
    label: 'DATE',
    // Matches dates like YYYY-MM-DD, YYYY/MM/DD, YYYY年MM月DD日
    pattern: /\b\d{4}[-/年]\d{1,2}[-/月]\d{1,2}日?\b/g
  },
  {
    label: 'MONEY',
    // Matches money expressions like 1,000円, ￥500, 10000円
    pattern: /(?:円|￥|¥)?\s*\d{1,3}(?:,\d{3})*(?:\s*円)?|(?:\d+円)/g
  },
  {
    label: 'IP_ADDRESS',
    // Matches IPv4 addresses
    pattern: /\b(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\b/g
  },
  {
    label: 'ID',
    // Matches typical company/employee/system IDs (e.g., DEPT-12345, EMP-9988, ID-12345)
    pattern: /\b(?:[A-Z]{2,4}-\d{4,8}|ID-\d{4,8})\b/gi
  }
];
