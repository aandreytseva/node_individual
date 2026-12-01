// Создаёт объект ошибки с HTTP-статусом для передачи в next()
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

module.exports = httpError;
