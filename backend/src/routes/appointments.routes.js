const express = require('express');
const appointmentsController = require('../controllers/appointments.controller');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', appointmentsController.list);
router.get('/conflicts/check', appointmentsController.checkConflicts);
router.get('/:id', appointmentsController.getById);
router.post('/', appointmentsController.create);
router.put('/:id', appointmentsController.update);
router.post('/:id/reschedule', appointmentsController.reschedule);
router.post('/:id/cancel', appointmentsController.cancel);

module.exports = router;
