import { solve, scramble } from './index.js';

const FN = { solve, scramble };
self.onmessage = ({ data }) => {
  try { self.postMessage({ id: data.id, result: FN[data.fn](data) }); } catch (e) { self.postMessage({ id: data.id, error: e.message }); }
};
