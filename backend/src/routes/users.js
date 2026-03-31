const express = require('express');
const bcrypt = require('bcryptjs');
const authenticateToken = require('../middleware/auth');
const authorizeRoles = require('../middleware/authorize');
const User = require('../models/User');
const Student = require('../models/Student');

const router = express.Router();
router.use(authenticateToken);
router.use(authorizeRoles('admin'));

router.get('/', async (req, res) => {
  try {
    const users = await User.find().select('-passwordHash').lean();
    const studentLinks = await Student.find({ user: { $exists: true } }).select('name studentId user').lean();
    const studentMap = {};
    studentLinks.forEach((student) => {
      studentMap[student.user.toString()] = student;
    });

    const payload = users.map((user) => ({
      ...user,
      student: studentMap[user._id.toString()] || null
    }));

    res.json(payload);
  } catch (error) {
    res.status(500).json({ message: 'Unable to load users', error });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, email, password, role, studentId } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'Name, email, password, and role are required' });
    }

    if (!['admin', 'staff', 'student'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role provided' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = new User({ name, email, passwordHash, role });
    await user.save();

    let linkedStudent = null;
    if (studentId) {
      const student = await Student.findById(studentId);
      if (!student) {
        return res.status(400).json({ message: 'Valid student record is required for linking' });
      }
      if (student.user) {
        return res.status(400).json({ message: 'That student record is already linked to another user' });
      }
      if (role !== 'student') {
        return res.status(400).json({ message: 'Only student users can be linked to student records' });
      }
      student.user = user._id;
      await student.save();
      linkedStudent = student;
    }

    res.status(201).json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      student: linkedStudent ? { _id: linkedStudent._id, name: linkedStudent.name, studentId: linkedStudent.studentId } : null
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create user', error });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, role, studentId } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const currentStudent = await Student.findOne({ user: user._id });

    if (role) {
      if (!['admin', 'staff', 'student'].includes(role)) {
        return res.status(400).json({ message: 'Invalid role provided' });
      }
      if (user.role === 'student' && role !== 'student' && currentStudent) {
        currentStudent.user = undefined;
        await currentStudent.save();
      }
      user.role = role;
    }

    if (name) {
      user.name = name;
    }

    if (studentId !== undefined) {
      if (studentId) {
        if (user.role !== 'student') {
          return res.status(400).json({ message: 'Only student users can be linked to a student record' });
        }
        const student = await Student.findById(studentId);
        if (!student) {
          return res.status(400).json({ message: 'Valid student record is required for linking' });
        }
        if (student.user && student.user.toString() !== user._id.toString()) {
          return res.status(400).json({ message: 'That student record is already linked to another user' });
        }
        if (currentStudent && currentStudent._id.toString() !== student._id.toString()) {
          currentStudent.user = undefined;
          await currentStudent.save();
        }
        student.user = user._id;
        await student.save();
      } else if (currentStudent) {
        currentStudent.user = undefined;
        await currentStudent.save();
      }
    }

    await user.save();

    const linkedStudent = await Student.findOne({ user: user._id }).select('name studentId _id').lean();
    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      student: linkedStudent || null
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update user', error });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const linkedStudent = await Student.findOne({ user: user._id });
    if (linkedStudent) {
      linkedStudent.user = undefined;
      await linkedStudent.save();
    }

    await user.remove();
    res.json({ message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete user', error });
  }
});

module.exports = router;
