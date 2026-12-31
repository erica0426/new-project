import { getStore } from '@netlify/blobs';
import { readOrDeleteLetter } from '../lib/letters.mjs';

export default (request, context) =>
  readOrDeleteLetter(request, getStore({ name: 'letters', consistency: 'strong' }), context.params);

export const config = {
  path: ['/api/letters/:id', '/api/letters/:id/photos/:n'],
  rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
