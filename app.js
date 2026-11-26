/**
 * app.js - Main Application Logic for GetDrives Ride Tracking Prototype
 * 
 * Loads mock trip data via loadTrip() function and populates all dynamic fields.
 * Handles states: live, pickup, ended, and error fallback.
 */

import { renderMap, recenterMap } from './map.js';

/**
 * Loads trip data from the data/ directory based on the state param.
 * Can be swapped with an API fetch call in production.
 * @param {string} state - 'live' | 'pickup' | 'ended'
 * @returns {Promise<Object>} Trip data object
 */
export async function loadTrip(state) {
  // Validate state
  if (!state || !['live', 'pickup', 'ended'].includes(state)) {
    throw new Error(`Invalid state: "${state}". Supported states: live, pickup, ended`);
  }

  const response = await fetch(`data/${encodeURIComponent(state)}.json`);
  if (!response.ok) {
    throw new Error(`Failed to load data for state: ${state} (Status ${response.status})`);
  }

  return await response.json();
}

/**
 * Main application initialization
 */
async function initApp() {
  const loadingView = document.getElementById('loading-view');
  const errorView = document.getElementById('error-view');
  const tripContent = document.getElementById('trip-content');

  // Parse state from URL query parameter ?state=...
  const urlParams = new URLSearchParams(window.location.search);
  const stateParam = urlParams.get('state');

  // If no state parameter is provided or invalid, show friendly error / demo screen
  if (!stateParam || !['live', 'pickup', 'ended'].includes(stateParam.toLowerCase())) {
    showErrorScreen('This link isn\'t valid', 'This ride share link may have expired or is incomplete. You can test the tracking prototype with the demo links below:');
    return;
  }

  const activeState = stateParam.toLowerCase();

  try {
    const tripData = await loadTrip(activeState);
    renderTrip(tripData);

    // Show trip content, hide loading & error
    loadingView.classList.add('hidden');
    errorView.classList.add('hidden');
    tripContent.classList.remove('hidden');
  } catch (err) {
    console.error('Error loading trip:', err);
    showErrorScreen('This link isn\'t valid', 'Unable to retrieve ride details at this time. Please check your link or choose a demo state below.');
  }
}

/**
 * Shows the friendly error screen
 */
function showErrorScreen(title, desc) {
  const loadingView = document.getElementById('loading-view');
  const errorView = document.getElementById('error-view');
  const tripContent = document.getElementById('trip-content');
  const errorTitleEl = document.getElementById('error-title');
  const errorDescEl = document.getElementById('error-desc');

  if (errorTitleEl) errorTitleEl.textContent = title;
  if (errorDescEl) errorDescEl.textContent = desc;

  loadingView.classList.add('hidden');
  tripContent.classList.add('hidden');
  errorView.classList.remove('hidden');
}

/**
 * Renders all dynamic data onto the page
 * @param {Object} data - Trip data JSON
 */
function renderTrip(data) {
  const {
    state,
    statusPill,
    destinationTag,
    rider,
    eyebrow,
    headline,
    updatedAt,
    subtitle,
    metrics,
    route,
    driver,
    actions,
    share,
    expiredNotice,
    promo,
    map: mapData
  } = data;

  // 1. Status Pill (Map Top Right)
  const statusPillEl = document.getElementById('status-pill');
  const statusTextEl = document.getElementById('status-text');
  if (statusPill && statusPillEl && statusTextEl) {
    statusTextEl.textContent = statusPill.text || 'Live';
    statusPillEl.className = `floating-pill status-pill ${statusPill.type === 'ended' ? 'is-ended' : 'is-live'}`;
  }

  // 2. Destination Tag on Map
  const mapDestTagEl = document.getElementById('map-destination-tag');
  const mapDestTextEl = document.getElementById('map-destination-tag-text');
  if (destinationTag && mapDestTagEl && mapDestTextEl) {
    mapDestTextEl.textContent = destinationTag;
    mapDestTagEl.classList.remove('hidden');
  } else if (mapDestTagEl) {
    mapDestTagEl.classList.add('hidden');
  }

  // 3. Render SVG Map
  const mapContainer = document.getElementById('map-canvas-container');
  if (mapContainer && mapData) {
    renderMap(mapContainer, mapData, state);
  }

  // Re-centre button interaction
  const recenterBtn = document.getElementById('btn-recenter');
  if (recenterBtn) {
    recenterBtn.onclick = () => recenterMap(mapContainer);
  }

  // 4. Eyebrow & Ended Check Badge
  const eyebrowEl = document.getElementById('rider-eyebrow');
  const endedCheckBadgeEl = document.getElementById('ended-check-badge');
  if (eyebrowEl) {
    eyebrowEl.textContent = eyebrow || (rider?.name ? `${rider.name.toUpperCase()}'S TRIP` : "RIDER'S TRIP");
  }
  if (endedCheckBadgeEl) {
    if (state === 'ended') {
      endedCheckBadgeEl.classList.remove('hidden');
    } else {
      endedCheckBadgeEl.classList.add('hidden');
    }
  }

  // 5. Headline & Subtitle / Updated At
  const headlineEl = document.getElementById('trip-headline');
  const liveIndicatorEl = document.getElementById('trip-live-indicator');
  const updatedTextEl = document.getElementById('trip-updated-text');
  const subtitleEl = document.getElementById('trip-subtitle');

  if (headlineEl) headlineEl.textContent = headline || '';

  if (state === 'ended') {
    if (liveIndicatorEl) liveIndicatorEl.classList.add('hidden');
    if (subtitleEl) {
      subtitleEl.textContent = subtitle || '';
      subtitleEl.classList.remove('hidden');
    }
  } else {
    if (subtitleEl) subtitleEl.classList.add('hidden');
    if (liveIndicatorEl) {
      liveIndicatorEl.classList.remove('hidden');
      if (updatedTextEl) {
        updatedTextEl.textContent = `Live, updated at ${updatedAt || 'just now'}`;
      }
    }
  }

  // 6. Metric Tiles
  renderMetricTile('metric-left-tile', 'metric-left-label', 'metric-left-value', 'metric-left-subtext', metrics?.left);
  renderMetricTile('metric-right-tile', 'metric-right-label', 'metric-right-value', 'metric-right-subtext', metrics?.right);

  // 7. Route Card
  const fromLabelEl = document.getElementById('route-from-label');
  const fromAddrEl = document.getElementById('route-from-address');
  const toLabelEl = document.getElementById('route-to-label');
  const toAddrEl = document.getElementById('route-to-address');
  const destDotEl = document.getElementById('route-dest-dot');
  const progressTrackEl = document.getElementById('progress-bar-track');
  const progressFillEl = document.getElementById('progress-bar-fill');
  const progressCaptionEl = document.getElementById('progress-bar-caption');

  if (route) {
    if (fromLabelEl) fromLabelEl.textContent = route.fromLabel || 'From';
    if (fromAddrEl) fromAddrEl.textContent = route.fromAddress || '';
    if (toLabelEl) toLabelEl.textContent = route.toLabel || 'To';
    if (toAddrEl) toAddrEl.textContent = route.toAddress || '';

    // Destination dot styling
    if (destDotEl) {
      if (route.isComplete) {
        destDotEl.classList.add('is-complete');
      } else {
        destDotEl.classList.remove('is-complete');
      }
    }

    // Progress bar
    const percent = Math.min(100, Math.max(0, route.progressPercent || 0));
    if (progressTrackEl) {
      progressTrackEl.setAttribute('aria-valuenow', percent);
    }
    if (progressFillEl) {
      progressFillEl.style.width = `${percent}%`;
      if (route.isComplete) {
        progressFillEl.classList.add('is-complete');
      } else {
        progressFillEl.classList.remove('is-complete');
      }
    }
    if (progressCaptionEl) {
      progressCaptionEl.textContent = route.progressNote || '';
      if (route.isComplete) {
        progressCaptionEl.classList.add('is-complete');
      } else {
        progressCaptionEl.classList.remove('is-complete');
      }
    }
  }

  // 8. Driver Card (Only shown if driver object exists, hidden on ended state)
  const driverCardEl = document.getElementById('driver-card');
  if (driver && driverCardEl) {
    driverCardEl.classList.remove('hidden');

    const cardEyebrowEl = document.getElementById('driver-card-eyebrow');
    const avatarEl = document.getElementById('driver-avatar');
    const nameEl = document.getElementById('driver-name');
    const verifiedEl = document.getElementById('driver-verified-text');
    const plateRegionEl = document.getElementById('plate-region');
    const plateNumberEl = document.getElementById('plate-number');
    const vehicleModelEl = document.getElementById('vehicle-model');
    const photosNoteEl = document.getElementById('vehicle-photos-note');

    if (cardEyebrowEl) cardEyebrowEl.textContent = driver.cardEyebrow || 'RIDING WITH';
    if (avatarEl) avatarEl.textContent = driver.initial || (driver.name ? driver.name.charAt(0) : 'D');
    if (nameEl) nameEl.textContent = driver.name || '';
    if (verifiedEl) verifiedEl.textContent = driver.verifiedText || 'Verified GetDrives driver';
    if (plateRegionEl) plateRegionEl.textContent = driver.plate?.region || 'LAGOS';
    if (plateNumberEl) plateNumberEl.textContent = driver.plate?.number || '';
    if (vehicleModelEl) vehicleModelEl.textContent = driver.vehicle || '';
    if (photosNoteEl) photosNoteEl.textContent = driver.photosNote || 'Vehicle photos the driver added to GetDrives';
  } else if (driverCardEl) {
    driverCardEl.classList.add('hidden');
  }

  // 9. Actions (Emergency button)
  const actionsSectionEl = document.getElementById('trip-actions-section');
  if (actions && actionsSectionEl) {
    actionsSectionEl.classList.remove('hidden');

    const emergencyBtn = document.getElementById('btn-emergency');
    const emergencyTextEl = document.getElementById('btn-emergency-text');
    const disclaimerEl = document.getElementById('action-disclaimer');

    if (emergencyTextEl) emergencyTextEl.textContent = actions.emergencyText || 'Emergency 112';
    if (disclaimerEl) disclaimerEl.textContent = actions.emergencyDisclaimer || '';

    if (emergencyBtn) {
      emergencyBtn.onclick = () => {
        window.location.href = `tel:${actions.emergencyNumber || '112'}`;
      };
    }
  } else if (actionsSectionEl) {
    actionsSectionEl.classList.add('hidden');
  }

  // 10. Share Card
  const shareCardEl = document.getElementById('share-card');
  const copyBtn = document.getElementById('btn-copy-link');
  const copyBtnText = document.getElementById('copy-btn-text');
  const copyIcon = document.getElementById('copy-icon');

  if (share && share.showShareCard && shareCardEl) {
    shareCardEl.classList.remove('hidden');
    const shareTitleEl = document.getElementById('share-title');
    const shareSubtitleEl = document.getElementById('share-subtitle');
    if (shareTitleEl) shareTitleEl.textContent = share.title || 'Share this trip';
    if (shareSubtitleEl) shareSubtitleEl.textContent = share.subtitle || 'Anyone with the link can follow along.';

    if (copyBtn) {
      copyBtn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          copyBtn.classList.add('copied');
          if (copyBtnText) copyBtnText.textContent = share.copiedText || 'Link copied';
          if (copyIcon) {
            copyIcon.innerHTML = '<polyline points="20 6 9 17 4 12"></polyline>';
          }
          setTimeout(() => {
            copyBtn.classList.remove('copied');
            if (copyBtnText) copyBtnText.textContent = share.buttonText || 'Copy link';
            if (copyIcon) {
              copyIcon.innerHTML = `
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
              `;
            }
          }, 2500);
        } catch (e) {
          // Fallback if clipboard API is blocked
          copyBtnText.textContent = 'Link copied';
          setTimeout(() => {
            copyBtnText.textContent = share.buttonText || 'Copy link';
          }, 2500);
        }
      };
    }
  } else if (shareCardEl) {
    shareCardEl.classList.add('hidden');
  }

  // 11. Lock Note (Present in live and pickup)
  const lockNoteRow = document.getElementById('lock-note-row');
  const lockNoteText = document.getElementById('lock-note-text');
  if (share?.lockNote && lockNoteRow && lockNoteText) {
    lockNoteText.textContent = share.lockNote;
    lockNoteRow.classList.remove('hidden');
  } else if (lockNoteRow) {
    lockNoteRow.classList.add('hidden');
  }

  // 12. Expired Notice Card (Ended State)
  const expiredCardEl = document.getElementById('expired-notice-card');
  if (expiredNotice && expiredCardEl) {
    expiredCardEl.classList.remove('hidden');
    const expiredTitleEl = document.getElementById('expired-title');
    const expiredMsgEl = document.getElementById('expired-message');
    if (expiredTitleEl) expiredTitleEl.textContent = expiredNotice.title || 'This link has now expired';
    if (expiredMsgEl) expiredMsgEl.textContent = expiredNotice.message || '';
  } else if (expiredCardEl) {
    expiredCardEl.classList.add('hidden');
  }

  // 13. Promo Card
  if (promo) {
    const promoTagEl = document.getElementById('promo-tag');
    const promoHeadlineEl = document.getElementById('promo-headline');
    const promoBodyEl = document.getElementById('promo-body');
    const promoBtnEl = document.getElementById('promo-btn');
    const promoDomainEl = document.getElementById('promo-domain');

    if (promoTagEl) promoTagEl.textContent = promo.tag || 'RIDING SOON?';
    if (promoHeadlineEl) promoHeadlineEl.innerHTML = (promo.headline || '').replace(/\n/g, '<br>');
    if (promoBodyEl) promoBodyEl.textContent = promo.description || '';
    if (promoBtnEl) {
      promoBtnEl.textContent = promo.buttonText || 'Get the GetDrives app';
      if (promo.buttonUrl) promoBtnEl.href = promo.buttonUrl;
    }
    if (promoDomainEl) {
      promoDomainEl.textContent = promo.siteDomain || 'getdrives.com';
      if (promo.buttonUrl) promoDomainEl.href = promo.buttonUrl;
    }
  }
}

/**
 * Helper to render an individual metric tile
 */
function renderMetricTile(tileId, labelId, valueId, subtextId, metricData) {
  const tileEl = document.getElementById(tileId);
  const labelEl = document.getElementById(labelId);
  const valueEl = document.getElementById(valueId);
  const subtextEl = document.getElementById(subtextId);

  if (!tileEl || !metricData) return;

  // Set tile theme class
  tileEl.className = `metric-tile tile-${metricData.type || 'neutral'}`;

  if (labelEl) labelEl.textContent = metricData.label || '';
  if (valueEl) valueEl.textContent = metricData.value || '';

  if (subtextEl) {
    if (metricData.subtext) {
      subtextEl.textContent = metricData.subtext;
      subtextEl.classList.remove('hidden');
    } else {
      subtextEl.classList.add('hidden');
    }
  }
}

// Bootstrap on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
