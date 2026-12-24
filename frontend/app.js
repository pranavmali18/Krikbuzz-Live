const API_BASE = (import.meta.env.VITE_API_URL || '')
    .trim()
    .replace(/\/+$/, '');

const WS_BASE = API_BASE
    ? API_BASE.replace(/^http/, 'ws')
    : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`;

const $ = id => document.getElementById(id);

let seq = 0;
let last;
let token = localStorage.getItem('token') || '';
let socket;

const entries = new Map();

// Notification message
function notice(t) {
    $('notice').textContent = t;

    setTimeout(() => {
        if ($('notice').textContent === t) {
            $('notice').textContent = '';
        }
    }, 5000);
}

// API connection
async function api(path, body) {
    const r = await fetch(API_BASE + '/api/' + path, {
        method: body ? 'POST' : 'GET',
        headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + token
        },
        ...(body ? {
            body: JSON.stringify(body)
        } : {})
    });

    let d;

    try {
        d = await r.json();
    } catch {
        throw Error(
            'Backend unavailable or invalid response. Check API URL and server status.'
        );
    }

    if (!r.ok) {
        throw Error(d.error || 'Request failed');
    }

    return d;
}

// Create UI entry
function entry(parent, text, prepend = false) {
    const e = document.createElement('div');

    e.className = 'entry';
    e.textContent = text;

    prepend ? parent.prepend(e) : parent.append(e);

    return e;
}

// Prediction target
function target() {
    return {
        innings: last?.ended
            ? last.innings + 1
            : last?.innings || 1,

        over: last?.ended
            ? 0
            : (last ? last.over + 1 : 0)
    };
}

// Leaderboard
function leaders(a) {
    $('leaders').replaceChildren();

    if (!a.length) {
        $('leaders').textContent = 'No predictions yet.';
    }

    a.forEach((x, i) => {
        entry(
            $('leaders'),
            `${i + 1}. ${x.name} — ${x.points} pts`
        );
    });
}

// Live ball and scoreboard
function ball(b) {
    if (b.seq <= seq) return;

    if (seq === 0) {
        $('feed').replaceChildren();
    }

    seq = b.seq;
    last = b;

    localStorage.setItem(
        'lastScore',
        JSON.stringify(b)
    );

    $('score').textContent =
        `IND ${b.total}/${b.wickets}`;

    $('detail').textContent =
        `Innings ${b.innings} · ${b.overs} overs · RR ${b.runRate}`;

    $('target').textContent =
        `Innings ${target().innings}, over ${target().over + 1}`;

    entries.set(
        b.seq,
        entry(
            $('feed'),
            `${b.over}.${b.ball} · ${b.commentary}${b.commentarySource === 'gemini' ? ' [AI]' : ''}`,
            true
        )
    );

    entries.get(b.seq).dataset.delivery =
        `${b.over}.${b.ball}`;

    while ($('feed').children.length > 100) {
        $('feed').lastChild.remove();
        entries.delete(b.seq - 100);
    }
}

// WebSocket connection
function connect() {
    socket = new WebSocket(
        `${WS_BASE}/ws?matchId=demo&since=${seq}`
    );

    socket.onopen = () => {
        $('connection').textContent = '● Connected';

        api('matches/demo/leaderboard')
            .then(leaders)
            .catch(() => {});
    };

    socket.onmessage = e => {
        const m = JSON.parse(e.data);

        if (m.type === 'ball') {
            ball(m);
        }

        if (m.type === 'summary') {
            showSummary(m);
        }

        if (
            m.type === 'commentary' &&
            entries.has(m.seq)
        ) {
            entries.get(m.seq).textContent =
                `${entries.get(m.seq).dataset.delivery} · ${m.text} [AI]`;
        }

        if (m.type === 'leaderboard') {
            leaders(m.entries);
        }

        if (m.type === 'chat') {
            entry(
                $('chat'),
                `${m.name}: ${m.text}`
            );
        }
    };

    socket.onclose = () => {
        $('connection').textContent = 'Reconnecting…';

        setTimeout(connect, 1000);
    };
}

connect();

// Load chat history
api('matches/demo/chat')
    .then(a => {
        a.forEach(m => {
            entry(
                $('chat'),
                `${m.name}: ${m.text}`
            );
        });
    })
    .catch(() => {});

// Predictions
document.querySelectorAll('[data-b]').forEach(b => {
    b.onclick = async () => {
        try {
            await api('matches/demo/predictions', {
                ...target(),
                bucket: b.dataset.b
            });

            notice('Prediction saved');

        } catch (e) {
            notice(e.message);
        }
    };
});

// Account status
function showAccount(user) {
    $('account-status').textContent = user
        ? `Signed in as ${user.name} (${user.role})`
        : 'Not signed in';

    $('account').hidden = !!user;
    $('logout').hidden = !user;
}

// Clear authentication
function clearAccount() {
    token = '';

    localStorage.removeItem('token');

    showAccount(null);
}

// Restore login session
if (token) {
    api('auth/me')
        .then(d => showAccount(d.user))
        .catch(e => {
            clearAccount();

            $('auth-message').textContent =
                e.message;
        });
} else {
    showAccount(null);
}

// Login and registration
$('account').onsubmit = async e => {
    e.preventDefault();

    const form = e.target;

    const action =
        e.submitter?.value || 'login';

    const data = Object.fromEntries(
        new FormData(form)
    );

    const msg = $('auth-message');

    if (
        action === 'signup' &&
        (!data.name.trim() || data.password.length < 8)
    ) {
        msg.textContent =
            'Enter your name and a password of at least 8 characters.';

        return;
    }

    const buttons =
        form.querySelectorAll('button');

    buttons.forEach(b => b.disabled = true);

    msg.textContent = 'Please wait…';

    try {
        const d = await api(
            'auth/' + action,
            data
        );

        token = d.token;

        localStorage.setItem('token', token);

        showAccount(d.user);

        form.reset();

        msg.textContent = action === 'signup'
            ? 'Account created successfully.'
            : 'Login successful.';

    } catch (e) {
        msg.textContent = e.message;

    } finally {
        buttons.forEach(b => b.disabled = false);
    }
};

// Logout
$('logout').onclick = () => {
    clearAccount();

    $('auth-message').textContent =
        'Logged out.';
};

// Ask the Match
$('ask').onsubmit = async e => {
    e.preventDefault();

    $('answer').textContent = 'Thinking…';

    try {
        const result = await api(
            'matches/demo/ask',
            Object.fromEntries(
                new FormData(e.target)
            )
        );

        $('answer').textContent = result.answer;

    } catch (e) {
        $('answer').textContent = e.message;
    }
};

// Fan chat
$('send').onsubmit = async e => {
    e.preventDefault();

    try {
        await api(
            'matches/demo/chat',
            Object.fromEntries(
                new FormData(e.target)
            )
        );

        e.target.reset();

    } catch (e) {
        notice(e.message);
    }
};

// AI innings summary
function showSummary(d) {
    if (!d) return;

    $('summary').replaceChildren();

    entry(
        $('summary'),
        `Innings ${d.innings} · ${d.source === 'gemini' ? 'AI' : 'Match facts'}`
    );

    d.highlights.forEach(x => {
        entry($('summary'), x);
    });
}

api('matches/demo/summary')
    .then(showSummary)
    .catch(() => {});

// Offline cached scorecard
try {
    const saved = JSON.parse(
        localStorage.getItem('lastScore')
    );

    if (saved && !last) {
        $('score').textContent =
            `IND ${saved.total}/${saved.wickets}`;

        $('detail').textContent =
            `Cached score · Innings ${saved.innings} · ${saved.overs} overs · RR ${saved.runRate}`;
    }
} catch {}

// Voice Ask the Match
const Speech =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

$('voice').onclick = () => {
    if (!Speech) {
        return notice(
            'Voice recognition is not supported in this browser.'
        );
    }

    const recognition = new Speech();

    recognition.lang = 'en-IN';

    recognition.onresult = e => {
        $('ask').elements.question.value =
            e.results[0][0].transcript;

        $('ask').requestSubmit();
    };

    recognition.onerror = e => {
        notice('Voice recognition: ' + e.error);
    };

    try {
        recognition.start();

    } catch (e) {
        notice(e.message);
    }
};

// PWA service worker
if ('serviceWorker' in navigator) {
    navigator.serviceWorker
        .register('/sw.js')
        .catch(console.warn);
}

// Wicket push notifications
$('push').onclick = async () => {
    try {
        if (!token) {
            throw Error('Sign in first');
        }

        if (
            !('serviceWorker' in navigator) ||
            !('PushManager' in window)
        ) {
            throw Error(
                'Push requires a supported secure browser'
            );
        }

        const { key } = await api('push/key');

        if (!key) {
            throw Error(
                'Server push keys not configured'
            );
        }

        if (
            await Notification.requestPermission()
            !== 'granted'
        ) {
            throw Error(
                'Notification permission denied'
            );
        }

        const reg =
            await navigator.serviceWorker.ready;

        const raw = atob(
            key
                .replace(/-/g, '+')
                .replace(/_/g, '/')
                .padEnd(
                    Math.ceil(key.length / 4) * 4,
                    '='
                )
        );

        const subscription =
            await reg.pushManager.getSubscription() ||
            await reg.pushManager.subscribe({
                userVisibleOnly: true,

                applicationServerKey:
                    Uint8Array.from(
                        raw,
                        c => c.charCodeAt(0)
                    )
            });

        await api(
            'push/subscribe',
            subscription.toJSON()
        );

        notice('Wicket notifications enabled');

    } catch (e) {
        notice(e.message);
    }
};
