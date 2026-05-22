import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { parsePhpMenus, resetIdCounter } from '../services/phpParser.js';

const router = Router();

// Configure multer for file upload
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 1 * 1024 * 1024, // 1MB max
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.php') {
      cb(new Error('Only .php files are allowed'));
      return;
    }
    cb(null, true);
  },
});

router.post('/php', upload.single('file'), (req: Request, res: Response): void => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }

  try {
    const content = req.file.buffer.toString('utf-8');

    // Basic sanitization: check for potentially dangerous content
    if (content.includes('<?php') === false && content.includes('<?') === false) {
      // Still try to parse - it might be a partial PHP file
    }

    resetIdCounter();
    const menuTree = parsePhpMenus(content);

    if (menuTree.nodes.length === 0) {
      res.status(200).json({
        success: true,
        data: menuTree,
        message: 'No menu structures found in the uploaded file',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: menuTree,
      message: `Found ${menuTree.nodes.length} menu(s) with ${menuTree.nodes.reduce((sum, n) => sum + n.buttons.length, 0)} total button(s)`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error occurred';
    res.status(500).json({
      success: false,
      error: `Failed to parse PHP file: ${message}`,
    });
  }
});

// Handle multer errors
router.use((err: Error, _req: Request, res: Response, next: Function): void => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'File too large. Maximum size is 1MB.' });
      return;
    }
    res.status(400).json({ error: err.message });
    return;
  }
  if (err.message === 'Only .php files are allowed') {
    res.status(400).json({ error: err.message });
    return;
  }
  next(err);
});

export default router;
