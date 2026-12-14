function errorHandler(err, req, res, next) {
  console.error('[API ERROR]', err);

  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({
      error: 'Registro duplicado. Verifique os campos únicos informados (CNPJ, usuário ou e-mail).',
    });
  }

  if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    return res.status(400).json({
      error: 'Operação bloqueada por vínculo com outros registros no sistema.',
    });
  }

  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Erro interno no servidor.',
  });
}

module.exports = errorHandler;
