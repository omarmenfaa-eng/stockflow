const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key-change-this';
const JWT_EXPIRES_IN = '7d';

// Benutzer registrieren
const register = async (req, res) => {
  const { username, email, password, role = 'customer' } = req.body;

  // Validierung
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Alle Felder sind erforderlich' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Passwort muss mindestens 6 Zeichen lang sein' });
  }

  try {
    // Prüfen ob Benutzer bereits existiert
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR username = $2',
      [email, username]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'E-Mail oder Benutzername bereits vergeben' });
    }

    // Rolle-ID abrufen
    const roleResult = await pool.query(
      'SELECT id FROM roles WHERE name = $1',
      [role]
    );
    
    let roleId = 3; // Default: customer
    if (roleResult.rows.length > 0) {
      roleId = roleResult.rows[0].id;
    }

    // Passwort hashen
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Benutzer speichern
    const result = await pool.query(
      `INSERT INTO users (username, email, password_hash, role_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, username, email, role_id`,
      [username, email, passwordHash, roleId]
    );

    const newUser = result.rows[0];

    // JWT Token generieren
    const token = jwt.sign(
      { 
        id: newUser.id, 
        username: newUser.username, 
        email: newUser.email,
        role: role 
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.status(201).json({
      success: true,
      message: 'Benutzer erfolgreich registriert',
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        role: role
      },
      token
    });

  } catch (error) {
    console.error('REGISTER ERROR:', error);
    res.status(500).json({ error: 'Fehler bei der Registrierung' });
  }
};

// Benutzer einloggen
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'E-Mail und Passwort sind erforderlich' });
  }

  try {
    // Benutzer mit Rolle abrufen
    const result = await pool.query(
      `SELECT u.id, u.username, u.email, u.password_hash, r.name as role
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.email = $1 AND u.is_active = true`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Ungültige Anmeldedaten' });
    }

    const user = result.rows[0];

    // Passwort prüfen
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Ungültige Anmeldedaten' });
    }

    // Last Login aktualisieren
    await pool.query(
      'UPDATE users SET last_login = NOW() WHERE id = $1',
      [user.id]
    );

    // JWT Token generieren
    const token = jwt.sign(
      { 
        id: user.id, 
        username: user.username, 
        email: user.email,
        role: user.role 
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    res.json({
      success: true,
      message: 'Erfolgreich eingeloggt',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      },
      token
    });

  } catch (error) {
    console.error('LOGIN ERROR:', error);
    res.status(500).json({ error: 'Fehler beim Login' });
  }
};

// Eigenes Profil abrufen
const getProfile = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.username, u.email, u.created_at, u.last_login, r.name as role
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Benutzer nicht gefunden' });
    }

    res.json(result.rows[0]);

  } catch (error) {
    console.error('PROFILE ERROR:', error);
    res.status(500).json({ error: 'Fehler beim Abrufen des Profils' });
  }
};

// Alle Benutzer abrufen (nur für Admin)
const getAllUsers = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.username, u.email, u.is_active, u.created_at, u.last_login, r.name as role
       FROM users u
       JOIN roles r ON u.role_id = r.id
       ORDER BY u.id`
    );
    res.json(result.rows);
  } catch (error) {
    console.error('GET USERS ERROR:', error);
    res.status(500).json({ error: 'Fehler beim Abrufen der Benutzer' });
  }
};

module.exports = { register, login, getProfile, getAllUsers };