const jwt = require('jsonwebtoken');

function signToken(user) {
  const payload = {
    sub: user._id.toString(),
    username: user.username,
    role: user.role,
    mode: user.mode,
  };

  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });
}

function verifyToken(token) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.verify(token, process.env.JWT_SECRET);
}

function verifyTokenSilently(token) {
  try {
    return verifyToken(token);
  } catch (err) {
    return null;
  }
}

module.exports = { signToken, verifyToken, verifyTokenSilently };

