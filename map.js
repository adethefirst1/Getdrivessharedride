/**
 * map.js - Map Rendering Module for GetDrives Ride Tracking
 * 
 * Renders an inline SVG map matching the design mockups.
 * Positions all markers, tags, and routes from 0-100 coordinate space.
 * Easily replaceable by Google Maps or Mapbox later.
 */

export function renderMap(container, mapData, state) {
  if (!container || !mapData) return;

  container.innerHTML = '';

  const { pickup, destination, car, completedPath, remainingPath, driverRoute, tripRoute, destinationTag } = mapData;

  const pointsToStr = (pts) => pts.map(p => `${p[0]},${p[1]}`).join(' ');

  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  // 100 wide x 88 tall fits the mobile map area cleanly above the bottom sheet
  svg.setAttribute('viewBox', '0 0 100 88');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.setAttribute('class', 'map-svg');
  svg.setAttribute('aria-label', 'Ride tracking interactive map');
  svg.setAttribute('role', 'img');

  let svgContent = `
    <defs>
      <filter id="marker-shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#000000" flood-opacity="0.22"/>
      </filter>
      <filter id="pill-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#000000" flood-opacity="0.14"/>
      </filter>
      <filter id="dark-pill-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="1.2" stdDeviation="1.5" flood-color="#000000" flood-opacity="0.28"/>
      </filter>
    </defs>

    <!-- Base terrain ground -->
    <rect x="0" y="0" width="100" height="88" fill="#EEF2F6" />

    <!-- Water body (bottom right corner) -->
    <path d="M 48 88 Q 66 76, 78 74 T 100 62 L 100 88 Z" fill="#D6EEF8" />
    <path d="M 55 88 Q 70 78, 83 76 T 100 65 L 100 88 Z" fill="#C8E6F5" opacity="0.6" />

    <!-- Parks / Green spaces (around top right destination) -->
    <path d="M 58 2 Q 70 -2, 88 -2 L 94 14 Q 78 18, 60 14 Z" fill="#DCEFD8" />
    <path d="M 60 12 C 60 18, 70 19, 78 17 L 78 7 Q 68 7, 60 12 Z" fill="#E4F4E2" />

    <!-- Secondary street network -->
    <g stroke="#FFFFFF" stroke-linecap="round" stroke-linejoin="round">
      <!-- Cross avenues -->
      <line x1="-5" y1="24" x2="105" y2="30" stroke-width="4.5" />
      <line x1="-5" y1="52" x2="105" y2="58" stroke-width="4" />
      
      <!-- Connecting boulevards -->
      <path d="M 32 -5 C 31 22, 36 54, 38 90" stroke-width="4.5" fill="none" />
      <path d="M 68 -5 C 70 28, 72 58, 76 90" stroke-width="4" fill="none" />

      <!-- Local grid streets -->
      <line x1="5" y1="38" x2="33" y2="40" stroke-width="2.5" />
      <line x1="40" y1="38" x2="68" y2="36" stroke-width="2.5" />
      <line x1="42" y1="64" x2="73" y2="62" stroke-width="2.5" />
      <line x1="78" y1="42" x2="105" y2="40" stroke-width="2.5" />
      <line x1="5" y1="68" x2="35" y2="69" stroke-width="2.5" />
      
      <!-- Angled streets -->
      <line x1="10" y1="10" x2="32" y2="13" stroke-width="2" />
      <line x1="39" y1="14" x2="65" y2="17" stroke-width="2" />
      <line x1="72" y1="16" x2="95" y2="11" stroke-width="2.5" />
    </g>
  `;

  // Routes
  if (state === 'pickup') {
    // 1. Driver approaching pickup (solid orange)
    if (driverRoute && driverRoute.length > 0) {
      svgContent += `
        <polyline points="${pointsToStr(driverRoute)}" 
                  fill="none" 
                  stroke="#FF5200" 
                  stroke-width="3" 
                  stroke-linecap="round" 
                  stroke-linejoin="round" />
      `;
    }
    // 2. Trip route from pickup to destination (dashed grey)
    if (tripRoute && tripRoute.length > 0) {
      svgContent += `
        <polyline points="${pointsToStr(tripRoute)}" 
                  fill="none" 
                  stroke="#9E9E9E" 
                  stroke-width="2" 
                  stroke-dasharray="1.6, 2.2" 
                  stroke-linecap="round" 
                  stroke-linejoin="round" />
      `;
    }
  } else if (state === 'live') {
    // 1. Completed portion (solid orange)
    if (completedPath && completedPath.length > 0) {
      svgContent += `
        <polyline points="${pointsToStr(completedPath)}" 
                  fill="none" 
                  stroke="#FF5200" 
                  stroke-width="3.2" 
                  stroke-linecap="round" 
                  stroke-linejoin="round" />
      `;
    }
    // 2. Remaining portion (dotted orange)
    if (remainingPath && remainingPath.length > 0) {
      svgContent += `
        <polyline points="${pointsToStr(remainingPath)}" 
                  fill="none" 
                  stroke="#FF5200" 
                  stroke-width="2.5" 
                  stroke-dasharray="1.5, 2.2" 
                  stroke-linecap="round" 
                  stroke-linejoin="round" />
      `;
    }
  } else if (state === 'ended') {
    // Entire path completed (solid orange)
    if (completedPath && completedPath.length > 0) {
      svgContent += `
        <polyline points="${pointsToStr(completedPath)}" 
                  fill="none" 
                  stroke="#FF5200" 
                  stroke-width="3.2" 
                  stroke-linecap="round" 
                  stroke-linejoin="round" />
      `;
    }
  }

  // Destination Tag Pill (Placed cleanly to the left of the destination marker)
  const tagText = destinationTag || (destination && destination.label);
  if (tagText && destination) {
    const charWidth = 2.0;
    const paddingX = 7;
    const pillW = tagText.length * charWidth + paddingX;
    const pillH = 6.2;
    const tagX = destination.x - pillW - 3;
    const tagY = destination.y - pillH / 2;

    svgContent += `
      <!-- Destination pill tag -->
      <g class="map-destination-tag-svg" filter="url(#dark-pill-shadow)">
        <rect x="${tagX}" y="${tagY}" width="${pillW}" height="${pillH}" rx="${pillH / 2}" fill="#0B0B0B" />
        <text x="${tagX + pillW / 2}" y="${tagY + 4.2}" fill="#FFFFFF" font-size="2.6" font-family="'Inter', -apple-system, sans-serif" font-weight="700" text-anchor="middle">${tagText}</text>
      </g>
    `;
  }

  // Destination Marker
  if (destination) {
    if (state === 'ended') {
      // Ended: Green circle with white checkmark
      svgContent += `
        <g class="map-marker destination-marker-ended" transform="translate(${destination.x}, ${destination.y})">
          <circle r="5" fill="#4CAF50" stroke="#FFFFFF" stroke-width="1.8" filter="url(#marker-shadow)" />
          <path d="M -2.2 -0.2 L -0.7 1.4 L 2.4 -1.6" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
        </g>
      `;
    } else {
      // Live / Pickup: Concentric black & white destination circle
      svgContent += `
        <g class="map-marker destination-marker" transform="translate(${destination.x}, ${destination.y})">
          <circle r="4.2" fill="#0B0B0B" stroke="#FFFFFF" stroke-width="1.6" filter="url(#marker-shadow)" />
          <circle r="1.8" fill="#FFFFFF" />
          <circle r="0.9" fill="#0B0B0B" />
        </g>
      `;
    }
  }

  // Pickup Marker (Green dot + white pill label underneath)
  if (pickup) {
    const labelText = pickup.label || 'Pickup';
    const pillW = Math.max(labelText.length * 2.1 + 6, 17);
    svgContent += `
      <!-- Pickup marker -->
      <g class="map-marker pickup-marker" transform="translate(${pickup.x}, ${pickup.y})">
        <circle r="4.2" fill="#4CAF50" stroke="#FFFFFF" stroke-width="1.6" filter="url(#marker-shadow)" />
        <g transform="translate(0, 5.8)" filter="url(#pill-shadow)">
          <rect x="${-pillW / 2}" y="0" width="${pillW}" height="5.6" rx="2.8" fill="#FFFFFF" />
          <text x="0" y="3.8" fill="#0B0B0B" font-size="2.6" font-family="'Inter', -apple-system, sans-serif" font-weight="700" text-anchor="middle">${labelText}</text>
        </g>
      </g>
    `;
  }

  // Car Marker (orange circle with pulse ring and dark arrow)
  if (car && (state === 'live' || state === 'pickup')) {
    const heading = car.heading || 0;
    svgContent += `
      <!-- Car marker -->
      <g class="map-marker car-marker" id="car-marker-group" transform="translate(${car.x}, ${car.y})">
        <!-- Live pulse ring -->
        <circle class="car-pulse" r="8" fill="#FF5200" opacity="0.3" />
        <!-- Main orange car circle -->
        <circle r="5.2" fill="#FF5200" stroke="#FFFFFF" stroke-width="1.6" filter="url(#marker-shadow)" />
        <!-- Direction arrow rotated to heading -->
        <g transform="rotate(${heading})">
          <path d="M -1.8 1.8 L 0 -2.5 L 1.8 1.8 L 0 0.8 Z" fill="#0B0B0B" />
        </g>
      </g>
    `;
  }

  svg.innerHTML = svgContent;
  container.appendChild(svg);
}

/**
 * Trigger re-centre visual effect on the map
 */
export function recenterMap(container) {
  if (!container) return;
  const carMarker = container.querySelector('#car-marker-group') || container.querySelector('.map-marker');
  if (carMarker) {
    carMarker.classList.remove('recenter-bounce');
    void carMarker.offsetWidth;
    carMarker.classList.add('recenter-bounce');
  }
}

// Window export for fallback compatibility
if (typeof window !== 'undefined') {
  window.GetDrivesMap = { renderMap, recenterMap };
}
