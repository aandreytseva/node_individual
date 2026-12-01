const express = require('express');
const carController = require('../controllers/carController');
const { isAdmin } = require('../middleware/auth');
const { carRules, carListRules, validateId } = require('../middleware/validation');

const router = express.Router();

// Просмотр, поиск, фильтры и сортировка — доступны всем
router.get('/', carListRules, carController.index);

// /new объявлен раньше /:id, иначе «new» был бы принят за id
router.get('/new', isAdmin, carController.newForm);
router.post('/', isAdmin, carRules, carController.create);

router.get('/:id', validateId, carController.show);
router.get('/:id/edit', isAdmin, validateId, carController.editForm);
router.post('/:id/edit', isAdmin, validateId, carRules, carController.update);
router.post('/:id/delete', isAdmin, validateId, carController.destroy);

module.exports = router;
