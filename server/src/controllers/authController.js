const { User, MODES } = require('../models/User');
const { signToken } = require('../utils/jwtUtils');
const { clearUserSessions } = require('../services/transactionAnalysisSessionService');

async function login(req, res, next) {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }

    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken(user);

    return res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        mode: user.mode,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
}

async function switchMode(req, res, next) {
  try {
    const { mode } = req.body;
    if (!MODES.includes(mode)) {
      return res.status(400).json({ message: 'Invalid mode' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    user.mode = mode;
    await user.save();

    const token = signToken(user);

    return res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        role: user.role,
        mode: user.mode,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    clearUserSessions(req.user.id);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  login,
  getProfile,
  switchMode,
  logout,
};

