const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    unique: true,
    required: true,
  },
  password: {
    type: String,
    required: true,
  },
  online: {
    type: Boolean,
    default: true,
  },
  socketId: {
    type: String,
    default: null,
  },
});

module.exports = mongoose.model('User', userSchema);