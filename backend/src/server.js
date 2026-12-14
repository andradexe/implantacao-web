const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const { seedIfEmpty } = require('./database/seed');
const errorHandler = require('./middlewares/errorHandler');

const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const clientsRoutes = require('./routes/clients.routes');
const implementationsRoutes = require('./routes/implementations.routes');
const appointmentsRoutes = require('./routes/appointments.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const reportsRoutes = require('./routes/reports.routes');
const notificationsRoutes = require('./routes/notifications.routes');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: false }));
const allowedOrigins = env.corsOrigin
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: env.corsOrigin.trim() === '*' ? true : allowedOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'datacaixa-implantacoes-api' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/clients', clientsRoutes);
app.use('/api/implementations', implementationsRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/notifications', notificationsRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

app.use(errorHandler);

seedIfEmpty();

if (require.main === module) {
  app.listen(env.port, () => {
    console.log(`[Datacaixa Implantações API] Rodando em http://localhost:${env.port}`);
  });
}

module.exports = app;
