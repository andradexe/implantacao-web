const express = require('express');
const reportsController = require('../controllers/reports.controller');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate);
router.get('/telemetry', reportsController.getTelemetry);
router.get('/export', reportsController.exportCsv);

module.exports = router;
