const ALPHANUMERIC_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/**
 * Checks whether a string is exactly 6 alphanumeric characters (letters and numbers only).
 * @param {String} value
 * @returns {Boolean}
 */
function isValidAccessCode(value) {
  let isValid = typeof value === 'string' && value.length === 6;

  if (isValid) {
    for (let i = 0; i < value.length; i += 1) {
      if (!ALPHANUMERIC_CHARS.includes(value[i])) {
        isValid = false;
        break;
      }
    }
  }

  return isValid;
}

/**
 * Checks whether a URL starts with http:// or https:// using plain string methods.
 * @param {String} value
 * @returns {Boolean}
 */
function isValidLinkUrl(value) {
  return typeof value === 'string' && (value.startsWith('http://') || value.startsWith('https://'));
}

module.exports = {
  isValidAccessCode,
  isValidLinkUrl,
};
