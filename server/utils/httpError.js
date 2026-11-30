// Creates an Error carrying an HTTP status code.
module.exports = (status, message) => Object.assign(new Error(message), { status });
