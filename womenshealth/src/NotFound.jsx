import React from "react";
import { Link } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
// import "./NotFound.css"; 
export default function NotFound() {
  return (
    <main className="homepage">
      <div className="homepage-container">
        <Navbar />
        
        <header className="page-section-header" style={{ padding: "6rem 2rem", textAlign: "center" }}>
          <span className="hero-tagline" style={{ color: "#e91e63", fontWeight: "bold", fontSize: "1.2rem" }}>
            Error 404
          </span>
          <h1 className="homepage-hero-title" style={{ marginTop: "0.5rem" }}>
            Page Not Found
          </h1>
          <p className="homepage-hero-description" style={{ maxWidth: "500px", margin: "1rem auto 2rem" }}>
            The reproductive health route or clinical asset configuration page you are looking for does not exist or has been securely relocated.
          </p>
          <Link to="/home" className="hero-btn-primary" style={{ display: "inline-block", padding: "0.8rem 2rem" }}>
            Return to Dashboard
          </Link>
        </header>

        <Footer />
      </div>
    </main>
  );
}
