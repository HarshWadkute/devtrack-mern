import express from 'express';
import {
  addComment,
  closeIssue,
  createIssue,
  deleteIssue,
  getHealth,
  getIssueById,
  getIssues,
  getIssueStats,
  getKnowledgeBase,
  reopenIssue,
  resolveIssue,
  startInvestigation,
  updateIssue
} from '../controllers/issueController.js';

const router = express.Router();

router.get('/health', getHealth);

router.get('/issues/stats', getIssueStats);
router.get('/issues/knowledge-base', getKnowledgeBase);
router.get('/issues', getIssues);
router.get('/issues/:id', getIssueById);

router.post('/issues', createIssue);
router.patch('/issues/:id', updateIssue);
router.delete('/issues/:id', deleteIssue);

router.patch('/issues/:id/start', startInvestigation);
router.post('/issues/:id/resolve', resolveIssue);
router.patch('/issues/:id/close', closeIssue);
router.patch('/issues/:id/reopen', reopenIssue);
router.post('/issues/:id/comments', addComment);

export default router;
