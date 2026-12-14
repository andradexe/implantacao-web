const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
  port: Number(process.env.PORT) || 3001,
  jwtSecret: process.env.JWT_SECRET || 'datacaixa-dev-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  dbPath: path.resolve(__dirname, '../../', process.env.DB_PATH || './data/datacaixa_implantacoes.db'),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};
