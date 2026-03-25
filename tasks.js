const express = require('express');
const crypto = require('crypto');
const db = require('../database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Apply authentication middleware to all task routes
router.use(authenticateToken);

// GET all tasks for logged-in user
router.get('/', (req, res) => {
    db.all(
        'SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC',
        [req.user.id],
        (err, rows) => {
            if (err) return res.status(500).json({ error: 'Database error' });
            res.json(rows);
        }
    );
});

// POST a new task
router.post('/', (req, res) => {
    const { title, priority } = req.body;

    if (!title) {
        return res.status(400).json({ error: 'Task title is required' });
    }

    const id = crypto.randomUUID();
    const taskPriority = priority || 'medium';

    db.run(
        'INSERT INTO tasks (id, user_id, title, priority, status) VALUES (?, ?, ?, ?, ?)',
        [id, req.user.id, title, taskPriority, 'pending'],
        function (err) {
            if (err) return res.status(500).json({ error: 'Error creating task' });

            // Return the created task
            db.get('SELECT * FROM tasks WHERE id = ?', [id], (err, task) => {
                if (err) return res.status(500).json({ error: 'Error retrieving created task' });
                res.status(201).json(task);
            });
        }
    );
});

// PUT update a task (status, title, priority)
router.put('/:id', (req, res) => {
    const { title, priority, status } = req.body;
    const taskId = req.params.id;

    // First ensure task belongs to user
    db.get('SELECT * FROM tasks WHERE id = ? AND user_id = ?', [taskId, req.user.id], (err, task) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        if (!task) return res.status(404).json({ error: 'Task not found' });

        const updateTitle = title !== undefined ? title : task.title;
        const updatePriority = priority !== undefined ? priority : task.priority;
        const updateStatus = status !== undefined ? status : task.status;

        db.run(
            'UPDATE tasks SET title = ?, priority = ?, status = ? WHERE id = ? AND user_id = ?',
            [updateTitle, updatePriority, updateStatus, taskId, req.user.id],
            function (err) {
                if (err) return res.status(500).json({ error: 'Error updating task' });

                // Return updated task
                db.get('SELECT * FROM tasks WHERE id = ?', [taskId], (err, updatedTask) => {
                    res.json(updatedTask);
                });
            }
        );
    });
});

// DELETE a task
router.delete('/:id', (req, res) => {
    const taskId = req.params.id;

    db.run(
        'DELETE FROM tasks WHERE id = ? AND user_id = ?',
        [taskId, req.user.id],
        function (err) {
            if (err) return res.status(500).json({ error: 'Database error' });
            if (this.changes === 0) return res.status(404).json({ error: 'Task not found' });

            res.json({ message: 'Task deleted successfully', id: taskId });
        }
    );
});

module.exports = router;
