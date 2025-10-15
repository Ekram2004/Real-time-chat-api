const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');


exports.register = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ message: 'please provide the required name, email and password' });
        }
        const existingUser = await User.findOne({ email });
        if (existingUser)
            return res.status(400).json({ message: 'email already registered' });
        const hashPassword = await bcrypt.hash(password, 10);
        const user = new User({ name, email, password: hashPassword });
        await user.save();
        res.status(201).json({ message: 'user successfully registered' });
    } catch (err) {
        console.error('error to register');
        res.status(500).json({ message: 'failed to regitser', error: err.message });
    }
}

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password)
            return res.status(400).json({ message: 'please provide required email and password' });
        const user = await User.findOne({ email });
        if (!user)
            return res.status(404).json({ message: 'user not found' });
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch)
            return res.status(400).json({ message: 'Invalid credential' });

        const token = jwt.sign({ _id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1h' });
        user.online = true;
        await user.save();
        res.status(200).json({ message: 'loged in successfully', user:user, token: token });
    } catch (err) {
        console.error('error to login', err);
        res.status(500).json({ message: 'failed to login' });
    }
}