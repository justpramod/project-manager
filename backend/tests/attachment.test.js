require('./setup');
const fs = require('fs/promises');
const path = require('path');
const request = require('supertest');
const app = require('../app');
const { registerAndLogin, createWorkspaceAndProject } = require('./helpers');

const binaryParser = (response, callback) => {
    const chunks = [];
    response.on('data', (chunk) => chunks.push(chunk));
    response.on('end', () => callback(null, Buffer.concat(chunks)));
};

const createTask = async (token, projectId, title) => {
    const response = await request(app)
        .post(`/api/projects/${projectId}/tasks`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title });

    expect(response.statusCode).toBe(201);
    return response.body.task._id;
};

describe('attachment downloads', () => {
    test('member downloads an attachment with an attachment content-disposition header', async () => {
        const owner = await registerAndLogin();
        const { projectId } = await createWorkspaceAndProject(owner.token);
        const taskId = await createTask(owner.token, projectId, 'Downloadable attachment');
        const content = Buffer.from('attachment download test');

        const uploadResponse = await request(app)
            .post(`/api/tasks/${taskId}/attachments`)
            .set('Authorization', `Bearer ${owner.token}`)
            .attach('file', content, 'download-me.txt');

        expect(uploadResponse.statusCode).toBe(201);
        const attachmentId = uploadResponse.body.attachment._id;

        const downloadResponse = await request(app)
            .get(`/api/tasks/${taskId}/attachments/${attachmentId}/download`)
            .set('Authorization', `Bearer ${owner.token}`)
            .buffer(true)
            .parse(binaryParser);

        expect(downloadResponse.statusCode).toBe(200);
        expect(downloadResponse.headers['content-disposition']).toMatch(/^attachment;/i);
        expect(downloadResponse.body.toString()).toBe(content.toString());
    });

    test('non-member gets 403 when downloading an attachment', async () => {
        const owner = await registerAndLogin();
        const outsider = await registerAndLogin();
        const { projectId } = await createWorkspaceAndProject(owner.token);
        const taskId = await createTask(owner.token, projectId, 'Private attachment');

        const uploadResponse = await request(app)
            .post(`/api/tasks/${taskId}/attachments`)
            .set('Authorization', `Bearer ${owner.token}`)
            .attach('file', Buffer.from('private'), 'private.txt');
        const attachmentId = uploadResponse.body.attachment._id;

        const response = await request(app)
            .get(`/api/tasks/${taskId}/attachments/${attachmentId}/download`)
            .set('Authorization', `Bearer ${outsider.token}`);

        expect(response.statusCode).toBe(403);
    });

    test('missing token gets 401 when downloading an attachment', async () => {
        const owner = await registerAndLogin();
        const { projectId } = await createWorkspaceAndProject(owner.token);
        const taskId = await createTask(owner.token, projectId, 'Authenticated attachment');

        const uploadResponse = await request(app)
            .post(`/api/tasks/${taskId}/attachments`)
            .set('Authorization', `Bearer ${owner.token}`)
            .attach('file', Buffer.from('authenticated'), 'authenticated.txt');
        const attachmentId = uploadResponse.body.attachment._id;

        const response = await request(app)
            .get(`/api/tasks/${taskId}/attachments/${attachmentId}/download`);

        expect(response.statusCode).toBe(401);
    });

    test('attachment ID from another task gets 404', async () => {
        const owner = await registerAndLogin();
        const { projectId } = await createWorkspaceAndProject(owner.token);
        const firstTaskId = await createTask(owner.token, projectId, 'First task');
        const secondTaskId = await createTask(owner.token, projectId, 'Second task');

        const uploadResponse = await request(app)
            .post(`/api/tasks/${secondTaskId}/attachments`)
            .set('Authorization', `Bearer ${owner.token}`)
            .attach('file', Buffer.from('task scoped'), 'task-scoped.txt');
        const attachmentId = uploadResponse.body.attachment._id;

        const response = await request(app)
            .get(`/api/tasks/${firstTaskId}/attachments/${attachmentId}/download`)
            .set('Authorization', `Bearer ${owner.token}`);

        expect(response.statusCode).toBe(404);
    });

    test('missing file on disk gets 404', async () => {
        const owner = await registerAndLogin();
        const { projectId } = await createWorkspaceAndProject(owner.token);
        const taskId = await createTask(owner.token, projectId, 'Missing file');
        const uploadResponse = await request(app)
            .post(`/api/tasks/${taskId}/attachments`)
            .set('Authorization', `Bearer ${owner.token}`)
            .attach('file', Buffer.from('will be deleted'), 'deleted.txt');
        const attachment = uploadResponse.body.attachment;
        const filePath = path.join(__dirname, '..', 'uploads', attachment.filename);

        await fs.unlink(filePath);

        const response = await request(app)
            .get(`/api/tasks/${taskId}/attachments/${attachment._id}/download`)
            .set('Authorization', `Bearer ${owner.token}`);

        expect(response.statusCode).toBe(404);
    });

    test('old direct /uploads URL does not expose an attachment', async () => {
        const owner = await registerAndLogin();
        const { projectId } = await createWorkspaceAndProject(owner.token);
        const taskId = await createTask(owner.token, projectId, 'Protected URL');
        const uploadResponse = await request(app)
            .post(`/api/tasks/${taskId}/attachments`)
            .set('Authorization', `Bearer ${owner.token}`)
            .attach('file', Buffer.from('protected URL'), 'protected.txt');
        const { filename } = uploadResponse.body.attachment;

        const response = await request(app).get(`/uploads/${filename}`);

        expect(response.statusCode).toBe(404);
    });
});
