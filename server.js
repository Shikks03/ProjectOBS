const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));

// Data file paths
const usersFile = path.join(__dirname, 'data', 'users.json');
const bookingsFile = path.join(__dirname, 'data', 'bookings.json');
const booksFile = path.join(__dirname, 'data', 'books.json');
const transactionsFile = path.join(__dirname, 'data', 'transactions.json');

// Helper functions to read and write JSON files
function readUsers() {
    try {
        const data = fs.readFileSync(usersFile, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading users:', error);
        return [];
    }
}

function writeUsers(users) {
    try {
        fs.writeFileSync(usersFile, JSON.stringify(users, null, 2), 'utf8');
        return true;
    } catch (error) {
        console.error('Error writing users:', error);
        return false;
    }
}

function readBookings() {
    try {
        const data = fs.readFileSync(bookingsFile, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading bookings:', error);
        return [];
    }
}

function writeBookings(bookings) {
    try {
        fs.writeFileSync(bookingsFile, JSON.stringify(bookings, null, 2), 'utf8');
        return true;
    } catch (error) {
        console.error('Error writing bookings:', error);
        return false;
    }
}

function readBooks() {
    try {
        const data = fs.readFileSync(booksFile, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading books:', error);
        return [];
    }
}

function writeBooks(books) {
    try {
        fs.writeFileSync(booksFile, JSON.stringify(books, null, 2), 'utf8');
        return true;
    } catch (error) {
        console.error('Error writing books:', error);
        return false;
    }
}

function readTransactions() {
    try {
        const data = fs.readFileSync(transactionsFile, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading transactions:', error);
        return [];
    }
}

function writeTransactions(transactions) {
    try {
        fs.writeFileSync(transactionsFile, JSON.stringify(transactions, null, 2), 'utf8');
        return true;
    } catch (error) {
        console.error('Error writing transactions:', error);
        return false;
    }
}

// AUTH ROUTES

// Register new user
app.post('/api/auth/register', (req, res) => {
    const { fullName, username, password } = req.body;

    // Validation
    if (!fullName || !username || !password) {
        return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    if (username.length < 3) {
        return res.status(400).json({ success: false, message: 'Username must be at least 3 characters' });
    }

    if (password.length < 6) {
        return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const users = readUsers();

    // Check if username exists
    if (users.some(u => u.username === username)) {
        return res.status(400).json({ success: false, message: 'Username already exists' });
    }

    // Generate email from full name
    const email = fullName.toLowerCase().replace(/\s+/g, '.') + '@OBS.com';

    // Create new user
    const newUser = {
        id: Date.now(),
        fullName,
        email,
        username,
        password, // In production, this should be hashed
        isAdmin: false,
        createdAt: new Date().toISOString()
    };

    users.push(newUser);
    if (writeUsers(users)) {
        res.json({ success: true, message: 'User registered successfully' });
    } else {
        res.status(500).json({ success: false, message: 'Error saving user' });
    }
});

// Login user
app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Username/Email and password required' });
    }

    const users = readUsers();
    // Check for both username and email (case-insensitive)
    const user = users.find(u => 
        (u.username.toLowerCase() === username.toLowerCase() || u.email.toLowerCase() === username.toLowerCase()) 
        && u.password === password
    );

    if (user) {
        const userData = {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            username: user.username,
            isAdmin: user.isAdmin || false,
            loginTime: new Date().toISOString()
        };
        res.json({ success: true, user: userData });
    } else {
        res.status(401).json({ success: false, message: 'Invalid username/email or password' });
    }
});

// BOOKING ROUTES

// Get all bookings for a user
app.get('/api/bookings/:userId', (req, res) => {
    const { userId } = req.params;
    const bookings = readBookings();
    const userBookings = bookings.filter(b => b.userId == userId);
    res.json({ success: true, bookings: userBookings });
});

// Create new booking
app.post('/api/bookings', (req, res) => {
    const { userId, service, date, time, notes } = req.body;

    if (!userId || !service || !date || !time) {
        return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    const bookings = readBookings();
    const newBooking = {
        id: Date.now(),
        userId,
        service,
        date,
        time,
        notes,
        createdAt: new Date().toISOString()
    };

    bookings.push(newBooking);
    if (writeBookings(bookings)) {
        res.json({ success: true, booking: newBooking });
    } else {
        res.status(500).json({ success: false, message: 'Error creating booking' });
    }
});

// Delete booking
app.delete('/api/bookings/:bookingId', (req, res) => {
    const { bookingId } = req.params;
    let bookings = readBookings();
    const originalLength = bookings.length;
    bookings = bookings.filter(b => b.id != bookingId);

    if (bookings.length < originalLength) {
        if (writeBookings(bookings)) {
            res.json({ success: true, message: 'Booking deleted' });
        } else {
            res.status(500).json({ success: false, message: 'Error deleting booking' });
        }
    } else {
        res.status(404).json({ success: false, message: 'Booking not found' });
    }
});

// BOOKS ROUTES

// Get all books
app.get('/api/books', (req, res) => {
    const books = readBooks();
    res.json({ success: true, books: books });
});

// Add new book
app.post('/api/books', (req, res) => {
    const { title, author, price, category, description, image } = req.body;

    if (!title || !author || !price || !category || !description || !image) {
        return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    const books = readBooks();
    const newBook = {
        id: books.length > 0 ? Math.max(...books.map(b => b.id)) + 1 : 1,
        title,
        author,
        price,
        category,
        description,
        image
    };

    books.push(newBook);
    if (writeBooks(books)) {
        res.json({ success: true, book: newBook });
    } else {
        res.status(500).json({ success: false, message: 'Error saving book' });
    }
});

// Update book
app.put('/api/books/:bookId', (req, res) => {
    const { bookId } = req.params;
    const { title, author, price, category, description, image } = req.body;

    if (!title || !author || !price || !category || !description || !image) {
        return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    const books = readBooks();
    const bookIndex = books.findIndex(b => b.id == bookId);

    if (bookIndex === -1) {
        return res.status(404).json({ success: false, message: 'Book not found' });
    }

    books[bookIndex] = {
        id: parseInt(bookId),
        title,
        author,
        price,
        category,
        description,
        image
    };

    if (writeBooks(books)) {
        res.json({ success: true, book: books[bookIndex] });
    } else {
        res.status(500).json({ success: false, message: 'Error updating book' });
    }
});

// Delete book
app.delete('/api/books/:bookId', (req, res) => {
    const { bookId } = req.params;
    let books = readBooks();
    const originalLength = books.length;
    books = books.filter(b => b.id != bookId);

    if (books.length < originalLength) {
        if (writeBooks(books)) {
            res.json({ success: true, message: 'Book deleted' });
        } else {
            res.status(500).json({ success: false, message: 'Error deleting book' });
        }
    } else {
        res.status(404).json({ success: false, message: 'Book not found' });
    }
});

// TRANSACTIONS ROUTES

// Get all transactions for a user
app.get('/api/transactions/:userId', (req, res) => {
    const { userId } = req.params;
    const transactions = readTransactions();
    const userTransactions = transactions.filter(t => t.userId == userId);
    res.json({ success: true, transactions: userTransactions });
});

// Create new transaction
app.post('/api/transactions', (req, res) => {
    const { userId, items, total } = req.body;

    if (!userId || !items || items.length === 0 || total === undefined) {
        return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    const transactions = readTransactions();
    const newTransaction = {
        id: Date.now(),
        userId,
        date: new Date().toISOString(),
        items,
        total,
        createdAt: new Date().toISOString()
    };

    transactions.push(newTransaction);
    if (writeTransactions(transactions)) {
        res.json({ success: true, transaction: newTransaction });
    } else {
        res.status(500).json({ success: false, message: 'Error saving transaction' });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'Server is running' });
});

app.listen(PORT, () => {
    console.log(`Booking System server running at http://localhost:${PORT}`);
});
