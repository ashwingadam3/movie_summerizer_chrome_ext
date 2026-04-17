const CONFIG = {
  GEMINI_API_KEY: "",
  GEMINI_API_URL: "https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent"
};

// If running in Node/CommonJS (for build tools)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONFIG;
}
