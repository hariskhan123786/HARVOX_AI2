import multer from 'multer';

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const allowed = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'text/javascript',
    'text/css',
    'text/html',
    'text/markdown',
    'application/json',
    'application/xml',
  ];

  const images = ['image/png','image/jpeg','image/webp','image/gif'];
  if (allowed.includes(file.mimetype) || images.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('File type not supported'), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

const audioFilter = (_req, file, cb) => {
  if (['audio/mpeg','audio/wav','audio/x-wav','audio/webm','audio/ogg','audio/mp4'].includes(file.mimetype)) {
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
