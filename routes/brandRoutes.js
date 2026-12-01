const express = require('express');
const brandController = require('../controllers/brandController');
const { isAdmin } = require('../middleware/auth');
const { brandRules, validateId } = require('../middleware/validation');

const router = express.Router();

router.get('/', brandController.index);

router.get('/new', isAdmin, brandController.newForm);
router.post('/', isAdmin, brandRules, brandController.create);

router.get('/:id', validateId, brandController.show);
router.get('/:id/edit', isAdmin, validateId, brandController.editForm);
router.post('/:id/edit', isAdmin, validateId, brandRules, brandController.update);
router.post('/:id/delete', isAdmin, validateId, brandController.destroy);

module.exports = router;
