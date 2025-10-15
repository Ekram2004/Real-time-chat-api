const Group = require('../models/Group');


exports.createGroup = async (req, res) => {
    try {
        const { name, members, createdBy } = req.body;
        const group = new Group({ name, members, createdBy });
        await group.save();
        return res.status(201).json({ message: 'group created successfully' , group:group});
    } catch (err) {
        console.error('error to create a group', err);
        res.status(500).json({ message: 'failed to create a group', error: err.message });
    }
}

exports.getGroup = async (req, res) => {
    try {
        const group = await Group.findById(req.params.id).populate('members', 'name');
        if (!group) {
            return res.status(404).json({ message: 'Group not found' });
        }
        res.status(200).json(group);
    } catch (err) {
        console.error('error to get group by id', err);
        res.status(500).json({ message: 'failed to get group by id', error: err.message });
    }
}

exports.addMember = async (req, res) => {
    try {
        const group = await Group.findById(req.params.id);
        if (!group) {
            return res.status(404).json({ message: 'Group not found' });
        }
        group.members.push(req.body.memberId);
        await group.save();
        res.status(200).json({ message: 'member added successfully', group:group });
    } catch (err) {
        console.error('error to add member', err);
        res.status(500).json({ message: 'failed to add member', error: err.message });
    }
}