// public/app.js

// === НАЛАШТУВАННЯ/СТАН ===

//const socket = io('http://localhost:3000', {
//    auth: {
//        token: localStorage.getItem('token'),
//    },
//});

const socket = io.connect("http://localhost:3000", {
    path: "/socket.io",
    transports: ["websocket"],
});


const CHAT_API_BASE = '/api/chat';

let currentRoomId = null;
let currentUserEmail = null;
let roomsCache = []; // кешований список кімнат

// === ДОПОМІЖНІ ФУНКЦІЇ UI ===
function setError(message) {
    const box = document.getElementById('errorBox');
    if (!box) return;
    box.textContent = message || '';
}

function setStatus(message) {
    const el = document.getElementById('statusBar');
    if (!el) return;
    el.textContent = message || '';
}

function appendSystemMessage(text) {
    const chat = document.getElementById('chat');
    if (!chat) return;
    const p = document.createElement('p');
    p.className = 'system';
    p.textContent = text;
    chat.appendChild(p);
    chat.scrollTop = chat.scrollHeight;
}

function appendChatMessage({ sender, text, isMe }) {
    const chat = document.getElementById('chat');
    if (!chat) return;

    const wrapper = document.createElement('div');
    wrapper.className = 'message ' + (isMe ? 'me' : 'other');

    const senderSpan = document.createElement('span');
    senderSpan.className = 'sender';
    senderSpan.textContent = (sender || 'User') + ': ';

    const textSpan = document.createElement('span');
    textSpan.textContent = text || '';

    wrapper.appendChild(senderSpan);
    wrapper.appendChild(textSpan);

    chat.appendChild(wrapper);
    chat.scrollTop = chat.scrollHeight;
}

function clearChat() {
    const chat = document.getElementById('chat');
    if (chat) chat.innerHTML = '';
}

// === JWT / АВТОРИЗАЦІЯ ===
function getToken() {
    return localStorage.getItem('token');
}

function isLoggedIn() {
    return !!getToken();
}

function updateUIAuthState() {
    const authSection = document.getElementById('authSection');
    const chatSection = document.getElementById('chatSection');
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const currentUserEmailEl = document.getElementById('currentUserEmail');

    if (isLoggedIn()) {
        chatSection.style.display = '';
        logoutBtn.style.display = '';
        loginBtn.disabled = true;
        emailInput.disabled = true;
        passwordInput.disabled = true;

        currentUserEmail = localStorage.getItem('email') || 'user';
        currentUserEmailEl.textContent = currentUserEmail;

        // після логіну — тягнемо список кімнат
        loadRooms().catch(err => {
            console.warn('Не вдалося завантажити кімнати:', err);
        });
    } else {
        chatSection.style.display = 'none';
        logoutBtn.style.display = 'none';
        loginBtn.disabled = false;
        emailInput.disabled = false;
        passwordInput.disabled = false;

        currentUserEmailEl.textContent = '';
        currentUserEmail = null;
        currentRoomId = null;

        const roomLabel = document.getElementById('currentRoomLabel');
        if (roomLabel) roomLabel.textContent = 'нема';

        clearChat();
        setStatus('');
        renderRooms([]);
        renderOnlineUsers([]);
    }
}

// Універсальний fetch з JWT
async function authFetch(url, options = {}) {
    const token = getToken();
    const headers = Object.assign(
        { 'Content-Type': 'application/json' },
        options.headers || {}
    );

    if (token) {
        headers['Authorization'] = 'Bearer ' + token;
    }

    const response = await fetch(url, {
        ...options,
        headers
    });

    if (!response.ok) {
        let message = 'HTTP ' + response.status;
        try {
            const data = await response.json();
            if (data && data.message) {
                message = data.message;
            } else if (data && data.error) {
                message = data.error;
            }
        } catch (_) {
            // ignore
        }
        throw new Error(message);
    }

    const text = await response.text();
    try {
        return text ? JSON.parse(text) : {};
    } catch (e) {
        return {};
    }
}

// === АВТОРИЗАЦІЯ ===
async function login() {
    setError('');
    setStatus('');

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
        setError('Заповніть email і пароль');
        return;
    }

    try {
        const data = await authFetch('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });

        if (!data.token) {
            throw new Error('Сервер не повернув токен');
        }

        localStorage.setItem('token', data.token);
        localStorage.setItem('email', email);

        updateUIAuthState();
        appendSystemMessage('Успішний вхід в систему.');
    } catch (err) {
        setError('Помилка логіну: ' + err.message);
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('email');
    updateUIAuthState();
    appendSystemMessage('Ви вийшли з системи.');
}

// === КІМНАТИ / СПИСОК КІМНАТ ===
function renderRooms(rooms) {
    const listEl = document.getElementById('roomsList');
    if (!listEl) return;

    listEl.innerHTML = '';

    if (!rooms || rooms.length === 0) {
        const li = document.createElement('li');
        li.textContent = 'Немає кімнат';
        li.style.fontSize = '12px';
        li.style.color = '#6b7280';
        li.style.cursor = 'default';
        listEl.appendChild(li);
        return;
    }

    rooms.forEach(room => {
        const li = document.createElement('li');
        const name = room.name || room.roomName || 'Без назви';
        const roomId = room._id || room.id || room.roomId;

        li.textContent = name + ' (' + roomId + ')';
        li.dataset.roomId = roomId;
        li.dataset.roomName = name;

        if (roomId === currentRoomId) {
            li.classList.add('active');
        }

        li.addEventListener('click', () => {
            joinRoomFromList(roomId, name);
        });

        listEl.appendChild(li);
    });
}

async function loadRooms() {
    // Очікується бекенд-роут:
    // GET /api/chat/rooms -> [{ _id, name, ... }]
    try {
        const data = await authFetch(CHAT_API_BASE + '/rooms', {
            method: 'GET'
        });
        const rooms = Array.isArray(data) ? data : (data.rooms || []);
        roomsCache = rooms;
        renderRooms(rooms);
    } catch (err) {
        console.warn('Помилка завантаження кімнат:', err);
        setStatus('Не вдалося завантажити список кімнат: ' + err.message);
    }
}

function joinRoomFromList(roomId, roomName) {
    if (!isLoggedIn()) {
        setError('Спочатку увійдіть у систему.');
        return;
    }

    if (!roomId) return;

    document.getElementById('roomId').value = roomId;
    joinRoom(roomId, roomName);
}

// === Message history ===
async function loadHistory(roomId) {
    // GET /api/chat/history/:roomId
    // -> { messages: [ { sender, text, createdAt, ... } ] }
    try {
        const data = await authFetch(`${CHAT_API_BASE}/history/${encodeURIComponent(roomId)}`, {
            method: 'GET'
        });

        const messages = Array.isArray(data) ? data : (data.messages || []);
        clearChat();

        if (!messages.length) {
            appendSystemMessage('Історія порожня.');
            return;
        }

        messages.forEach(msg => {
            const sender =
                msg.sender ||
                msg.senderEmail ||
                msg.userEmail ||
                'User';

            const text = msg.text || msg.message || '';
            const isMe = sender === currentUserEmail;

            appendChatMessage({ sender, text, isMe });
        });

        appendSystemMessage('Історію завантажено (' + messages.length + ' повідомлень).');
    } catch (err) {
        console.warn('Не вдалося завантажити історію:', err);
        appendSystemMessage('Не вдалося завантажити історію: ' + err.message);
    }
}

// === Work with room (create / join) ===
async function createRoom() {
    setError('');
    if (!isLoggedIn()) {
        setError('Спочатку увійдіть у систему.');
        return;
    }

    const roomName = document.getElementById('roomName').value.trim();
    if (!roomName) {
        setError('Введіть назву кімнати.');
        return;
    }

    try {
        const room = await authFetch(CHAT_API_BASE + '/create', {
            method: 'POST',
            body: JSON.stringify({ roomName })
        });

        const roomId = room._id || room.id || room.roomId;
        if (!roomId) {
            appendSystemMessage('Кімнату створено, але ID не повернуто. Перевірте backend.');
            return;
        }

        currentRoomId = roomId;
        const roomLabel = document.getElementById('currentRoomLabel');
        if (roomLabel) {
            roomLabel.textContent = roomName + ' (' + roomId + ')';
        }

        document.getElementById('roomId').value = roomId;

        joinRoomSocket(roomId);
        await loadHistory(roomId);

        appendSystemMessage('Кімнату "' + roomName + '" створено та приєднано.');

        requestOnlineUsers(roomId);

        loadRooms().catch(() => {});
    } catch (err) {
        setError('Помилка створення кімнати: ' + err.message);
    }
}

function joinRoomFromInput() {
    setError('');
    if (!isLoggedIn()) {
        setError('Спочатку увійдіть у систему.');
        return;
    }

    const roomId = document.getElementById('roomId').value.trim();
    if (!roomId) {
        setError('Введіть ID кімнати.');
        return;
    }

    joinRoom(roomId);
}

function joinRoom(roomId, roomNameFromUI) {
    if (!roomId) return;

    currentRoomId = roomId;
    const label = document.getElementById('currentRoomLabel');
    if (label) {
        const name =
            roomNameFromUI ||
            (roomsCache.find(r => (r._id || r.id || r.roomId) === roomId)?.name) ||
            roomId;
        label.textContent = name + ' (' + roomId + ')';
    }

    clearChat();
    joinRoomSocket(roomId);
    loadHistory(roomId).catch(() => {});
    appendSystemMessage('Ви приєдналися до кімнати ' + roomId);

    renderRooms(roomsCache);

    requestOnlineUsers(roomId);
}

function joinRoomSocket(roomId) {
    socket.emit('joinRoom', roomId);
    setStatus('Підключено до кімнати ' + roomId);
}

// === Online-users ===
function renderOnlineUsers(users) {
    const listEl = document.getElementById('onlineUsersList');
    if (!listEl) return;

    console.log("renderOnlineUsers ", users);

    listEl.innerHTML = '';

    if (!users || users.length === 0) {
        const li = document.createElement('li');
        li.textContent = 'Поки нікого немає';
        li.style.fontSize = '12px';
        li.style.color = '#6b7280';
        listEl.appendChild(li);
        return;
    }

    users.forEach(u => {
        const li = document.createElement('li');
        const email = u.email || u.name || u.username || ('user-' + (u.id || u._id || ''));
        li.textContent = email + (email === currentUserEmail ? ' (ви)' : '');
        listEl.appendChild(li);
    });
}

function requestOnlineUsers(roomId) {
    console.log("roomId ",roomId);
    if (!roomId) return;
    socket.emit('getOnlineUsers', { roomId });

    //socket.on('onlineUsers', (payload) => {
    //console.log("payload ",payload);
    //    if (!payload) return;
    //    if (payload.roomId) return;
    //    renderOnlineUsers(payload.users || []);s
    //});

    console.log("socket.io ",socket.io);
    console.log("socket.id ",socket.id);

    socket.on('onlineUsers', (payload) => {
        // payload: { roomId, users: [{ email, id }, ...] }
        console.log("payload ");
        console.log("payload ",payload);
        if (!payload) return;
        //if (payload.roomId && payload.roomId !== currentRoomId) return;
        renderOnlineUsers(payload.users || []);
    });
}

// === Send Messages ===
async function sendMessage() {
    setError('');

    if (!isLoggedIn()) {
        setError('Спочатку увійдіть у систему.');
        return;
    }

    if (!currentRoomId) {
        setError('Спочатку приєднайтеся до кімнати.');
        return;
    }

    const input = document.getElementById('messageInput');
    const text = input.value.trim();
    if (!text) return;

    const sender = currentUserEmail || 'Me';

    // Send message using WebSocket
    socket.emit('sendMessage', {
        roomId: currentRoomId,
        text,
        sender
    });

    // Показуємо одразу в себе
    appendChatMessage({ sender: 'Я', text, isMe: true });
    input.value = '';

    // Async db save for REST
    try {
        await authFetch(CHAT_API_BASE + '/message', {
            method: 'POST',
            body: JSON.stringify({
                roomId: currentRoomId,
                text
            })
        });
    } catch (err) {
        console.warn('Не вдалося зберегти повідомлення в БД:', err);
        setStatus('Повідомлення відправлено, але не збережено в БД: ' + err.message);
    }
}

// === SOCKET Action ===
socket.on('connect', () => {
    console.log('Connected to WebSocket server');
    setStatus('WebSocket: підключено (' + socket.id + ')');
});

socket.on('connect_error', (error) => {
    console.error('Connection failed:', error);
    setStatus('WebSocket: помилка підключення');
});

socket.on('disconnect', () => {
    console.log('Disconnected from WebSocket server');
    setStatus('WebSocket: відключено');
});

socket.on('onlineUsers', (payload) => {
    // payload: { roomId, users: [{ email, id }, ...] }
    console.log("payload ");
    console.log("payload ",payload);
    if (!payload) return;
    //if (payload.roomId && payload.roomId !== currentRoomId) return;
    renderOnlineUsers(payload.users || []);
});

socket.on('receiveMessage', (message) => {
    console.log('Received message:', message);

    if (message.roomId && currentRoomId && message.roomId !== currentRoomId) {
        return;
    }

    const sender =
        message.sender ||
        message.senderEmail ||
        message.userEmail ||
        'User';
    const text = message.text || message.message || '';

    appendChatMessage({
        sender,
        text,
        isMe: sender === currentUserEmail
    });
});

// === DOM ===
function bindUIEvents() {
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const createRoomBtn = document.getElementById('createRoomBtn');
    const joinRoomBtn = document.getElementById('joinRoomBtn');
    const sendBtn = document.getElementById('sendBtn');
    const refreshRoomsBtn = document.getElementById('refreshRoomsBtn');
    const messageInput = document.getElementById('messageInput');
    const passwordInput = document.getElementById('password');

    if (loginBtn) loginBtn.addEventListener('click', login);
    if (logoutBtn) logoutBtn.addEventListener('click', logout);
    if (createRoomBtn) createRoomBtn.addEventListener('click', createRoom);
    if (joinRoomBtn) joinRoomBtn.addEventListener('click', joinRoomFromInput);
    if (sendBtn) sendBtn.addEventListener('click', sendMessage);
    if (refreshRoomsBtn) refreshRoomsBtn.addEventListener('click', () => {
        loadRooms().catch(() => {});
    });

    if (messageInput) {
        messageInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
    }

    if (passwordInput) {
        passwordInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                login();
            }
        });
    }
}

// === Init ===
window.addEventListener('load', () => {
    bindUIEvents();
    updateUIAuthState();
});
