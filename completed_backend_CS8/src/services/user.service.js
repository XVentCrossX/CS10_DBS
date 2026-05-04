const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const { AppError } = require('../middleware/errorHandler');
const redis = require('../database/redis');

class UserService {
  static async register({ name, username, email, phone, password }) {
    // Check if user already exists by email
    const existingUserByEmail = await User.findByEmail(email);
    if (existingUserByEmail) {
      throw new AppError('User with this email already exists', 400);
    }
    // Note: username uniqueness is enforced by database constraint

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
      name,
      username,
      email,
      phone,
      password: hashedPassword,
    });

    return user;
  }

  static async login(email, password) {
    const user = await User.findByEmail(email);
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return { token, user: { id: user.id, name: user.name, username: user.username, email: user.email, phone: user.phone, balance: user.balance } };
  }

  static async updateProfile(id, updateData) {
    // If password is being updated, hash it
    if (updateData.password) {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(updateData.password, salt);
    }

    const updatedUser = await User.update(id, updateData);
    if (!updatedUser) {
      throw new AppError('User not found', 404);
    }
    return updatedUser;
  }

  static async getTransactionHistory(userId) {
    return await User.getTransactionHistory(userId);
  }

  static async getTotalSpent(userId) {
    return await User.getTotalSpent(userId);
  }

  static async getUserByEmail(email) {
  const cacheKey = `user:${email}`;
  const cachedUser = await redis.get(cacheKey);

  if (cachedUser) {
    return {
      source: 'redis',
      user: JSON.parse(cachedUser),
    };
  }

  const user = await User.findPublicByEmail(email);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  await redis.set(cacheKey, JSON.stringify(user), 'EX', 60);

  return {
    source: 'postgresql',
    user,
  };
}

static async updateProfile(id, updateData) {
  const existingUser = await User.findById(id);
  if (!existingUser) {
    throw new AppError('User not found', 404);
  }

  if (updateData.password) {
    const salt = await bcrypt.genSalt(10);
    updateData.password = await bcrypt.hash(updateData.password, salt);
  }

  const updatedUser = await User.update(id, updateData);
  if (!updatedUser) {
    throw new AppError('User not found', 404);
  }

  const keysToDelete = new Set([
    `user:${existingUser.email}`,
    `user:${updatedUser.email}`,
  ]);

  await Promise.all([...keysToDelete].map((key) => redis.del(key)));

  return updatedUser;
}

}

module.exports = UserService;