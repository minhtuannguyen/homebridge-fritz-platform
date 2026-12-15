'use strict';

/**
 * Current time as Unix timestamp in seconds.
 * (Native replacement for the former moment library call.)
 */
function unix() {
  return Math.floor(Date.now() / 1000);
}

module.exports = { unix };
