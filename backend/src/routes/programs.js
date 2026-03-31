const express = require('express');
const Program = require('../models/Program');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/authorize');

const router = express.Router();
router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const programs = await Program.find().sort({ createdAt: -1 });
    res.json(programs);
  } catch (error) {
    res.status(500).json({ message: 'Unable to load programs', error });
  }
});

router.post('/', authorizeRoles('admin', 'staff'), async (req, res) => {
  try {
    const { name, department, description } = req.body;
    const program = new Program({ name, department, description });
    const savedProgram = await program.save();
    res.status(201).json(savedProgram);
  } catch (error) {
    res.status(400).json({ message: 'Failed to create program', error });
  }
});

router.put('/:id', authorizeRoles('admin', 'staff'), async (req, res) => {
  try {
    const program = await Program.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!program) {
      return res.status(404).json({ message: 'Program not found' });
    }
    res.json(program);
  } catch (error) {
    res.status(400).json({ message: 'Failed to update program', error });
  }
});

router.delete('/:id', authorizeRoles('admin', 'staff'), async (req, res) => {
  try {
    const deleted = await Program.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Program not found' });
    }
    res.json({ message: 'Program deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete program', error });
  }
});

module.exports = router;
