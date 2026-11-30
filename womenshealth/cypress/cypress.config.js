import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
     specPattern: 'all_pages.cy.js',
    supportFile: false,
    screenshotOnRunFailure: true,
  },
});
