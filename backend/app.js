const cors = require('cors');
const express = require('express');
const path = require('path');
const Attachment = require('./models/Attachment');
const app = express();

const authRouter = require('./routes/authRoutes');
const workspaceRouter = require('./routes/workspaceRouter');
const projectRouter = require('./routes/projectRoutes');
const taskRouter = require('./routes/taskRoutes');
const notificationRouter = require('./routes/notificationRoutes');

const cookieParser = require('cookie-parser');

app.use(cors({origin: process.env.CLIENT_URL, credentials: true})); 
app.use(express.json());

app.use('/uploads', async (req, res, next) => {
	try {
		const filename = path.basename(req.path);
		if (await Attachment.exists({ filename })) return res.sendStatus(404);
		next();
	} catch (error) {
		next(error);
	}
}, express.static(path.join(__dirname, 'uploads')));

app.use(cookieParser());

app.use('/api/auth', authRouter);
app.use('/api/workspace',workspaceRouter); //includes workspace routes as well as nested project routes within it.
app.use('/api/projects', projectRouter); // includes project routes as well as nested task routes.
app.use('/api/tasks',taskRouter); // also handles coments CRUD
app.use('/api/notifications',notificationRouter);

// Error handler for multer and upload validation errors
app.use((err, req, res, next) => {
	console.error(err);
	if (err && err.name === 'MulterError') {
		if (err.code === 'LIMIT_FILE_SIZE') {
			return res.status(400).json({ message: 'File too large. Max size is 2MB' });
		}
		return res.status(400).json({ message: err.message });
	}

	if (err && typeof err.message === 'string' && err.message.includes('Only .jpg')) {
		return res.status(400).json({ message: err.message });
	}

	if (res.headersSent) return next(err);
	res.status(500).json({ message: 'Internal server error' });
});

module.exports = app;