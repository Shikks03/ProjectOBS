// Handle signup form submission
function handleSignup(event) {
    event.preventDefault();

    // Get input values
    const fullName = document.getElementById('fullName').value.trim();
    const username = document.getElementById('signupUsername').value.trim();
    const password = document.getElementById('signupPassword').value.trim();
    const confirmPassword = document.getElementById('confirmPassword').value.trim();

    // Clear previous error messages
    clearErrors();

    // Validate inputs
    let isValid = true;

    if (fullName === '') {
        showError('fullNameError', 'Full name is required');
        isValid = false;
    }

    if (username === '') {
        showError('usernameError', 'Username is required');
        isValid = false;
    } else if (username.length < 3) {
        showError('usernameError', 'Username must be at least 3 characters long');
        isValid = false;
    }

    if (password === '') {
        showError('passwordError', 'Password is required');
        isValid = false;
    } else if (password.length < 6) {
        showError('passwordError', 'Password must be at least 6 characters long');
        isValid = false;
    }

    if (confirmPassword === '') {
        showError('confirmPasswordError', 'Please confirm your password');
        isValid = false;
    } else if (password !== confirmPassword) {
        showError('confirmPasswordError', 'Passwords do not match');
        isValid = false;
    }

    if (!isValid) {
        return;
    }

    // Send registration request to server
    fetch('http://localhost:3000/api/auth/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            fullName,
            username,
            password
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Show success message
            const successMsg = document.getElementById('signupSuccess');
            successMsg.textContent = 'Account created successfully! Redirecting to login...';
            successMsg.style.color = '#27ae60';
            successMsg.style.display = 'block';

            // Redirect to login after 2 seconds
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 2000);
        } else {
            showError('signupError', data.message || 'An error occurred during registration');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showError('signupError', 'Unable to connect to server. Make sure the server is running on port 3000');
    });
}

// Validate email format
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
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
    const successMsg = document.getElementById('signupSuccess');
    if (successMsg) {
        successMsg.textContent = '';
    }
}

// Check if user is already logged in
window.addEventListener('load', () => {
    const currentUser = localStorage.getItem('currentUser');
    
    if (currentUser) {
        // User is already logged in, redirect to dashboard
        window.location.href = 'dashboard.html';
    }
});
