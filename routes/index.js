const express = require('express');
const homeController = require('../controllers/homeController');
const statisticsController = require('../controllers/statisticsController');
const { isAuthenticated } = require('../middleware/auth');

const router = express.Router();

router.get('/', homeController.index);
router.get('/statistics', isAuthenticated, statisticsController.index);

module.exports = router;
