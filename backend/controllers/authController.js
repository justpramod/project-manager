const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const bcrypt = require('bcrypt');
//register
const register = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ message: 'an account already exists with your email' });

        const user = await User.create({ username: username, email: email, password: password });
        const token = generateToken(user._id);
        res.cookie('token', token, 
            {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
                maxAge: 24 * 60 * 60 * 7 * 1000, // 7 days
            })
        res.status(201).json({ message: 'User registered', _id: user._id, username: user.username, email: user.email});
    }
    catch (e) {
        if (e.code === 11000) return res.status(409).json({ message: 'Username or email already taken, try another one!' });
        res.status(500).json({ message: 'Server error' });
    }
}

const login = async (req, res) => {

    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ message: ' Email and password are required' });

        const user = await User.findOne({ email });
        if (!user) return res.status(401).json({ message: 'Invalid Credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

        const token = generateToken(user._id);
        res.cookie('token', token,
            {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
                maxAge: 24 * 60 * 60 * 7 * 1000, // 7 days
            }
        );

        res.status(200).json(
            {
                _id: user._id,
                username: user.username,
                email: user.email,
                token,
                avatarUrl: user.avatarUrl,
            });
    }

    catch (e) {
        res.status(500).json({ message: 'Something unexpected happened' });
    }
}

const getMe = async (req, res) => {

    res.status(200).json({ _id: req.user._id, username: req.user.username, email: req.user.email, avatarUrl: req.user.avatarUrl });
};

module.exports = { register, login, getMe };
