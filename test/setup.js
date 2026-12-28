const {TextDecoder} = require('util');

// used by unzipit when it is imported, but not provided by jsdom
globalThis.TextDecoder ??= TextDecoder;

// tell React that the tests wrap updates in `act`
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
