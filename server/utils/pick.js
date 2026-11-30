// Returns a copy of obj containing only the listed keys (protects against mass-assignment).
module.exports = (obj, keys) => keys.reduce((o, k) => (obj[k] !== undefined ? { ...o, [k]: obj[k] } : o), {});
