importScripts('config.js');

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fetchMovieInfo") {
    const movieTitle = request.title;
    
    fetch(`${CONFIG.GEMINI_API_URL}?key=${CONFIG.GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `Provide information for the movie or TV show: "${movieTitle}". 
            Format the response as a JSON object with the following keys:
            - imdbRating: the IMDb rating (e.g., "8.5/10")
            - rottenTomatoes: the Rotten Tomatoes score (e.g., "92%")
            - storyLine: a brief 2-3 sentence storyline
            - reviewSummary: a concise summary of critical and audience reviews (3-4 sentences).
            - year: release year
            
            Return ONLY the raw JSON string without any markdown formatting or extra text.`
          }]
        }]
      })
    })
    .then(async response => {
      const data = await response.json();
      
      if (!response.ok) {
        console.error("Gemini API Error Response:", data);
        throw new Error(data.error?.message || `API Error: ${response.status}`);
      }
      
      return data;
    })
    .then(data => {
      try {
        if (!data.candidates || !data.candidates[0]) {
          console.error("No candidates in response:", data);
          // Check if response was blocked by safety filters
          if (data.promptFeedback?.blockReason) {
             throw new Error(`Response blocked: ${data.promptFeedback.blockReason}`);
          }
          throw new Error("No candidates returned from Gemini.");
        }

        const text = data.candidates[0].content.parts[0].text;
        
        // Use regex to find the first '{' and last '}' to extract the JSON object
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsedData = JSON.parse(jsonMatch[0].trim());
          sendResponse({ success: true, data: parsedData });
        } else {
          throw new Error("No JSON found in response from Gemini.");
        }
      } catch (error) {
        console.error("Parsing error:", error);
        sendResponse({ 
          success: false, 
          error: error.message,
          details: "Check the background console for more details."
        });
      }
    })
    .catch(error => {
      console.error("Network/Auth error:", error);
      sendResponse({ 
        success: false, 
        error: error.message,
        details: "Possible issues: Invalid API key, network error, or quota limit."
      });
    });

    return true; // Keep the message channel open for async response
  }
});
