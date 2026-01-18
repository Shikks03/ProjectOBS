// Check if user is logged in when dashboard loads
window.addEventListener('load', () => {
    const currentUser = localStorage.getItem('currentUser');
    
    if (!currentUser) {
        // User is not logged in, redirect to login
        window.location.href = 'index.html';
        return;
    }

    // Parse user data
    const user = JSON.parse(currentUser);
    
    // Update welcome text and sidebar
    document.getElementById('welcomeText').textContent = `Welcome back, ${user.fullName}!`;
    document.getElementById('sidebarUsername').textContent = user.username;
    document.getElementById('userEmail').textContent = user.email;

    // Show admin tab if user is admin
    if (user.isAdmin) {
        document.getElementById('adminNavItem').style.display = 'block';
    }

    // Load bookings from server
    loadBookings(user.id);
    loadTransactions(user.id);
    updateStats();
    loadBooks();
    loadAdminBooks();
    
    // Load cart from localStorage
    loadCart();
    displayCart();
});

// Sample bookings storage
let bookings = [];
let allBooks = [];
let cart = [];
let userTransactions = [];
let selectedCategory = 'All';

// Load cart from localStorage when page loads
function loadCart() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const cartKey = `userCart_${currentUser.id}`;
    const savedCart = localStorage.getItem(cartKey);
    if (savedCart) {
        try {
            cart = JSON.parse(savedCart);
        } catch (error) {
            console.error('Error loading cart:', error);
            cart = [];
        }
    } else {
        cart = [];
    }
}

// Save cart to localStorage
function saveCart() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const cartKey = `userCart_${currentUser.id}`;
    localStorage.setItem(cartKey, JSON.stringify(cart));
}

// Load books from server
function loadBooks() {
    fetch('http://localhost:3000/api/books')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                allBooks = data.books;
                displayBooks(allBooks);
            }
        })
        .catch(error => console.error('Error loading books:', error));
}

// Load bookings from server
function loadBookings(userId) {
    fetch(`http://localhost:3000/api/bookings/${userId}`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                bookings = data.bookings;
                displayBookings();
            }
        })
        .catch(error => console.error('Error loading bookings:', error));
}

// Load transactions from server
function loadTransactions(userId) {
    fetch(`http://localhost:3000/api/transactions/${userId}`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                userTransactions = data.transactions;
                displayOrderHistory();
                updateStats();
            }
        })
        .catch(error => console.error('Error loading transactions:', error));
}

// Display all bookings
function displayBookings() {
    const bookingsContent = document.getElementById('bookingsContent');
    
    if (bookings.length === 0) {
        bookingsContent.innerHTML = '<p style="color: #666; text-align: center; padding: 20px;">No bookings found. <a href="#" onclick="showSection(\'newbooking\')">Create one now</a></p>';
        return;
    }

    let html = '<div style="overflow-x: auto;">';
    html += '<table style="width: 100%; border-collapse: collapse;">';
    html += '<thead><tr style="background: #f5f5f5; border-bottom: 2px solid #ddd;">';
    html += '<th style="padding: 12px; text-align: left; font-weight: 600; color: #333;">Service</th>';
    html += '<th style="padding: 12px; text-align: left; font-weight: 600; color: #333;">Date</th>';
    html += '<th style="padding: 12px; text-align: left; font-weight: 600; color: #333;">Time</th>';
    html += '<th style="padding: 12px; text-align: left; font-weight: 600; color: #333;">Status</th>';
    html += '<th style="padding: 12px; text-align: center; font-weight: 600; color: #333;">Action</th>';
    html += '</tr></thead><tbody>';

    bookings.forEach((booking, index) => {
        const status = getBookingStatus(booking.date);
        const statusColor = status === 'Completed' ? '#27ae60' : status === 'Upcoming' ? '#3498db' : '#95a5a6';
        
        html += '<tr style="border-bottom: 1px solid #ddd;">';
        html += `<td style="padding: 12px; color: #333;">${booking.service}</td>`;
        html += `<td style="padding: 12px; color: #333;">${new Date(booking.date).toLocaleDateString()}</td>`;
        html += `<td style="padding: 12px; color: #333;">${booking.time}</td>`;
        html += `<td style="padding: 12px;"><span style="background: ${statusColor}; color: white; padding: 4px 8px; border-radius: 3px; font-size: 12px; font-weight: 600;">${status}</span></td>`;
        html += `<td style="padding: 12px; text-align: center;"><button onclick="deleteBooking(${index})" style="background: #e74c3c; color: white; border: none; padding: 6px 12px; border-radius: 3px; cursor: pointer; font-size: 12px;">Cancel</button></td>`;
        html += '</tr>';
    });

    html += '</tbody></table></div>';
    bookingsContent.innerHTML = html;
}

// Get booking status
function getBookingStatus(bookingDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const bDate = new Date(bookingDate);
    bDate.setHours(0, 0, 0, 0);
    
    if (bDate < today) {
        return 'Completed';
    } else if (bDate.getTime() === today.getTime()) {
        return 'Today';
    } else {
        return 'Upcoming';
    }
}

// Update dashboard statistics
function updateStats() {
    // Calculate books in cart
    const booksInCartCount = cart.reduce((total, item) => total + item.quantity, 0);
    
    // Calculate completed transactions
    const completedTransactionsCount = userTransactions.length;
    
    // Calculate total books bought
    const totalBooksBought = userTransactions.reduce((total, transaction) => {
        return total + transaction.items.reduce((sum, item) => sum + item.quantity, 0);
    }, 0);

    document.getElementById('booksInCart').textContent = booksInCartCount;
    document.getElementById('completedTransactions').textContent = completedTransactionsCount;
    document.getElementById('booksBought').textContent = totalBooksBought;
}

// Handle create booking
function handleCreateBooking(event) {
    event.preventDefault();

    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const service = document.getElementById('bookingService').value;
    const date = document.getElementById('bookingDate').value;
    const time = document.getElementById('bookingTime').value;
    const notes = document.getElementById('bookingNotes').value;

    if (!service || !date || !time) {
        document.getElementById('bookingError').textContent = 'Please fill in all required fields';
        return;
    }

    // Send booking request to server
    fetch('http://localhost:3000/api/bookings', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            userId: currentUser.id,
            service,
            date,
            time,
            notes
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Reset form
            document.getElementById('bookingForm').reset();
            document.getElementById('bookingError').textContent = '';

            // Show success message
            alert('Booking created successfully!');
            
            // Reload bookings
            loadBookings(currentUser.id);
            updateStats();
            showSection('bookings');
        } else {
            document.getElementById('bookingError').textContent = data.message || 'Error creating booking';
        }
    })
    .catch(error => {
        console.error('Error:', error);
        document.getElementById('bookingError').textContent = 'Unable to connect to server';
    });
}

// Delete booking
function deleteBooking(index) {
    if (confirm('Are you sure you want to cancel this booking?')) {
        const booking = bookings[index];
        
        // Send delete request to server
        fetch(`http://localhost:3000/api/bookings/${booking.id}`, {
            method: 'DELETE'
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                const currentUser = JSON.parse(localStorage.getItem('currentUser'));
                loadBookings(currentUser.id);
                updateStats();
            }
        })
        .catch(error => console.error('Error:', error));
    }
}

// Show/hide sections
function showSection(sectionId) {
    // Hide all sections
    const sections = document.querySelectorAll('.section');
    sections.forEach(section => {
        section.style.display = 'none';
    });

    // Remove active class from all nav items
    const navItems = document.querySelectorAll('.nav-menu a');
    navItems.forEach(item => {
        item.classList.remove('active');
    });

    // Show selected section
    const selectedSection = document.getElementById(sectionId);
    if (selectedSection) {
        selectedSection.style.display = 'block';
    }

    // Add active class to clicked nav item
    event.target.classList.add('active');
}

// Logout function
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        // Clear user data from localStorage
        localStorage.removeItem('currentUser');

        // Redirect to login page
        window.location.href = 'index.html';
    }
}

// BOOKS FUNCTIONS

// Display books
function displayBooks(booksToDisplay) {
    const booksContainer = document.getElementById('booksContainer');
    
    if (booksToDisplay.length === 0) {
        booksContainer.innerHTML = '<p style="color: #666; text-align: center; grid-column: 1/-1;">No books found</p>';
        return;
    }

    let html = '';
    booksToDisplay.forEach(book => {
        html += `
            <div style="background: white; border: 1px solid #ddd; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); transition: transform 0.3s ease, box-shadow 0.3s ease; display: flex; flex-direction: column; height: 100%;">
                <div style="text-align: center; padding: 20px; background: #f9f9f9; font-size: 80px; border-bottom: 1px solid #ddd;">
                    ${book.image}
                </div>
                <div style="padding: 15px; flex: 1; display: flex; flex-direction: column;">
                    <h3 style="color: #2c3e50; margin: 0 0 8px 0; font-size: 18px; line-height: 1.4;">${book.title}</h3>
                    <p style="color: #666; font-size: 13px; margin: 0 0 10px 0;"><strong>Author:</strong> ${book.author}</p>
                    <p style="color: #666; font-size: 13px; margin: 0 0 12px 0; flex: 1;">${book.description}</p>
                    <p style="color: #667eea; font-weight: bold; font-size: 18px; margin: 0 0 12px 0;">₱${book.price.toFixed(2)}</p>
                    <button onclick="addToCart(${book.id}, '${book.title.replace(/'/g, "\\'")}', ${book.price})" class="card-button" style="width: 100%; padding: 10px; border: none; border-radius: 5px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; font-size: 14px; font-weight: 600; cursor: pointer;">Add to Cart</button>
                </div>
            </div>
        `;
    });

    booksContainer.innerHTML = html;
}

// Search books by name or author
function searchBooks() {
    filterBooks();
}

// Filter books by search term and category
function filterBooks() {
    const searchTerm = document.getElementById('bookSearch').value.toLowerCase();
    
    let filtered = allBooks;
    
    // Filter by category
    if (selectedCategory !== 'All') {
        filtered = filtered.filter(book => book.category === selectedCategory);
    }
    
    // Filter by search term
    if (searchTerm !== '') {
        filtered = filtered.filter(book =>
            book.title.toLowerCase().includes(searchTerm) ||
            book.author.toLowerCase().includes(searchTerm)
        );
    }

    displayBooks(filtered);
}

// Filter books by category
function filterByCategory(category) {
    selectedCategory = category;
    
    // Reset all category buttons to default style
    const categoryBtns = document.querySelectorAll('.category-btn');
    categoryBtns.forEach(btn => {
        btn.style.borderColor = '#ddd';
        btn.style.background = 'white';
        btn.style.color = '#333';
    });
    
    // Highlight the selected category button
    categoryBtns.forEach(btn => {
        const btnText = btn.textContent.trim();
        let isMatch = false;
        
        if (category === 'All' && btnText === 'All') {
            isMatch = true;
        } else if (category === 'Classic' && btnText === 'Classic') {
            isMatch = true;
        } else if (category === 'Fantasy' && btnText === 'Fantasy') {
            isMatch = true;
        } else if (category === 'Romance' && btnText === 'Romance') {
            isMatch = true;
        } else if (category === 'Science Fiction' && btnText === 'Sci-Fi') {
            isMatch = true;
        } else if (category === 'Adventure' && btnText === 'Adventure') {
            isMatch = true;
        }
        
        if (isMatch) {
            btn.style.borderColor = '#667eea';
            btn.style.background = '#667eea';
            btn.style.color = 'white';
        }
    });
    
    filterBooks();
}

// Add book to cart
function addToCart(bookId, title, price) {
    // Check if book already in cart
    const existingItem = cart.find(item => item.id === bookId);
    
    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            id: bookId,
            title: title,
            price: price,
            quantity: 1
        });
    }

    saveCart();
    displayCart();
    alert(`"${title}" added to cart!`);
}

// Display shopping cart
function displayCart() {
    const cartContainer = document.getElementById('cartContainer');
    
    if (cart.length === 0) {
        cartContainer.innerHTML = '<p style="color: #666; text-align: center;">Your cart is empty</p>';
        document.getElementById('cartTotal').textContent = '₱0.00 (incl. 18% VAT)';
        return;
    }

    let html = '<div style="max-height: 400px; overflow-y: auto;">';
    let total = 0;

    cart.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        
        html += `
            <div style="border-bottom: 1px solid #ddd; padding: 12px 0; display: flex; justify-content: space-between; align-items: center;">
                <div style="flex: 1;">
                    <p style="color: #2c3e50; margin: 0; font-weight: 600;">${item.title}</p>
                    <p style="color: #666; font-size: 14px; margin: 5px 0;">₱${item.price.toFixed(2)}</p>
                </div>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <div style="display: flex; align-items: center; border: 1px solid #ddd; border-radius: 3px;">
                        <button onclick="decreaseQuantity(${index})" style="background: #f5f5f5; color: #333; border: none; padding: 5px 8px; cursor: pointer; font-weight: bold;">−</button>
                        <span style="padding: 5px 10px; min-width: 30px; text-align: center; color: #2c3e50;">${item.quantity}</span>
                        <button onclick="increaseQuantity(${index})" style="background: #f5f5f5; color: #333; border: none; padding: 5px 8px; cursor: pointer; font-weight: bold;">+</button>
                    </div>
                    <p style="color: #667eea; font-weight: bold; margin: 0; min-width: 60px; text-align: right;">₱${itemTotal.toFixed(2)}</p>
                    <button onclick="removeFromCart(${index})" style="background: #e74c3c; color: white; border: none; padding: 5px 10px; border-radius: 3px; cursor: pointer; font-size: 12px;">Remove</button>
                </div>
            </div>
        `;
    });

    html += '</div>';
    cartContainer.innerHTML = html;
    const totalWithVAT = total * 1.18;
    document.getElementById('cartTotal').textContent = '₱' + totalWithVAT.toFixed(2) + ' (incl. 18% VAT)';
}

// Display order history
function displayOrderHistory() {
    const orderHistoryContainer = document.getElementById('orderHistoryContainer');
    
    if (userTransactions.length === 0) {
        orderHistoryContainer.innerHTML = '<p style="color: #666; text-align: center;">No orders yet</p>';
        return;
    }

    let html = '';
    
    // Display transactions in reverse order (newest first)
    userTransactions.slice().reverse().forEach((transaction) => {
        const orderDate = new Date(transaction.date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
        const orderTime = new Date(transaction.date).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        const itemsCount = transaction.items.reduce((sum, item) => sum + item.quantity, 0);
        
        html += `
            <div style="border-bottom: 1px solid #ddd; padding: 12px; margin-bottom: 10px; background: white; border-radius: 5px;">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 8px;">
                    <div>
                        <p style="color: #2c3e50; margin: 0; font-weight: 600; font-size: 14px;">Order #${transaction.id}</p>
                        <p style="color: #666; font-size: 12px; margin: 4px 0;">📅 ${orderDate} at ${orderTime}</p>
                    </div>
                    <p style="color: #667eea; font-weight: bold; margin: 0;">₱${transaction.total.toFixed(2)}</p>
                </div>
                <p style="color: #666; font-size: 12px; margin: 6px 0;">📦 ${itemsCount} book(s)</p>
                <p style="color: #666; font-size: 12px; margin: 4px 0;">💳 Payment: ${transaction.paymentMethod}</p>
                <p style="color: #666; font-size: 12px; margin: 4px 0; word-break: break-word;">📍 ${transaction.deliveryAddress}</p>
                <details style="margin-top: 8px; cursor: pointer;">
                    <summary style="color: #667eea; font-size: 12px; font-weight: 600; cursor: pointer;">View Items</summary>
                    <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid #eee;">
                        ${transaction.items.map(item => `
                            <p style="color: #666; font-size: 12px; margin: 4px 0;">• ${item.title} x${item.quantity} - ₱${(item.price * item.quantity).toFixed(2)}</p>
                        `).join('')}
                    </div>
                </details>
            </div>
        `;
    });

    orderHistoryContainer.innerHTML = html;
}

// Increase item quantity
function increaseQuantity(index) {
    if (index >= 0 && index < cart.length) {
        cart[index].quantity++;
        saveCart();
        displayCart();
    }
}

// Decrease item quantity
function decreaseQuantity(index) {
    if (index >= 0 && index < cart.length) {
        if (cart[index].quantity > 1) {
            cart[index].quantity--;
        } else {
            removeFromCart(index);
            return;
        }
        saveCart();
        displayCart();
    }
}

// Remove item from cart
function removeFromCart(index) {
    cart.splice(index, 1);
    saveCart();
    displayCart();
}

// Checkout
function checkout() {
    if (cart.length === 0) {
        alert('Your cart is empty!');
        return;
    }

    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const vat = subtotal * 0.18;
    const total = subtotal + vat;
    
    // Store subtotal and total for use in submitCheckout
    document.getElementById('checkoutSubtotal').textContent = subtotal.toFixed(2);
    document.getElementById('checkoutVAT').textContent = vat.toFixed(2);
    document.getElementById('checkoutTotal').textContent = total.toFixed(2);
    document.getElementById('checkoutModal').style.display = 'flex';
}

// Close checkout modal
function closeCheckoutModal() {
    document.getElementById('checkoutModal').style.display = 'none';
}

// Submit checkout form
function submitCheckout(event) {
    event.preventDefault();

    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const deliveryAddress = document.getElementById('deliveryAddress').value;
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const vat = subtotal * 0.18;
    const total = subtotal + vat;
    
    // Save transaction to server
    fetch('http://localhost:3000/api/transactions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            userId: currentUser.id,
            items: cart.map(item => ({
                id: item.id,
                title: item.title,
                price: item.price,
                quantity: item.quantity
            })),
            subtotal: subtotal,
            vat: vat,
            total: total,
            deliveryAddress: deliveryAddress,
            paymentMethod: paymentMethod
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert(`Order placed successfully!\nSubtotal: ₱${subtotal.toFixed(2)}\nVAT (18%): ₱${vat.toFixed(2)}\nTotal: ₱${total.toFixed(2)}\nDelivery Address: ${deliveryAddress}\nPayment Method: ${paymentMethod}\n\nThank you for your purchase!`);
            
            // Clear form
            document.getElementById('checkoutForm').reset();
            closeCheckoutModal();
            
            // Clear cart
            cart = [];
            saveCart();
            displayCart();
            
            // Reload transactions and update stats
            loadTransactions(currentUser.id);
        } else {
            alert('Error saving transaction: ' + (data.message || 'Unknown error'));
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Unable to connect to server');
    });
}

// ADMIN FUNCTIONS

// Load admin books table
function loadAdminBooks() {
    fetch('http://localhost:3000/api/books')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                displayAdminBooks(data.books);
            }
        })
        .catch(error => console.error('Error loading books:', error));
}

// Display admin books table
function displayAdminBooks(books) {
    const adminBooksTable = document.getElementById('adminBooksTable');
    
    if (books.length === 0) {
        adminBooksTable.innerHTML = '<tr><td colspan="6" style="padding: 20px; text-align: center; color: #666;">No books found</td></tr>';
        return;
    }

    let html = '';
    books.forEach(book => {
        html += `
            <tr style="border-bottom: 1px solid #ddd;">
                <td style="padding: 12px; color: #333;">${book.id}</td>
                <td style="padding: 12px; color: #333;">${book.title}</td>
                <td style="padding: 12px; color: #333;">${book.author}</td>
                <td style="padding: 12px; color: #333;">₱${book.price}</td>
                <td style="padding: 12px; color: #333;">${book.category}</td>
                <td style="padding: 12px; text-align: center;">
                    <button onclick="editBook(${book.id})" style="background: #3498db; color: white; border: none; padding: 6px 12px; border-radius: 3px; cursor: pointer; font-size: 12px; margin-right: 5px;">Edit</button>
                    <button onclick="deleteBook(${book.id})" style="background: #e74c3c; color: white; border: none; padding: 6px 12px; border-radius: 3px; cursor: pointer; font-size: 12px;">Delete</button>
                </td>
            </tr>
        `;
    });

    adminBooksTable.innerHTML = html;
}

// Open add book modal
function openAddBookModal() {
    document.getElementById('bookId').value = '';
    document.getElementById('bookModalTitle').textContent = 'Add New Book';
    document.getElementById('bookForm').reset();
    document.getElementById('bookModal').style.display = 'flex';
}

// Close book modal
function closeBookModal() {
    document.getElementById('bookModal').style.display = 'none';
}

// Edit book
function editBook(bookId) {
    fetch('http://localhost:3000/api/books')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                const book = data.books.find(b => b.id === bookId);
                if (book) {
                    document.getElementById('bookId').value = book.id;
                    document.getElementById('bookTitle').value = book.title;
                    document.getElementById('bookAuthor').value = book.author;
                    document.getElementById('bookPrice').value = book.price;
                    document.getElementById('bookCategory').value = book.category;
                    document.getElementById('bookDescription').value = book.description;
                    document.getElementById('bookImage').value = book.image;
                    document.getElementById('bookModalTitle').textContent = 'Edit Book';
                    document.getElementById('bookModal').style.display = 'flex';
                }
            }
        })
        .catch(error => console.error('Error loading book:', error));
}

// Submit book form
function submitBookForm(event) {
    event.preventDefault();

    const bookId = document.getElementById('bookId').value;
    const title = document.getElementById('bookTitle').value;
    const author = document.getElementById('bookAuthor').value;
    const price = parseInt(document.getElementById('bookPrice').value);
    const category = document.getElementById('bookCategory').value;
    const description = document.getElementById('bookDescription').value;
    const image = document.getElementById('bookImage').value;

    const method = bookId ? 'PUT' : 'POST';
    const url = bookId ? `http://localhost:3000/api/books/${bookId}` : 'http://localhost:3000/api/books';

    fetch(url, {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            title,
            author,
            price,
            category,
            description,
            image
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert(bookId ? 'Book updated successfully!' : 'Book added successfully!');
            closeBookModal();
            loadAdminBooks();
            loadBooks();
            displayBooks(allBooks);
        } else {
            alert('Error: ' + (data.message || 'Unknown error'));
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Unable to connect to server');
    });
}

// Delete book
function deleteBook(bookId) {
    if (confirm('Are you sure you want to delete this book?')) {
        fetch(`http://localhost:3000/api/books/${bookId}`, {
            method: 'DELETE'
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                alert('Book deleted successfully!');
                loadAdminBooks();
                loadBooks();
                displayBooks(allBooks);
            } else {
                alert('Error: ' + (data.message || 'Unknown error'));
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('Unable to connect to server');
        });
    }
}