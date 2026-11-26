import { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';

import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp
} from 'firebase/firestore';

import { auth, db } from './firebase';

export default function App() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [room, setRoom] = useState('general');
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) {
      setMessages([]);
      return;
    }

    const q = query(
      collection(db, 'rooms', room, 'messages'),
      orderBy('createdAt')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setMessages(
          snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data()
          }))
        );
        setError('');
      },
      (err) => {
        setError(err.message);
      }
    );

    return unsubscribe;
  }, [user, room]);

  async function authAction(create) {
    setError('');

    try {
      if (create) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function send() {
    if (!message.trim() || !user) return;

    try {
      await addDoc(collection(db, 'rooms', room, 'messages'), {
        text: message.trim(),
        senderId: user.uid,
        senderEmail: user.email,
        createdAt: serverTimestamp()
      });

      setMessage('');
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return <main><h2>Loading Cloud Chat...</h2></main>;
  }

  return (
    <main>
      <h1>☁️ Cloud Chat</h1>
      <p className="muted">Real-time room chat powered by Firebase Firestore.</p>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      {!user ? (
        <>
          <input
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button onClick={() => authAction(false)}>Login</button>
          <button className="secondary" onClick={() => authAction(true)}>
            Sign up
          </button>
        </>
      ) : (
        <>
          <div className="row">
            <span>{user.email}</span>

            <button className="secondary" onClick={() => signOut(auth)}>
              Logout
            </button>

            <label>
              Room{' '}
              <select
                value={room}
                onChange={(e) => setRoom(e.target.value)}
              >
                <option value="general">general</option>
                <option value="project">project</option>
                <option value="random">random</option>
              </select>
            </label>
          </div>

          <div
            style={{
              height: 380,
              overflowY: 'auto',
              background: '#f8fafc',
              padding: 12,
              borderRadius: 10
            }}
          >
            {messages.map((m) => (
              <div className="item" key={m.id}>
                <b>{m.senderEmail || 'Member'}</b>
                <p>{m.text}</p>
              </div>
            ))}
          </div>

          <div className="row">
            <input
              style={{ flex: 1 }}
              placeholder="Type a message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') send();
              }}
            />

            <button onClick={send}>Send</button>
          </div>
        </>
      )}
    </main>
  );
}