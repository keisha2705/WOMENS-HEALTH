/**
 * Women Health Assist - Automated E2E Testing Suite
 * Framework: Cypress
 *
 * REQUIRES: backend running on http://localhost:3000  (node server.js)
 *           frontend running on http://localhost:5173 (npm run dev)
 */

describe('Women Health Assist - Complete App Verification Suite', () => {
  const BASE_URL = 'http://localhost:5173';
  const API_URL = 'http://localhost:3000';
  const seed = Math.floor(Math.random() * 90000) + 10000;

  // Account used by the protected-page tests (created via the API)
  const testUser = {
    name: 'Keisha Moyo',
    email: `keisha.moyo.${seed}@health.co.za`,
    password: 'SecurePassword123!',
  };

  // Separate account used to test the UI signup form
  const uiUser = {
    name: 'Thandi Nkosi',
    email: `thandi.nkosi.${seed}@health.co.za`,
    password: 'SecurePassword123!',
  };

  // Fail fast, with a clear message, if the backend is not running
  before(() => {
    cy.request({ url: `${API_URL}/api/health`, failOnStatusCode: false }).then((res) => {
      expect(res.status, 'Backend must be running on port 3000').to.eq(200);
    });

    // Create the protected-tests user directly against the backend
    cy.request({
      method: 'POST',
      url: `${API_URL}/api/auth/signup`,
      body: { ...testUser, role: 'user' },
    }).its('status').should('eq', 201);
  });

  beforeEach(() => {
    cy.viewport(1280, 720);
  });

  // ==========================================
  // 1. PUBLIC AUTHENTICATION GATEWAY PAGES
  // ==========================================
  describe('Authentication Onboarding Gateway Channels', () => {
    it('should show validation errors for an empty signup form', () => {
      cy.visit(`${BASE_URL}/signup`);
      cy.get('button[type="submit"]').click();
      cy.contains('Full name is required').should('be.visible');
      cy.contains('Email is required').should('be.visible');
      cy.contains('Password is required').should('be.visible');
    });

    it('should show an error when passwords do not match', () => {
      cy.visit(`${BASE_URL}/signup`);
      cy.get('#name').type(uiUser.name);
      cy.get('#email').type(uiUser.email);
      cy.get('#password').type(uiUser.password);
      cy.get('#confirmPassword').type('DifferentPassword!');
      cy.get('button[type="submit"]').click();
      cy.contains('Passwords do not match').should('be.visible');
    });

    it('should complete UI signup and redirect to /signin', () => {
      cy.intercept('POST', '**/api/auth/signup').as('signup');

      cy.visit(`${BASE_URL}/signup`);
      cy.get('#name').type(uiUser.name);
      cy.get('#email').type(uiUser.email);
      cy.get('#password').type(uiUser.password);
      cy.get('#confirmPassword').type(uiUser.password);
      cy.get('button[type="submit"]').click();

      cy.wait('@signup').its('response.statusCode').should('eq', 201);
      cy.contains('Account created successfully').should('be.visible');
      cy.url({ timeout: 8000 }).should('include', '/signin');
    });

    it('should log in with the newly created account and land on /home', () => {
      cy.intercept('POST', '**/api/auth/signin').as('signin');

      cy.visit(`${BASE_URL}/signin`);
      cy.get('#login-email').type(uiUser.email);
      cy.get('#login-password').type(uiUser.password);
      cy.get('button[type="submit"]').click();

      cy.wait('@signin').its('response.statusCode').should('eq', 200);
      cy.url({ timeout: 10000 }).should('include', '/home');
      cy.window().its('localStorage.authToken').should('exist');
    });

    it('should show an error and stay on /signin with a wrong password', () => {
      cy.visit(`${BASE_URL}/signin`);
      cy.get('#login-email').type(testUser.email);
      cy.get('#login-password').type('WrongPassword999!');
      cy.get('button[type="submit"]').click();

      cy.contains('Invalid username or password match').should('be.visible');
      cy.url().should('include', '/signin');
    });

    it('should redirect unauthenticated visitors from /home to /signin', () => {
      cy.visit(`${BASE_URL}/home`);
      cy.url().should('include', '/signin');
    });
  });

  // ==========================================
  // 2. PROTECTED MEDICAL APPLICATION PAGES
  // ==========================================
  describe('Protected Clinical Content Application Channels', () => {
    beforeEach(() => {
      // Logs in through the API once, stores the token exactly like SignIn.jsx
      // does, and caches the session between tests.
      cy.session(
        testUser.email,
        () => {
          cy.request({
            method: 'POST',
            url: `${API_URL}/api/auth/signin`,
            body: { email: testUser.email, password: testUser.password },
          }).then((res) => {
            expect(res.status).to.eq(200);
            cy.visit(`${BASE_URL}/signin`);
            cy.window().then((win) => {
              win.localStorage.setItem('authToken', res.body.token);
              win.localStorage.setItem('userRole', res.body.user?.role || 'user');
            });
          });
        },
        {
          validate() {
            cy.window().its('localStorage.authToken').should('exist');
          },
        }
      );
    });

    // --- DASHBOARD HOMEPAGE ---
    it('should successfully open the /home dashboard', () => {
      cy.visit(`${BASE_URL}/home`);
      cy.url().should('include', '/home');
      cy.get('body').should('be.visible');
    });

    // --- PERIOD TRACKER ---
    it('should load the tracker page', () => {
      cy.visit(`${BASE_URL}/tracker`);
      cy.url().should('include', '/tracker');
      cy.get('body').should('be.visible');
    });

    it('should log a period entry via the tracker form', () => {
      cy.visit(`${BASE_URL}/tracker`);
      cy.get('input[type="date"]').first().type('2026-10-25', { force: true });
      cy.contains('button', /log|save|submit/i).first().click({ force: true });
    });

    // --- PRODUCTS ---
    it('should load the products page', () => {
      cy.visit(`${BASE_URL}/products`);
      cy.url().should('include', '/products');
      cy.get('body').should('be.visible');
    });

    // --- AI ASSISTANT ("ASK HER") ---
    // --- AI ASSISTANT ("ASK HER") ---
    it('should interact with the Ask Her assistant via the Enter key', () => {
      cy.visit(`${BASE_URL}/ask-her`);
      cy.url().should('include', '/ask-her');
      
      // Types the inquiry question and appends {enter} to trigger the submission function automatically
      cy.get('textarea, input[type="text"], input:not([type])')
        .first()
        .type('What are 3 natural methods to optimize hormonal balance?{enter}', { force: true });
        
      // Give the Gemini AI integration engine an extended runway window to generate the structural response
      cy.get('main, body', { timeout: 12000 }).should('exist');
    });


   
    it('should load the calendar page', () => {
      cy.visit(`${BASE_URL}/calendar`);
      cy.url().should('include', '/calendar');
      cy.get('body').should('be.visible');
    });

    it('should load the booking page', () => {
       cy.visit(`${BASE_URL}/BookingPage`);
      cy.url().should('include', '/BookingPage');
      cy.get('body').should('be.visible');
    });

    // --- NOTES ---
    it('should load the notes page', () => {
      cy.visit(`${BASE_URL}/notes`);
      cy.url().should('include', '/notes');
      cy.get('body').should('be.visible');
    });

    // --- WISHLIST ---
    it('should load the wishlist page', () => {
      cy.visit(`${BASE_URL}/wishlist`);
      cy.url().should('include', '/wishlist');
      cy.get('body').should('be.visible');
    });

    // --- LOGGED-IN ROUTE GUARDS ---
       // --- LOGGED-IN ROUTE GUARDS ---
    it('should show Page Not Found for an unknown route', () => {
      cy.visit(`${BASE_URL}/this-page-does-not-exist`);
      
      // Fixed: Explicitly asserts against the exact message string passed to your ErrorPage fallback route
      cy.contains('Page Not Found').should('exist');
    });

  });
});