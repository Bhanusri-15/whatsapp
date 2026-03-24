// ⚠️ DEPRECATED: This file is not used by the React app
// The React app uses real Firebase SDK via src/lib/firebase.ts
// This file is kept for backward compatibility only

console.log('ℹ️ Old auth.js loaded - This is deprecated. Using React Firebase setup instead.');

// Do nothing - let React handle auth
if (typeof window !== 'undefined') {
  window.authInitialized = true;
}

function setupAuthHandlers() {
  const loginForm = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const loginBtn = document.getElementById('loginBtn');
  const signupBtn = document.getElementById('signupBtn');
  const googleBtn = document.getElementById('googleBtn');

  // Google Sign-in handler
  if (googleBtn) {
    googleBtn.addEventListener('click', async () => {
      if (!firebaseReady) {
        alert('Authentication system is loading, please wait...');
        return;
      }
      
      googleBtn.disabled = true;
      const originalText = googleBtn.innerHTML;
      googleBtn.innerHTML = '⏳ Signing in...';

      try {
        const result = await window.mockFirebaseGoogleSignIn();
        const user = result.user || result;
        const idToken = await result.getIdToken();

        // Send to backend
        const response = await fetch('/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            idToken,
            email: user.email,
            uid: user.uid,
            displayName: user.displayName,
            provider: 'google'
          })
        });

        const data = await response.json();
        if (data.status === 'success') {
          window.location.href = data.redirect || '/chat';
        } else {
          alert(data.message || 'Google Sign-In failed');
          googleBtn.disabled = false;
          googleBtn.innerHTML = originalText;
        }
      } catch (error) {
        console.error('Google Sign-In error:', error);
        alert(error.message);
        googleBtn.disabled = false;
        googleBtn.innerHTML = originalText;
      }
    });
  }

  // Login form handler
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      if (!firebaseReady) {
        alert('Authentication system is loading, please wait...');
        return;
      }
      
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;

      loginBtn.disabled = true;
      loginBtn.textContent = 'Logging in...';

      try {
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        const user = userCredential.user || userCredential;
        const idToken = await (userCredential.getIdToken ? userCredential.getIdToken() : Promise.resolve('mock-token'));

        // Send to backend
        const response = await fetch('/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            idToken,
            email: user.email || email,
            uid: user.uid || email,
            displayName: user.displayName || ''
          })
        });

        const data = await response.json();
        if (data.status === 'success') {
          window.location.href = data.redirect || '/chat';
        } else {
          alert(data.message || 'Login failed');
          loginBtn.disabled = false;
          loginBtn.textContent = 'Login';
        }
      } catch (error) {
        console.error('Login error:', error);
        alert(error.message);
        loginBtn.disabled = false;
        loginBtn.textContent = 'Login';
      }
    });
  }

  // Signup form handler
  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      if (!firebaseReady) {
        alert('Authentication system is loading, please wait...');
        return;
      }
      
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      const fullName = document.getElementById('fullName').value;
      const username = document.getElementById('username').value;

      signupBtn.disabled = true;
      signupBtn.textContent = 'Creating Account...';

      try {
        // Create user
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user || userCredential;
        
        // Update profile if available
        if (userCredential.updateProfile) {
          await userCredential.updateProfile({
            displayName: fullName
          });
        } else if (auth.updateProfile) {
          await auth.updateProfile({
            displayName: fullName
          });
        }
        
        const idToken = await (userCredential.getIdToken ? userCredential.getIdToken() : Promise.resolve('mock-token'));

        // Send to backend
        const response = await fetch('/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            idToken,
            email,
            username,
            fullName,
            uid: user.uid || email
          })
        });

        const data = await response.json();
        if (data.status === 'success') {
          alert('Account created successfully! Redirecting to login...');
          window.location.href = '/login';
        } else {
          alert(data.message || 'Signup failed');
          signupBtn.disabled = false;
          signupBtn.textContent = 'Sign Up';
        }
      } catch (error) {
        console.error('Signup error:', error);
        alert(error.message);
        signupBtn.disabled = false;
        signupBtn.textContent = 'Sign Up';
      }
    });
  }
}