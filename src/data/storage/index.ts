import getDynamic from './dynamic.js';
import getStatic from './static.js';

export default {
  dynamic: () => getDynamic(),
  static: () => getStatic(),
};
