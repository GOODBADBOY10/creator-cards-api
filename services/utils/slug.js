const { randomBytes } = require('@app-core/randomness');

const ALLOWED_SLUG_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789-_ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const WHITESPACE_CHARS = [' ', '\t', '\n', '\r', '\f', '\v'];

/**
 * Checks whether a character is whitespace.
 * @param {String} char
 * @returns {Boolean}
 */
function isWhitespace(char) {
  return WHITESPACE_CHARS.includes(char);
}

/**
 * Checks whether a string is composed only of letters, numbers, hyphens and underscores.
 * @param {String} value
 * @returns {Boolean}
 */
function isValidSlugFormat(value) {
  let isValid = typeof value === 'string' && value.length > 0;

  if (isValid) {
    for (let i = 0; i < value.length; i += 1) {
      if (!ALLOWED_SLUG_CHARS.includes(value[i])) {
        isValid = false;
        break;
      }
    }
  }

  return isValid;
}

/**
 * Converts a title into a slug-friendly base string using only string methods (no regex).
 * 1. Lowercase the title
 * 2. Replace whitespace with hyphens
 * 3. Remove any characters that are not letters, numbers, hyphens, or underscores
 * @param {String} title
 * @returns {String}
 */
function slugifyTitle(title) {
  const lowered = title.toLowerCase();
  let slugBase = '';

  for (let i = 0; i < lowered.length; i += 1) {
    const char = lowered[i];

    if (isWhitespace(char)) {
      slugBase += '-';
    } else if (ALLOWED_SLUG_CHARS.includes(char)) {
      slugBase += char;
    }
    // any other character is dropped
  }

  return slugBase;
}

/**
 * Generates a random 6-character alphanumeric suffix (lowercase letters and digits).
 * @returns {String}
 */
function generateSlugSuffix() {
  return randomBytes(6);
}

module.exports = {
  isValidSlugFormat,
  slugifyTitle,
  generateSlugSuffix,
};
