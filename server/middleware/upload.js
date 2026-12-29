import multer from 'multer';
import path from 'path';

const storage = multer.memoryStorage();

// 4MB: the file is held in memory and (for images) sent base64 to the
// vision model; it also stays under serverless request-body limits.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

const ALLOWED_MIME = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  'application/msword', // .doc
  'text/plain',
  'text/csv',
  'application/csv',
  'text/javascript',
  'text/css',
  'text/html',
  'text/markdown',
  'application/json',
  'application/xml',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

// Browsers often send application/octet-stream (or a vendor type) for
// .csv/.doc/.md, so the extension is accepted as a fallback signal.
const ALLOWED_EXT = new Set([
  '.pdf', '.docx', '.doc', '.txt', '.csv', '.js', '.css', '.html',
  '.md', '.json', '.xml', '.png', '.jpg', '.jpeg', '.webp', '.gif',
]);

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (ALLOWED_MIME.has(file.mimetype) || ALLOWED_EXT.has(ext)) {
    cb(null, true);
  } else {
    cb(new Error(
      'File type not supported. Supported: PDF, DOC, DOCX, TXT, CSV, MD, '
      + 'JSON, XML, HTML, CSS, JS and PNG/JPG/WEBP/GIF images (max 4MB).',
    ), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

const audioFilter = (_req, file, cb) => {
  if (['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/webm', 'audio/ogg', 'audio/mp4'].includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only audio files are supported.'), false);
  }
};

export const uploadAudio = multer({
  storage,
  fileFilter: audioFilter,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB
});

// Multer/fileFilter failures are client errors: answer 400 with a clear
// message (incl. the size limit) instead of falling through to the global
// 500 handler. Use right after upload.single(...) in the route chain.
const multerErrorHandler = (maxLabel) => (err, _req, res, next) => {
  if (!err) return next();
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      message: `File is too large. Maximum size is ${maxLabel}. Please compress or split the file and try again.`,
      code: 'FILE_TOO_LARGE',
    });
  }
  if (err instanceof multer.MulterError || /not supported|only audio/i.test(err.message || '')) {
    return res.status(400).json({ message: err.message || 'Upload failed.', code: 'UPLOAD_REJECTED' });
  }
  return next(err);
};

export const handleUploadError = multerErrorHandler('4MB');
export const handleAudioUploadError = multerErrorHandler('25MB');
