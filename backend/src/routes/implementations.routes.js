const express = require('express');
const implementationsController = require('../controllers/implementations.controller');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', implementationsController.list);
router.get('/:id', implementationsController.getById);
router.post('/', implementationsController.create);
router.put('/:id', implementationsController.update);
router.delete('/:id', implementationsController.remove);

module.exports = router;
