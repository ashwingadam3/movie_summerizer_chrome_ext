let selectionBubble = null;
let infoPopup = null;

// Function to handle text selection
function handleSelection() {
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();

    // Remove existing bubble if search is empty or selection changed
    if (!selectedText || selectedText.length < 2) {
        removeBubble();
        return;
    }

    // Don't show if we are already showing the popup
    if (infoPopup) return;

    createBubble(selection, selectedText);
}

function createBubble(selection, selectedText) {
    removeBubble();

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    selectionBubble = document.createElement('div');
    selectionBubble.id = 'gemini-movie-bubble';
    selectionBubble.innerHTML = `
        <span style="font-size: 16px;">✨</span>
        <span style="font-size: 13px; font-weight: 600;">Movie Info</span>
    `;

    // Position the bubble above the selection
    selectionBubble.style.left = `${rect.left + (rect.width / 2) - 50 + window.scrollX}px`;
    selectionBubble.style.top = `${rect.top - 40 + window.scrollY}px`;

    document.body.appendChild(selectionBubble);

    selectionBubble.addEventListener('click', (e) => {
        e.stopPropagation();
        showPopup(selectedText, rect);
        removeBubble();
    });
}

function removeBubble() {
    if (selectionBubble) {
        selectionBubble.remove();
        selectionBubble = null;
    }
}

function showPopup(title, rect) {
    if (infoPopup) infoPopup.remove();

    infoPopup = document.createElement('div');
    infoPopup.id = 'gemini-movie-popup';
    
    // Position popup near selection
    infoPopup.style.left = `${Math.min(window.innerWidth - 380, Math.max(20, rect.left + window.scrollX))}px`;
    infoPopup.style.top = `${rect.bottom + 10 + window.scrollY}px`;

    infoPopup.innerHTML = `
        <div class="gemini-close">✕</div>
        <div class="gemini-loading">
            <div class="gemini-spinner"></div>
            <div style="font-size: 14px; opacity: 0.7;">Asking Gemini about "${title}"...</div>
        </div>
    `;

    document.body.appendChild(infoPopup);

    // Close button logic
    infoPopup.querySelector('.gemini-close').onclick = () => {
        infoPopup.remove();
        infoPopup = null;
    };

    // Fetch data from background
    chrome.runtime.sendMessage({ action: "fetchMovieInfo", title: title }, (response) => {
        if (response && response.success) {
            renderPopupData(response.data);
        } else {
            const errorMessage = response ? response.error : "Unknown error";
            const errorDetails = response && response.details ? response.details : "";
            infoPopup.innerHTML = `
                <div class="gemini-close">✕</div>
                <div style="padding: 24px; text-align: center;">
                    <p style="color: #ff4d4d; font-weight: 600; margin-bottom: 8px;">Failed to get info for "${title}"</p>
                    <p style="font-size: 13px; color: rgba(255,255,255,0.7); margin-bottom: 12px;">${errorMessage}</p>
                    <p style="font-size: 11px; color: rgba(255,255,255,0.5); font-family: monospace;">${errorDetails.substring(0, 100)}...</p>
                    <div style="margin-top: 16px; font-size: 12px; color: #aaa;">
                        Check your API key in <code>config.js</code> or try again.
                    </div>
                </div>
            `;
        }
    });
}

function renderPopupData(data) {
    if (!infoPopup) return;

    infoPopup.innerHTML = `
        <div class="gemini-close">✕</div>
        <div class="gemini-title">${data.year ? `${data.title || ''} (${data.year})` : (data.title || 'Movie Info')}</div>
        <div class="gemini-meta">Movie / TV Show</div>
        
        <div class="gemini-ratings">
            <div class="gemini-rating-badge gemini-imdb">
                <span style="font-size: 12px;">IMDb</span> ${data.imdbRating || 'N/A'}
            </div>
            <div class="gemini-rating-badge gemini-rt">
                <span style="font-size: 12px;">🍅</span> ${data.rottenTomatoes || 'N/A'}
            </div>
        </div>

        <div class="gemini-section-title">Storyline</div>
        <div class="gemini-content">${data.storyLine || 'No storyline available.'}</div>

        <div class="gemini-section-title">Review Summary</div>
        <div class="gemini-content" style="margin-bottom: 0;">${data.reviewSummary || 'No review summary available.'}</div>
    `;

    // Re-bind close button
    infoPopup.querySelector('.gemini-close').onclick = () => {
        infoPopup.remove();
        infoPopup = null;
    };
}

// Global listeners
document.addEventListener('mouseup', (e) => {
    // Small delay to allow selection to finalize
    setTimeout(handleSelection, 10);
});

// Remove popup when clicking outside
document.addEventListener('mousedown', (e) => {
    if (infoPopup && !infoPopup.contains(e.target)) {
        infoPopup.remove();
        infoPopup = null;
    }
});
