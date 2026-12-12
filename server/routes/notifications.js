const express = require('express');
const router = express.Router();
const controller = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, controller.getMine);
router.get('/stream', authenticate, controller.stream);
router.put('/:id/read', authenticate, controller.markAsRead);
router.put('/:id/unread', authenticate, controller.markAsUnread);
router.put('/read-all', authenticate, controller.markAllAsRead);

module.exports = router;
