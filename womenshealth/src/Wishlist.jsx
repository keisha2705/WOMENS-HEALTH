import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { PRODUCT_CATALOG } from "./products";
import { apiUrl } from "./api";
import { useNotify } from "./notifications.jsx";

const IMG_FALLBACK = "/WhImages/wh30.jpg";
const handleImgError = (e) => {
  if (e.currentTarget.src.endsWith(IMG_FALLBACK)) return;
  e.currentTarget.src = IMG_FALLBACK;
};
import Navbar from "./Navbar";
import Footer from "./Footer";
import "./Wishlist.css";

// Read the offline cache safely; corrupt JSON should never crash the page.
function readLocalWishlist() {
  try {
    const parsed = JSON.parse(localStorage.getItem("userWishlist"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function Wishlist() {
  const notify = useNotify();
  const [wishlistItems, setWishlistItems] = useState([]);
  const [notesState, setNotesState] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function fetchWishlist() {
      const storedToken = localStorage.getItem("authToken");

      if (!storedToken) {
        setLoading(false);
        return;
      }

      // Safety structural barrier: Force clear the loading view if the connection stalls out
      const timeoutId = setTimeout(() => {
        if (isMounted) {
          console.warn(
            "Database response exceeded safety limits. Reverting to local storage tracking.",
          );
          const savedWishlist = readLocalWishlist();
          setWishlistItems(savedWishlist);
          setLoading(false);
        }
      }, 5000); // 5-second automatic fallback execution guard

      try {
        const res = await fetch(apiUrl('/api/wishlist'), {
          method: "GET",
          headers: {
            Authorization: `Basic ${storedToken}`,
            "Content-Type": "application/json",
          },
        });

        clearTimeout(timeoutId);

        if (res.ok && isMounted) {
          const dbProductIds = await res.json();
          if (Array.isArray(dbProductIds)) {
            const cleanDbIds = dbProductIds.map((id) => String(id).trim());
            const matchedProducts = PRODUCT_CATALOG.filter((catalogItem) => {
              const catalogId = String(
                catalogItem.id || catalogItem._id || "",
              ).trim();
              return cleanDbIds.includes(catalogId);
            });

            // A reachable backend is the source of truth, even when the
            // wishlist is empty. Do not fall back to stale local data.
            setWishlistItems(matchedProducts);
            setLoading(false);
            return;
          }
        }

        // Backend reachable but unexpected payload, or non-OK response:
        // fall back to locally cached wishlist entries.
        if (isMounted) {
          const savedWishlist = readLocalWishlist();
          setWishlistItems(savedWishlist);
        }
      } catch (err) {
        console.error(
          "MongoDB fetch check failure recovery mode activated:",
          err,
        );
        clearTimeout(timeoutId);
        if (isMounted) {
          const savedWishlist = readLocalWishlist();
          setWishlistItems(savedWishlist);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchWishlist();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleRemoveFromWishlist = async (productId) => {
    const storedToken = localStorage.getItem("authToken");
    try {
      const res = await fetch(apiUrl('/api/wishlist/remove'), {
        method: "DELETE",
        headers: {
          Authorization: `Basic ${storedToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ productId: productId }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to remove item.");
      }

      setWishlistItems((prev) =>
        prev.filter((item) => (item.id || item._id) !== productId),
      );

      // Keep the offline cache consistent with the removal
      try {
        const cached = readLocalWishlist().filter(
          (item) => String(item.id || item._id || "") !== String(productId),
        );
        localStorage.setItem("userWishlist", JSON.stringify(cached));
      } catch {
        /* ignore cache sync errors */
      }

      notify(
        data.message ||
          "Product successfully removed from your database wishlist.",
        { type: "success" },
      );
    } catch (err) {
      console.error(err);
      notify(err.message || "Failed to remove item.", { type: "error" });
    }
  };

  const handleSaveNotes = async (productId) => {
    const storedToken = localStorage.getItem("authToken");
    const userNotes = notesState[productId] || "";

    try {
      const res = await fetch(apiUrl('/api/wishlist/notes'), {
          method: "PUT",
          headers: {
            Authorization: `Basic ${storedToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            productId: productId,
            userNotes: userNotes,
          }),
        },
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to update notes.");
      }

      notify(data.message || "Wishlist shopping notes updated successfully.", { type: "success" });
    } catch (err) {
      console.error(err);
      notify(err.message || "Failed to update notes.", { type: "error" });
    }
  };

  const handleNotesTextChange = (productId, text) => {
    setNotesState((prev) => ({
      ...prev,
      [productId]: text,
    }));
  };

  if (loading) {
    return (
      <div
        className="homepage"
        style={{ padding: "4rem", textAlign: "center" }}
      >
        Reading your secure saved wishlist configurations...
      </div>
    );
  }

  return (
    <main className="homepage">
      <div className="homepage-container">
        <Navbar />

        <header className="page-section-header">
          <span className="hero-tagline">Your Saved Preferences</span>
          <h1 className="homepage-hero-title">My Product Wishlist</h1>
          <p className="homepage-hero-description">
            Objective configurations synced securely to your medical cluster
            database. Edit inline clinic consultation notes directly underneath
            your selections.
          </p>
        </header>

        {wishlistItems.length === 0 ? (
          <div className="empty-wishlist-view">
            <div className="empty-wishlist-icon"></div>
            <h3>Your wishlist is empty</h3>
            <p>
              You haven't saved any health products to your curation hub yet.
            </p>
            <Link to="/products" className="hero-btn-primary">
              Browse Health Catalog
            </Link>
          </div>
        ) : (
          <>
            <div className="wishlist-toolbar">
              <span className="wishlist-counter-text">
                <strong>{wishlistItems.length}</strong> saved products
              </span>
            </div>

            <div className="wishlist-items-stack">
              {wishlistItems.map((product) => {
                const dbId = product._id || product.id;
                const displayName =
                  product.name || product.label || "Unnamed Product";
                const displayDesc =
                  product.description ||
                  product.desc ||
                  "No description text uploaded.";
                const displayPrice =
                  product.priceNote ||
                  product.saPricing ||
                  "Price on consultation";
                const displayImage =
                  product.image || product.imgSrc || "/WhImages/wh30.jpg";

                return (
                  <div
                    key={dbId}
                    className="wishlist-item-card backend-card-height"
                  >
                    <div className="wishlist-item-image-box">
                      <img src={displayImage} alt={displayName} onError={handleImgError} />
                    </div>

                    <div className="wishlist-item-details-box">
                      <div className="wishlist-item-header-meta">
                        <span className="product-category-tag">
                          {product.category || "Health Care"}
                        </span>
                        <h3 className="wishlist-item-title">{displayName}</h3>
                        <span className="wishlist-item-price-tag">
                          {displayPrice}
                        </span>
                        <p
                          className="wishlist-item-snippet"
                          style={{ marginTop: "0.5rem" }}
                        >
                          {displayDesc}
                        </p>
                      </div>

                      <div className="wishlist-notes-inline-box">
                        <label htmlFor={`notes-${dbId}`}>
                          Gynaecologist Discussion Notes:
                        </label>
                        <div className="notes-input-action-wrapper">
                          <input
                            id={`notes-${dbId}`}
                            type="text"
                            placeholder="Add custom symptoms or notes for your doctor checking this product..."
                            value={notesState[dbId] || ""}
                            onChange={(e) =>
                              handleNotesTextChange(dbId, e.target.value)
                            }
                            className="wishlist-notes-input"
                          />
                          <button
                            type="button"
                            className="save-notes-inline-btn"
                            onClick={() => handleSaveNotes(dbId)}
                          >
                            Save Notes
                          </button>
                        </div>
                      </div>

                      <div className="wishlist-item-actions-row">
                        <div className="wishlist-buttons-group">
                          <Link
                            to="/products"
                            className="view-product-anchor-link"
                          >
                            View Deep-Dive Analysis →
                          </Link>

                          <button
                            type="button"
                            className="remove-wishlist-item-btn"
                            onClick={() => handleRemoveFromWishlist(dbId)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
      <Footer />
    </main>
  );
}
