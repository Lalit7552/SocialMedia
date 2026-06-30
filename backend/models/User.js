const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({

  // ROLE
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user"
  },

  // USER LOGIN (OTP)
  phone: {
    type: String,
    unique: true,
    sparse: true
  },

  // ADMIN LOGIN (EMAIL PASSWORD)
  email: {
    type: String,
    unique: true,
    sparse: true
  },

  password: {
    type: String
  },

  dp: String,

  posts: {
    type: [
      {
        url: { type: String },
        type: { type: String }
      }
    ],
    default: []
  },

  isProfileComplete: {
    type: Boolean,
    default: false
  },

  name: String,
  surname: String,
  gender: String,
  dob: Date,

  country: String,
  state: String,
  city: String,

  maternityStatus: String,

  friendRequests: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }],

  friends: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }]

}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);