const express = require('express');
const router = express.Router();

const protect = require('../middleware/authMiddleware');
const { isTaskMember, canDeleteTask } = require('../middleware/taskAuth');

const { getTask, updateTask, deleteTask } = require('../controllers/taskController');
const { createComment, getComments, deleteComment } = require('../controllers/commentController');
const attachmentUpload = require('../middleware/attachmentUpload');
const {createAttachment, getAttachments, deleteAttachment, downloadAttachment} = require('../controllers/attachmentController');
router.get('/:id', protect, isTaskMember('id'), getTask);
router.put('/:id', protect, isTaskMember('id'), updateTask);
router.delete('/:id', protect, isTaskMember('id'), canDeleteTask, deleteTask);

router.post('/:taskId/comments', protect, isTaskMember('taskId'), createComment);
router.get('/:taskId/comments', protect, isTaskMember('taskId'), getComments);
router.delete('/:taskId/comments/:id', protect, isTaskMember('taskId'), deleteComment);

router.post('/:taskId/attachments', protect, isTaskMember('taskId'), attachmentUpload.single('file'), createAttachment);
router.get('/:taskId/attachments', protect, isTaskMember('taskId'),  getAttachments);
router.delete('/:taskId/attachments/:id', protect, isTaskMember('taskId'), deleteAttachment);

router.get('/:taskId/attachments/:id/download', protect, isTaskMember('taskId'), downloadAttachment);

module.exports = router;