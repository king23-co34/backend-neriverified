const express = require('express');
const { protect, restrictTo } = require('../middleware/auth');
const { getDashboardStats, getUsers, updateUser, deleteUser } = require('../controllers/adminController');
const { getConversations } = require('../controllers/chatController');

const router = express.Router();

// All admin routes require an authenticated admin
router.use(protect, restrictTo('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/users', getUsers);
router.patch('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.get('/chat-conversations', getConversations);

module.exports = router;
