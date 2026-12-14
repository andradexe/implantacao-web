const express = require('express');
const clientsController = require('../controllers/clients.controller');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', clientsController.list);
router.get('/cnpj/:cnpj', clientsController.getByCnpj);
router.get('/:id', clientsController.getById);
router.post('/', clientsController.create);
router.put('/:id', clientsController.update);

module.exports = router;
