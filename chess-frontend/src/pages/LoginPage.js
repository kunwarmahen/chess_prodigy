import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function LoginPage({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = isRegister ? "/register" : "/login";
      const body = isRegister
        ? { username, email, password }
        : { email, password };

      const response = await fetch(
        `http://localhost:3000/api/auth${endpoint}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to authenticate");
        return;
      }

      onLogin(data.accessToken);
      navigate("/");
    } catch (error) {
      setError("Network error. Make sure backend is running on port 3000");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      }}
    >
      <div
        style={{
          background: "white",
          padding: "3rem",
          borderRadius: "12px",
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
          width: "100%",
          maxWidth: "420px",
        }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div
            style={{
              fontSize: "3rem",
              marginBottom: "1rem",
            }}
          >
            ♟️
          </div>
          <h1
            style={{
              color: "#2c3e50",
              margin: "0 0 0.5rem 0",
              fontSize: "1.8rem",
              fontWeight: "bold",
            }}
          >
            Chess Learning
          </h1>
          <p
            style={{
              color: "#7f8c8d",
              margin: 0,
              fontSize: "0.95rem",
            }}
          >
            Master the game with AI guidance
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
          }}
        >
          {isRegister && (
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "0.5rem",
                  color: "#2c3e50",
                  fontWeight: "500",
                  fontSize: "0.9rem",
                }}
              >
                Username
              </label>
              <input
                type="text"
                placeholder="Choose a username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required={isRegister}
                style={{
                  width: "100%",
                  padding: "0.75rem 1rem",
                  border: "2px solid #ecf0f1",
                  borderRadius: "6px",
                  fontSize: "1rem",
                  transition: "border-color 0.3s",
                  boxSizing: "border-box",
                  outline: "none",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#667eea")}
                onBlur={(e) => (e.target.style.borderColor = "#ecf0f1")}
              />
            </div>
          )}

          <div>
            <label
              style={{
                display: "block",
                marginBottom: "0.5rem",
                color: "#2c3e50",
                fontWeight: "500",
                fontSize: "0.9rem",
              }}
            >
              Email
            </label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                width: "100%",
                padding: "0.75rem 1rem",
                border: "2px solid #ecf0f1",
                borderRadius: "6px",
                fontSize: "1rem",
                transition: "border-color 0.3s",
                boxSizing: "border-box",
                outline: "none",
              }}
              onFocus={(e) => (e.target.style.borderColor = "#667eea")}
              onBlur={(e) => (e.target.style.borderColor = "#ecf0f1")}
            />
          </div>

          <div>
            <label
              style={{
                display: "block",
                marginBottom: "0.5rem",
                color: "#2c3e50",
                fontWeight: "500",
                fontSize: "0.9rem",
              }}
            >
              Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                width: "100%",
                padding: "0.75rem 1rem",
                border: "2px solid #ecf0f1",
                borderRadius: "6px",
                fontSize: "1rem",
                transition: "border-color 0.3s",
                boxSizing: "border-box",
                outline: "none",
              }}
              onFocus={(e) => (e.target.style.borderColor = "#667eea")}
              onBlur={(e) => (e.target.style.borderColor = "#ecf0f1")}
            />
          </div>

          {error && (
            <div
              style={{
                background: "#fee",
                color: "#c33",
                padding: "0.75rem 1rem",
                borderRadius: "6px",
                fontSize: "0.9rem",
                border: "1px solid #fcc",
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "0.9rem 1.5rem",
              background: loading ? "#95a5a6" : "#667eea",
              color: "white",
              border: "none",
              borderRadius: "6px",
              fontSize: "1rem",
              fontWeight: "bold",
              cursor: loading ? "not-allowed" : "pointer",
              transition: "all 0.3s",
              marginTop: "0.5rem",
            }}
            onMouseEnter={(e) =>
              !loading && (e.target.style.background = "#5568d3")
            }
            onMouseLeave={(e) =>
              !loading && (e.target.style.background = "#667eea")
            }
          >
            {loading
              ? "⏳ Loading..."
              : isRegister
              ? "📝 Register"
              : "🔓 Login"}
          </button>
        </form>

        {/* Toggle Auth */}
        <div
          style={{
            textAlign: "center",
            marginTop: "2rem",
            paddingTop: "2rem",
            borderTop: "1px solid #ecf0f1",
          }}
        >
          <p
            style={{
              color: "#7f8c8d",
              margin: 0,
              marginBottom: "0.75rem",
            }}
          >
            {isRegister ? "✓ Have an account?" : "✗ New here?"}
          </p>
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setError("");
              setEmail("");
              setPassword("");
              setUsername("");
            }}
            style={{
              background: "none",
              border: "none",
              color: "#667eea",
              cursor: "pointer",
              fontSize: "0.95rem",
              fontWeight: "bold",
              textDecoration: "none",
              transition: "color 0.3s",
            }}
            onMouseEnter={(e) => (e.target.style.color = "#5568d3")}
            onMouseLeave={(e) => (e.target.style.color = "#667eea")}
          >
            {isRegister ? "← Back to Login" : "Create Account →"}
          </button>
        </div>

        {/* Footer */}
        <div
          style={{
            textAlign: "center",
            marginTop: "2rem",
            paddingTop: "1rem",
            borderTop: "1px solid #ecf0f1",
            color: "#95a5a6",
            fontSize: "0.85rem",
          }}
        >
          <p style={{ margin: 0 }}>Learn chess with AI-powered suggestions</p>
        </div>
      </div>
    </div>
  );
}
