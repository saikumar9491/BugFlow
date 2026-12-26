const isTest = process.env.NODE_ENV === 'test';

export const logger = {
  info: (...args) => {
    if (!isTest) console.log('[INFO]', new Date().toISOString(), ...args);
  },
  warn: (...args) => {
    if (!isTest) console.warn('[WARN]', new Date().toISOString(), ...args);
  },
  error: (...args) => {
    console.error('[ERROR]', new Date().toISOString(), ...args);
  },
};
