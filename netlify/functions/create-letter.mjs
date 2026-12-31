import { getStore } from '@netlify/blobs';
import { createLetter } from '../lib/letters.mjs';

export default (request) => createLetter(request, getStore({ name: 'letters', consistency: 'strong' }));

export const config = {
  path: '/api/letters',
  // Slows down anyone trying to fill your storage.
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
