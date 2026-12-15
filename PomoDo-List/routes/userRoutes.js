const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const authController = require('../controllers/authController');
const rankingController = require('../controllers/rankingController');

router.get('/ranking', rankingController.getRanking);
router.get('/perfil', authMiddleware.requireAuth, authController.getProfile);
router.put('/perfil', authMiddleware.requireAuth, authController.updateProfile);

module.exports = router;
