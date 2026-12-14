const express = require('express');
const notificationsController = require('../controllers/notifications.controller');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', notificationsController.list);

module.exports = router;
