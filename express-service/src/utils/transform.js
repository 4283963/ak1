function toCamelCase(str) {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

function transformKeys(obj) {
  if (Array.isArray(obj)) {
    return obj.map(item => transformKeys(item));
  }
  if (obj !== null && typeof obj === 'object') {
    return Object.keys(obj).reduce((result, key) => {
      const camelKey = toCamelCase(key);
      let value = obj[key];
      
      if (['currentReading', 'lastReading', 'increment', 'reading'].includes(camelKey)) {
        value = parseFloat(value);
      }
      if (camelKey === 'isLeaking') {
        value = value === 1 || value === true || value === '1';
      }
      if (typeof value === 'object' && value !== null) {
        value = transformKeys(value);
      }
      
      result[camelKey] = value;
      return result;
    }, {});
  }
  return obj;
}

module.exports = { transformKeys, toCamelCase };
