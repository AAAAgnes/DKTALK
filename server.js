const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

app.use('/image', express.static('image'));

let userCount = 0; // 전체 인원수

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/index.html');
});

let currentNotice = "방가방가 매너채팅해요 υ ̳◜ ﻌ ◝ ̳υ ( ˆ ̳◝ ·̫ ◜ ̳ˆ ).";
let currentPoll = null; // { question: "", options: [], votes: [] }

io.on('connection', (socket) => {
  userCount++;
  io.emit('user count', userCount); // 인원수 업데이트

  socket.on('join', (data) => {
    socket.nickname = data.nickname;
    socket.isAdmin = (data.adminCode === "dksex"); // 비밀번호가 '1234'면 관리자
    
    io.emit('chat message', { 
      name: '시스템', 
      msg: `댕쿨의 신님이 ${socket.nickname}를 초대했습니다.`,
      isAdmin: socket.isAdmin 
    });
  });

  socket.emit('update notice', currentNotice);
  if (currentPoll) socket.emit('update poll', currentPoll);

  // 1. 공지 등록 (관리자 전용)
  socket.on('set notice', (msg) => {
    if (socket.isAdmin) {
      currentNotice = msg;
      io.emit('update notice', currentNotice);
    }
  });

  // 2. 투표 생성 (관리자 전용)
  socket.on('create poll', (pollData) => {
    if (socket.isAdmin) {
      currentPoll = {
        question: pollData.question,
        options: pollData.options,
        votes: new Array(pollData.options.length).fill(0)
      };
      io.emit('update poll', currentPoll);
    }
  });

  // 3. 투표하기
  socket.on('cast vote', (index) => {
    if (currentPoll && currentPoll.votes[index] !== undefined) {
      currentPoll.votes[index]++;
      io.emit('update poll', currentPoll);
    }
  });

  // 4. 투표 종료
  socket.on('end poll', () => {
    if (socket.isAdmin) {
      currentPoll = null;
      io.emit('update poll', null);
    }
  });

  socket.on('chat message', (msg) => {
    // 각 메시지에 고유 ID(시간값)를 부여합니다.
    const messageData = {
      id: Date.now(),
      name: socket.nickname,
      msg: msg,
      isAdmin: socket.isAdmin
    };
    io.emit('chat message', messageData);
  });

  // 메시지 삭제 요청 처리
  socket.on('delete message', (msgId) => {
    if (socket.isAdmin) {
      io.emit('delete message', msgId);
    }
  });

  socket.on('disconnect', () => {
    userCount--;
    io.emit('user count', userCount);
    
  });
});

const PORT = process.env.PORT || 3000; // Render가 주는 포트번호를 쓰거나 없으면 3000번 사용
http.listen(PORT, () => {
  console.log(`서버가 ${PORT}번 포트에서 돌아가는 중!`);
});