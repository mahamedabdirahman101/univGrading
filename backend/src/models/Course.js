const mongoose = require('mongoose');

const CourseSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    program: { type: mongoose.Schema.Types.ObjectId, ref: 'Program', required: true },
    credits: { type: Number, required: true, min: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Course', CourseSchema);
