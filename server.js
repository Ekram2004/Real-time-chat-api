const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const http = require('http');
const socketIO = require('socket.io');
const User = require('./models/User');
const authRoutes = require('./routes/authRoutes');
const Message = require('./models/Message');
const Group = require('./models/Group');
const groupRoutes = require('./routes/groupRoutes');
const { timeStamp, error } = require('console');
const app = express();
dotenv.config();

const server = http.createServer(app);

const io = socketIO(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});




app.use(express.json());
app.use(cors());



app.use('/api/auth', authRoutes);
app.use('/api/groups', groupRoutes);


// middleware function to verify JWT token

const verifyToken = (socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
        return next(new Error('No provided token'));
    }
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
            return next(new Error('Invalid token'));
        }
        socket.userId = decoded._id;
        next();
    })
}

io.use(verifyToken).on('connection', async (socket) => {
    console.log('A user connected', socket.userId);
    try {
        await User.findByIdAndUpdate(socket.userId, { online: true, socketId: socket.id });
        const onlineUsers = await User.find({ online: true }).select('_id name socketId');

        socket.emit('onlineUsers', onlineUsers);
        socket.broadcast.emit('userOnline', {userId: socket.userId});


        socket.on('privateMessage', async (message) => {
            try {
                const { recipient, content } = message;
                const newMessage = new Message({ sender: socket.userId, recipient: recipient, content: content });
                await newMessage.save();
                const recipientUser = await User.findById(recipient);
                if (!recipientUser || !recipientUser.socketId) {
                    console.log('recipient not found');
                    return;
                }
                const recipientSocketId = recipientUser.socketId;
                io.to(recipientSocketId).emit('privateMessage', {
                    sender: socket.userId,
                    content: content
                });
            } catch (err) {
                console.error('error handling private message');
            }
        });

      socket.on('groupMessage', async (message) => {
        try {
          const { group, content } = message;
          const groupData = await Group.findById(group);
          if (!groupData) {
            console.log('group not found');
            return;
          }
          const newMessage = new Message({
            sender: socket.userId,
            recipient: group,
            content: content
          });
          await newMessage.save();
          groupData.members.forEach(async member => {
            console.log('the current memeber is ', member);
            const recipientUser = await User.findById(member);
            if (!recipientUser || !recipientUser.socketId) {
              console.log('recipient not found or not  online');
              return;
            }
            const recipientSocketId = recipientUser.socketId;
            if (member.toString() !== socket.userId) {
              io.to(recipientSocketId).emit("groupMessage", {
                sender: socket.userId,
                content: content,
                group: group
              });

            }
          });
        } catch (err) {
          console.error('Error handling group message:', err);
        }
      });

      socket.on('loadMessageHistory', async (conversation) => {
        try {
          const { type, id } = conversation;
          let messages = [];

          if (type === 'private') {
            messages = await Message.find({
              $or: [
                { sender: socket.userId, recipient: id },
                { sender: id, recipient: socket.userId }
              ]
            }).sort({ timeStamp: 1 });
          } else if (type === 'group') {
            messages = await Message.find({ recipient: id }).sort({ timeStamp: 1 });
          }


          socket.emit('messageHistory', messages);
        } catch (err) {
          console.error('error handling load message history', error);
        }
      });


        socket.on('disconnect', async () => {
            console.log('a user disconnected', socket.userId);
            await User.findByIdAndUpdate(socket.userId, { online: false, socketId: null });
            socket.broadcast.emit('offlineUser', socket.userId);
        });
    } catch (e) {
        console.log(e);
    }
});


const PORT = process.env.PORT || 3000;


mongoose.connect(process.env.MONGODB_URI)
    .then(() => { console.log('MongoDB connected') })
    .catch(err => { console.error('MongoDB connection error', err) });


server.listen(PORT, () => {
    console.log(`Server running at PORT ${PORT}`);
});
