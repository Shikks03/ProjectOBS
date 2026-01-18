// Handle login form submission
function handleLogin(event) {
    event.preventDefault();

    // Get input values
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();

    // Clear previous error messages
    clearErrors();

    // Validate inputs
    let isValid = true;

    if (username === '') {
        showError('usernameError', 'Username or email is required');
        isValid = false;
    }

    if (password === '') {
        showError('passwordError', 'Password is required');
        isValid = false;
    }

    if (!isValid) {
        return;
    }

    // Send login request to server
    fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            username,
            password
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Login successful
            const rememberMe = document.getElementById('rememberMe').checked;

            // Store user data in localStorage
            localStorage.setItem('currentUser', JSON.stringify(data.user));

            if (rememberMe) {
                localStorage.setItem('rememberMe', 'true');
                localStorage.setItem('rememberedUsername', username);
            }

            // Redirect to dashboard
            window.location.href = 'dashboard.html';
        } else {
            // Login failed
            showError('loginError', 'Invalid username/email or password. Please try again.');
            document.getElementById('password').value = '';
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showError('loginError', 'Unable to connect to server. Make sure the server is running on port 3000');
    });
}

// Show error message
function showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.style.color = '#e74c3c';
    }
}

// Clear all error messages
function clearErrors() {
    const errors = document.querySelectorAll('.error-message');
    errors.forEach(error => {
        error.textContent = '';
    });
}

// Check if user is already logged in when page loads
window.addEventListener('load', () => {
    const currentUser = localStorage.getItem('currentUser');
    
    // If user is already logged in, redirect to dashboard
    if (currentUser && window.location.pathname.includes('index.html')) {
        window.location.href = 'dashboard.html';
    }

    // Auto-fill username if "Remember me" was checked
    const rememberMe = localStorage.getItem('rememberMe');
    if (rememberMe === 'true') {
        const rememberedUsername = localStorage.getItem('rememberedUsername');
        if (rememberedUsername) {
            document.getElementById('username').value = rememberedUsername;
            document.getElementById('rememberMe').checked = true;
        }
    }
});
