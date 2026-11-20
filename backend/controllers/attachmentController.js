const fs = require('fs').promises;
const path = require('path');
const mongoose = require('mongoose');
const Attachment = require('../models/Attachment');
const { getIO } = require('../utils/socket');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

const createAttachment = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'File does not exists' });
        const { filename, originalname, mimetype, size } = req.file;
        const url = `/uploads/${filename}`;
        const attachment = await Attachment.create(
            { filename, originalName: originalname, size, mimetype, uploadedBy: req.user._id, task: req.task._id, url: url });
        getIO().to(req.task._id.toString()).emit('newAttachment', attachment);

        res.status(201).json({ message: 'Attachment created successfully!!', attachment: attachment });
    }
    catch (e) {
        console.log(e);
        res.status(500).json({ message: 'server error on createAttachment' });
    }
};

const getAttachments = async (req, res) => {
    try {
        const attachments = await Attachment.find({ task: req.task._id });
        if (attachments.length === 0) return res.status(200).json({ message: 'No attachment uplaoded yet!' });
        res.status(200).json({ attachments });
    }
    catch (e) {
        console.log(e);
        res.status(500).json({ message: 'Server error on getAttachment' });
    }
};

const deleteAttachment = async (req, res) => {
    try {
        const attachment = await Attachment.findById(req.params.id);
        if (!attachment) return res.status(404).json({ message: 'Attachment does not exists' });

        if (attachment.uploadedBy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'You are not eligible to delete it' })
        }

        //constructing an absolute path to the file on disk by joining the controller directory, ascending one level, then uploads, then the attachment's filename
        const filePath = path.join(__dirname, '..', 'uploads', attachment.filename);
        try {
            await fs.unlink(filePath);
        }
        catch (err) {
            console.log('File Deletion on disk failed.', err.message);
        }

        await attachment.deleteOne();
        getIO().to(req.task._id.toString()).emit('deleteAttachment', req.params.id);

        res.status(200).json({ message: `File Deleted Successfully: ${attachment.filename}` });
    }
    catch (e) {
        console.log(e);
        res.status(500).json({ message: 'Server error on deleteAttachment' });
    }
};

const downloadAttachment = async (req, res) => {
    try {

        const attachmentId = req.params.id;
        if (!mongoose.isValidObjectId(attachmentId))
            return res.status(400).json({ message: 'Invalid Id format' });

        const attachment = await Attachment.findOne({ _id: attachmentId, task: req.task._id });
        if (!attachment) return res.status(404).json({ message: 'Attachment not found' });

       

        const filePath = path.join(UPLOAD_DIR, path.basename(attachment.filename));

        res.download(filePath, attachment.originalName, { headers: {'X-Content-Type-Options': 'nosniff'} }, (err) => {
            if(err && !res.headersSent) 
                { res.status(404).json({message: 'File not found on server'}); }
        });
        // here, res.download sets Content-Disposition: attachment, so the browser saves the file instead of rendering it. 
        // This is a security feature to prevent malicious files from being executed in the user's browser.
        // That’s what blocks an uploaded .html or .svg from running in our site.
        // Set the appropriate headers for the response

    }
    catch (e) {
        console.log(e);
        res.status(500).json({ message: 'Server error on downloadAttachment' });
    }
}
module.exports = { createAttachment, getAttachments, deleteAttachment, downloadAttachment };