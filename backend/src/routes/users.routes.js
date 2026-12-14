const express = require('express');
const usersController = require('../controllers/users.controller');
const { authenticate, authorizeRoles } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticate);
router.get('/', usersController.list);
router.post('/', authorizeRoles('supervisor'), usersController.create);
router.put('/:id', usersController.update);

module.exports = router;
