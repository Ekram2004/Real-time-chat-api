const express = require('express');
const { createGroup, getGroup, addMember } = require('../controllers/groupControllers');
const router = express.Router(); 


router.post('/', createGroup);
router.get('/:id', getGroup);
router.put('/:id/members', addMember);

module.exports = router;